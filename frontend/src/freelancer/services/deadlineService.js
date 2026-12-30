import { rootApiRequest } from './apiClient.js';

export function submitDeadlineExtension(payload, { token } = {}) {
  return rootApiRequest('/deadline-extensions', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchFreelancerDeadlineData({ token, signal } = {}) {
  return rootApiRequest('/deadline-extensions/freelancer', {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchProjectDeadline(projectId, { token, signal } = {}) {
  return rootApiRequest(`/projects/${projectId}/deadline`, {
    method: 'GET',
    token,
    signal,
  });
}

export function withdrawDeadlineExtension(id, { token } = {}) {
  return rootApiRequest(`/deadline-extensions/${id}/withdraw`, {
    method: 'PATCH',
    token,
  });
}
