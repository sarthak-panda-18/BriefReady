import { rootApiRequest } from './apiClient.js';

export function fetchAiStatus({ token, signal } = {}) {
  return rootApiRequest('/ai/status', { method: 'GET', token, signal });
}

export function analyzeProjectBrief(projectId, { token } = {}) {
  return rootApiRequest('/ai/analyze-brief', {
    method: 'POST',
    body: JSON.stringify({ projectId }),
    token,
  });
}

export function fetchClarifications(projectId, { token } = {}) {
  return rootApiRequest('/ai/clarifications', {
    method: 'POST',
    body: JSON.stringify({ projectId }),
    token,
  });
}

export function estimateProjectEffort(payload, { token } = {}) {
  return rootApiRequest('/ai/estimate-effort', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function generateAiTasks(workspaceId, { token } = {}) {
  return rootApiRequest('/ai/generate-tasks', {
    method: 'POST',
    body: JSON.stringify({ workspaceId }),
    token,
  });
}

export function assistProposalWithAi(payload, { token } = {}) {
  return rootApiRequest('/ai/proposal-assist', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function analyzeDeadlineRisk(workspaceId, { token } = {}) {
  return rootApiRequest('/ai/deadline-risk', {
    method: 'POST',
    body: JSON.stringify({ workspaceId }),
    token,
  });
}

export function checkScopeChange(workspaceId, clientRequest, { token } = {}) {
  return rootApiRequest('/ai/scope-check', {
    method: 'POST',
    body: JSON.stringify({ workspaceId, clientRequest }),
    token,
  });
}

export function generateProgressReport(workspaceId, { token } = {}) {
  return rootApiRequest('/ai/progress-report', {
    method: 'POST',
    body: JSON.stringify({ workspaceId }),
    token,
  });
}

export function sendAiChat(payload, { token } = {}) {
  return rootApiRequest('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}
