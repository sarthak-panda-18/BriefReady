import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { formatMoney, getCurrencySymbol } from '../../constants/catalog.js';

const ACTIVE_STATUSES = ['assigned', 'negotiating', 'in_progress'];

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
  const [detailTab, setDetailTab] = useState('tracking');
  const [messageText, setMessageText] = useState('');
  const [adjustedBudget, setAdjustedBudget] = useState('');
  const [sending, setSending] = useState(false);
  const [responding, setResponding] = useState(false);
  const chatListRef = useRef(null);

  const currentRequests = requests.filter((r) =>
    ACTIVE_STATUSES.includes(r.status)
  );

  const visibleRequests =
    filterStatus === 'all'
      ? currentRequests
      : currentRequests.filter((r) => r.status === filterStatus);

  const activeRequest =
    visibleRequests.find((r) => r.id === selectedId) || visibleRequests[0] || null;

  const pendingPriceReq =
    activeRequest?.priceChangeRequest?.status === 'pending'
      ? activeRequest.priceChangeRequest
      : null;

  const chatMessages = (activeRequest?.messages || []).filter(
    (msg) => msg.sender !== 'system'
  );
  const activityMessages = (activeRequest?.messages || []).filter(
    (msg) => msg.sender === 'system'
  );

  useEffect(() => {
    if (detailTab === 'communication' && chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [detailTab, activeRequest?.id, chatMessages.length]);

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
          <p className="muted">Current active requests, stages, communication, and activity.</p>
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
        {[
          { key: 'all', label: 'Current' },
          { key: 'assigned', label: 'Assigned' },
          { key: 'negotiating', label: 'Negotiating' },
          { key: 'in_progress', label: 'In Progress' },
        ].map(({ key, label }) => {
          const count =
            key === 'all'
              ? currentRequests.length
              : currentRequests.filter((r) => r.status === key).length;
          return (
            <button
              key={key}
              type="button"
              className={`chip ${filterStatus === key ? 'active' : ''}`}
              onClick={() => setFilterStatus(key)}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="empty-state">Loading tracked requests...</div>
      ) : visibleRequests.length === 0 ? (
        <div className="empty-state">
          <h3>No active tracked requests</h3>
          <p className="muted">
            Completed projects are in <strong>Past Projects</strong>. Assign a freelancer to start tracking a new project.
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

              {/* Inner tabs: Tracking | Communication | Activity */}
              <div className="filter-chips workspace-tabs" style={{ marginBottom: '1rem' }}>
                <button
                  type="button"
                  className={`chip ${detailTab === 'tracking' ? 'active' : ''}`}
                  onClick={() => setDetailTab('tracking')}
                >
                  Tracking
                </button>
                <button
                  type="button"
                  className={`chip ${detailTab === 'communication' ? 'active' : ''}`}
                  onClick={() => setDetailTab('communication')}
                >
                  Communication ({chatMessages.length})
                </button>
                <button
                  type="button"
                  className={`chip ${detailTab === 'activity' ? 'active' : ''}`}
                  onClick={() => setDetailTab('activity')}
                >
                  Activity ({activityMessages.length})
                </button>
              </div>

              {detailTab === 'tracking' && (
                <>
                  <div className="progress-track">
                    <motion.div
                      className="progress-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                    />
                  </div>

                  <p className="req-desc">{activeRequest.description}</p>

                  <div className="v-timeline">
                    {TIMELINE_STEPS.map((step, index) => {
                      const isDone = index < currentIdx;
                      const isCurrent = index === currentIdx;
                      return (
                        <div
                          key={step.key}
                          className={`v-step ${isDone ? 'done' : ''} ${
                            isCurrent ? 'current' : ''
                          }`}
                        >
                          <div className="v-node-col">
                            <span className="v-node">{isDone ? '✓' : ''}</span>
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

                  <div className="status-actions">
                    <span className="muted" style={{ fontSize: '0.82rem' }}>
                      Progress stages are updated by the assigned freelancer.
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-outline"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => onUpdateStatus(activeRequest.id, 'cancelled')}
                    >
                      Cancel request
                    </button>
                  </div>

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
                      <div className="thread-title-group">
                        <h4>Price &amp; Budget</h4>
                      </div>
                      {!pendingPriceReq && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSimulatePriceRequest(activeRequest.id)}
                        >
                          + Simulate freelancer price request
                        </button>
                      )}
                    </div>

                    {pendingPriceReq ? (
                      <div className="scope-result drift" style={{ marginBottom: '0.5rem' }}>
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
                    ) : (
                      <p className="thread-empty muted" style={{ marginBottom: 0 }}>
                        Budget is locked after assignment. Use the <strong>Communication</strong> tab above to message the freelancer.
                      </p>
                    )}
                  </div>
                </>
              )}

              {detailTab === 'communication' && (
                <div className="thread-box" style={{ borderTop: 'none', paddingTop: 0 }}>
                  <div className="ws-bar">
                    <div className="thread-title-group">
                      <h4>Communication with {activeRequest.freelancer?.name || 'Freelancer'}</h4>
                      <span className="thread-count">{chatMessages.length}</span>
                    </div>
                  </div>

                  {chatMessages.length === 0 ? (
                    <p className="thread-empty muted">
                      No messages yet for this project. Start the conversation below.
                    </p>
                  ) : (
                    <ul
                      ref={chatListRef}
                      className="thread-list"
                      data-lenis-prevent
                      style={{ maxHeight: '360px' }}
                    >
                      {chatMessages.map((msg) => (
                        <motion.li
                          key={msg.id}
                          className={`thread-msg msg-${msg.sender}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="msg-meta">
                            <strong>
                              {msg.sender === 'client'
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
                  )}

                  <form className="thread-form" autoComplete="off" onSubmit={handleMessageSubmit}>
                    <div className="thread-inputs">
                      <div className="field grow">
                        <label htmlFor="neg-message" className="sr-only">
                          Message
                        </label>
                        <input
                          id="neg-message"
                          type="text"
                          autoComplete="off"
                          placeholder={`Message ${activeRequest.freelancer?.name || 'freelancer'}...`}
                          required
                          value={messageText}
                          onChange={(e) => setMessageText(e.target.value)}
                        />
                      </div>
                    </div>
                    <p className="muted" style={{ fontSize: '0.78rem', margin: '0.25rem 0 0' }}>
                      Budget is locked after assignment. All project messaging happens exclusively in this tab.
                    </p>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={sending || !messageText.trim()}
                    >
                      {sending ? 'Sending...' : 'Send message'}
                    </button>
                  </form>
                </div>
              )}

              {detailTab === 'activity' && (
                <div className="thread-box" style={{ borderTop: 'none', paddingTop: 0 }}>
                  <div className="ws-bar">
                    <div className="thread-title-group">
                      <h4>Activity</h4>
                      <span className="thread-count">{activityMessages.length}</span>
                    </div>
                  </div>

                  {activityMessages.length === 0 ? (
                    <p className="thread-empty muted" style={{ marginBottom: 0 }}>
                      No tracker activity yet.
                    </p>
                  ) : (
                    <ul
                      className="thread-list"
                      data-lenis-prevent
                      style={{ marginBottom: 0, maxHeight: '360px' }}
                    >
                      {activityMessages.map((msg) => (
                        <motion.li
                          key={msg.id}
                          className="thread-msg msg-system"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="msg-meta">
                            <strong>Tracker</strong>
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
                  )}
                </div>
              )}
            </article>
          )}
        </div>
      )}
    </section>
  );
}

export default TrackingSection;
