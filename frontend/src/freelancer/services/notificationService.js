import { rootApiRequest } from './apiClient.js';

export function fetchNotifications({ page = 1, limit = 15, unreadOnly = false, token, signal } = {}) {
  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    ...(unreadOnly ? { unreadOnly: 'true' } : {}),
  }).toString();
  return rootApiRequest(`/notifications?${qs}`, { method: 'GET', token, signal });
}

export function fetchUnreadCount({ token, signal } = {}) {
  return rootApiRequest('/notifications/unread-count', { method: 'GET', token, signal });
}

export function markNotificationRead(id, { token } = {}) {
  return rootApiRequest(`/notifications/${id}/read`, { method: 'PATCH', token });
}

export function markAllNotificationsRead({ token } = {}) {
  return rootApiRequest('/notifications/read-all', { method: 'PATCH', token });
}
