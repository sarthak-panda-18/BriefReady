export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// Central error handler (must have 4 arguments so Express recognizes it).
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || err.statusCode || 500;

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      ok: false,
      error: 'Request JSON body is too large.',
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      error: 'Invalid JSON body.',
    });
  }

  const message =
    statusCode >= 500 ? 'Internal server error.' : err.message || 'Request failed.';

  if (statusCode >= 500) {
    console.error('Server error:', err);
  }

  return res.status(statusCode).json({
    ok: false,
    error: message,
  });
}
