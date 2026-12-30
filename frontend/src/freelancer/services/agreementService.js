import { rootApiRequest } from './apiClient.js';

export function createOrReviseAgreement(negotiationId, payload, { token } = {}) {
  return rootApiRequest(`/negotiations/${negotiationId}/agreements`, {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchAgreementById(agreementId, { token, signal } = {}) {
  return rootApiRequest(`/agreements/${agreementId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function approveAgreement(agreementId, { token } = {}) {
  return rootApiRequest(`/agreements/${agreementId}/approve`, {
    method: 'PATCH',
    token,
  });
}
