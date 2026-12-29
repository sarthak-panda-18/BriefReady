import { Router } from 'express';
import { connectDB } from '../config/db.js';
import { Freelancer } from '../models/Freelancer.js';
import { seedFreelancersIfEmpty } from '../services/seedFreelancers.js';
import { CLIENT_FIELDS } from '../constants/fields.js';

const router = Router();

router.use(async (req, res, next) => {
  try {
    const conn = await connectDB();
    if (!conn) {
      return res.status(503).json({
        ok: false,
        error: 'Database is not configured.',
      });
    }
    await seedFreelancersIfEmpty();
    return next();
  } catch (err) {
    return next(err);
  }
});

function formatFreelancer(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    headline: doc.headline,
    field: doc.field,
    skills: doc.skills || [],
    rating: doc.rating,
    completedWorks: doc.completedWorks,
    isNewbie: doc.completedWorks < 3,
    hourlyRate: doc.hourlyRate,
    location: doc.location,
    availability: doc.availability,
    avatarInitials: doc.avatarInitials,
    accentColor: doc.accentColor,
    portfolioUrl: doc.portfolioUrl || '',
    pastWork: doc.pastWork || [],
  };
}

// GET /api/freelancers?field=&q=&minRating=&newbiesOnly=&sort=
router.get('/', async (req, res, next) => {
  try {
    const { field, q, minRating, newbiesOnly, sort } = req.query;
    const filter = {};

    if (typeof field === 'string' && field.trim() && field !== 'all') {
      filter.field = field.trim();
    }

    if (minRating !== undefined && minRating !== '') {
      const parsedRating = Number(minRating);
      if (!Number.isNaN(parsedRating) && parsedRating > 0) {
        filter.rating = { $gte: parsedRating };
      }
    }

    if (newbiesOnly === 'true') {
      filter.completedWorks = { $lt: 3 };
    }

    if (typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { name: regex },
        { headline: regex },
        { field: regex },
        { skills: regex },
        { 'pastWork.title': regex },
      ];
    }

    let sortQuery = { rating: -1, completedWorks: -1 };
    if (sort === 'experience') {
      sortQuery = { completedWorks: -1, rating: -1 };
    } else if (sort === 'rate_low') {
      sortQuery = { hourlyRate: 1, rating: -1 };
    } else if (sort === 'newest') {
      sortQuery = { completedWorks: 1, rating: -1 };
    }

    const docs = await Freelancer.find(filter).sort(sortQuery).lean();

    return res.status(200).json({
      fields: CLIENT_FIELDS,
      freelancers: docs.map(formatFreelancer),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
