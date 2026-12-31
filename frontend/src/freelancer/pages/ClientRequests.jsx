import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { formatMoney } from '../../constants/catalog.js';
import { AnimatedSelect } from '../../components/ui/AnimatedSelect.jsx';

const ACTIVE_STATUSES = ['assigned', 'negotiating', 'in_progress'];

const STATUS_OPTIONS = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'negotiating', label: 'Negotiating' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const TIMELINE_STEPS = [
  { key: 'assigned', label: 'Assigned', desc: 'Request delivered to freelancer' },
  { key: 'negotiating', label: 'Negotiating', desc: 'Scope & budget discussion' },
  { key: 'in_progress', label: 'In Progress', desc: 'Work actively underway' },
  { key: 'completed', label: 'Completed', desc: 'Final delivery signed off' },
];

function getInitials(name = 'C') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ClientRequests() {
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [detailTab, setDetailTab] = useState('tracking');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const chatListRef = useRef(null);

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/requests', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not load client requests.');
      }
      const list = (data.requests || []).filter((r) =>
        ACTIVE_STATUSES.includes(r.status)
      );
      setRequests(list);
      setSelectedId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id || null;
      });
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Failed to load requests.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    const timer = setInterval(() => loadRequests({ silent: true }), 10000);
    return () => clearInterval(timer);
  }, [loadRequests]);

  const visibleRequests = useMemo(() => {
    if (filterStatus === 'all') return requests;
    return requests.filter((r) => r.status === filterStatus);
  }, [requests, filterStatus]);

  useEffect(() => {
    if (
      visibleRequests.length > 0 &&
      !visibleRequests.some((r) => r.id === selectedId)
    ) {
      setSelectedId(visibleRequests[0].id);
    }
  }, [visibleRequests, selectedId]);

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
    setError('');
    try {
      const res = await fetch(`/api/requests/${activeRequest.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ text: messageText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not send message.');
      }
      setRequests((prev) =>
        prev.map((r) => (r.id === activeRequest.id ? data.request : r))
      );
      setMessageText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleStatusChange(nextStatus) {
    if (!activeRequest || activeRequest.status === nextStatus) return;
    setUpdatingStatus(true);
    setError('');
    try {
      const res = await fetch(`/api/requests/${activeRequest.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not update status.');
      }
      if (!ACTIVE_STATUSES.includes(data.request.status)) {
        setRequests((prev) => prev.filter((r) => r.id !== activeRequest.id));
      } else {
        setRequests((prev) =>
          prev.map((r) => (r.id === activeRequest.id ? data.request : r))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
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
          <h2>Client Requests</h2>
          <p className="muted">
            Current active requests, stages, communication, and activity.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="scope-result drift"
          style={{ marginBottom: '1rem' }}
        >
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      <div className="filter-chips status-chips">
        {[
          { key: 'all', label: 'Current' },
          { key: 'assigned', label: 'Assigned' },
          { key: 'negotiating', label: 'Negotiating' },
          { key: 'in_progress', label: 'In Progress' },
        ].map(({ key, label }) => {
          const count =
            key === 'all'
              ? requests.length
              : requests.filter((r) => r.status === key).length;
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
          <h3>No active client requests</h3>
          <p className="muted">
            Completed projects are in <strong>Past Projects</strong>.
          </p>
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
                  {req.client?.name || 'Client'} ·{' '}
                  {formatMoney(req.budget, req.currency)}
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
                    <strong>
                      {formatMoney(activeRequest.budget, activeRequest.currency)}
                    </strong>{' '}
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

              {/* Inner tabs matching Client Tracking: Tracking | Communication | Activity */}
              <div
                className="filter-chips workspace-tabs"
                style={{ marginBottom: '1rem' }}
              >
                <button
                  type="button"
                  className={`chip ${detailTab === 'tracking' ? 'active' : ''}`}
                  onClick={() => setDetailTab('tracking')}
                >
                  Tracking
                </button>
                <button
                  type="button"
                  className={`chip ${
                    detailTab === 'communication' ? 'active' : ''
                  }`}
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

                  <div className="status-actions" style={{ alignItems: 'center' }}>
                    <span className="muted" style={{ fontSize: '0.82rem' }}>
                      Update project stage:
                    </span>
                    <div className="field" style={{ width: '180px', marginLeft: 'auto', marginBottom: 0 }}>
                      <AnimatedSelect
                        id="req-stage"
                        value={activeRequest.status}
                        disabled={updatingStatus}
                        onChange={(val) => handleStatusChange(val)}
                        options={STATUS_OPTIONS}
                      />
                    </div>
                  </div>

                  {activeRequest.client && (
                    <div className="fl-strip">
                      <div className="avatar avatar-sm" aria-hidden="true">
                        {getInitials(activeRequest.client.name)}
                      </div>
                      <div className="fl-strip-meta">
                        <strong>{activeRequest.client.name}</strong>
                        <span className="muted">
                          {activeRequest.client.email || 'Client'} ·{' '}
                          {activeRequest.field}
                        </span>
                      </div>
                    </div>
                  )}

                  {pendingPriceReq && (
                    <div className="thread-box">
                      <div className="scope-result drift" style={{ marginBottom: 0 }}>
                        <div className="case-top">
                          <strong>
                            Pending price request:{' '}
                            {formatMoney(
                              pendingPriceReq.requestedBudget,
                              activeRequest.currency
                            )}
                          </strong>
                          <span className="badge badge-unclear">Pending</span>
                        </div>
                        <p>{pendingPriceReq.reason}</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {detailTab === 'communication' && (
                <div
                  className="thread-box"
                  style={{ borderTop: 'none', paddingTop: 0 }}
                >
                  <div className="ws-bar">
                    <div className="thread-title-group">
                      <h4>
                        Communication with{' '}
                        {activeRequest.client?.name || 'Client'}
                      </h4>
                      <span className="thread-count">
                        {chatMessages.length}
                      </span>
                    </div>
                  </div>

                  {chatMessages.length === 0 ? (
                    <p className="thread-empty muted">
                      No messages yet for this project. Start the conversation
                      below.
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
                          className={`thread-msg ${
                            msg.sender === 'freelancer'
                              ? 'msg-client'
                              : 'msg-freelancer'
                          }`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="msg-meta">
                            <strong>
                              {msg.sender === 'freelancer'
                                ? 'You'
                                : activeRequest.client?.name || 'Client'}
                            </strong>
                            {typeof msg.offerAmount === 'number' && (
                              <span className="offer-pill">
                                Offer:{' '}
                                {formatMoney(
                                  msg.offerAmount,
                                  activeRequest.currency
                                )}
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
                        <label htmlFor="fl-comm-message" className="sr-only">
                          Message
                        </label>
                        <input
                          id="fl-comm-message"
                          type="text"
                          autoComplete="off"
                          placeholder={`Message ${activeRequest.client?.name || 'client'}...`}
                          required
                          value={messageText}
                          onChange={(e) => setMessageText(e.target.value)}
                        />
                      </div>
                    </div>
                    <p
                      className="muted"
                      style={{ fontSize: '0.78rem', margin: '0.25rem 0 0' }}
                    >
                      All project messaging happens exclusively in this tab.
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
                <div
                  className="thread-box"
                  style={{ borderTop: 'none', paddingTop: 0 }}
                >
                  <div className="ws-bar">
                    <div className="thread-title-group">
                      <h4>Activity</h4>
                      <span className="thread-count">
                        {activityMessages.length}
                      </span>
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
                                Offer:{' '}
                                {formatMoney(
                                  msg.offerAmount,
                                  activeRequest.currency
                                )}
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
