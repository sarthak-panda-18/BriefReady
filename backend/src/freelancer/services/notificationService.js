import Notification from '../models/Notification.js';

/**
 * Creates a deduplicated database-backed notification.
 * Failures are logged silently so a notification hiccup never breaks the primary action.
 */
export async function createNotification({
  recipientId,
  recipientRole = 'FREELANCER',
  senderId = null,
  projectId = null,
  type,
  title,
  message,
  link = '/',
  dedupeKey = null,
}) {
  if (!recipientId || !type || !title || !message) return null;

  try {
    if (dedupeKey) {
      const existing = await Notification.findOne({ dedupeKey }).lean();
      if (existing) return existing;
    }

    return await Notification.create({
      recipientId: String(recipientId),
      recipientRole,
      senderId: senderId ? String(senderId) : null,
      projectId,
      type,
      title,
      message,
      link,
      isRead: false,
      dedupeKey,
    });
  } catch (err) {
    if (err.code === 11000) return null;
    console.warn('[notifications] Failed to create notification:', err.message);
    return null;
  }
}
