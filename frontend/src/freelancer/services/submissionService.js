import { rootApiRequest } from './apiClient.js';

export function createSubmission(payload, { token } = {}) {
  return rootApiRequest('/submissions', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchSubmissionsByWorkspace(workspaceId, { token, signal } = {}) {
  return rootApiRequest(`/submissions/workspace/${workspaceId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function resubmitWork(submissionId, payload, { token } = {}) {
  return rootApiRequest(`/submissions/${submissionId}/resubmit`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
}
