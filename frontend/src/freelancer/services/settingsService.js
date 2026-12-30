import { apiRequest } from './apiClient.js';

export function fetchFreelancerSettings({ token, signal } = {}) {
  return apiRequest('/settings', { method: 'GET', token, signal });
}

export function updateFreelancerSettings(payload, { token } = {}) {
  return apiRequest('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
    token,
  });
}
