import crypto from 'node:crypto';
import { REQUIRED_SLOTS, SLOT_META } from '../constants/slots.js';

export const VAGUE_WORDS = [
  'modern',
  'simple',
  'asap',
  'quickly',
  'quick',
  'soon',
  'maybe',
  'nice',
  'cool',
  'clean',
  'basic',
  'flexible',
  'roughly',
  'around',
  'probably',
  'possibly',
  'sometime',
  'affordable',
  'cheap',
  'standard',
  'professional',
  'fresh',
  'minimal',
  'fancy',
];

const VAGUE_REGEX = new RegExp(`\\b(${VAGUE_WORDS.join('|')})\\b`, 'i');

// Detects explicit exclusions like "no login needed", "don't need a blog", "without payment".
const NEGATION_REGEX = /\b(no|not|without|don't\s+need|do\s+not\s+need|doesn't\s+need|skip|exclude|no\s+need\s+for)\b/i;

const FALLBACK_PATTERNS = [
  {
    slot: 'deadline',
    label: 'Deadline & Timeline',
    regex: /\b(?:by|before|within|in)\s+(?:next\s+\w+|\d+\s+(?:day|days|week|weeks|month|months)|[A-Z][a-z]+\s+\d{1,2})\b|\b(?:asap|soon|quickly|urgent)\b/i,
  },
  {
    slot: 'budget',
    label: 'Budget',
    regex: /(?:\$|£|€|₹)\s*\d[\d,]*(?:\s*-\s*(?:\$|£|€|₹)?\s*\d[\d,]*)?|\b\d[\d,]*\s*(?:usd|eur|gbp|inr|dollars?|bucks|budget)\b|\b(?:affordable|cheap|flexible budget)\b/i,
  },
  {
    slot: 'features',
    label: 'Features & Functionality',
    regex: /\b(?:no|not|without|don't\s+need|do\s+not\s+need)\s+(?:login|auth|authentication|payment|payments|checkout|cart|blog|booking|admin)\b[^.!?\n]*/i,
  },
  {
    slot: 'design',
    label: 'Design & Style',
    regex: /\b(?:modern|simple|clean|minimal|cool|nice|professional|fancy)\s+(?:design|look|style|ui|site|website)\b/i,
  },
];

export function findVagueWord(text) {
  if (typeof text !== 'string') {
    return null;
  }
  const match = text.match(VAGUE_REGEX);
  return match ? match[1].toLowerCase() : null;
}

export function isNegationStatement(text) {
  if (typeof text !== 'string') {
    return false;
  }
  return NEGATION_REGEX.test(text);
}

function makeId(prefix = 'pt') {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Rule-based fallback extractor used when the AI is unavailable or fails.
 * Conservative by design: never invents facts that aren't directly matched.
 */
export function extractFallbackPoints(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return [];
  }

  const found = [];

  for (const pattern of FALLBACK_PATTERNS) {
    const match = text.match(pattern.regex);
    if (!match) {
      continue;
    }

    const quote = match[0].trim();
    const start = match.index ?? text.indexOf(quote);
    const end = start + quote.length;

    found.push({
      slot: pattern.slot,
      label: pattern.label,
      status: 'confirmed',
      quote,
      start,
      end,
      question: '',
      reason: '',
      priority: SLOT_META[pattern.slot]?.priority || 'medium',
      source: 'request',
    });
  }

  return found;
}

/**
 * Applies project rules to verified points:
 * 1. Marks points containing vague words as "unclear" (with a reason & question).
 * 2. Preserves explicit negation statements (e.g. "no login needed") as "confirmed"
 *    unless they also contain a vague word.
 * 3. Adds a "missing" point for every uncovered required slot.
 * 4. Normalizes every point to the exact BriefReady API shape.
 */
export function applyRules(verifiedPoints, { source = 'request' } = {}) {
  const result = [];
  const coveredSlots = new Set();

  for (const raw of verifiedPoints || []) {
    const meta = SLOT_META[raw.slot] || SLOT_META.other;
    let status = raw.status === 'unclear' ? 'unclear' : 'confirmed';
    let reason = raw.reason || '';
    let question = raw.question || '';

    const vagueWord = findVagueWord(raw.quote);
    const negated = isNegationStatement(raw.quote);

    if (vagueWord) {
      status = 'unclear';
      if (!reason) {
        reason = `Uses the vague term "${vagueWord}" which needs a concrete definition.`;
      }
      if (!question) {
        question = `What specifically do you mean by "${vagueWord}"?`;
      }
    } else if (negated && status === 'unclear') {
      // Explicit exclusions like "no login needed" are clear constraints.
      status = 'confirmed';
      reason = reason || 'Explicitly excluded by the client.';
      question = '';
    } else if (negated && !reason) {
      reason = 'Explicitly excluded by the client.';
    }

    if (status === 'unclear' && !question) {
      question = meta.question;
    }

    coveredSlots.add(raw.slot);

    result.push({
      id: raw.id || makeId(raw.slot),
      slot: raw.slot,
      label: raw.label || meta.label,
      status,
      quote: raw.quote,
      start: raw.start,
      end: raw.end,
      question,
      reason,
      priority: raw.priority || meta.priority,
      source: raw.source || source,
      history: Array.isArray(raw.history) ? raw.history : [],
    });
  }

  for (const slot of REQUIRED_SLOTS) {
    if (coveredSlots.has(slot)) {
      continue;
    }

    const meta = SLOT_META[slot];
    result.push({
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
      source,
      history: [],
    });
  }

  return result;
}
