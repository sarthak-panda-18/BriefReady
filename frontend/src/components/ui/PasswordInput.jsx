import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const CHECKS = [
  { key: 'length', label: '8 characters or more', test: (v) => v.length >= 8 },
  { key: 'case', label: 'Upper and lower case', test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { key: 'number', label: 'A number', test: (v) => /\d/.test(v) },
  { key: 'symbol', label: 'A symbol', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const LEVELS = [
  { label: 'Empty', bars: 0, color: 'var(--muted)' },
  { label: 'Weak', bars: 1, color: '#ef4444' },
  { label: 'Fair', bars: 2, color: '#f59e0b' },
  { label: 'Good', bars: 3, color: '#10b981' },
  { label: 'Strong', bars: 5, color: '#10b981' },
];

/**
 * Theme-aware PasswordInput:
 * - Always includes an accessible Eye / Eye-Off visibility toggle
 * - When showStrength={true} (registration), renders the animated 5-bar
 *   strength meter, morphing label, and spring-checked requirements list.
 */
export default function PasswordInput({
  id,
  label = 'Password',
  value,
  onChange,
  placeholder = 'Enter your password',
  autoComplete = 'current-password',
  minLength,
  required = false,
  showStrength = false,
}) {
  const [visible, setVisible] = useState(false);

  const results = CHECKS.map((c) => ({ ...c, met: c.test(value || '') }));
  const metCount = results.filter((r) => r.met).length;
  const level = value ? LEVELS[metCount === 0 ? 1 : metCount] : LEVELS[0];

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="br-pw-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={minLength}
          required={required}
          value={value}
          onChange={onChange}
          className="br-pw-input"
        />
        <button
          type="button"
          className="br-pw-eye"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          title={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <path d="m14.12 14.12a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>

      {showStrength && (
        <div className="br-pw-strength">
          {/* 5 animated segmented strength bars */}
          <div className="br-pw-bars" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((idx) => {
              const filled = idx < level.bars;
              return (
                <span key={idx} className="br-pw-bar-track">
                  <motion.span
                    className="br-pw-bar-fill"
                    initial={false}
                    animate={{
                      scaleX: filled ? 1 : 0,
                      backgroundColor: filled ? level.color : 'transparent',
                    }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26, delay: idx * 0.03 }}
                  />
                </span>
              );
            })}
          </div>

          {/* Animated label transition */}
          <div className="br-pw-label-row">
            <AnimatePresence mode="wait">
              <motion.span
                key={level.label}
                className="br-pw-level-label"
                style={{ color: level.color }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {level.label}
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Animated 4-item requirements checklist */}
          <ul className="br-pw-checks">
            {results.map((item) => (
              <li key={item.key} className={`br-pw-check ${item.met ? 'is-met' : ''}`}>
                <motion.span
                  className="br-pw-checkbox"
                  initial={false}
                  animate={{
                    backgroundColor: item.met ? '#10b981' : 'transparent',
                    borderColor: item.met ? '#10b981' : 'var(--border-strong)',
                    scale: item.met ? [0.85, 1.12, 1] : 1,
                  }}
                  transition={{ duration: 0.22 }}
                  aria-hidden="true"
                >
                  {item.met && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#052e1c" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </motion.span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
