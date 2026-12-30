import { useRef, useState } from 'react';

const TICKET_THEMES = [
  { id: 'ember', label: 'Ember', bg: '#c84b26', bg2: '#e26a3c', ink: '#17110d', stub: 'rgba(23,17,13,0.12)', glare: 'rgba(255,232,199,0.55)' },
  { id: 'emerald', label: 'Emerald', bg: '#057a55', bg2: '#10b981', ink: '#041f15', stub: 'rgba(4,31,21,0.14)', glare: 'rgba(209,250,229,0.58)' },
  { id: 'obsidian', label: 'Obsidian', bg: '#18181b', bg2: '#27272a', ink: '#fafafa', stub: 'rgba(255,255,255,0.08)', glare: 'rgba(255,255,255,0.28)' },
  { id: 'indigo', label: 'Indigo', bg: '#3730a3', bg2: '#6366f1', ink: '#f8fafc', stub: 'rgba(255,255,255,0.12)', glare: 'rgba(224,231,255,0.48)' },
  { id: 'crimson', label: 'Crimson', bg: '#9f1239', bg2: '#e11d48', ink: '#fff1f2', stub: 'rgba(255,255,255,0.12)', glare: 'rgba(255,228,230,0.48)' },
];

const DEFAULT_PREFS = {
  themeId: 'ember',
  showProjects: true,
  showSkills: true,
  showWorks: true,
  showStrikes: true,
  customWorks: [],
};

