import mongoose from 'mongoose';
import Review, {
  CLIENT_TO_FREELANCER_CATEGORIES,
  FREELANCER_TO_CLIENT_CATEGORIES,
} from '../models/Review.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import Agreement from '../models/Agreement.js';
import Freelancer from '../models/Freelancer.js';
import { createNotification } from '../services/notificationService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

async function resolveCurrentFreelancer(req) {
  if (req.user?.id && mongoose.isValidObjectId(req.user.id)) {
    return Freelancer.findOne({ userId: req.user.id }).lean();
  }
  return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY }).lean();
}

function getActorRole(req) {
  return req.user?.role?.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER';
}

function roundTwo(value) {
  return Math.round(value * 100) / 100;
}

function normalizeCategoryRatings(rawRatings, expectedCategories) {
  if (!rawRatings || typeof rawRatings !== 'object') {
    return { error: 'Category ratings are required.' };
  }

  const normalized = {};
  let sum = 0;

  for (const key of expectedCategories) {
    const val = Number(rawRatings[key]);
    if (!Number.isFinite(val) || val < 1 || val > 5 || !Number.isInteger(val)) {
      return {
        error: `Rating for "${key}" must be an integer between 1 and 5.`,
      };
    }
    normalized[key] = val;
    sum += val;
  }

  const overallRating = roundTwo(sum / expectedCategories.length);
  return { normalized, overallRating };
}

function serializeReview(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  if (obj.categoryRatings instanceof Map) {
    obj.categoryRatings = Object.fromEntries(obj.categoryRatings);
  }
  return obj;
}

function computeSummary(reviews, categories) {
  const list = reviews.map(serializeReview);
  const totalReviews = list.length;

  if (totalReviews === 0) {
    const emptyCategories = {};
    for (const key of categories) emptyCategories[key] = 0;
    return {
      averageRating: 0,
      totalReviews: 0,
      categoryAverages: emptyCategories,
      recentReviews: [],
    };
  }

  const overallSum = list.reduce((acc, r) => acc + Number(r.overallRating || 0), 0);
  const categoryAverages = {};

  for (const key of categories) {
    const values = list
      .map((r) => Number(r.categoryRatings?.[key]))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
    categoryAverages[key] =
      values.length > 0 ? roundTwo(values.reduce((a, b) => a + b, 0) / values.length) : 0;
  }

  return {
    averageRating: roundTwo(overallSum / totalReviews),
    totalReviews,
    categoryAverages,
    recentReviews: list.slice(0, 10),
  };
}

/**
 * POST /api/reviews
 * Submits a verified, eligibility-checked two-way review.
 */
