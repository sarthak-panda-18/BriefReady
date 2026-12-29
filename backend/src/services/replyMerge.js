import crypto from 'node:crypto';
import { REQUIRED_SLOTS, SLOT_META } from '../constants/slots.js';
import { findVagueWord, isNegationStatement } from './rules.js';
import { findQuotePosition } from './verifier.js';
import { rankPoints } from './ranker.js';

const PAYMENT_MENTION_REGEX = /\bpayments?\b/i;
const PAYMENT_METHOD_REGEX =
  /\b(stripe|paypal|razorpay|square|upi|card|credit card|debit card|cash|cod|cash on delivery|bank transfer|apple pay|google pay)\b/i;

function makeId(slot) {
  return `${slot}_${crypto.randomUUID().slice(0, 8)}`;
}

function makeHistoryEntry(point) {
  return {
    status: point.status,
    quote: point.quote,
    source: point.source,
    reason: point.reason,
    timestamp: new Date().toISOString(),
  };
}

function normalizeStatusAndReason(update) {
  let status = update.status === 'unclear' ? 'unclear' : 'confirmed';
  let reason = update.reason || '';
  let question = update.question || '';

  const vagueWord = findVagueWord(update.quote);
  const negated = isNegationStatement(update.quote);

  if (vagueWord) {
    status = 'unclear';
    if (!reason) {
      reason = `Uses the vague term "${vagueWord}" which needs a concrete definition.`;
    }
    if (!question) {
      question = `What specifically do you mean by "${vagueWord}"?`;
    }
  } else if (negated && status === 'unclear') {
    status = 'confirmed';
    reason = reason || 'Explicitly excluded by the client.';
    question = '';
  }

  return { status, reason, question };
}

/**
 * Rule-based check: if the reply mentions "payment" without naming a payment
 * method/provider, ensure payment method remains an open unclear question.
 */
function ensurePaymentMethodQuestion(points, replyText) {
  if (!PAYMENT_MENTION_REGEX.test(replyText)) {
    return points;
  }
  if (PAYMENT_METHOD_REGEX.test(replyText)) {
    return points;
  }

  const alreadyHasPaymentQuestion = points.some(
    (p) =>
      p.status === 'unclear' &&
      /payment\s+(method|provider|gateway|option)/i.test(`${p.label} ${p.question} ${p.reason}`)
  );

  if (alreadyHasPaymentQuestion) {
    return points;
  }

  const match = findQuotePosition(replyText, replyText.match(PAYMENT_MENTION_REGEX)[0]);
  if (!match) {
    return points;
  }

  return [
    ...points,
    {
      id: makeId('features'),
      slot: 'features',
      label: 'Payment Method',
      status: 'unclear',
      quote: match.quote,
      start: match.start,
      end: match.end,
      question: 'Which payment method or provider should we integrate (e.g., Stripe, PayPal, UPI, card, or cash on delivery)?',
      reason: 'Payment is requested, but no payment method or provider was specified.',
      priority: 'high',
      source: 'reply',
      history: [],
    },
  ];
}

/**
 * Merges verified reply updates into existing points:
 * - Every update must already have a verified quote + start/end from `reply`.
 * - Keeps the old status in `history` when updating a point.
 * - Flags contradictions against confirmed or user-edited points without overwriting them.
 */
export function mergeReplyUpdates(existingPoints, verifiedUpdates, replyText) {
  let points = (existingPoints || []).map((p) => ({
    ...p,
    history: Array.isArray(p.history) ? [...p.history] : [],
  }));

  const usedMissingSlots = new Set();

  for (const update of verifiedUpdates || []) {
    const meta = SLOT_META[update.slot] || SLOT_META.other;
    const { status, reason, question } = normalizeStatusAndReason(update);

    let targetIndex = -1;
    if (update.targetPointId) {
      targetIndex = points.findIndex((p) => p.id === update.targetPointId);
    }

    if (targetIndex === -1 && !update.contradicts) {
      targetIndex = points.findIndex(
        (p) => p.slot === update.slot && p.status === 'missing' && !usedMissingSlots.has(p.slot)
      );
    }

    if (targetIndex === -1 && update.contradicts) {
      targetIndex = points.findIndex(
        (p) =>
          p.slot === update.slot && (p.status === 'confirmed' || p.source === 'user')
      );
    }

    if (targetIndex !== -1) {
      const target = points[targetIndex];
      const isProtected = target.status === 'confirmed' || target.source === 'user';

      if (update.contradicts && isProtected) {
        points[targetIndex] = {
          ...target,
          conflict: {
            quote: update.quote,
            start: update.start,
            end: update.end,
            reason:
              reason ||
              'The client reply contradicts a previously confirmed or user-edited point.',
            question:
              question ||
              `Your reply says "${update.quote}", which conflicts with "${target.quote}". Which one should we follow?`,
            source: 'reply',
          },
          history: [
            ...target.history,
            {
              event: 'conflict_flagged',
              status: target.status,
              quote: update.quote,
              source: 'reply',
              timestamp: new Date().toISOString(),
            },
          ],
        };
        continue;
      }

      if (isProtected && update.quote.toLowerCase() !== target.quote.toLowerCase()) {
        // Same slot already confirmed/user-edited with a different quote: add as a new point instead of overwriting.
        points.push({
          id: makeId(update.slot),
          slot: update.slot,
          label: update.label || meta.label,
          status,
          quote: update.quote,
          start: update.start,
          end: update.end,
          question,
          reason,
          priority: update.priority || meta.priority,
          source: 'reply',
          history: [],
        });
        continue;
      }

      if (target.status === 'missing') {
        usedMissingSlots.add(target.slot);
      }

      points[targetIndex] = {
        ...target,
        label: update.label || target.label,
        status,
        quote: update.quote,
        start: update.start,
        end: update.end,
        question,
        reason,
        priority: update.priority || target.priority,
        source: 'reply',
        history: [...target.history, makeHistoryEntry(target)],
      };
    } else {
      points.push({
        id: makeId(update.slot),
        slot: update.slot,
        label: update.label || meta.label,
        status,
        quote: update.quote,
        start: update.start,
        end: update.end,
        question,
        reason,
        priority: update.priority || meta.priority,
        source: 'reply',
        history: [],
      });
    }
  }

  points = ensurePaymentMethodQuestion(points, replyText);

  // Ensure every required slot is present at least once.
  const coveredSlots = new Set(points.map((p) => p.slot));
  for (const slot of REQUIRED_SLOTS) {
    if (!coveredSlots.has(slot)) {
      const meta = SLOT_META[slot];
      points.push({
        id: makeId(slot),
        slot,
        label: meta.label,
        status: 'missing',
        quote: '',
        start: null,
        end: null,
        question: meta.question,
        reason: 'Not mentioned in the message.',
        priority: meta.priority,
        source: 'request',
        history: [],
      });
    }
  }

  return rankPoints(points);
}