function loadPrefs(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

/**
 * Interactive 3D-tilt holographic notched Member Pass / Profile Ticket
 * for both BriefReady Clients and Freelancers.
 */
export default function MemberTicketCard({
  role = 'client',
  name = 'Member',
  subtitle = '',
  location = 'Remote',
  avatarUrl = '',
  projectsCount = 0,
  completedCount = 0,
  skills = [],
  strikes = 0,
  rating = null,
  storageKey = 'br_ticket_prefs',
}) {
  const cardRef = useRef(null);
  const [prefs, setPrefs] = useState(() => loadPrefs(storageKey));
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [customizing, setCustomizing] = useState(false);

  const activeTheme = TICKET_THEMES.find((t) => t.id === prefs.themeId) || TICKET_THEMES[0];

  function savePrefs(next) {
    setPrefs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }

  function handleMove(e) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  }

  function handleAddWorkImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 150;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 240, 150);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const nextWorks = [...(prefs.customWorks || []).slice(-2), dataUrl];
        savePrefs({ ...prefs, customWorks: nextWorks });
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  const displayName = (name || 'Member').trim().toUpperCase();
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2);
  const workPreviews =
    prefs.customWorks && prefs.customWorks.length > 0
      ? prefs.customWorks
      : ['/hero-cards/02-client.png', '/hero-cards/03-workspace.png', '/hero-cards/06-kanban.png'];

  return (
    <div className="br-ticket-section">
      {/* Perspective wrapper */}
      <div
        className="br-ticket-stage"
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
      >
        <div
          ref={cardRef}
          className={`br-ticket-card ${tilt.active ? 'is-tilting' : ''}`}
          style={{
            background: `linear-gradient(135deg, ${activeTheme.bg} 0%, ${activeTheme.bg2} 100%)`,
            color: activeTheme.ink,
            transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.015 : 1})`,
          }}
        >
          {/* Specular moving foil glare + grain texture */}
          <div
            className="br-ticket-glare"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${activeTheme.glare} 0%, transparent 56%)`,
              opacity: tilt.active ? 0.9 : 0.42,
            }}
            aria-hidden="true"
          />
          <div className="br-ticket-grain" aria-hidden="true" />

          {/* Main Left Pass Area */}
          <div className="br-ticket-main">
            <div className="br-ticket-top">
              <div>
                <p className="br-ticket-eyebrow">BRIEFREADY PRESENTS</p>
                <p className="br-ticket-sub">
                  {role === 'freelancer' ? 'VERIFIED FREELANCER PASS' : 'VERIFIED CLIENT PASS'} · 2026
                </p>
              </div>
              {avatarUrl ? (
                <img className="br-ticket-avatar" src={avatarUrl} alt={name} />
              ) : (
                <div className="br-ticket-avatar br-ticket-avatar-fallback">{initials}</div>
              )}
            </div>

            <div className="br-ticket-identity">
              <h3 className="br-ticket-name">{displayName}</h3>
              {subtitle && <p className="br-ticket-role">{subtitle}</p>}
            </div>

            {/* Dynamic customizable stats row */}
            <div className="br-ticket-stats">
              {prefs.showProjects && (
                <div className="br-ticket-stat">
                  <strong>{projectsCount}</strong>
                  <span>Projects{completedCount > 0 ? ` (${completedCount} done)` : ''}</span>
                </div>
              )}
              {rating !== null && rating !== undefined && (
                <div className="br-ticket-stat">
                  <strong>{Number(rating).toFixed(1)} ★</strong>
                  <span>Rating</span>
                </div>
              )}
              {prefs.showStrikes && (
                <div className="br-ticket-stat">
                  <strong>{strikes}/3</strong>
                  <span>{strikes === 0 ? 'Clean record' : 'Strikes'}</span>
                </div>
              )}
            </div>

            {/* Skills tags */}
            {prefs.showSkills && skills.length > 0 && (
              <div className="br-ticket-skills">
                {skills.slice(0, 5).map((sk) => (
                  <span key={sk} className="br-ticket-skill">
                    {sk}
                  </span>
                ))}
              </div>
            )}

            {/* Previous work thumbnails */}
            {prefs.showWorks && (
              <div className="br-ticket-works">
                {workPreviews.slice(0, 3).map((src, i) => (
                  <img key={i} src={src} alt={`Previous work ${i + 1}`} className="br-ticket-work-img" />
                ))}
              </div>
            )}

            <p className="br-ticket-foot">
              {location || 'REMOTE'} · BRIEFREADY MEMBER
            </p>
          </div>

          {/* Perforated divider with top & bottom semicircular notches */}
          <div className="br-ticket-perforation" aria-hidden="true">
            <span className="br-ticket-notch br-notch-top" />
            <span className="br-ticket-dash" />
            <span className="br-ticket-notch br-notch-bottom" />
          </div>

          {/* Vertical Stub on Right */}
          <div className="br-ticket-stub" style={{ background: activeTheme.stub }} aria-hidden="true">
            <span className="br-ticket-stub-text">
              {role === 'freelancer' ? 'PRO HUB' : 'CLIENT'}
            </span>
            <span className="br-ticket-stub-year">2026</span>
          </div>
        </div>
      </div>

      {/* Live Customization Bar */}
      <div className="br-ticket-controls">
        <div className="br-ticket-swatches">
          {TICKET_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`br-swatch ${prefs.themeId === t.id ? 'active' : ''}`}
              style={{ background: `linear-gradient(135deg, ${t.bg}, ${t.bg2})` }}
              onClick={() => savePrefs({ ...prefs, themeId: t.id })}
              title={`${t.label} pass theme`}
              aria-label={`${t.label} pass theme`}
            />
          ))}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setCustomizing((v) => !v)}
        >
          {customizing ? 'Done customizing' : 'Customize pass'}
        </button>
      </div>

      {customizing && (
        <div className="br-ticket-drawer">
          <div className="br-ticket-toggles">
            {[
              ['showProjects', 'Show projects count'],
              ['showSkills', 'Show skills / fields'],
              ['showWorks', 'Show previous work images'],
              ['showStrikes', 'Show strike count'],
            ].map(([key, label]) => (
              <label key={key} className="br-ticket-toggle-item">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => savePrefs({ ...prefs, [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="br-ticket-work-upload">
            <label className="btn btn-secondary btn-sm file-btn">
              Add work preview
              <input type="file" accept="image/*" hidden onChange={handleAddWorkImage} />
            </label>
            {prefs.customWorks?.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => savePrefs({ ...prefs, customWorks: [] })}
              >
                Reset images
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
