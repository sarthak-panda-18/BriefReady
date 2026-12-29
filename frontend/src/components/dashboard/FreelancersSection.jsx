import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SpotlightCard } from '../MotionPrimitives.jsx';
import { AnimatedSelect } from '../ui/AnimatedSelect.jsx';
import {
  convertUsdAmount,
  formatRateFromUsd,
  getCurrencySymbol,
} from '../../constants/catalog.js';

const SORT_OPTIONS = [
  { value: 'rating', label: 'Highest rated' },
  { value: 'experience', label: 'Most past work' },
  { value: 'rate_low', label: 'Lowest hourly rate' },
  { value: 'newest', label: 'Rising newbies first' },
];

function FreelancersSection({
  freelancers,
  fields,
  loading,
  filters,
  onChangeFilter,
  onResetFilters,
  onAssignRequest,
  projects = [],
}) {
  const [matchProjectId, setMatchProjectId] = useState('');
  const [portfolioFreelancer, setPortfolioFreelancer] = useState(null);
  const [modalFreelancer, setModalFreelancer] = useState(null);
  const matchProject = projects.find((p) => p.id === matchProjectId) || null;
  const activeCurrency = matchProject?.currency || projects[0]?.currency || 'USD';

  function computeSkillMatch(fl) {
    if (!matchProject || !Array.isArray(matchProject.skills) || matchProject.skills.length === 0) {
      return null;
    }
    const target = matchProject.skills.map((s) => s.toLowerCase());
    const flSkills = (fl.skills || []).map((s) => s.toLowerCase());
    const matched = target.filter((s) => flSkills.includes(s)).length;
    return {
      pct: Math.round((matched / target.length) * 100),
      matched,
      total: target.length,
    };
  }
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('500');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  function openAssignModal(freelancer) {
    setModalFreelancer(freelancer);
    if (matchProject) {
      setTitle(matchProject.title);
      setBudget(String(matchProject.budget || 0));
      setDescription(matchProject.brief?.summary || matchProject.originalText || '');
    } else {
      setTitle(`${freelancer.field} project with ${freelancer.name}`);
      setDescription('');
      setBudget(String(convertUsdAmount(Math.max(100, freelancer.hourlyRate * 10), activeCurrency)));
    }
    setFormError('');
  }

  async function handleAssignSubmit(event) {
    event.preventDefault();
    if (!modalFreelancer) return;
    setFormError('');
    setSubmitting(true);

    try {
      await onAssignRequest({
        freelancerId: modalFreelancer.id,
        field: modalFreelancer.field,
        title,
        description,
        budget: Number(budget) || 0,
        currency: activeCurrency,
      });
      setModalFreelancer(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Freelancers</h2>
          <p className="muted">Under 3 works = Newbie.</p>
        </div>
        <span className="pill-counter">{freelancers.length} results</span>
      </div>

      <div className="filter-panel">
        <div className="filter-row">
          <div>
            <label htmlFor="fl-search" className="sr-only">
              Search freelancers
            </label>
            <input
              id="fl-search"
              type="text"
              placeholder="Search name, skill, or past work (e.g. burger, React, Figma)..."
              value={filters.q}
              onChange={(e) => onChangeFilter('q', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="fl-sort" className="sr-only">
              Sort freelancers
            </label>
            <AnimatedSelect
              id="fl-sort"
              label="Sort freelancers"
              value={filters.sort}
              onChange={(val) => onChangeFilter('sort', val)}
              options={SORT_OPTIONS}
            />
          </div>
        </div>

        <div className="filter-chips">
          <button
            type="button"
            className={`chip ${filters.field === 'all' ? 'active' : ''}`}
            onClick={() => onChangeFilter('field', 'all')}
          >
            All fields
          </button>
          {fields.map((f) => (
            <button
              key={f}
              type="button"
              className={`chip ${filters.field === f ? 'active' : ''}`}
              onClick={() => onChangeFilter('field', f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <div className="rating-filter" role="group" aria-label="Minimum rating">
            <span className="rating-filter-label">Min rating</span>
            <div className="rating-seg">
              {[
                { value: '0', label: 'Any' },
                { value: '4.0', label: '4.0+' },
                { value: '4.5', label: '4.5+' },
                { value: '4.8', label: '4.8+' },
              ].map((opt) => {
                const active = String(filters.minRating) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`rating-seg-btn ${active ? 'active' : ''}`}
                    onClick={() => onChangeFilter('minRating', opt.value)}
                  >
                    {active && (
                      <motion.span
                        layoutId="rating-active-pill"
                        className="rating-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      />
                    )}
                    <span className="rating-seg-text">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="toggle-control" htmlFor="fl-newbies">
            <input
              id="fl-newbies"
              type="checkbox"
              checked={filters.newbiesOnly}
              onChange={(e) => onChangeFilter('newbiesOnly', e.target.checked)}
            />
            <span className="toggle-track" />
            <span>Newbies only (&lt; 3 works)</span>
          </label>

          <button type="button" className="btn-link" onClick={onResetFilters}>
            Reset filters
          </button>

          {projects.length > 0 && (
            <div style={{ minWidth: '210px', marginLeft: 'auto' }}>
              <AnimatedSelect
                id="fl-match-project"
                label="Match skills to project"
                value={matchProjectId}
                onChange={setMatchProjectId}
                options={[
                  { value: '', label: 'Match project: Off' },
                  ...projects.map((p) => ({ value: p.id, label: `Match: ${p.title}` })),
                ]}
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading freelancers...</div>
      ) : freelancers.length === 0 ? (
        <div className="empty-state">
          <h3>No freelancers match those filters</h3>
          <p className="muted">Try lowering the minimum rating or clearing your search.</p>
          <button className="btn btn-secondary" type="button" onClick={onResetFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="freelancer-grid">
          {freelancers.map((fl, index) => (
            <SpotlightCard
              key={fl.id}
              className="freelancer-card"
              delay={Math.min(index * 0.04, 0.35)}
            >
              <div className="fl-head">
                <div className="avatar" aria-hidden="true">
                  {fl.avatarInitials}
                </div>
                <div className="fl-identity">
                  <div className="fl-name-row">
                    <h3>{fl.name}</h3>
                    {fl.isNewbie && <span className="badge badge-newbie">Newcomer</span>}
                    {(() => {
                      const m = computeSkillMatch(fl);
                      return m ? (
                        <span className={`badge ${m.pct >= 50 ? 'badge-confirmed' : 'badge-status-assigned'}`}>
                          {m.pct}% match
                        </span>
                      ) : null;
                    })()}
                  </div>
                  <p className="fl-headline">{fl.headline}</p>
                </div>
              </div>

                <div className="fl-stat-bar">
                  <div>
                    <strong>{fl.rating.toFixed(1)}</strong>
                    <span>Rating</span>
                  </div>
                  <div>
                    <strong>{fl.completedWorks}</strong>
                    <span>{fl.completedWorks === 1 ? 'Work' : 'Works'}</span>
                  </div>
                  <div>
                    <strong>{formatRateFromUsd(fl.hourlyRate, activeCurrency)}</strong>
                    <span>Rate</span>
                  </div>
                </div>

              <div className="fl-meta-row">
                <span className="meta-text">{fl.field}</span>
                <span className="avail-pill">
                  <span className="status-dot" />
                  {fl.availability}
                </span>
              </div>

              <div className="skill-row">
                {fl.skills.map((skill) => (
                  <span key={skill} className="skill-tag">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="fl-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPortfolioFreelancer(fl)}
                >
                  Portfolio ({fl.pastWork.length})
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm grow"
                  onClick={() => openAssignModal(fl)}
                >
                  Assign request
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      <AnimatePresence>
      {portfolioFreelancer && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setPortfolioFreelancer(null)}
        >
          <motion.div
            className="modal-card modal-wide"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="portfolio-title"
          >
            <div className="modal-head">
              <div className="fl-head">
                <div className="avatar" aria-hidden="true">
                  {portfolioFreelancer.avatarInitials}
                </div>
                <div>
                  <div className="fl-name-row">
                    <h3 id="portfolio-title">{portfolioFreelancer.name}&apos;s Portfolio</h3>
                    {portfolioFreelancer.isNewbie && (
                      <span className="badge badge-newbie">Newbie</span>
                    )}
                  </div>
                  <p className="muted">
                    {portfolioFreelancer.headline} · {portfolioFreelancer.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setPortfolioFreelancer(null)}
              >
                ×
              </button>
            </div>

            <div className="portfolio-summary">
              <div className="fl-stat-bar">
                <div>
                  <strong>{portfolioFreelancer.rating.toFixed(1)}</strong>
                  <span>Rating</span>
                </div>
                <div>
                  <strong>{portfolioFreelancer.completedWorks}</strong>
                  <span>Completed</span>
                </div>
                <div>
                  <strong>{formatRateFromUsd(portfolioFreelancer.hourlyRate, activeCurrency)}</strong>
                  <span>Rate</span>
                </div>
              </div>

              {portfolioFreelancer.portfolioUrl && (
                <a
                  className="portfolio-site-link"
                  href={portfolioFreelancer.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Full portfolio site</span>
                  <strong>{portfolioFreelancer.portfolioUrl} ↗</strong>
                </a>
              )}
            </div>

            <div className="portfolio-cases">
              <h4>Past work &amp; case studies</h4>
              {portfolioFreelancer.pastWork.length === 0 ? (
                <div className="empty-state portfolio-empty">
                  <p className="muted">
                    Rising newbie — no completed case studies published yet. Great fit for starter projects!
                  </p>
                </div>
              ) : (
                <div className="case-grid">
                  {portfolioFreelancer.pastWork.map((work) => (
                    <article key={work.title} className="case-card">
                      <div className="case-top">
                        <div>
                          <span className="field-tag">
                            {work.year} · {work.role || 'Contributor'}
                          </span>
                          <h5>{work.title}</h5>
                        </div>
                        {work.impact && (
                          <span className="badge badge-confirmed">{work.impact}</span>
                        )}
                      </div>
                      <p className="case-summary">{work.summary}</p>
                      {(work.tags || []).length > 0 && (
                        <div className="skill-row">
                          {work.tags.map((tag) => (
                            <span key={tag} className="skill-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {work.liveUrl && (
                        <a
                          className="case-link"
                          href={work.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Preview project ↗
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPortfolioFreelancer(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const chosen = portfolioFreelancer;
                  setPortfolioFreelancer(null);
                  openAssignModal(chosen);
                }}
              >
                Assign request to {portfolioFreelancer.name.split(' ')[0]}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {modalFreelancer && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => !submitting && setModalFreelancer(null)}
        >
          <motion.div
            className="modal-card"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-title"
          >
            <div className="modal-head">
              <div>
                <h3 id="assign-title">Assign request to {modalFreelancer.name}</h3>
                <p className="muted">
                  {modalFreelancer.field} · {formatRateFromUsd(modalFreelancer.hourlyRate, activeCurrency)}
                  {modalFreelancer.isNewbie ? ' · Newcomer' : ''}
                  {matchProject ? ` · Matched to "${matchProject.title}"` : ''}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setModalFreelancer(null)}
              >
                ×
              </button>
            </div>

            <form className="form" onSubmit={handleAssignSubmit}>
              {formError && (
                <p className="alert alert-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="field">
                <label htmlFor="assign-req-title">Project title</label>
                <input
                  id="assign-req-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="assign-req-budget">
                  Initial budget offer ({activeCurrency})
                </label>
                <div className="money-input-wrap">
                  <span className="money-prefix">
                    {getCurrencySymbol(activeCurrency)}
                  </span>
                  <input
                    id="assign-req-budget"
                    type="number"
                    min="0"
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                  <button
                    type="button"
                    className="money-step-btn"
                    aria-label="Decrease budget"
                    onClick={() => setBudget(String(Math.max(0, (Number(budget) || 0) - 500)))}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="money-step-btn"
                    aria-label="Increase budget"
                    onClick={() => setBudget(String((Number(budget) || 0) + 500))}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="assign-req-desc">Project scope &amp; notes</label>
                <textarea
                  id="assign-req-desc"
                  rows={4}
                  required
                  maxLength={2000}
                  placeholder="Describe deliverables, deadline, and expectations..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalFreelancer(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Assigning...' : 'Send & track request'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </section>
  );
}

export default FreelancersSection;
