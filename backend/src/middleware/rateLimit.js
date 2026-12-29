// Simple in-memory per-IP rate limiter for POST /api/review.
// On serverless environments, each warm instance enforces its own window.
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 20;

const hits = new Map();

export function createRateLimiter({ windowMs = WINDOW_MS, max = MAX_REQUESTS } = {}) {
  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a minute and try again.',
      });
    }

    record.count += 1;
    return next();
  };
}