export async function submitReview(req, res) {
  try {
    const actorRole = getActorRole(req);
    const expectedReviewType =
      actorRole === 'CLIENT' ? 'CLIENT_TO_FREELANCER' : 'FREELANCER_TO_CLIENT';
    const expectedCategories =
      actorRole === 'CLIENT' ? CLIENT_TO_FREELANCER_CATEGORIES : FREELANCER_TO_CLIENT_CATEGORIES;

    const { projectId, reviewType, categoryRatings, comment, experienceFeedback = '' } =
      req.body || {};

    // Prevent role spoofing (freelancer cannot submit CLIENT_TO_FREELANCER and vice versa)
    if (reviewType && reviewType !== expectedReviewType) {
      return sendError(
        res,
        `A ${actorRole.toLowerCase()} cannot submit a "${reviewType}" review.`,
        403
      );
    }

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return sendError(res, 'A valid project ID is required.', 400);
    }

    const { normalized, overallRating, error: ratingError } = normalizeCategoryRatings(
      categoryRatings,
      expectedCategories
    );
    if (ratingError) {
      return sendError(res, ratingError, 400);
    }

    const workspace = await ProjectWorkspace.findOne({ projectId })
      .sort({ createdAt: -1 })
      .lean();
    if (!workspace) {
      return sendError(res, 'No project workspace found for this project.', 404);
    }

    // Strict completion check — task completion alone is NOT project completion
    if (workspace.status !== 'COMPLETED') {
      return sendError(
        res,
        `Reviews are only allowed after project completion. Current status: "${workspace.status}".`,
        400
      );
    }

    const agreement = await Agreement.findById(workspace.agreementId).lean();
    if (!agreement || agreement.status !== 'AGREED') {
      return sendError(res, 'This project does not have an approved agreement.', 400);
    }

    let reviewerId;
    let revieweeId;

    if (actorRole === 'FREELANCER') {
      const freelancer = await resolveCurrentFreelancer(req);
      if (!freelancer) {
        return sendError(res, 'Freelancer profile not found.', 400);
      }
      if (String(workspace.freelancerId) !== String(freelancer._id)) {
        return sendError(res, 'You are not a participant in this project.', 403);
      }
      reviewerId = String(freelancer._id);
      revieweeId = String(workspace.clientId || 'client-unassigned');
    } else {
      if (!req.user?.id || String(workspace.clientId) !== String(req.user.id)) {
        return sendError(res, 'You are not authorized to review this project.', 403);
      }
      reviewerId = String(req.user.id);
      revieweeId = String(workspace.freelancerId);
    }

    if (reviewerId === revieweeId) {
      return sendError(res, 'Self-reviews are not allowed.', 403);
    }

    const duplicate = await Review.findOne({
      projectId,
      reviewerId,
      reviewType: expectedReviewType,
    });
    if (duplicate) {
      return sendError(res, 'You have already submitted a review for this project.', 409);
    }

    const review = await Review.create({
      projectId: workspace.projectId,
      agreementId: agreement._id,
      workspaceId: workspace._id,
      reviewerId,
      revieweeId,
      reviewerRole: actorRole,
      reviewType: expectedReviewType,
      categoryRatings: normalized,
      overallRating,
      comment: String(comment ?? '').trim(),
      experienceFeedback: String(experienceFeedback ?? '').trim(),
    });

    const populated = await Review.findById(review._id)
      .populate('projectId', 'title category clientInformation')
      .lean();

    await createNotification({
      recipientId: revieweeId,
      recipientRole: actorRole === 'CLIENT' ? 'FREELANCER' : 'CLIENT',
      senderId: reviewerId,
      projectId: workspace.projectId,
      type: 'REVIEW_RECEIVED',
      title: 'New Review Received',
      message: `You received a ${overallRating}/5 review on "${populated.projectId?.title || 'a completed project'}".`,
      link: '/freelancer/reviews',
      dedupeKey: `review:${review._id}:RECEIVED`,
    });

    return sendSuccess(
      res,
      { review: serializeReview(populated) },
      'Review submitted successfully.',
      201
    );
  } catch (err) {
    if (err.code === 11000) {
      return sendError(res, 'You have already submitted a review for this project.', 409);
    }
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid review data.', 400, details);
    }
    console.error('[reviews] submitReview error:', err.message);
    return sendError(res, 'Failed to submit review.', 500);
  }
}

/**
 * GET /api/reviews/freelancer-overview
 * Returns eligible completed projects, submitted reviews, and received review summary.
 */
