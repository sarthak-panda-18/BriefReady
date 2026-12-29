import { useState } from 'react';
import { motion } from 'motion/react';
import { formatMoney, getCurrencySymbol } from '../../constants/catalog.js';

const TIMELINE_STEPS = [
  { key: 'assigned', label: 'Assigned', desc: 'Request delivered to freelancer' },
  { key: 'negotiating', label: 'Negotiating', desc: 'Scope & budget discussion' },
  { key: 'in_progress', label: 'In Progress', desc: 'Work actively underway' },
  { key: 'completed', label: 'Completed', desc: 'Final delivery signed off' },
];

function TrackingSection({
  requests,
  loading,
  onUpdateStatus,
  onSendMessage,
  onSimulatePriceRequest,
  onRespondPriceRequest,
  onGoToFreelancers,
}) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [adjustedBudget, setAdjustedBudget] = useState('');
  const [sending, setSending] = useState(false);
  const [responding, setResponding] = useState(false);

  const visibleRequests =
    filterStatus === 'all'
      ? requests
      : requests.filter((r) => r.status === filterStatus);

  const activeRequest =
    visibleRequests.find((r) => r.id === selectedId) || visibleRequests[0] || null;

  const pendingPriceReq =
    activeRequest?.priceChangeRequest?.status === 'pending'
      ? activeRequest.priceChangeRequest
      : null;

  async function handleMessageSubmit(event) {
    event.preventDefault();
    if (!activeRequest || !messageText.trim()) return;
    setSending(true);
    try {
      await onSendMessage(activeRequest.id, {
        text: messageText.trim(),
      });
      setMessageText('');
    } finally {
      setSending(false);
    }
  }

  async function handlePriceResponse(action) {
    if (!activeRequest || !pendingPriceReq) return;
    setResponding(true);
    try {
      const nextVal =
        adjustedBudget.trim() !== ''
          ? Number(adjustedBudget)
          : pendingPriceReq.requestedBudget;
      await onRespondPriceRequest(activeRequest.id, {
        action,
        approvedBudget: action === 'approve' ? nextVal : undefined,
      });
      setAdjustedBudget('');
    } finally {
      setResponding(false);
    }
  }

  function getStepIndex(status) {
    const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
    return idx === -1 ? 0 : idx;
  }

  const currentIdx = activeRequest ? getStepIndex(activeRequest.status) : 0;
  const progressPct =
    activeRequest && activeRequest.status !== 'cancelled'
      ? ((currentIdx + 1) / TIMELINE_STEPS.length) * 100
      : 0;

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Tracking</h2>
          <p className="muted">Stages, budgets, and negotiation.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onGoToFreelancers}
        >
          Assign freelancer
        </button>
      </div>

      <div className="filter-chips status-chips">
        {['all', 'assigned', 'negotiating', 'in_progress', 'completed', 'cancelled'].map(
          (status) => (
            <button
              key={status}
              type="button"
              className={`chip ${filterStatus === status ? 'active' : ''}`}
              onClick={() => setFilterStatus(status)}
            >
              {status === 'all' ? `All (${requests.length})` : status.replace('_', ' ')}
            </button>
          )
        )}
      </div>

      {loading ? (
        <div className="empty-state">Loading tracked requests...</div>
      ) : visibleRequests.length === 0 ? (
        <div className="empty-state">
          <h3>No tracked requests yet</h3>
          <p className="muted">
            Head to &ldquo;Find Freelancers&rdquo; and assign a project to start tracking progress and negotiation.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onGoToFreelancers}
          >
            Browse freelancers
          </button>
        </div>
      ) : (
        <div className="tracking-layout">
          <aside className="request-list">
            {visibleRequests.map((req) => (
              <button
                key={req.id}
                type="button"
                className={`request-item ${
                  activeRequest?.id === req.id ? 'active' : ''
                }`}
                onClick={() => setSelectedId(req.id)}
              >
                <div className="req-item-top">
                  <strong>{req.title}</strong>
                  <span className={`badge badge-status-${req.status}`}>
                    {req.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="muted req-sub">
                  {req.freelancer?.name || 'Freelancer'} · {formatMoney(req.budget, req.currency)}
                </p>
              </button>
            ))}
          </aside>

          {activeRequest && (
            <article className="request-detail">
              <div className="req-detail-head">
                <div>
                  <span className="field-tag">{activeRequest.field}</span>
                  <h3>{activeRequest.title}</h3>
                  <p className="muted">
                    Current budget:{' '}
                    <strong>{formatMoney(activeRequest.budget, activeRequest.currency)}</strong>{' '}
                    <span
                      className={`badge ${
                        pendingPriceReq ? 'badge-unclear' : 'badge-status-assigned'
                      }`}
                    >
                      {pendingPriceReq ? 'Price increase requested' : 'Locked'}
                    </span>
                  </p>
                </div>
                <span className={`badge badge-status-${activeRequest.status}`}>
                  {activeRequest.status.replace('_', ' ')}
                </span>
              </div>

              {/* 21st.dev-inspired thin progress bar */}
              {activeRequest.status !== 'cancelled' && (
                <div className="progress-track">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  />
                </div>
              )}

              <p className="req-desc">{activeRequest.description}</p>

              {/* 21st.dev-inspired vertical connected timeline */}
              {activeRequest.status !== 'cancelled' && (
                <div className="v-timeline">
                  {TIMELINE_STEPS.map((step, index) => {
                    const isDone = index < currentIdx || activeRequest.status === 'completed';
                    const isCurrent =
                      index === currentIdx && activeRequest.status !== 'completed';
                    return (
                      <div
                        key={step.key}
                        className={`v-step ${isDone ? 'done' : ''} ${
                          isCurrent ? 'current' : ''
                        }`}
                      >
                        <div className="v-node-col">
                        <span className="v-node">
                          {isDone ? '✓' : isCurrent ? '' : ''}
                        </span>
                          {index < TIMELINE_STEPS.length - 1 && (
                            <span className="v-line" />
                          )}
                        </div>
                        <div className="v-content">
                          <strong>{step.label}</strong>
                          <span className="muted">{step.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="status-actions">
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  Progress stages are updated by the assigned freelancer.
                </span>
                {activeRequest.status !== 'completed' && activeRequest.status !== 'cancelled' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-outline"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => onUpdateStatus(activeRequest.id, 'cancelled')}
                  >
                    Cancel request
                  </button>
                )}
              </div>

              {/* Freelancer strip */}
              {activeRequest.freelancer && (
                <div className="fl-strip">
                  <div className="avatar avatar-sm" aria-hidden="true">
                    {activeRequest.freelancer.avatarInitials}
                  </div>
                  <div className="fl-strip-meta">
                    <strong>
                      {activeRequest.freelancer.name}
                      {activeRequest.freelancer.isNewbie ? ' · Newbie' : ''}
                    </strong>
                    <span className="muted">
                      {activeRequest.freelancer.rating.toFixed(1)} rating ·{' '}
                      {activeRequest.freelancer.field}
                    </span>
                  </div>
                </div>
              )}

              <div className="thread-box">
                <div className="ws-bar">
                  <h4>Negotiation &amp; activity</h4>
                  {!pendingPriceReq && activeRequest.status !== 'completed' && activeRequest.status !== 'cancelled' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSimulatePriceRequest(activeRequest.id)}
                    >
                      + Simulate freelancer price request
                    </button>
                  )}
                </div>

                {pendingPriceReq && (
                  <div className="scope-result drift" style={{ marginBottom: '1rem' }}>
                    <div className="case-top">
                      <strong>
                        Freelancer requested {formatMoney(pendingPriceReq.requestedBudget, activeRequest.currency)}
                      </strong>
                      <span className="badge badge-unclear">Pending</span>
                    </div>
                    <p>{pendingPriceReq.reason}</p>
                    <div className="field" style={{ maxWidth: '240px', marginTop: '0.5rem' }}>
                      <label htmlFor="approve-budget-input">
                        Approved budget ({activeRequest.currency || 'USD'})
                      </label>
                      <div className="money-input-wrap">
                        <span className="money-prefix">
                          {getCurrencySymbol(activeRequest.currency)}
                        </span>
                        <input
                          id="approve-budget-input"
                          type="number"
                          min={activeRequest.budget}
                          value={
                            adjustedBudget !== ''
                              ? adjustedBudget
                              : String(pendingPriceReq.requestedBudget)
                          }
                          onChange={(e) => setAdjustedBudget(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="actions" style={{ marginTop: '0.65rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={responding}
                        onClick={() => handlePriceResponse('approve')}
                      >
                        Approve updated budget
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        disabled={responding}
                        onClick={() => handlePriceResponse('reject')}
                      >
                        Decline (keep {formatMoney(activeRequest.budget, activeRequest.currency)})
                      </button>
                    </div>
                  </div>
                )}

                <ul className="thread-list">
                  {activeRequest.messages.map((msg) => (
                    <motion.li
                      key={msg.id}
                      className={`thread-msg msg-${msg.sender}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="msg-meta">
                        <strong>
                          {msg.sender === 'system'
                            ? 'Tracker'
                            : msg.sender === 'client'
                            ? 'You'
                            : activeRequest.freelancer?.name || 'Freelancer'}
                        </strong>
                        {typeof msg.offerAmount === 'number' && (
                          <span className="offer-pill">
                            Offer: {formatMoney(msg.offerAmount, activeRequest.currency)}
                          </span>
                        )}
                      </div>
                      <p>{msg.text}</p>
                    </motion.li>
                  ))}
                </ul>

                <form className="thread-form" onSubmit={handleMessageSubmit}>
                  <div className="thread-inputs">
                    <div className="field grow">
                      <label htmlFor="neg-message" className="sr-only">
                        Negotiation message
                      </label>
                      <input
                        id="neg-message"
                        type="text"
                        placeholder="Write a message to the freelancer..."
                        required
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                      />
                    </div>
                  </div>
                  <p className="muted" style={{ fontSize: '0.78rem', margin: '0.25rem 0 0' }}>
                    {pendingPriceReq
                      ? 'Use the approval box above to adjust the budget for this request.'
                      : 'Budget is locked after assignment. It can only be changed if the freelancer requests a higher price.'}
                  </p>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={sending}
                  >
                    {sending ? 'Sending...' : 'Post update'}
                  </button>
                </form>
              </div>
            </article>
          )}
        </div>
      )}
    </section>
  );
}

export default TrackingSection;
