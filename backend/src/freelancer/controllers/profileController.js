import fs from 'node:fs';
import path from 'node:path';
import Freelancer from '../models/Freelancer.js';
import { calculateProfileCompletion } from '../utils/profileCompletion.js';
import { resolveSafeFilePath } from '../services/storageService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';
import {
  removeFreelancerFromDirectory,
  syncFreelancerDirectory,
} from '../../services/syncFreelancerDirectory.js';

/**
 * Single-profile development mode key.
 *
 * NOTE: Authentication is NOT implemented in this standalone phase.
 * When integrated into the main BriefReady backend, replace `getProfileFilter(req)`
 * to query exclusively by `{ userId: req.user.id }`.
 */
const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

function getProfileFilter(req) {
  if (req.user?.id) {
    return { userId: req.user.id };
  }
  return { devProfileKey: DEV_PROFILE_KEY };
}

function normalizeStringList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const trimmed = String(item ?? '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Sanitizes incoming portfolio items so freelancers CANNOT mark
 * their own projects as "BriefReady Verified".
 * Existing verified records from the DB are preserved untouched.
 */
function sanitizePortfolioForWrite(incomingPortfolio = [], existingPortfolio = []) {
  const existingVerifiedMap = new Map();
  for (const item of existingPortfolio) {
    if (item.verificationStatus === 'BriefReady Verified' && item._id) {
      existingVerifiedMap.set(String(item._id), item.toObject ? item.toObject() : item);
    }
  }

  const sanitizedExternal = [];
  if (Array.isArray(incomingPortfolio)) {
    for (const item of incomingPortfolio) {
      // Skip items attempting to modify/spoof a BriefReady Verified entry
      if (item?._id && existingVerifiedMap.has(String(item._id))) {
        continue;
      }

      const yearValue =
        item?.completionYear === '' || item?.completionYear === null || item?.completionYear === undefined
          ? undefined
          : Number(item.completionYear);

      sanitizedExternal.push({
        ...(item?._id && /^[a-f\d]{24}$/i.test(String(item._id)) ? { _id: item._id } : {}),
        title: String(item?.title ?? '').trim(),
        description: String(item?.description ?? '').trim(),
        technologies: normalizeStringList(item?.technologies),
        projectUrl: String(item?.projectUrl ?? '').trim(),
        githubUrl: String(item?.githubUrl ?? '').trim(),
        imageUrl: String(item?.imageUrl ?? '').trim(),
        completionYear: Number.isFinite(yearValue) ? yearValue : undefined,
        // Always enforce External Portfolio on user-submitted entries
        verificationStatus: 'External Portfolio',
      });
    }
  }

  // Always retain platform-verified entries unchanged
  return [...existingVerifiedMap.values(), ...sanitizedExternal];
}

function buildProfilePayload(body = {}, existingPortfolio = []) {
  const yearsRaw = body.professionalDetails?.yearsOfExperience;
  const yearsOfExperience =
    yearsRaw === '' || yearsRaw === null || yearsRaw === undefined ? 0 : Number(yearsRaw);

  const rateRaw = body.availability?.hourlyRate;
  const hourlyRate =
    rateRaw === '' || rateRaw === null || rateRaw === undefined ? null : Number(rateRaw);

  return {
    personalInfo: {
      fullName: String(body.personalInfo?.fullName ?? '').trim(),
      email: String(body.personalInfo?.email ?? '').trim(),
      phone: String(body.personalInfo?.phone ?? '').trim(),
      location: String(body.personalInfo?.location ?? '').trim(),
      profilePicture: String(body.personalInfo?.profilePicture ?? '').trim(),
    },
    professionalDetails: {
      headline: String(body.professionalDetails?.headline ?? '').trim(),
      about: String(body.professionalDetails?.about ?? '').trim(),
      experienceLevel: body.professionalDetails?.experienceLevel || 'Intermediate',
      yearsOfExperience: Number.isFinite(yearsOfExperience) ? yearsOfExperience : yearsRaw,
    },
    skills: normalizeStringList(body.skills),
    interests: normalizeStringList(body.interests),
    portfolio: sanitizePortfolioForWrite(body.portfolio, existingPortfolio),
    availability: {
      status: body.availability?.status || 'Available',
      preferredWorkingHours: String(body.availability?.preferredWorkingHours ?? '').trim(),
      workPreference: body.availability?.workPreference || 'Remote',
      hourlyRate: hourlyRate === null || Number.isFinite(hourlyRate) ? hourlyRate : rateRaw,
    },
  };
}

function formatValidationError(err) {
  const details = Object.values(err.errors || {}).map((e) => e.message);
  return {
    message: details[0] || 'Validation failed',
    details,
  };
}

function serializeProfile(doc) {
  const obj = doc.toObject();
  return {
    ...obj,
    completion: calculateProfileCompletion(obj),
  };
}

export async function getProfile(req, res) {
  try {
    const profile = await Freelancer.findOne(getProfileFilter(req));

    if (!profile) {
      return sendSuccess(
        res,
        {
          profile: null,
          completion: calculateProfileCompletion(null),
          mode: req.user?.id ? 'authenticated' : 'single-profile-dev',
        },
        'No freelancer profile found yet'
      );
    }

    return sendSuccess(
      res,
      {
        profile: serializeProfile(profile),
        completion: calculateProfileCompletion(profile),
        mode: req.user?.id ? 'authenticated' : 'single-profile-dev',
      },
      'Freelancer profile retrieved'
    );
  } catch (err) {
    console.error('[profile] getProfile error:', err.message);
    return sendError(res, 'Failed to retrieve freelancer profile', 500);
  }
}

export async function createProfile(req, res) {
  try {
    const filter = getProfileFilter(req);
    const existing = await Freelancer.findOne(filter);

    if (existing) {
      return sendError(
        res,
        'A freelancer profile already exists. Use PUT /api/freelancer/profile to update it.',
        409
      );
    }

    const payload = buildProfilePayload(req.body, []);
    const doc = await Freelancer.create({
      ...payload,
      ...(req.user?.id ? { userId: req.user.id } : { devProfileKey: DEV_PROFILE_KEY }),
    });

    await syncFreelancerDirectory(doc);

    return sendSuccess(
      res,
      {
        profile: serializeProfile(doc),
        completion: calculateProfileCompletion(doc),
        mode: req.user?.id ? 'authenticated' : 'single-profile-dev',
      },
      'Freelancer profile created successfully',
      201
    );
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const { message, details } = formatValidationError(err);
      return sendError(res, message, 400, details);
    }
    if (err.code === 11000) {
      return sendError(res, 'A freelancer profile already exists.', 409);
    }
    console.error('[profile] createProfile error:', err.message);
    return sendError(res, 'Failed to create freelancer profile', 500);
  }
}

