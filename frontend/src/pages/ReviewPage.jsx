import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, getHomePathForRole } from '../context/AuthContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import AiPromptComposer from '../components/ui/AiPromptComposer.jsx';
import GeneratingOrb from '../components/ui/GeneratingOrb.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import { useTheme } from '../hooks/useTheme.js';

function ReviewPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [text, setText] = useState('');
  const [points, setPoints] = useState([]);
  const [limited, setLimited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ mode: 'review', text }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not review this request.');
      }

      setPoints(Array.isArray(data.points) ? data.points : []);
      setLimited(Boolean(data.limited));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  }

  const confirmedCount = points.filter((p) => p.status === 'confirmed').length;
  const unclearCount = points.filter((p) => p.status === 'unclear').length;
  const missingCount = points.filter((p) => p.status === 'missing').length;

  return (
    <div className="br-review-page">
      <header className="br-landing-nav">
        <div className="br-landing-nav-inner">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandLogo variant="inline" />
          </Link>
          <div className="actions">
            <SkyThemeToggle theme={theme} onToggle={toggleTheme} />
            {user ? (
              <Link className="btn btn-secondary btn-sm" to={getHomePathForRole(user.role)}>
                Dashboard
              </Link>
            ) : (
              <Link className="btn btn-secondary btn-sm" to="/login">
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="br-review-container">
        <div>
          <p className="br-eyebrow">Guest Brief Analyzer · No login required</p>
          <h1 style={{ margin: 0, fontSize: 32, letterSpacing: '-0.02em' }}>Try Brief Review</h1>
          <p className="muted" style={{ margin: '8px 0 0', maxWidth: 560 }}>
            Paste any raw client message. Emails and phone numbers are redacted before analysis across all 9 project slots.
          </p>
        </div>

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        <AiPromptComposer
          value={text}
          onChange={setText}
          onSubmit={handleSubmit}
          isLoading={loading}
          rows={5}
          maxLength={3000}
          placeholder="Mate, develop me a burger website! Needs a menu page, online ordering, maybe table booking, and launch by Feb 15."
          submitLabel="Review request"
          badgeLeft="Groq AI · PII Redacted"
          badgeRight={`${text.length} / 3000`}
          footerHint="Click mic to dictate"
        />

        {loading && (
          <div className="card" style={{ padding: 24 }}>
            <GeneratingOrb label="Reviewing" size={112} />
          </div>
        )}

        {limited && points.length > 0 && (
          <div className="br-alert-amber" role="status">
            <span>
              Rule-based fallback active while LLM quota is unavailable. Unknown values are marked &ldquo;To be confirmed&rdquo;.
            </span>
          </div>
        )}

        {points.length > 0 && (
          <section className="card" style={{ padding: 24 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>9-Slot Verification Breakdown</h2>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: 'var(--muted)',
                }}
              >
                {confirmedCount} Confirmed · {unclearCount} Unclear · {missingCount} Missing
              </span>
            </div>

            <ul className="br-review-grid">
              {points.map((point) => (
                <li key={point.id} className="br-review-slot">
                  <div className="point-head" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{point.label}</strong>
                    <span className={`badge badge-${point.status}`}>
                      {point.status.charAt(0).toUpperCase() + point.status.slice(1)}
                    </span>
                  </div>
                  {point.quote && (
                    <p className="quote" style={{ margin: '8px 0 0', fontSize: 13 }}>
                      Quote: &ldquo;{point.quote}&rdquo;
                    </p>
                  )}
                  {point.question && (
                    <p className="question" style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                      Ask: {point.question}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

export default ReviewPage;