export async function getFreelancerReviewOverview(req, res) {
  try {
    const freelancer = await resolveCurrentFreelancer(req);
    if (!freelancer) {
      return sendSuccess(
        res,
        {
          hasProfile: false,
          eligibleProjects: [],
          submittedReviews: [],
          receivedSummary: computeSummary([], CLIENT_TO_FREELANCER_CATEGORIES),
        },
        'No freelancer profile found'
      );
    }

    const [completedWorkspaces, submittedReviews, receivedReviews] = await Promise.all([
      ProjectWorkspace.find({ freelancerId: freelancer._id, status: 'COMPLETED' })
        .populate('projectId', 'title category clientInformation')
        .populate('agreementId', 'status finalBudget finalDeadline')
        .sort({ updatedAt: -1 })
        .lean(),
      Review.find({
        reviewerId: String(freelancer._id),
        reviewType: 'FREELANCER_TO_CLIENT',
      })
        .populate('projectId', 'title category clientInformation')
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({
        revieweeId: String(freelancer._id),
        reviewType: 'CLIENT_TO_FREELANCER',
      })
        .populate('projectId', 'title category clientInformation')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const reviewedProjectIds = new Set(
      submittedReviews.map((r) => String(r.projectId?._id || r.projectId))
    );

    const eligibleProjects = completedWorkspaces
      .filter((ws) => ws.agreementId?.status === 'AGREED')
      .map((ws) => {
        const projId = String(ws.projectId?._id || ws.projectId);
        return {
          workspaceId: ws._id,
          projectId: projId,
          title: ws.projectId?.title || 'Project',
          category: ws.projectId?.category || '',
          clientName:
            ws.projectId?.clientInformation?.company ||
            ws.projectId?.clientInformation?.name ||
            'Client',
          alreadyReviewed: reviewedProjectIds.has(projId),
        };
      });

    return sendSuccess(
      res,
      {
        hasProfile: true,
        freelancerId: freelancer._id,
        eligibleProjects,
        submittedReviews: submittedReviews.map(serializeReview),
        receivedSummary: computeSummary(receivedReviews, CLIENT_TO_FREELANCER_CATEGORIES),
      },
      'Freelancer review overview retrieved'
    );
  } catch (err) {
    console.error('[reviews] getFreelancerReviewOverview error:', err.message);
    return sendError(res, 'Failed to load review overview.', 500);
  }
}

/**
 * GET /api/reviews/eligibility/:projectId
 */
export async function checkReviewEligibility(req, res) {
  try {
    const { projectId } = req.params;
    if (!mongoose.isValidObjectId(projectId)) {
      return sendError(res, 'Invalid project ID.', 400);
    }

    const actorRole = getActorRole(req);
    const reviewType =
      actorRole === 'CLIENT' ? 'CLIENT_TO_FREELANCER' : 'FREELANCER_TO_CLIENT';

    const workspace = await ProjectWorkspace.findOne({ projectId })
      .sort({ createdAt: -1 })
      .lean();
    if (!workspace) {
      return sendSuccess(res, { eligible: false, reason: 'No project workspace found.' });
    }

    if (workspace.status !== 'COMPLETED') {
      return sendSuccess(res, {
        eligible: false,
        reason: `Project is not completed yet (status: ${workspace.status}).`,
      });
    }

    const agreement = await Agreement.findById(workspace.agreementId).lean();
    if (!agreement || agreement.status !== 'AGREED') {
      return sendSuccess(res, {
        eligible: false,
        reason: 'Project does not have an approved agreement.',
      });
    }

    let reviewerId = null;
    if (actorRole === 'FREELANCER') {
      const freelancer = await resolveCurrentFreelancer(req);
      if (!freelancer || String(workspace.freelancerId) !== String(freelancer._id)) {
        return sendSuccess(res, { eligible: false, reason: 'You are not a participant in this project.' });
      }
      reviewerId = String(freelancer._id);
    } else {
      if (!req.user?.id || String(workspace.clientId) !== String(req.user.id)) {
        return sendSuccess(res, { eligible: false, reason: 'You are not authorized for this project.' });
      }
      reviewerId = String(req.user.id);
    }

    const existing = await Review.findOne({ projectId, reviewerId, reviewType }).lean();
    if (existing) {
      return sendSuccess(res, {
        eligible: false,
        alreadyReviewed: true,
        reason: 'You have already submitted a review for this project.',
      });
    }

    return sendSuccess(res, { eligible: true, reviewType, alreadyReviewed: false });
  } catch (err) {
    console.error('[reviews] checkReviewEligibility error:', err.message);
    return sendError(res, 'Failed to check review eligibility.', 500);
  }
}

/**
 * GET /api/reviews/summary/freelancer/:freelancerId
 * Supports 'current' in single-profile development mode.
 */
export async function getFreelancerRatingSummary(req, res) {
  try {
    let targetId = req.params.freelancerId;
    if (targetId === 'current') {
      const freelancer = await resolveCurrentFreelancer(req);
      if (!freelancer) {
        return sendSuccess(
          res,
          computeSummary([], CLIENT_TO_FREELANCER_CATEGORIES),
          'No freelancer profile found'
        );
      }
      targetId = String(freelancer._id);
    } else if (!mongoose.isValidObjectId(targetId)) {
      return sendError(res, 'Invalid freelancer ID.', 400);
    }

    const reviews = await Review.find({
      revieweeId: targetId,
      reviewType: 'CLIENT_TO_FREELANCER',
    })
      .populate('projectId', 'title category')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(
      res,
      computeSummary(reviews, CLIENT_TO_FREELANCER_CATEGORIES),
      'Freelancer rating summary retrieved'
    );
  } catch (err) {
    console.error('[reviews] getFreelancerRatingSummary error:', err.message);
    return sendError(res, 'Failed to retrieve rating summary.', 500);
  }
}

/**
 * GET /api/reviews/freelancer/:freelancerId
 */
export async function getReviewsForFreelancer(req, res) {
  try {
    let targetId = req.params.freelancerId;
    if (targetId === 'current') {
      const freelancer = await resolveCurrentFreelancer(req);
      if (!freelancer) {
        return sendSuccess(res, { reviews: [] }, 'No freelancer profile found');
      }
      targetId = String(freelancer._id);
    } else if (!mongoose.isValidObjectId(targetId)) {
      return sendError(res, 'Invalid freelancer ID.', 400);
    }

    const reviews = await Review.find({
      revieweeId: targetId,
      reviewType: 'CLIENT_TO_FREELANCER',
    })
      .populate('projectId', 'title category')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { reviews: reviews.map(serializeReview) }, 'Reviews retrieved');
  } catch (err) {
    console.error('[reviews] getReviewsForFreelancer error:', err.message);
    return sendError(res, 'Failed to retrieve freelancer reviews.', 500);
  }
}

/**
 * GET /api/reviews/client/:clientId
 */
export async function getReviewsForClient(req, res) {
  try {
    const clientId = String(req.params.clientId || '').trim();
    if (!clientId) {
      return sendError(res, 'Client ID is required.', 400);
    }

    const reviews = await Review.find({
      revieweeId: clientId,
      reviewType: 'FREELANCER_TO_CLIENT',
    })
      .populate('projectId', 'title category')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(
      res,
      {
        reviews: reviews.map(serializeReview),
        summary: computeSummary(reviews, FREELANCER_TO_CLIENT_CATEGORIES),
      },
      'Client reviews retrieved'
    );
  } catch (err) {
    console.error('[reviews] getReviewsForClient error:', err.message);
    return sendError(res, 'Failed to retrieve client reviews.', 500);
  }
}

/**
 * GET /api/reviews/project/:projectId
 */
export async function getReviewsByProject(req, res) {
  try {
    const { projectId } = req.params;
    if (!mongoose.isValidObjectId(projectId)) {
      return sendError(res, 'Invalid project ID.', 400);
    }

    const workspace = await ProjectWorkspace.findOne({ projectId }).lean();
    if (!workspace) {
      return sendError(res, 'Project workspace not found.', 404);
    }

    const actorRole = getActorRole(req);
    if (actorRole === 'FREELANCER') {
      const freelancer = await resolveCurrentFreelancer(req);
      if (!freelancer || String(workspace.freelancerId) !== String(freelancer._id)) {
        return sendError(res, 'You are not authorized to view reviews for this project.', 403);
      }
    } else if (!req.user?.id || String(workspace.clientId) !== String(req.user.id)) {
      return sendError(res, 'You are not authorized to view reviews for this project.', 403);
    }

    const reviews = await Review.find({ projectId }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { reviews: reviews.map(serializeReview) }, 'Project reviews retrieved');
  } catch (err) {
    console.error('[reviews] getReviewsByProject error:', err.message);
    return sendError(res, 'Failed to retrieve project reviews.', 500);
  }
}
