import { Router } from 'express';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Activity } from '../models/Activity.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import { logActivity } from '../services/activity.js';

const router = Router();

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    avatarUrl: z.string().max(500000).optional(),
    accountType: z.enum(['individual', 'company']).optional(),
    companyName: z.string().trim().max(120).optional(),
    industry: z.string().trim().max(80).optional(),
    location: z.string().trim().max(100).optional(),
    bio: z.string().trim().max(400).optional(),
    defaultCurrency: z.string().trim().max(8).optional(),
  })
  .strict();

function formatUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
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
    strikeHistory: (user.strikeHistory || []).map((e) => ({
      reason: e.reason,
      createdAt: e.createdAt,
    })),
    createdAt: user.createdAt,
  };
}

router.use(checkOrigin);
router.use(requireAuth);
router.use(async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

// GET /api/profile
router.get('/', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/profile
router.patch('/', async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid profile data.',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: parsed.data },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });

    await logActivity(
      req.user.id,
      'profile',
      'Profile updated',
      user.accountType === 'company' && user.companyName
        ? `${user.companyName} · ${user.industry || 'No industry set'}`
        : `Individual · ${user.industry || 'No industry set'}`
    );

    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/profile/activity
router.get('/activity', async (req, res, next) => {
  try {
    const items = await Activity.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.status(200).json({
      activity: items.map((item) => ({
        id: String(item._id),
        type: item.type,
        title: item.title,
        detail: item.detail,
        createdAt: item.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
