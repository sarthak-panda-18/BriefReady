import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Freelancer from '../models/Freelancer.js';
import { scoreProjectForFreelancer } from '../utils/projectMatcher.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveFreelancer(freelancerId) {
  if (freelancerId === 'current') {
    return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY });
  }
  if (!mongoose.isValidObjectId(freelancerId)) {
    return null;
  }
  return Freelancer.findById(freelancerId);
}

/**
 * GET /api/projects
 * Supports query params:
 *   search, category, skills (comma-separated), minBudget, maxBudget,
 *   experienceLevel, duration, projectType, status, sort, page, limit, freelancerId
 */
export async function listProjects(req, res) {
  try {
    const {
      search = '',
      category = '',
      skills = '',
      minBudget,
      maxBudget,
      experienceLevel = '',
      duration = '',
      projectType = '',
      status = 'OPEN',
      sort = 'recent',
      page = 1,
      limit = 9,
      freelancerId,
    } = req.query;

    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    if (category) {
      filter.category = category;
    }

    if (experienceLevel) {
      filter.experienceLevel = experienceLevel;
    }

    if (projectType) {
      filter.projectType = projectType;
    }

    if (duration) {
      filter.duration = { $regex: escapeRegex(duration), $options: 'i' };
    }

    if (skills) {
      const skillList = String(skills)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (skillList.length > 0) {
        filter.requiredSkills = {
          $in: skillList.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')),
        };
      }
    }

    const minNum = minBudget !== undefined && minBudget !== '' ? Number(minBudget) : null;
    const maxNum = maxBudget !== undefined && maxBudget !== '' ? Number(maxBudget) : null;
    if (minNum !== null && Number.isFinite(minNum)) {
      filter['budget.max'] = { ...(filter['budget.max'] || {}), $gte: minNum };
    }
    if (maxNum !== null && Number.isFinite(maxNum)) {
      filter['budget.min'] = { ...(filter['budget.min'] || {}), $lte: maxNum };
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: rx },
        { description: rx },
        { category: rx },
        { requiredSkills: rx },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 9));
    const skip = (pageNum - 1) * limitNum;

    // Resolve optional freelancer profile for match scores / best_match sorting
    let freelancer = null;
    if (sort === 'best_match' || freelancerId) {
      freelancer = await resolveFreelancer(freelancerId || 'current');
    }

    let items;
    let total;

    if (sort === 'best_match' && freelancer) {
      const allMatched = await Project.find(filter).sort({ createdAt: -1 }).lean();
      const scored = allMatched.map((project) => ({
        ...project,
        recommendation: scoreProjectForFreelancer(project, freelancer),
      }));
      scored.sort((a, b) => {
        if (b.recommendation.matchScore !== a.recommendation.matchScore) {
          return b.recommendation.matchScore - a.recommendation.matchScore;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      total = scored.length;
      items = scored.slice(skip, skip + limitNum);
    } else {
      let sortOption = { createdAt: -1 };
      if (sort === 'budget_asc') sortOption = { 'budget.min': 1, 'budget.max': 1 };
      if (sort === 'budget_desc') sortOption = { 'budget.max': -1, 'budget.min': -1 };

      [total, items] = await Promise.all([
        Project.countDocuments(filter),
        Project.find(filter).sort(sortOption).skip(skip).limit(limitNum).lean(),
      ]);

      if (freelancer) {
        items = items.map((project) => ({
          ...project,
          recommendation: scoreProjectForFreelancer(project, freelancer),
        }));
      }
    }

    // Aggregate facet metadata for filter dropdowns from actual DB records
    const [categories, allSkills, durations] = await Promise.all([
      Project.distinct('category', { status: 'OPEN' }),
      Project.distinct('requiredSkills', { status: 'OPEN' }),
      Project.distinct('duration', { status: 'OPEN' }),
    ]);

    return sendSuccess(
      res,
      {
        projects: items,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
          hasMore: skip + items.length < total,
        },
        facets: {
          categories: categories.sort(),
          skills: allSkills.sort(),
          durations: durations.sort(),
        },
      },
      'Projects retrieved successfully'
    );
  } catch (err) {
    console.error('[projects] listProjects error:', err.message);
    return sendError(res, 'Failed to retrieve projects', 500);
  }
}

/**
 * GET /api/projects/:id
 */
export async function getProjectById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid project ID', 400);
    }

    const project = await Project.findById(id).lean();
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    const freelancer = await resolveFreelancer(req.query.freelancerId || 'current');
    const recommendation = freelancer ? scoreProjectForFreelancer(project, freelancer) : null;

    return sendSuccess(
      res,
      {
        project: {
          ...project,
          recommendation,
        },
      },
      'Project details retrieved'
    );
  } catch (err) {
    console.error('[projects] getProjectById error:', err.message);
    return sendError(res, 'Failed to retrieve project details', 500);
  }
}

/**
 * GET /api/projects/recommended/:freelancerId
 * Computes transparent match scores from the saved Freelancer profile.
 */
export async function getRecommendedProjects(req, res) {
  try {
    const { freelancerId } = req.params;
    const limitNum = Math.min(20, Math.max(1, Number(req.query.limit) || 6));

    const freelancer = await resolveFreelancer(freelancerId);
    if (!freelancer) {
      return sendSuccess(
        res,
        {
          projects: [],
          hasProfile: false,
          message: 'Create your freelancer profile to unlock personalized project recommendations.',
        },
        'No freelancer profile found for recommendations'
      );
    }

    const openProjects = await Project.find({ status: 'OPEN' }).sort({ createdAt: -1 }).lean();

    const scored = openProjects
      .map((project) => ({
        ...project,
        recommendation: scoreProjectForFreelancer(project, freelancer),
      }))
      .filter((project) => project.recommendation.matchScore > 0)
      .sort((a, b) => {
        if (b.recommendation.matchScore !== a.recommendation.matchScore) {
          return b.recommendation.matchScore - a.recommendation.matchScore;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .slice(0, limitNum);

    return sendSuccess(
      res,
      {
        projects: scored,
        hasProfile: true,
        freelancerId: freelancer._id,
        profileSkillsCount: freelancer.skills?.length || 0,
        profileInterestsCount: freelancer.interests?.length || 0,
      },
      'Recommended projects retrieved'
    );
  } catch (err) {
    console.error('[projects] getRecommendedProjects error:', err.message);
    return sendError(res, 'Failed to retrieve recommended projects', 500);
  }
}
