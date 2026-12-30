import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import Freelancer from '../models/Freelancer.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

/**
 * Resolves the authenticated recipient identity strictly on the backend.
 * In single-profile development mode, maps to the active freelancer profile ID.
 */
async function resolveRecipientId(req) {
  if (req.user?.id) {
    return String(req.user.id);
  }
  const freelancer = await Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY })
    .select('_id')
    .lean();
  return freelancer ? String(freelancer._id) : null;
}

/**
 * GET /api/notifications
 * Query params: page, limit, unreadOnly
 */
export async function listNotifications(req, res) {
  try {
    const recipientId = await resolveRecipientId(req);
    if (!recipientId) {
      return sendSuccess(
        res,
        { notifications: [], unreadCount: 0, pagination: { page: 1, limit: 20, total: 0 } },
        'No notifications found'
      );
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { recipientId };
    if (req.query.unreadOnly === 'true') {
      filter.isRead = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipientId, isRead: false }),
    ]);

    return sendSuccess(
      res,
      {
        notifications,
        unreadCount,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      'Notifications retrieved'
    );
  } catch (err) {
    console.error('[notifications] listNotifications error:', err.message);
    return sendError(res, 'Failed to retrieve notifications', 500);
  }
}

/**
 * GET /api/notifications/unread-count
 */
export async function getUnreadCount(req, res) {
  try {
    const recipientId = await resolveRecipientId(req);
    if (!recipientId) {
      return sendSuccess(res, { unreadCount: 0 }, 'Unread count retrieved');
    }

    const unreadCount = await Notification.countDocuments({
      recipientId,
      isRead: false,
    });

    return sendSuccess(res, { unreadCount }, 'Unread count retrieved');
  } catch (err) {
    console.error('[notifications] getUnreadCount error:', err.message);
    return sendError(res, 'Failed to retrieve unread count', 500);
  }
}

/**
 * PATCH /api/notifications/:id/read
 * Ensures users can only mark their OWN notifications as read.
 */
export async function markNotificationRead(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid notification ID', 400);
    }

    const recipientId = await resolveRecipientId(req);
    if (!recipientId) {
      return sendError(res, 'Unauthorized', 403);
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId },
      { $set: { isRead: true } },
      { new: true }
    ).lean();

    if (!notification) {
      return sendError(res, 'Notification not found', 404);
    }

    return sendSuccess(res, { notification }, 'Notification marked as read');
  } catch (err) {
    console.error('[notifications] markNotificationRead error:', err.message);
    return sendError(res, 'Failed to mark notification as read', 500);
  }
}

/**
 * PATCH /api/notifications/read-all
 */
export async function markAllNotificationsRead(req, res) {
  try {
    const recipientId = await resolveRecipientId(req);
    if (!recipientId) {
      return sendSuccess(res, { modifiedCount: 0 }, 'No notifications to update');
    }

    const result = await Notification.updateMany(
      { recipientId, isRead: false },
      { $set: { isRead: true } }
    );

    return sendSuccess(
      res,
      { modifiedCount: result.modifiedCount },
      'All notifications marked as read'
    );
  } catch (err) {
    console.error('[notifications] markAllNotificationsRead error:', err.message);
    return sendError(res, 'Failed to mark all notifications as read', 500);
  }
}
