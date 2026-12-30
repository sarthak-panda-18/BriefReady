import { rootApiRequest } from './apiClient.js';

export function createTask(payload, { token } = {}) {
  return rootApiRequest('/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchTasksByWorkspace(workspaceId, params = {}, { token, signal } = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  });
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  return rootApiRequest(`/tasks/workspace/${workspaceId}${qs}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function updateTask(taskId, payload, { token } = {}) {
  return rootApiRequest(`/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
    token,
  });
}

export function updateTaskStatus(taskId, status, { token } = {}) {
  return rootApiRequest(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    token,
  });
}

export function deleteTask(taskId, { token } = {}) {
  return rootApiRequest(`/tasks/${taskId}`, {
    method: 'DELETE',
    token,
  });
}
