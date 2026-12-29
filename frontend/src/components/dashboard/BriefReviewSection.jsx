import { useState } from 'react';
import { motion } from 'motion/react';

function BriefReviewSection() {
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
    <section>
      <div className="section-header">
        <div>
          <h2>Brief Review</h2>
          <p className="muted">Paste a client message to check scope.</p>
        </div>
      </div>

      <form className="card form" onSubmit={handleSubmit}>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        <div className="field">
          <label htmlFor="dash-request-text">Client message</label>
          <textarea
            id="dash-request-text"
            rows={4}
            maxLength={3000}
            required
            placeholder="Mate, develop me a burger website!"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div className="actions">
          <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
            {loading ? 'Reviewing...' : 'Review request'}
          </button>
          {points.length > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              type="button"
              onClick={() => {
                setText('');
                setPoints([]);
                setLimited(false);
              }}
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {points.length > 0 && (
        <section className="card">
          <h3>Review results</h3>
          {limited && (
            <p className="alert alert-note">
              AI temporarily busy — showing rule-based results.
            </p>
          )}
          <ul className="points-list">
            {points.map((point, index) => (
              <motion.li
                key={point.id}
                className={`point point-${point.status}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.25) }}
              >
                <div className="point-head">
                  <strong>{point.label}</strong>
                  <span className={`badge badge-${point.status}`}>{point.status}</span>
                </div>
                {point.quote && <p className="quote">&ldquo;{point.quote}&rdquo;</p>}
                {point.question && <p className="question">{point.question}</p>}
              </motion.li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

export default BriefReviewSection;
