import { API_BASE_URL, apiRequest } from './apiClient.js';

/**
 * Dedicated API service for Freelancer Profile Management.
 * Keeps all HTTP requests decoupled from UI components.
 */
export function fetchFreelancerProfile({ token, signal } = {}) {
  return apiRequest('/profile', { method: 'GET', token, signal });
}

export function createFreelancerProfile(payload, { token } = {}) {
  return apiRequest('/profile', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function updateFreelancerProfile(payload, { token } = {}) {
  return apiRequest('/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
    token,
  });
}

export function deleteFreelancerProfile({ token } = {}) {
  return apiRequest('/profile', {
    method: 'DELETE',
    token,
  });
}

export async function uploadProfileAvatar(file, { token } = {}) {
  const formData = new FormData();
  formData.append('avatar', file);

  const response = await fetch(`${API_BASE_URL}/profile/avatar`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || `Photo upload failed (${response.status})`);
  }
  return data;
}
