import { rootApiRequest } from './apiClient.js';

export function submitProposal(payload, { token } = {}) {
  return rootApiRequest('/proposals', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchFreelancerProposals(
  freelancerId = 'current',
  { token, signal } = {}
) {
  return rootApiRequest(`/proposals/freelancer/${freelancerId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchProposalById(proposalId, { token, signal } = {}) {
  return rootApiRequest(`/proposals/${proposalId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function withdrawProposal(proposalId, { token } = {}) {
  return rootApiRequest(`/proposals/${proposalId}/withdraw`, {
    method: 'PATCH',
    token,
  });
}
