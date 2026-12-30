/**
 * Explicit negotiation lifecycle transition map.
 * Rejects invalid transitions so records stay consistent across both dashboards.
 */
const ALLOWED_TRANSITIONS = {
  NOT_STARTED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['AWAITING_FREELANCER', 'AWAITING_CLIENT', 'AGREEMENT_PENDING', 'CLOSED', 'CANCELLED'],
  AWAITING_FREELANCER: ['ACTIVE', 'AWAITING_CLIENT', 'AGREEMENT_PENDING', 'CLOSED', 'CANCELLED'],
  AWAITING_CLIENT: ['ACTIVE', 'AWAITING_FREELANCER', 'AGREEMENT_PENDING', 'CLOSED', 'CANCELLED'],
  AGREEMENT_PENDING: ['AGREED', 'ACTIVE', 'AWAITING_FREELANCER', 'AWAITING_CLIENT', 'CANCELLED'],
  AGREED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransitionNegotiation(fromStatus, toStatus) {
  if (fromStatus === toStatus) return true;
  return (ALLOWED_TRANSITIONS[fromStatus] || []).includes(toStatus);
}

export function isNegotiationTerminal(status) {
  return status === 'AGREED' || status === 'CLOSED' || status === 'CANCELLED';
}

export function isAgreementLocked(negotiation) {
  return negotiation?.status === 'AGREED' || negotiation?.status === 'CLOSED';
}
