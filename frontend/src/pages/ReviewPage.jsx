import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';

function ReviewPage() {
  const { user } = useAuth();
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

  return (
    <main className="page">
      <header className="top-bar">
        <div>
          <BrandLogo variant="inline" />
          <p className="muted">
            Paste a client&apos;s project request to see what is confirmed, unclear, or missing.
          </p>
        </div>
        <div className="actions">
          {user ? (
            <Link className="btn btn-secondary" to="/dashboard">
              Dashboard
            </Link>
          ) : (
            <Link className="btn btn-secondary" to="/login">
              Log in
            </Link>
          )}
        </div>
      </header>

      <form className="card form" onSubmit={handleSubmit}>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        <div className="field">
          <label htmlFor="request-text">Client message</label>
          <textarea
            id="request-text"
            rows={5}
            maxLength={3000}
            required
            placeholder="Mate, develop me a burger website!"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Reviewing...' : 'Review request'}
        </button>
      </form>

      {points.length > 0 && (
        <section className="card">
          <h2>Review results</h2>
          {limited && (
            <p className="alert alert-note">
              AI is temporarily unavailable — showing rule-based results.
            </p>
          )}
          <ul className="points-list">
            {points.map((point) => (
              <li key={point.id} className={`point point-${point.status}`}>
                <div className="point-head">
                  <strong>{point.label}</strong>
                  <span className={`badge badge-${point.status}`}>{point.status}</span>
                </div>
                {point.quote && <p className="quote">&ldquo;{point.quote}&rdquo;</p>}
                {point.question && <p className="question">Question: {point.question}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default ReviewPage;