export async function updateProfile(req, res) {
  try {
    const filter = getProfileFilter(req);
    const existing = await Freelancer.findOne(filter);

    if (!existing) {
      return sendError(
        res,
        'Freelancer profile not found. Create one first with POST /api/freelancer/profile.',
        404
      );
    }

    const payload = buildProfilePayload(req.body, existing.portfolio);

    existing.set(payload);
    await existing.save();

    await syncFreelancerDirectory(existing);

    return sendSuccess(
      res,
      {
        profile: serializeProfile(existing),
        completion: calculateProfileCompletion(existing),
        mode: req.user?.id ? 'authenticated' : 'single-profile-dev',
      },
      'Freelancer profile updated successfully'
    );
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const { message, details } = formatValidationError(err);
      return sendError(res, message, 400, details);
    }
    console.error('[profile] updateProfile error:', err.message);
    return sendError(res, 'Failed to update freelancer profile', 500);
  }
}

export async function deleteProfile(req, res) {
  try {
    const deleted = await Freelancer.findOneAndDelete(getProfileFilter(req));

    if (!deleted) {
      return sendError(res, 'Freelancer profile not found', 404);
    }

    await removeFreelancerFromDirectory(deleted.userId);

    return sendSuccess(
      res,
      { deletedId: deleted._id },
      'Freelancer profile deleted successfully'
    );
  } catch (err) {
    console.error('[profile] deleteProfile error:', err.message);
    return sendError(res, 'Failed to delete freelancer profile', 500);
  }
}

/**
 * POST /api/freelancer/profile/avatar
 * Uploads a profile photo (PNG/JPG/WEBP/GIF, max 5 MB) and updates personalInfo.profilePicture.
 */
export async function uploadProfileAvatar(req, res) {
  try {
    if (!req.file) {
      return sendError(res, 'Please select an image file to upload.', 400);
    }

    const filter = getProfileFilter(req);
    const freelancer = await Freelancer.findOne(filter);
    const avatarUrl = `/api/freelancer/profile/avatar/${req.file.filename}`;

    if (!freelancer) {
      // Allow uploading even before profile save by returning the URL for form state
      return sendSuccess(res, { profilePicture: avatarUrl }, 'Photo uploaded successfully', 201);
    }

    const previousPic = freelancer.personalInfo?.profilePicture || '';
    freelancer.personalInfo.profilePicture = avatarUrl;
    await freelancer.save();

    // Clean up old local avatar file if it was previously uploaded here
    if (previousPic.startsWith('/api/freelancer/profile/avatar/')) {
      const oldName = path.basename(previousPic);
      const oldPath = resolveSafeFilePath(oldName);
      if (oldPath && oldPath !== req.file.path && fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    return sendSuccess(
      res,
      {
        profilePicture: avatarUrl,
        profile: serializeProfile(freelancer),
      },
      'Profile photo updated successfully',
      201
    );
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('[profile] uploadProfileAvatar error:', err.message);
    return sendError(res, 'Failed to upload profile photo', 500);
  }
}

/**
 * GET /api/freelancer/profile/avatar/:filename
 * Safely serves uploaded profile avatar images.
 */
export function getProfileAvatar(req, res) {
  const safePath = resolveSafeFilePath(req.params.filename);
  if (!safePath || !fs.existsSync(safePath)) {
    return sendError(res, 'Avatar image not found', 404);
  }
  return res.sendFile(safePath);
}
