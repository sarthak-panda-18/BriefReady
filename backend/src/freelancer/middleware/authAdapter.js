/**
 * Adaptable auth middleware placeholder.
 *
 * Phase 1 does NOT implement a duplicate authentication system.
 * When integrated into the main BriefReady backend, replace this middleware
 * with the shared JWT/session verifier that populates:
 *
 *   req.user = {
 *     id: '<User ObjectId>',
 *     role: 'freelancer',
 *     email: '<user email>'
 *   }
 */
export function attachAuthPlaceholder(_req, _res, next) {
  next();
}
