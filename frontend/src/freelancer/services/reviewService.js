import { rootApiRequest } from './apiClient.js';

export function submitReview(payload, { token } = {}) {
  return rootApiRequest('/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
    token,
  });
}

export function fetchFreelancerReviewOverview({ token, signal } = {}) {
  return rootApiRequest('/reviews/freelancer-overview', {
    method: 'GET',
    token,
    signal,
  });
}

export function fetchFreelancerRatingSummary(
  freelancerId = 'current',
  { token, signal } = {}
) {
  return rootApiRequest(`/reviews/summary/freelancer/${freelancerId}`, {
    method: 'GET',
    token,
    signal,
  });
}

export function checkReviewEligibility(projectId, { token, signal } = {}) {
  return rootApiRequest(`/reviews/eligibility/${projectId}`, {
    method: 'GET',
    token,
    signal,
  });
}
