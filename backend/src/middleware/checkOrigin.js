const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function getAllowedOrigin() {
  return (process.env.FRONTEND_URL || '').trim().replace(/\/$/, '');
}

/**
 * Checks the Origin header on state-changing requests to reduce CSRF risk.
 * Requests without an Origin header (e.g. curl/tests/same-origin proxies) are allowed.
 */
export function checkOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const allowedOrigin = getAllowedOrigin();
  if (allowedOrigin && origin === allowedOrigin) {
    return next();
  }

  return res.status(403).json({
    ok: false,
    error: 'Origin not allowed.',
  });
}
