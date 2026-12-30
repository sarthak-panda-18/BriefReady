import { useEffect, useState } from 'react';
import { INDUSTRIES, POPULAR_LOCATIONS } from '../../constants/catalog.js';
import { AnimatedSelect } from '../ui/AnimatedSelect.jsx';
import MemberTicketCard from '../ui/MemberTicketCard.jsx';
import ProfileStatsSidebar from '../ui/ProfileStatsSidebar.jsx';

function ProfileSection({ user, projects = [], onSaveProfile }) {
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [accountType, setAccountType] = useState(user?.accountType || 'individual');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [industry, setIndustry] = useState(user?.industry || INDUSTRIES[0]);
  const [location, setLocation] = useState(user?.location || '');
  const [locOpen, setLocOpen] = useState(false);
  const [bio, setBio] = useState(user?.bio || '');

  const filteredLocations = POPULAR_LOCATIONS.filter((loc) =>
    loc.toLowerCase().includes(location.trim().toLowerCase())
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setAvatarUrl(user?.avatarUrl || '');
    setAccountType(user?.accountType || 'individual');
    setCompanyName(user?.companyName || '');
    setIndustry(user?.industry || INDUSTRIES[0]);
    setLocation(user?.location || '');
    setBio(user?.bio || '');
  }, [user]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Resize & compress to a crisp 256x256 JPEG so any photo saves cleanly under 30 KB.
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.82));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        avatarUrl,
        accountType,
        companyName: accountType === 'company' ? companyName : '',
        industry,
        location,
        bio,
      });
    } finally {
      setSaving(false);
    }
  }

  const initials = (name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const activeCount = projects.filter((p) => ['approved', 'negotiating', 'in_progress'].includes(p.status)).length;
  const completionChecks = [
    { label: 'Add full name', ok: Boolean(name.trim()) },
    { label: 'Upload profile photo', ok: Boolean(avatarUrl) },
    { label: 'Set location', ok: Boolean(location.trim()) },
    { label: 'Write a short bio', ok: Boolean(bio.trim()) },
    { label: 'Select specialty fields', ok: (user?.preferredFields || []).length > 0 },
  ];
  const completionPct = Math.round(
    (completionChecks.filter((c) => c.ok).length / completionChecks.length) * 100
  );
  const missingItems = completionChecks.filter((c) => !c.ok).map((c) => c.label);

  return (
    <section className="section-animate br-profile-shell">
      <div className="section-header">
        <div>
          <h2>Profile</h2>
          <p className="muted">Your customizable BriefReady pass, statistics, and account details.</p>
        </div>
      </div>

      <div className="br-client-profile-grid">
        <form className="card profile-form br-client-profile-left" onSubmit={handleSubmit}>
        <div className="profile-avatar-row">
          {avatarUrl ? (
            <img className="profile-avatar-lg" src={avatarUrl} alt={name} />
          ) : (
            <div className="profile-avatar-lg avatar-fallback">{initials}</div>
          )}

          <div className="profile-avatar-controls">
            <div className="actions">
              <label className="btn btn-secondary btn-sm file-btn">
                Upload image
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleFileChange}
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAvatarUrl('')}
                >
                  Remove
                </button>
              )}
            </div>
            <p className="muted">PNG or JPG up to 300 KB.</p>
          </div>
        </div>

        <div className="profile-grid">
          <div className="field">
            <label htmlFor="prof-name">Full name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field c-select">
            <label htmlFor="prof-location">Location</label>
            <input
              id="prof-location"
              type="text"
              placeholder="Start typing city or country..."
              autoComplete="off"
              value={location}
              onFocus={() => setLocOpen(true)}
              onBlur={() => setTimeout(() => setLocOpen(false), 150)}
              onChange={(e) => {
                setLocation(e.target.value);
                setLocOpen(true);
              }}
            />
            {locOpen && filteredLocations.length > 0 && (
              <ul className="c-select-menu" data-lenis-prevent role="listbox">
                {filteredLocations.map((loc) => (
                  <li key={loc} role="option" aria-selected={loc === location}>
                    <button
                      type="button"
                      className={`c-select-option ${loc === location ? 'selected' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setLocation(loc);
                        setLocOpen(false);
                      }}
                    >
                      <span>{loc}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="field">
          <label>Account type</label>
          <div className="segmented-toggle" role="radiogroup" aria-label="Account type">
            <button
              type="button"
              className={`seg-btn ${accountType === 'individual' ? 'active' : ''}`}
              onClick={() => setAccountType('individual')}
            >
              Individual
            </button>
            <button
              type="button"
              className={`seg-btn ${accountType === 'company' ? 'active' : ''}`}
              onClick={() => setAccountType('company')}
            >
              Company
            </button>
          </div>
        </div>

        <div className="profile-grid">
          {accountType === 'company' && (
            <div className="field">
              <label htmlFor="prof-company">Company name</label>
              <input
                id="prof-company"
                type="text"
                placeholder="Acme Studio"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="prof-industry">Industry</label>
            <AnimatedSelect
              id="prof-industry"
              value={industry}
              onChange={setIndustry}
              options={INDUSTRIES.map((i) => ({ value: i, label: i }))}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="prof-bio">Short bio</label>
          <textarea
            id="prof-bio"
            rows={3}
            maxLength={400}
            placeholder="What kind of projects do you usually hire for?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div className="actions">
          <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
        </form>

        <aside className="br-client-profile-right">
          <MemberTicketCard
            role="client"
            name={name || user?.name}
            subtitle={accountType === 'company' && companyName ? `${companyName} · ${industry}` : industry}
            location={location || user?.location || 'Remote'}
            avatarUrl={avatarUrl}
            projectsCount={projects.length}
            completedCount={completedCount}
            skills={user?.preferredFields || []}
            strikes={user?.strikes || 0}
            storageKey={`br_ticket_client_${user?.id || 'me'}`}
          />
          <ProfileStatsSidebar
            role="client"
            completionPercent={completionPct}
            missingItems={missingItems}
            strikes={user?.strikes || 0}
            stats={[
              { label: 'Total projects', value: projects.length },
              { label: 'Active', value: activeCount },
              { label: 'Completed', value: completedCount },
              { label: 'Fields picked', value: (user?.preferredFields || []).length },
            ]}
          />
        </aside>
      </div>
    </section>
  );
}

export default ProfileSection;
