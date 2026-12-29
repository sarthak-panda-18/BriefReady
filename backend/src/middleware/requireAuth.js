import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'briefready_token';

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    path: '/',
  };
}

export function signAuthToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      name: user.name,
    },
    secret,
    { expiresIn: '1d' }
  );
}

/**
 * Verifies the JWT from the httpOnly cookie and attaches req.user.
 */
export function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      ok: false,
      error: 'Authentication required.',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      ok: false,
      error: 'Authentication is not configured.',
    });
  }

  try {
    const payload = jwt.verify(token, secret);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return res.status(401).json({
      ok: false,
      error: 'Invalid or expired session.',
    });
  }
}
