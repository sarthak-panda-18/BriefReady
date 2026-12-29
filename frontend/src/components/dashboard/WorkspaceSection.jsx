import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckIcon, PlusIcon, ShieldIcon } from '../Icons.jsx';
import { formatMoney, getCurrencySymbol } from '../../constants/catalog.js';

function WorkspaceSection({
  projects,
  loading,
  onGoCreate,
  onRefreshProject,
  showToast,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [subTab, setSubTab] = useState('brief');
  const [briefView, setBriefView] = useState('approved');

  // Deliverables & Attachments
  const [newDeliverable, setNewDeliverable] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileKind, setFileKind] = useState('attachment');

  // Negotiation
  const [msgText, setMsgText] = useState('');
  const [offerAmt, setOfferAmt] = useState('');

  // Review
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // AI Scope Change Detection
  const [scopeMsg, setScopeMsg] = useState('');
  const [scopeResult, setScopeResult] = useState(null);
  const [checkingScope, setCheckingScope] = useState(false);

  const active =
    projects.find((p) => p.id === selectedId) || projects[0] || null;

  async function apiCall(path, method, body, successMsg) {
    const res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Action failed.', 'error');
      return null;
    }
    if (data.project) onRefreshProject(data.project);
    if (successMsg) showToast(successMsg);
    return data;
  }

  async function handleToggleDeliverable(deliv) {
    const nextStatus =
      deliv.status === 'todo'
        ? 'in_progress'
        : deliv.status === 'in_progress'
        ? 'done'
        : 'todo';
    const next = active.deliverables.map((d) =>
      d.id === deliv.id ? { title: d.title, status: nextStatus, dueDate: d.dueDate } : d
    );
    await apiCall(
      `/api/client-projects/${active.id}`,
      'PATCH',
      { deliverables: next },
      `Marked "${deliv.title}" as ${nextStatus.replace('_', ' ')}.`
    );
  }

  async function handleAddDeliverable(e) {
    e.preventDefault();
    if (!newDeliverable.trim()) return;
    const next = [
      ...active.deliverables.map((d) => ({ title: d.title, status: d.status, dueDate: d.dueDate })),
      { title: newDeliverable.trim(), status: 'todo', dueDate: '' },
    ];
    const ok = await apiCall(
      `/api/client-projects/${active.id}`,
      'PATCH',
      { deliverables: next },
      'Deliverable added.'
    );
    if (ok) setNewDeliverable('');
  }

  async function handleAddAttachment(e) {
    e.preventDefault();
    if (!fileName.trim()) return;
    const ok = await apiCall(
      `/api/client-projects/${active.id}/attachments`,
      'POST',
      { name: fileName.trim(), url: fileUrl.trim(), kind: fileKind },
      'File attached.'
    );
    if (ok) {
      setFileName('');
      setFileUrl('');
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!msgText.trim()) return;
    const parsedOffer = offerAmt.trim() ? Number(offerAmt) : undefined;
    const ok = await apiCall(
      `/api/client-projects/${active.id}/messages`,
      'POST',
      { text: msgText.trim(), offerAmount: parsedOffer },
      parsedOffer !== undefined
        ? `Offer updated to ${formatMoney(parsedOffer, active.currency)}.`
        : 'Message sent.'
    );
    if (ok) {
      setMsgText('');
      setOfferAmt('');
    }
  }

  async function handleDetectScope(e) {
    e.preventDefault();
    if (!scopeMsg.trim()) return;
    setCheckingScope(true);
    try {
      const data = await apiCall(
        `/api/client-projects/${active.id}/detect-scope-change`,
        'POST',
        { message: scopeMsg.trim() }
      );
      if (data?.analysis) setScopeResult(data.analysis);
    } finally {
      setCheckingScope(false);
    }
  }

  async function handleApproveScopeAddition() {
    if (!scopeResult) return;
    const extra = (scopeResult.suggestedDeliverables || []).map((t) => ({
      title: t,
      status: 'todo',
      dueDate: '',
    }));
    const nextDeliverables = [
      ...active.deliverables.map((d) => ({ title: d.title, status: d.status, dueDate: d.dueDate })),
      ...extra,
    ];
    await apiCall(`/api/client-projects/${active.id}`, 'PATCH', {
      deliverables: nextDeliverables,
    });
    await apiCall(
      `/api/client-projects/${active.id}/approve`,
      'POST',
      { note: `AI scope change approved: ${scopeResult.summary.slice(0, 120)}` },
      `Saved as Scope v${(active.activeVersion || 0) + 1}.`
    );
    setScopeResult(null);
    setScopeMsg('');
  }

  if (loading) {
    return <div className="empty-state">Loading project workspace...</div>;
  }

  if (projects.length === 0) {
    return (
      <section className="section-animate">
        <div className="section-header">
          <div>
            <h2>Projects</h2>
            <p className="muted">Create your first project to unlock the workspace.</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onGoCreate}>
            <PlusIcon width={14} height={14} /> New project
          </button>
        </div>
        <div className="empty-state">
          <h3>No projects yet</h3>
          <button type="button" className="btn btn-primary btn-sm" onClick={onGoCreate}>
            Create project brief
          </button>
        </div>
      </section>
    );
  }

  const doneCount = active.deliverables.filter((d) => d.status === 'done').length;
  const delivPct =
    active.deliverables.length > 0
      ? Math.round((doneCount / active.deliverables.length) * 100)
      : 0;

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Project Workspace</h2>
          <p className="muted">Scope versions, deliverables, negotiation, extensions, and AI drift check.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onGoCreate}>
          <PlusIcon width={14} height={14} /> New project
        </button>
      </div>

      <div className="tracking-layout">
        <aside className="request-list">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`request-item ${active?.id === p.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedId(p.id);
                setScopeResult(null);
              }}
            >
              <div className="req-item-top">
                <strong>{p.title}</strong>
                <span className={`badge badge-status-${p.status}`}>
                  {p.status.replace('_', ' ')}
                </span>
              </div>
              <p className="muted req-sub">
                v{p.activeVersion || 0} · {formatMoney(p.budget, p.currency)}
                {p.deadline ? ` · ${p.deadline}` : ''}
              </p>
            </button>
          ))}
        </aside>

        {active && (
          <article className="request-detail">
            <div className="req-detail-head">
              <div>
                <span className="field-tag">
                  {(active.categories || []).join(' · ')} · Scope v{active.activeVersion || 0}
                </span>
                <h3>{active.title}</h3>
                <p className="muted">
                  Budget: <strong>{formatMoney(active.budget, active.currency)}</strong> · Deadline:{' '}
                  <strong>{active.deadline || 'To be confirmed'}</strong>
                  {active.assignedFreelancer && (
                    <> · Assigned: <strong>{active.assignedFreelancer.name}</strong></>
                  )}
                </p>
              </div>
              <span className={`badge badge-status-${active.status}`}>
                {active.status.replace('_', ' ')}
              </span>
            </div>

            <div className="filter-chips workspace-tabs">
              {[
                { key: 'brief', label: 'Brief & Scope' },
                { key: 'deliverables', label: `Deliverables (${active.deliverables.length})` },
                { key: 'negotiation', label: `Negotiation (${active.proposals.length})` },
                { key: 'lifecycle', label: 'Lifecycle & AI' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`chip ${subTab === t.key ? 'active' : ''}`}
                  onClick={() => setSubTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
            <motion.div
              key={subTab}
              initial={{ opacity: 0, y: 10, filter: 'blur(3px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
            {subTab === 'brief' && (
              <div className="ws-panel">
                <div className="ws-bar">
                  <div className="segmented-toggle">
                    <button
                      type="button"
                      className={`seg-btn ${briefView === 'approved' ? 'active' : ''}`}
                      onClick={() => setBriefView('approved')}
                    >
                      Approved Brief (v{active.activeVersion || 0})
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${briefView === 'original' ? 'active' : ''}`}
                      onClick={() => setBriefView('original')}
                    >
                      Original Request
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      apiCall(
                        `/api/client-projects/${active.id}/approve`,
                        'POST',
                        { note: 'Approved updated brief snapshot' },
                        `Approved as Scope v${(active.activeVersion || 0) + 1}.`
                      )
                    }
                  >
                    Approve new version
                  </button>
                </div>

                {briefView === 'original' ? (
                  <div className="brief-box">
                    <p>{active.originalText}</p>
                  </div>
                ) : (
                  <div className="brief-box">
                    <p><strong>Summary:</strong> {active.brief?.summary || 'To be confirmed'}</p>
                    <p><strong>Goals:</strong> {active.brief?.goals || 'To be confirmed'}</p>
                    <p><strong>Constraints:</strong> {active.brief?.constraints || 'To be confirmed'}</p>
                    {active.skills.length > 0 && (
                      <div className="skill-row">
                        {active.skills.map((s) => (
                          <span key={s} className="skill-tag">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <h4 className="ws-h4">Scope change history</h4>
                {active.scopeVersions.length === 0 ? (
                  <p className="muted">Not approved yet — approve to lock v1.</p>
                ) : (
                  <ul className="strike-timeline">
                    {[...active.scopeVersions].reverse().map((v) => (
                      <li key={v.id} className="version-event">
                        <span className="version-pill">v{v.version}</span>
                        <div className="strike-event-body">
                          <strong>{v.note}</strong>
                          <small className="muted">
                            {formatMoney(v.budget, active.currency)} · {v.deadline || 'TBD'} ·{' '}
                            {new Date(v.approvedAt).toLocaleString()}
                          </small>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {subTab === 'deliverables' && (
              <div className="ws-panel">
                <div className="strike-meter-head">
                  <strong>Task progress</strong>
                  <span className="strike-status-text">
                    {doneCount}/{active.deliverables.length} done ({delivPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${delivPct}%` }}
                    transition={{ type: 'spring', stiffness: 130, damping: 20 }}
                  />
                </div>

                <ul className="deliv-list">
                  {active.deliverables.map((d) => (
                    <li key={d.id} className="deliv-row">
                      <span
                        className={`deliv-dot ${d.status}`}
                        aria-hidden="true"
                      />
                      <span className={d.status === 'done' ? 'line-through' : ''}>
                        {d.title}
                      </span>
                      <span className={`badge badge-status-${d.status === 'done' ? 'completed' : d.status === 'in_progress' ? 'in_progress' : 'assigned'}`}>
                        {d.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="muted" style={{ fontSize: '0.78rem' }}>
                  Task progress is updated by the assigned freelancer.
                </p>

                <form className="thread-inputs" onSubmit={handleAddDeliverable} autoComplete="off">
                  <input
                    type="text"
                    autoComplete="off"
                    placeholder="Add deliverable item..."
                    value={newDeliverable}
                    onChange={(e) => setNewDeliverable(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary btn-sm">Add</button>
                </form>

                <h4 className="ws-h4" style={{ marginTop: '1.25rem' }}>
                  Client attachments &amp; freelancer submissions
                </h4>
                {active.attachments.length === 0 ? (
                  <p className="muted">No files attached yet.</p>
                ) : (
                  <ul className="deliv-list">
                    {active.attachments.map((a) => (
                      <li key={a.id} className="deliv-row">
                        <span className="badge badge-status-assigned">{a.kind}</span>
                        {a.url ? (
                          <a href={a.url} target="_blank" rel="noreferrer" className="case-link">
                            {a.name}
                          </a>
                        ) : (
                          <span>{a.name}</span>
                        )}
                        <small className="muted">{a.uploadedBy}</small>
                      </li>
                    ))}
                  </ul>
                )}

                <form className="attach-form" onSubmit={handleAddAttachment} autoComplete="off">
                  <input
                    type="text"
                    autoComplete="off"
                    placeholder="Attachment name (e.g. brand-assets.zip)"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                  />
                  <input
                    type="url"
                    autoComplete="off"
                    placeholder="Link URL (optional)"
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary btn-sm">Attach file</button>
                </form>
              </div>
            )}

            {subTab === 'negotiation' && (
              <div className="ws-panel">
                <div className="ws-bar">
                  <h4>Proposals</h4>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      apiCall(
                        `/api/client-projects/${active.id}/proposals/demo`,
                        'POST',
                        {},
                        'Sample proposal received.'
                      )
                    }
                  >
                    + Simulate proposal
                  </button>
                </div>

                {active.proposals.length === 0 ? (
                  <p className="muted">No proposals yet. Simulate one to test review &amp; agreement.</p>
                ) : (
                  <div className="case-grid">
                    {active.proposals.map((pr) => (
                      <div key={pr.id} className="case-card">
                        <div className="case-top">
                          <div>
                            <strong>{pr.freelancerName}</strong>
                            <small className="block muted">
                              {formatMoney(pr.proposedBudget, active.currency)} · Due {pr.proposedDeadline || 'TBD'}
                            </small>
                          </div>
                          <span className={`badge badge-status-${pr.status === 'accepted' ? 'completed' : pr.status === 'rejected' ? 'cancelled' : 'negotiating'}`}>
                            {pr.status}
                          </span>
                        </div>
                        <p className="case-summary">{pr.pitch}</p>
                        {pr.status === 'pending' && (
                          <div className="actions">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                apiCall(
                                  `/api/client-projects/${active.id}/proposals/${pr.id}`,
                                  'PATCH',
                                  { action: 'accept' },
                                  `Accepted ${pr.freelancerName}'s proposal.`
                                )
                              }
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() =>
                                apiCall(
                                  `/api/client-projects/${active.id}/proposals/${pr.id}`,
                                  'PATCH',
                                  { action: 'reject' },
                                  'Proposal rejected.'
                                )
                              }
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="agreement-bar">
                  {active.agreement?.approved ? (
                    <span className="badge badge-confirmed">
                      Final agreement approved ({formatMoney(active.agreement.agreedBudget, active.currency)})
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        apiCall(
                          `/api/client-projects/${active.id}/agreement`,
                          'POST',
                          {},
                          'Final agreement approved — project moved to In Progress.'
                        )
                      }
                    >
                      Approve final agreement
                    </button>
                  )}
                </div>

                <h4 className="ws-h4">Negotiation history</h4>
                <ul className="thread-list">
                  {active.negotiationHistory.map((m) => (
                    <li key={m.id} className={`thread-msg msg-${m.sender}`}>
                      <div className="msg-meta">
                        <strong>{m.sender === 'client' ? 'You' : m.sender === 'system' ? 'System' : 'Freelancer'}</strong>
                        {typeof m.offerAmount === 'number' && (
                          <span className="offer-pill">{formatMoney(m.offerAmount, active.currency)}</span>
                        )}
                      </div>
                      <p>{m.text}</p>
                    </li>
                  ))}
                </ul>
                <form className="thread-form" onSubmit={handleSendMessage}>
                  <div className="thread-inputs">
                    <input
                      type="text"
                      placeholder="Send message or counter-offer..."
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                    />
                    <input
                      className="offer-input"
                      type="number"
                      min="0"
                      placeholder={`${getCurrencySymbol(active.currency)} Offer`}
                      value={offerAmt}
                      onChange={(e) => setOfferAmt(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">Send</button>
                </form>
              </div>
            )}

            {subTab === 'lifecycle' && (
              <div className="ws-panel">
                <div className="ws-bar">
                  <h4>Deadline extension requests</h4>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      apiCall(
                        `/api/client-projects/${active.id}/extensions/demo`,
                        'POST',
                        {},
                        'Extension request received.'
                      )
                    }
                  >
                    + Simulate extension
                  </button>
                </div>

                {active.extensionRequests.length === 0 ? (
                  <p className="muted">No extension requests.</p>
                ) : (
                  <div className="case-grid">
                    {active.extensionRequests.map((ext) => (
                      <div key={ext.id} className="case-card">
                        <div className="case-top">
                          <div>
                            <strong>New deadline: {ext.requestedDeadline}</strong>
                            <small className="block muted">{ext.reason}</small>
                          </div>
                          <span className={`badge badge-status-${ext.status === 'approved' ? 'completed' : ext.status === 'rejected' ? 'cancelled' : 'negotiating'}`}>
                            {ext.status}
                          </span>
                        </div>
                        {ext.status === 'pending' && (
                          <div className="actions">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                apiCall(
                                  `/api/client-projects/${active.id}/extensions/${ext.id}`,
                                  'PATCH',
                                  { action: 'approve' },
                                  `Deadline updated to ${ext.requestedDeadline}.`
                                )
                              }
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() =>
                                apiCall(
                                  `/api/client-projects/${active.id}/extensions/${ext.id}`,
                                  'PATCH',
                                  { action: 'reject' },
                                  'Extension rejected.'
                                )
                              }
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <h4 className="ws-h4" style={{ marginTop: '1.25rem' }}>
                  AI scope change detector
                </h4>
                <form className="form" onSubmit={handleDetectScope}>
                  <textarea
                    rows={2}
                    placeholder="Paste a new message (e.g. 'Also add an admin panel and mobile app')..."
                    value={scopeMsg}
                    onChange={(e) => setScopeMsg(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-secondary btn-sm"
                    disabled={checkingScope}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <ShieldIcon width={14} height={14} />
                    {checkingScope ? 'Checking...' : 'Check scope drift'}
                  </button>
                </form>

                {scopeResult && (
                  <div className={`scope-result ${scopeResult.isScopeChange ? 'drift' : 'clean'}`}>
                    <div className="case-top">
                      <strong>
                        {scopeResult.isScopeChange ? 'Scope change detected' : 'Within approved scope'}
                      </strong>
                      <span className={`badge ${scopeResult.isScopeChange ? 'badge-unclear' : 'badge-confirmed'}`}>
                        {scopeResult.severity}
                      </span>
                    </div>
                    <p>{scopeResult.summary}</p>
                    <small className="muted">Budget impact: {scopeResult.budgetImpact}</small>
                    {scopeResult.isScopeChange && (
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleApproveScopeAddition}
                        >
                          Approve as Scope v{(active.activeVersion || 0) + 1}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setScopeResult(null)}
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <h4 className="ws-h4" style={{ marginTop: '1.25rem' }}>
                  Freelancer rating &amp; review
                </h4>
                {active.review?.rating ? (
                  <div className="brief-box">
                    <strong>{active.review.rating} / 5</strong>
                    <p>{active.review.comment || 'No comment left.'}</p>
                  </div>
                ) : (
                  <form
                    className="form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      apiCall(
                        `/api/client-projects/${active.id}/review`,
                        'POST',
                        { rating, comment: reviewComment },
                        'Review submitted and project marked completed.'
                      );
                    }}
                  >
                    <div className="rating-pills">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`chip ${rating === n ? 'active' : ''}`}
                          onClick={() => setRating(n)}
                        >
                          {n} / 5
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Write your review of the freelancer..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      style={{ alignSelf: 'flex-start' }}
                    >
                      Submit review &amp; complete
                    </button>
                  </form>
                )}
              </div>
            )}
            </motion.div>
            </AnimatePresence>
          </article>
        )}
      </div>
    </section>
  );
}

export default WorkspaceSection;
