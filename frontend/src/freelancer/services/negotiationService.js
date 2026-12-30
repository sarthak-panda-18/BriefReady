import { rootApiRequest } from './apiClient.js';

export function createNegotiation(proposalId, { token } = {}) {
  return rootApiRequest('/negotiations', {
    method: 'POST',
    body: JSON.stringify({ proposalId }),
    token,
  });
}

export function fetchFreelancerNegotiations(
  freelancerId = 'current',
  { token, signal } = {}
) {
  return rootApiRequest(`/negotiations/freelancer/${freelancerId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchNegotiationById(negotiationId, { token, signal } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchNegotiationMessages(negotiationId, { token, signal } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}/messages`, {
    method: 'GET',
    token,
    signal,
  });
}

export function sendNegotiationMessage(negotiationId, message, { token } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message }),
    token,
  });
}

export function submitNegotiationOffer(negotiationId, payload, { token } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}/offers`, {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function respondToNegotiationOffer(negotiationId, offerId, action, { token } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}/offers/${offerId}/respond`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
    token,
  });
}
