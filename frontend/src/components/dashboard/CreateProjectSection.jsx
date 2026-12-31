import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CATEGORY_CATALOG, CURRENCIES, getDefaultCurrency } from '../../constants/catalog.js';
import { CheckIcon, PlusIcon } from '../Icons.jsx';
import { AnimatedSelect } from '../ui/AnimatedSelect.jsx';
import DeadlinePicker from '../ui/DeadlinePicker.jsx';

const CATEGORY_NAMES = Object.keys(CATEGORY_CATALOG);

function CreateProjectSection({ onCreateAndApprove }) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [customSkill, setCustomSkill] = useState('');
  const [budget, setBudget] = useState('1000');
  const lockedCurrency = getDefaultCurrency();
  const [currency, setCurrency] = useState(lockedCurrency || 'USD');
  const [deadline, setDeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [goals, setGoals] = useState('');
  const [constraints, setConstraints] = useState('');
  const [openQuestions, setOpenQuestions] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableSubcategories = Array.from(
    new Set(categories.flatMap((c) => CATEGORY_CATALOG[c]?.subcategories || []))
  );
  const availableSkills = Array.from(
    new Set(categories.flatMap((c) => CATEGORY_CATALOG[c]?.skills || []))
  );

  function addCustomSkill() {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  }

  function toggleItem(list, setList, value) {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  }

  function handleNextFromCategories() {
    setError('');
    if (categories.length === 0) {
      setError('Select at least one category to continue.');
      return;
    }
    setStep(2);
  }

  async function handleGenerateBrief() {
    setError('');
    if (!title.trim() || !originalText.trim()) {
      setError('Enter a project title and client request message.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ mode: 'review', text: originalText }),
      });
      const data = await res.json().catch(() => ({}));
      const points = Array.isArray(data.points) ? data.points : [];

      const confirmed = points.filter((p) => p.status === 'confirmed');
      const questions = points
        .filter((p) => p.status !== 'confirmed' && p.question)
        .map((p) => p.question);

      setSummary(
        confirmed.length > 0
          ? confirmed.map((p) => `${p.label}: "${p.quote}"`).join('\n')
          : originalText.trim()
      );
      setGoals(`Deliver a verified ${categories.join(' & ')} solution.`);
      setConstraints('Unknown values remain marked "To be confirmed".');
      setOpenQuestions(questions);

      const initialDeliverables =
        subcategories.length > 0
          ? subcategories.map((sub) => ({ title: `${sub} milestone`, status: 'todo' }))
          : [{ title: `${categories[0]} core deliverable`, status: 'todo' }];
      setDeliverables(initialDeliverables);

      setStep(3);
    } catch {
      setSummary(originalText.trim());
      setGoals(`Deliver a verified ${categories.join(' & ')} solution.`);
      setDeliverables([{ title: `${categories[0]} core deliverable`, status: 'todo' }]);
      setStep(3);
    } finally {
      setGenerating(false);
    }
  }

  function addDeliverable() {
    if (!newDeliverable.trim()) return;
    setDeliverables((prev) => [...prev, { title: newDeliverable.trim(), status: 'todo' }]);
    setNewDeliverable('');
  }

  async function handleSave(approve) {
    setError('');
    setSubmitting(true);
    try {
      await onCreateAndApprove(
        {
          title: title.trim(),
          originalText: originalText.trim(),
          categories,
          subcategories,
          skills,
          budget: Number(budget) || 0,
          currency: lockedCurrency || currency,
          deadline,
          brief: { summary, goals, constraints, openQuestions },
          deliverables,
        },
        approve
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Create Project</h2>
          <p className="muted">Verify categories, edit brief, approve Scope v1.</p>
        </div>
        <div className="wizard-steps">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              className={`wizard-pill ${step === n ? 'active' : step > n ? 'done' : ''}`}
              onClick={() => {
                if (n < step) setStep(n);
              }}
              style={{ cursor: n < step ? 'pointer' : 'default' }}
            >
              {step > n ? <CheckIcon width={12} height={12} /> : null}
              <span>
                {n}. {n === 1 ? 'Categories' : n === 2 ? 'Skills & Request' : 'Final Brief'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
      {step === 1 && (
        <motion.div
          key="step-1"
          className="card form"
          initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <h3>Select one or more categories</h3>
          <div className="chip-grid">
            {CATEGORY_NAMES.map((cat) => {
              const active = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  className={`select-tile ${active ? 'active' : ''}`}
                  onClick={() => toggleItem(categories, setCategories, cat)}
                >
                  <span>{cat}</span>
                  {active && <CheckIcon width={14} height={14} />}
                </button>
              );
            })}
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNextFromCategories}
            >
              Continue ({categories.length} selected)
            </button>
          </div>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div
          key="step-2"
          className="card form"
          initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="br-create-step2-grid">
            {/* Left column: core project details */}
            <div className="br-create-col-left">
              <div className="field">
                <label>Subcategories</label>
                <div className="filter-chips">
                  {availableSubcategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      className={`chip ${subcategories.includes(sub) ? 'active' : ''}`}
                      onClick={() => toggleItem(subcategories, setSubcategories, sub)}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="cp-custom-skill">Specific skills (type your own or pick quick options)</label>
                <div className="thread-inputs" style={{ marginBottom: '0.5rem' }}>
                  <input
                    id="cp-custom-skill"
                    type="text"
                    autoComplete="off"
                    placeholder="Type a skill (e.g. Next.js, Tailwind, Razorpay)..."
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={addCustomSkill}
                  >
                    <PlusIcon width={14} height={14} /> Add
                  </button>
                </div>
                <div className="filter-chips">
                  {Array.from(new Set([...availableSkills, ...skills])).map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      className={`chip ${skills.includes(sk) ? 'active' : ''}`}
                      onClick={() => toggleItem(skills, setSkills, sk)}
                    >
                      {sk}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="cp-title">Project title</label>
                <input
                  id="cp-title"
                  type="text"
                  autoComplete="off"
                  placeholder="Burger Shop Website"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="br-budget-pair">
                {!lockedCurrency && (
                  <div className="field">
                    <label htmlFor="cp-currency">Currency</label>
                    <AnimatedSelect
                      id="cp-currency"
                      value={currency}
                      onChange={setCurrency}
                      options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
                    />
                  </div>
                )}
                <div className="field">
                  <label htmlFor="cp-budget">Budget ({lockedCurrency || currency})</label>
                  <input
                    id="cp-budget"
                    type="number"
                    min="0"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="cp-request">Client project request</label>
                <textarea
                  id="cp-request"
                  rows={5}
                  maxLength={3000}
                  placeholder="Paste the raw client request..."
                  value={originalText}
                  onChange={(e) => setOriginalText(e.target.value)}
                />
              </div>
            </div>

            {/* Right column: Animated Calendar Range + Glowing Time Selection Picker */}
            <div className="br-create-col-right">
              <DeadlinePicker value={deadline} onChange={setDeadline} />
            </div>
          </div>

          <div className="actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setStep(1)}
            >
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={generating}
              onClick={handleGenerateBrief}
            >
              {generating ? 'Generating brief...' : 'Generate final brief'}
            </button>
          </div>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div
          key="step-3"
          className="card form"
          initial={{ opacity: 0, x: 20, filter: 'blur(4px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: -20, filter: 'blur(4px)' }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <h3>Editable final brief &amp; deliverables</h3>

          <div className="field">
            <label htmlFor="cp-summary">Brief summary</label>
            <textarea
              id="cp-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="profile-grid">
            <div className="field">
              <label htmlFor="cp-goals">Goals</label>
              <input
                id="cp-goals"
                type="text"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="cp-constraints">Constraints</label>
              <input
                id="cp-constraints"
                type="text"
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Deliverables</label>
            <ul className="deliv-edit-list">
              {deliverables.map((d, idx) => (
                <li key={`${d.title}-${idx}`}>
                  <span>{d.title}</span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() =>
                      setDeliverables((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="thread-inputs">
              <input
                type="text"
                placeholder="Add deliverable..."
                value={newDeliverable}
                onChange={(e) => setNewDeliverable(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addDeliverable();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={addDeliverable}
              >
                <PlusIcon width={14} height={14} /> Add
              </button>
            </div>
          </div>

          <div className="actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setStep(2)}
            >
              Back
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={submitting}
              onClick={() => handleSave(false)}
            >
              Save draft
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={submitting}
              onClick={() => handleSave(true)}
            >
              {submitting ? 'Approving...' : 'Approve brief (v1)'}
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </section>
  );
}

export default CreateProjectSection;
