import { requireAuth, requireRole } from '../../middleware/requireAuth.js';

/**
 * Shared BriefReady authentication guard for the Freelancer module.
 * Verifies the httpOnly JWT session cookie and ensures the user has role "freelancer".
 */
export function attachAuthPlaceholder(req, res, next) {
  return requireAuth(req, res, (err) => {
    if (err) return next(err);
    return requireRole('freelancer')(req, res, next);
  });
}
