import { rootApiRequest } from './apiClient.js';

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      if (value.length > 0) searchParams.set(key, value.join(','));
    } else {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export function fetchProjects(params = {}, { token, signal } = {}) {
  return rootApiRequest(`/projects${buildQueryString(params)}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchProjectById(projectId, { freelancerId = 'current', token, signal } = {}) {
  return rootApiRequest(
    `/projects/${projectId}${buildQueryString({ freelancerId })}`,
    { method: 'GET', token, signal }
  );
}

export function fetchRecommendedProjects(
  freelancerId = 'current',
  { limit = 6, token, signal } = {}
) {
  return rootApiRequest(
    `/projects/recommended/${freelancerId}${buildQueryString({ limit })}`,
    { method: 'GET', token, signal }
  );
}
