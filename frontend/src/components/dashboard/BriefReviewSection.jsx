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

  const confirmedCount = points.filter((p) => p.status === 'confirmed').length;
  const unclearCount = points.filter((p) => p.status === 'unclear').length;
  const missingCount = points.filter((p) => p.status === 'missing').length;

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Brief Review</h2>
          <p className="muted">Paste any client message to verify all 9 scope slots instantly.</p>
        </div>
        {points.length > 0 && (
          <div className="actions">
            <span className="badge badge-confirmed">{confirmedCount} confirmed</span>
            <span className="badge badge-unclear">{unclearCount} unclear</span>
            <span className="badge badge-missing">{missingCount} missing</span>
          </div>
        )}
      </div>

      <div className="br-review-split">
        <form className="card form br-review-left" onSubmit={handleSubmit}>
          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          <div className="field">
            <label htmlFor="dash-request-text">Client message</label>
            <textarea
              id="dash-request-text"
              rows={9}
              maxLength={3000}
              required
              placeholder="Paste a message like: 'Mate, develop me a burger website with menu, online ordering, and Stripe checkout by Feb 15!'"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div className="actions">
            <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
              {loading ? 'Reviewing...' : 'Analyze brief'}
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

        <div className="card br-review-right">
          <div className="snapshot-head">
            <h3>9-Slot Analysis</h3>
            {points.length > 0 && <span className="pill-counter">{points.length} slots</span>}
          </div>

          {limited && (
            <p className="alert alert-note">
              AI temporarily busy — showing rule-based results.
            </p>
          )}

          {points.length === 0 ? (
            <div className="br-review-empty">
              <p className="muted">
                Submit a client message on the left to extract confirmed quotes, spot unclear requirements, and flag missing details.
              </p>
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </section>
  );
}

export default BriefReviewSection;
