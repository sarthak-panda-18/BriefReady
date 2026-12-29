import { Router } from 'express';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { reviewRequestSchema } from '../validators/reviewSchema.js';
import { redactPII } from '../services/redact.js';
import {
  extractPointsWithGemini,
  extractReplyUpdatesWithGemini,
} from '../services/gemini.js';
import { verifyPoints } from '../services/verifier.js';
import { applyRules, extractFallbackPoints } from '../services/rules.js';
import { mergeReplyUpdates } from '../services/replyMerge.js';
import { rankPoints } from '../services/ranker.js';

const router = Router();
const reviewRateLimit = createRateLimiter({ windowMs: 60 * 1000, max: 20 });

router.post('/', reviewRateLimit, async (req, res) => {
  const parsed = reviewRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return res.status(400).json({
      ok: false,
      error: firstIssue?.message || 'Invalid request body.',
    });
  }

  if (parsed.data.mode === 'review') {
    const { text } = parsed.data;
    const redactedText = redactPII(text);

    let verifiedPoints = [];
    let limited = false;

    try {
      const aiPoints = await extractPointsWithGemini(redactedText);
      verifiedPoints = verifyPoints(aiPoints, redactedText).map((point) => ({
        ...point,
        quote: text.slice(point.start, point.end),
      }));
    } catch (err) {
      console.warn('AI review failed, using rule-based fallback:', err.message);
      limited = true;
      const fallbackPoints = extractFallbackPoints(redactedText);
      verifiedPoints = verifyPoints(fallbackPoints, redactedText).map((point) => ({
        ...point,
        quote: text.slice(point.start, point.end),
      }));
    }

    const points = rankPoints(applyRules(verifiedPoints, { source: 'request' }));

    return res.status(200).json({
      points,
      limited,
    });
  }

  // mode === 'reply'
  const { points: existingPoints, reply } = parsed.data;
  const redactedReply = redactPII(reply);

  let verifiedUpdates = [];
  let limited = false;

  try {
    const aiUpdates = await extractReplyUpdatesWithGemini({
      redactedReply,
      existingPoints,
    });
    verifiedUpdates = verifyPoints(aiUpdates, redactedReply).map((update) => ({
      ...update,
      quote: reply.slice(update.start, update.end),
    }));
  } catch (err) {
    console.warn('AI reply review failed, using rule-based fallback:', err.message);
    limited = true;
    const fallbackUpdates = extractFallbackPoints(redactedReply).map((p) => ({
      ...p,
      targetPointId: null,
      contradicts: false,
    }));
    verifiedUpdates = verifyPoints(fallbackUpdates, redactedReply).map((update) => ({
      ...update,
      quote: reply.slice(update.start, update.end),
    }));
  }

  const points = mergeReplyUpdates(existingPoints, verifiedUpdates, reply);

  return res.status(200).json({
    points,
    limited,
  });
});

export default router;
