import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  requireAuth,
  signAuthToken,
} from '../middleware/requireAuth.js';
import { loginSchema, registerSchema } from '../validators/authSchema.js';
import { CLIENT_FIELDS } from '../constants/fields.js';

const router = Router();
const authRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';
const BANNED_MESSAGE =
  'Account suspended — 3 fake-request strikes reached. Contact support to appeal.';
const BCRYPT_ROUNDS = 10;

const preferencesSchema = z
  .object({
    preferredFields: z.array(z.string().trim().min(1).max(60)).max(20),
  })
  .strict();

const strikeDemoSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .default('Reported as a fake or misleading project request (demo).'),
  })
  .strict();

function formatUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role || 'client',
    avatarUrl: user.avatarUrl || '',
    accountType: user.accountType || 'individual',
    companyName: user.companyName || '',
    industry: user.industry || '',
    location: user.location || '',
    bio: user.bio || '',
    preferredFields: user.preferredFields || [],
    defaultCurrency: user.defaultCurrency || '',
    strikes: user.strikes || 0,
    banned: Boolean(user.banned),
    strikeHistory: (user.strikeHistory || []).map((entry) => ({
      reason: entry.reason,
      createdAt: entry.createdAt,
    })),
    createdAt: user.createdAt,
  };
}

// Ensure MongoDB is connected on every auth request (safe for Vercel serverless).
router.use(async (req, res, next) => {
  try {
    const conn = await connectDB();
    if (!conn) {
      return res.status(503).json({
        ok: false,
        error: 'Database is not configured.',
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/register
router.post('/register', checkOrigin, authRateLimit, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        ok: false,
        error: firstIssue?.message || 'Invalid registration data.',
      });
    }

    const { name, email, password, role } = parsed.data;

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({
        ok: false,
        error: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ name, email, passwordHash, role });

    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(201).json({
      user: formatUser(user),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        ok: false,
        error: 'An account with this email already exists.',
      });
    }
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', checkOrigin, authRateLimit, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid email and password.',
      });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({
        ok: false,
        error: INVALID_CREDENTIALS_MESSAGE,
      });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({
        ok: false,
        error: INVALID_CREDENTIALS_MESSAGE,
      });
    }

    if (user.banned) {
      return res.status(403).json({
        ok: false,
        error: BANNED_MESSAGE,
      });
    }

    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(200).json({
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', checkOrigin, (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  return res.status(200).json({ ok: true });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: 'Authentication required.',
      });
    }

    return res.status(200).json({
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/auth/preferences — save selected client fields of interest
router.patch('/preferences', checkOrigin, requireAuth, async (req, res, next) => {
  try {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid preferences.',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { preferredFields: parsed.data.preferredFields } },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ ok: false, error: 'User not found.' });
    }

    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/strikes/demo — record a fake-request strike; 3 strikes permanently bans
router.post('/strikes/demo', checkOrigin, requireAuth, async (req, res, next) => {
  try {
    const parsed = strikeDemoSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: 'Invalid strike reason.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ ok: false, error: 'User not found.' });
    }

    if (user.banned) {
      return res.status(403).json({
        ok: false,
        error: BANNED_MESSAGE,
        user: formatUser(user),
      });
    }

    user.strikes = Math.min(3, (user.strikes || 0) + 1);
    user.strikeHistory.push({
      reason: parsed.data.reason,
      createdAt: new Date(),
    });

    if (user.strikes >= 3) {
      user.banned = true;
    }

    await user.save();

    if (user.banned) {
      res.clearCookie(AUTH_COOKIE_NAME, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      });
    }

    return res.status(200).json({
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
