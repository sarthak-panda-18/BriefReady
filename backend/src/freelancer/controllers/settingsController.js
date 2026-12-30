import Freelancer, {
  AVAILABILITY_STATUSES,
  WORK_PREFERENCES,
} from '../models/Freelancer.js';
import { getDbStatus } from '../config/db.js';
import { getGeminiStatus } from '../services/geminiService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';
const ALLOWED_CURRENCIES = new Set(['USD', 'INR', 'EUR', 'GBP']);
const ALLOWED_POLLING = new Set([0, 15, 30, 60]);

function getProfileFilter(req) {
  if (req.user?.id) return { userId: req.user.id };
  return { devProfileKey: DEV_PROFILE_KEY };
}

function defaultPreferences() {
  return {
    notifications: {
      proposalUpdates: true,
      negotiationMessages: true,
      deadlineReminders: true,
      workSubmissionUpdates: true,
      reviewAlerts: true,
      emailDigest: false,
    },
    display: {
      compactMode: false,
      timezone: 'Asia/Kolkata',
      currency: 'USD',
      notificationPollingSeconds: 30,
    },
  };
}

/**
 * GET /api/freelancer/settings
 */
export async function getSettings(req, res) {
  try {
    const freelancer = await Freelancer.findOne(getProfileFilter(req))
      .select('personalInfo.fullName personalInfo.email availability preferences')
      .lean();

    const defaults = defaultPreferences();
    const prefs = freelancer?.preferences || {};

    return sendSuccess(
      res,
      {
        hasProfile: Boolean(freelancer),
        account: {
          name: freelancer?.personalInfo?.fullName || null,
          email: freelancer?.personalInfo?.email || null,
          authMode: req.user?.id ? 'shared-auth' : 'single-profile-dev',
        },
        availability: {
          status: freelancer?.availability?.status || 'Available',
          workPreference: freelancer?.availability?.workPreference || 'Remote',
          preferredWorkingHours: freelancer?.availability?.preferredWorkingHours || '',
          hourlyRate: freelancer?.availability?.hourlyRate ?? '',
        },
        preferences: {
          notifications: {
            ...defaults.notifications,
            ...(prefs.notifications || {}),
          },
          display: {
            ...defaults.display,
            ...(prefs.display || {}),
          },
        },
        integrations: {
          database: getDbStatus(),
          ai: getGeminiStatus(),
          emailDelivery: false,
        },
      },
      'Settings retrieved successfully'
    );
  } catch (err) {
    console.error('[settings] getSettings error:', err.message);
    return sendError(res, 'Failed to load settings', 500);
  }
}

/**
 * PUT /api/freelancer/settings
 */
export async function updateSettings(req, res) {
  try {
    const freelancer = await Freelancer.findOne(getProfileFilter(req));
    if (!freelancer) {
      return sendError(
        res,
        'Please create your freelancer profile first before saving settings.',
        400
      );
    }

    const { notifications, display, availability } = req.body || {};

    if (notifications && typeof notifications === 'object') {
      const keys = [
        'proposalUpdates',
        'negotiationMessages',
        'deadlineReminders',
        'workSubmissionUpdates',
        'reviewAlerts',
        'emailDigest',
      ];
      for (const k of keys) {
        if (notifications[k] !== undefined) {
          freelancer.preferences.notifications[k] = Boolean(notifications[k]);
        }
      }
    }

    if (display && typeof display === 'object') {
      if (display.compactMode !== undefined) {
        freelancer.preferences.display.compactMode = Boolean(display.compactMode);
      }
      if (display.timezone !== undefined) {
        freelancer.preferences.display.timezone = String(display.timezone).trim() || 'Asia/Kolkata';
      }
      if (display.currency !== undefined) {
        if (!ALLOWED_CURRENCIES.has(display.currency)) {
          return sendError(res, `Unsupported currency "${display.currency}".`, 400);
        }
        freelancer.preferences.display.currency = display.currency;
      }
      if (display.notificationPollingSeconds !== undefined) {
        const secs = Number(display.notificationPollingSeconds);
        if (!ALLOWED_POLLING.has(secs)) {
          return sendError(res, 'Notification polling interval must be 0, 15, 30, or 60 seconds.', 400);
        }
        freelancer.preferences.display.notificationPollingSeconds = secs;
      }
    }

    if (availability && typeof availability === 'object') {
      if (availability.status !== undefined) {
        if (!AVAILABILITY_STATUSES.includes(availability.status)) {
          return sendError(res, 'Invalid availability status.', 400);
        }
        freelancer.availability.status = availability.status;
      }
      if (availability.workPreference !== undefined) {
        if (!WORK_PREFERENCES.includes(availability.workPreference)) {
          return sendError(res, 'Invalid work preference.', 400);
        }
        freelancer.availability.workPreference = availability.workPreference;
      }
      if (availability.preferredWorkingHours !== undefined) {
        freelancer.availability.preferredWorkingHours = String(
          availability.preferredWorkingHours
        ).trim();
      }
      if (availability.hourlyRate !== undefined) {
        const rate =
          availability.hourlyRate === '' || availability.hourlyRate === null
            ? null
            : Number(availability.hourlyRate);
        if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 10000)) {
          return sendError(res, 'Hourly rate must be between 0 and 10,000.', 400);
        }
        freelancer.availability.hourlyRate = rate;
      }
    }

    await freelancer.save();

    return sendSuccess(
      res,
      {
        availability: freelancer.availability,
        preferences: freelancer.preferences,
      },
      'Settings saved successfully'
    );
  } catch (err) {
    console.error('[settings] updateSettings error:', err.message);
    return sendError(res, 'Failed to save settings', 500);
  }
}
