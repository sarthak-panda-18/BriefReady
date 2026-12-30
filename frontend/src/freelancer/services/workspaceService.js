import { API_ROOT_URL, rootApiRequest } from './apiClient.js';

export function createWorkspace(agreementId, { token } = {}) {
  return rootApiRequest('/workspaces', {
    method: 'POST',
    body: JSON.stringify({ agreementId }),
    token,
  });
}

export function fetchFreelancerWorkspaces(
  freelancerId = 'current',
  { token, signal } = {}
) {
  return rootApiRequest(`/workspaces/freelancer/${freelancerId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchWorkspaceById(workspaceId, { token, signal } = {}) {
  return rootApiRequest(`/workspaces/${workspaceId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function createMilestone(payload, { token } = {}) {
  return rootApiRequest('/milestones', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function updateMilestoneStatus(milestoneId, status, { token } = {}) {
  return rootApiRequest(`/milestones/${milestoneId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    token,
  });
}

export async function uploadFile(endpoint, file, { token } = {}) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_ROOT_URL}${endpoint}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || `Upload failed with status ${response.status}`);
  }
  return data;
}

export function uploadWorkspaceFile(workspaceId, file, options) {
  return uploadFile(`/workspaces/${workspaceId}/files`, file, options);
}

export function uploadTaskFile(taskId, file, options) {
  return uploadFile(`/tasks/${taskId}/files`, file, options);
}

export function getFileDownloadUrl(fileId) {
  return `${API_ROOT_URL}/files/${fileId}`;
}
