import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckIcon, ShieldIcon } from '../Icons.jsx';
import { REPORT_REASONS } from '../../constants/catalog.js';
import { AnimatedSelect } from '../ui/AnimatedSelect.jsx';

const DEMO_REASONS = [
  {
    id: 'false-budget',
    title: 'False budget details',
    desc: 'Submitted a fake project request with false budget details.',
  },
  {
    id: 'no-scope',
    title: 'No genuine scope',
    desc: 'Attempted to hire without a genuine project scope.',
  },
  {
    id: 'spam',
    title: 'Repeated spam',
    desc: 'Repeated spam request flagged by moderation.',
  },
];

function StrikesSection({ user, freelancers = [], onSimulateStrike, showToast }) {
  const [selectedId, setSelectedId] = useState(DEMO_REASONS[0].id);
  const [submitting, setSubmitting] = useState(false);

  // Reports & Appeals state
  const [reports, setReports] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [reportName, setReportName] = useState('');
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDesc, setReportDesc] = useState('');
  const [reportEvidenceUrl, setReportEvidenceUrl] = useState('');
  const [reportEvidenceNote, setReportEvidenceNote] = useState('');

  const [appealStrike, setAppealStrike] = useState(1);
  const [appealText, setAppealText] = useState('');
  const [appealEvidence, setAppealEvidence] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [rRes, aRes] = await Promise.all([
          fetch('/api/trust/reports', { credentials: 'include' }),
          fetch('/api/trust/appeals', { credentials: 'include' }),
        ]);
        const rData = await rRes.json().catch(() => ({}));
        const aData = await aRes.json().catch(() => ({}));
        if (!cancelled) {
          setReports(rData.reports || []);
          setAppeals(aData.appeals || []);
        }
      } catch {
        // ignore load error
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const strikes = user?.strikes || 0;
  const activeReason =
    DEMO_REASONS.find((r) => r.id === selectedId) || DEMO_REASONS[0];

  const statusTone =
    strikes === 0
      ? 'meter-safe'
      : strikes === 1
      ? 'meter-warn'
      : strikes === 2
      ? 'meter-danger'
      : 'meter-banned';

  async function handleTrigger() {
    setSubmitting(true);
    try {
      await onSimulateStrike(activeReason.desc);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    const targetName = reportName || freelancers[0]?.name || 'Freelancer';
    const res = await fetch('/api/trust/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        freelancerName: targetName,
        reason: reportReason,
        description: reportDesc,
        evidenceUrl: reportEvidenceUrl,
        evidenceNote: reportEvidenceNote,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (showToast) showToast(data.error || 'Could not submit report.', 'error');
      return;
    }
    setReports((prev) => [data.report, ...prev]);
    setReportDesc('');
    setReportEvidenceUrl('');
    setReportEvidenceNote('');
    if (showToast) showToast('Report submitted with evidence.');
  }

  async function handleSubmitAppeal(e) {
    e.preventDefault();
    const res = await fetch('/api/trust/appeals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        strikeNumber: Number(appealStrike),
        explanation: appealText,
        evidenceUrl: appealEvidence,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (showToast) showToast(data.error || 'Could not submit appeal.', 'error');
      return;
    }
    setAppeals((prev) => [data.appeal, ...prev]);
    setAppealText('');
    setAppealEvidence('');
    if (showToast) showToast('Appeal submitted for review.');
  }

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Trust, Reports &amp; Appeals</h2>
          <p className="muted">3 fake-request strikes = permanent ban.</p>
        </div>
        <span className={`badge ${statusTone}`}>
          {strikes >= 3 ? 'BANNED' : `${strikes} / 3 Strikes`}
        </span>
      </div>

      {/* 3-segment animated strike gauge */}
      <div className="strikes-card">
        <div className="strike-meter-head">
          <div className="strike-title-row">
            <ShieldIcon />
            <strong>Account Standing</strong>
          </div>
          <span className="strike-status-text">
            {strikes === 0 && 'Clean record'}
            {strikes === 1 && 'Warning issued · 2 left'}
            {strikes === 2 && 'Final warning · 1 left'}
            {strikes >= 3 && 'Permanently banned'}
          </span>
        </div>

        <div className="seg-gauge" aria-label={`Strikes: ${strikes} out of 3`}>
          {[1, 2, 3].map((step) => {
            const filled = strikes >= step;
            const segColor =
              step === 1 ? 'seg-warn' : step === 2 ? 'seg-danger' : 'seg-ban';
            return (
              <div key={step} className="seg-slot">
                <motion.div
                  className={`seg-fill ${filled ? segColor : ''}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: filled ? 1 : 0 }}
                  transition={{ type: 'spring', stiffness: 150, damping: 20 }}
                  style={{ transformOrigin: 'left' }}
                />
              </div>
            );
          })}
        </div>

        <div className="strike-pips">
          {[
            { num: 1, label: 'First strike', sub: 'Warning' },
            { num: 2, label: 'Second strike', sub: 'Final notice' },
            { num: 3, label: 'Third strike', sub: 'Permanent ban' },
          ].map((item) => {
            const hit = strikes >= item.num;
            return (
              <div key={item.num} className={`strike-pip ${hit ? 'hit' : ''}`}>
                <span className="pip-num">{item.num}</span>
                <div>
                  <strong>{item.label}</strong>
                  <small className="block muted">{item.sub}</small>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="strikes-grid">
        <article className="sub-card">
          <div>
            <h3>Simulate strike (Demo)</h3>
            <p className="muted">Tests real MongoDB ban enforcement.</p>
          </div>
          <div className="reason-cards" role="radiogroup" aria-label="Strike reason">
            {DEMO_REASONS.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`reason-card ${active ? 'active' : ''}`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="reason-card-body">
                    <strong>{item.title}</strong>
                    <span>{item.desc}</span>
                  </div>
                  <span className={`reason-check ${active ? 'active' : ''}`}>
                    {active ? <CheckIcon width={12} height={12} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-danger"
            disabled={submitting || user?.banned}
            onClick={handleTrigger}
          >
            {submitting ? 'Applying strike...' : 'Issue fake-request strike'}
          </button>
        </article>

        <article className="sub-card">
          <div className="snapshot-head">
            <h3>Strike history</h3>
            <span className="pill-counter">{(user?.strikeHistory || []).length}</span>
          </div>
          {(user?.strikeHistory || []).length === 0 ? (
            <p className="muted">No strikes recorded on your account.</p>
          ) : (
            <ul className="strike-timeline">
              {user.strikeHistory.map((item, idx) => (
                <motion.li
                  key={`${item.createdAt}-${idx}`}
                  className="strike-event"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <span className="strike-event-num">{idx + 1}</span>
                  <div className="strike-event-body">
                    <strong>Strike {idx + 1}</strong>
                    <span>{item.reason}</span>
                    <small className="muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </small>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* Report Freelancer + Evidence & Appeal Interface */}
      <div className="strikes-grid" style={{ marginTop: '1rem' }}>
        <article className="sub-card">
          <div>
            <h3>Report freelancer</h3>
            <p className="muted">Submit a violation with supporting evidence.</p>
          </div>
          <form className="form" onSubmit={handleSubmitReport}>
            <div className="field">
              <label htmlFor="rep-fl">Freelancer</label>
              <AnimatedSelect
                id="rep-fl"
                value={reportName || freelancers[0]?.name || ''}
                onChange={setReportName}
                options={
                  freelancers.length > 0
                    ? freelancers.map((f) => ({ value: f.name, label: f.name }))
                    : [{ value: 'Freelancer', label: 'Freelancer' }]
                }
              />
            </div>
            <div className="field">
              <label htmlFor="rep-reason">Violation</label>
              <AnimatedSelect
                id="rep-reason"
                value={reportReason}
                onChange={setReportReason}
                options={REPORT_REASONS.map((r) => ({ value: r, label: r }))}
              />
            </div>
            <div className="field">
              <label htmlFor="rep-desc">What happened?</label>
              <textarea
                id="rep-desc"
                rows={2}
                required
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="rep-ev-url">Evidence link (optional)</label>
              <input
                id="rep-ev-url"
                type="url"
                placeholder="https://..."
                value={reportEvidenceUrl}
                onChange={(e) => setReportEvidenceUrl(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="rep-ev-note">Evidence summary (optional)</label>
              <input
                id="rep-ev-note"
                type="text"
                placeholder="Screenshot / chat log reference..."
                value={reportEvidenceNote}
                onChange={(e) => setReportEvidenceNote(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              Submit report
            </button>
          </form>

          {reports.length > 0 && (
            <ul className="deliv-list" style={{ marginTop: '0.5rem' }}>
              {reports.slice(0, 4).map((rep) => (
                <li key={rep.id} className="deliv-row">
                  <span>{rep.freelancerName} · {rep.reason}</span>
                  <span className="badge badge-status-negotiating">{rep.status}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="sub-card">
          <div>
            <h3>Submit an appeal</h3>
            <p className="muted">Contest a strike with explanation and evidence.</p>
          </div>
          <form className="form" onSubmit={handleSubmitAppeal}>
            <div className="field">
              <label htmlFor="app-strike">Strike number</label>
              <AnimatedSelect
                id="app-strike"
                value={String(appealStrike)}
                onChange={(v) => setAppealStrike(Number(v))}
                options={[
                  { value: '1', label: 'Strike 1' },
                  { value: '2', label: 'Strike 2' },
                  { value: '3', label: 'Strike 3' },
                ]}
              />
            </div>
            <div className="field">
              <label htmlFor="app-exp">Explanation</label>
              <textarea
                id="app-exp"
                rows={3}
                required
                placeholder="Explain why this strike should be reviewed..."
                value={appealText}
                onChange={(e) => setAppealText(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="app-ev">Supporting evidence URL (optional)</label>
              <input
                id="app-ev"
                type="url"
                placeholder="https://..."
                value={appealEvidence}
                onChange={(e) => setAppealEvidence(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">
              Submit appeal
            </button>
          </form>

          {appeals.length > 0 && (
            <ul className="deliv-list" style={{ marginTop: '0.5rem' }}>
              {appeals.slice(0, 4).map((ap) => (
                <li key={ap.id} className="deliv-row">
                  <span>Strike {ap.strikeNumber} appeal</span>
                  <span className="badge badge-status-assigned">{ap.status}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}

export default StrikesSection;
