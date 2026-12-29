import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import FieldsSection from '../components/dashboard/FieldsSection.jsx';
import FreelancersSection from '../components/dashboard/FreelancersSection.jsx';
import TrackingSection from '../components/dashboard/TrackingSection.jsx';
import StrikesSection from '../components/dashboard/StrikesSection.jsx';
import BriefReviewSection from '../components/dashboard/BriefReviewSection.jsx';
import OverviewSection from '../components/dashboard/OverviewSection.jsx';
import ProfileSection from '../components/dashboard/ProfileSection.jsx';
import CreateProjectSection from '../components/dashboard/CreateProjectSection.jsx';
import WorkspaceSection from '../components/dashboard/WorkspaceSection.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { SidebarSubmenu } from '../components/ui/SidebarSubmenu.jsx';
import {
  ActivityIcon,
  FileTextIcon,
  GridIcon,
  LayersIcon,
  LogOutIcon,
  MoonIcon,
  PanelLeftIcon,
  PlusIcon,
  ShieldIcon,
  SunIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import { useTheme } from '../hooks/useTheme.js';
import { formatMoney } from '../constants/catalog.js';

const DEFAULT_FILTERS = {
  q: '',
  field: 'all',
  minRating: '0',
  newbiesOnly: false,
  sort: 'rating',
};

const TAB_LABELS = {
  overview: 'Overview',
  create: 'New Project',
  projects: 'Project Workspace',
  fields: 'Fields of Interest',
  freelancers: 'Find Freelancers',
  tracking: 'Request Tracking',
  profile: 'Profile',
  strikes: 'Trust & Safety',
  review: 'Brief Review',
};

function DashboardPage({ onReplayIntro }) {
  const { user, setUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const activeTab =
    tabFromUrl && Object.prototype.hasOwnProperty.call(TAB_LABELS, tabFromUrl)
      ? tabFromUrl
      : 'overview';

  function setActiveTab(nextTab) {
    setSearchParams({ tab: nextTab });
  }

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedFields, setSelectedFields] = useState(user?.preferredFields || []);
  const [savingFields, setSavingFields] = useState(false);

  const [fields, setFields] = useState([]);
  const [freelancers, setFreelancers] = useState([]);
  const [loadingFreelancers, setLoadingFreelancers] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [activity, setActivity] = useState([]);

  const [toast, setToast] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }

  useEffect(() => {
    setSelectedFields(user?.preferredFields || []);
  }, [user?.preferredFields]);

  useEffect(() => {
    let cancelled = false;
    async function loadFreelancers() {
      setLoadingFreelancers(true);
      try {
        const params = new URLSearchParams();
        if (filters.field && filters.field !== 'all') params.set('field', filters.field);
        if (filters.q.trim()) params.set('q', filters.q.trim());
        if (Number(filters.minRating) > 0) params.set('minRating', String(filters.minRating));
        if (filters.newbiesOnly) params.set('newbiesOnly', 'true');
        if (filters.sort) params.set('sort', filters.sort);

        const res = await fetch(`/api/freelancers?${params.toString()}`, {
          credentials: 'include',
        });
        const data = await res.json();
        if (!cancelled && res.ok) {
          setFields(data.fields || []);
          setFreelancers(data.freelancers || []);
        }
      } catch {
        if (!cancelled) showToast('Could not load freelancers.', 'error');
      } finally {
        if (!cancelled) setLoadingFreelancers(false);
      }
    }
    loadFreelancers();
    return () => {
      cancelled = true;
    };
  }, [filters]);

  async function refreshActivity() {
    try {
      const res = await fetch('/api/profile/activity', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setActivity(data.activity || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!user || user.banned) return;
    let cancelled = false;

    async function loadWorkspaceData() {
      setLoadingRequests(true);
      setLoadingProjects(true);
      try {
        const [reqRes, projRes, actRes] = await Promise.all([
          fetch('/api/requests', { credentials: 'include' }),
          fetch('/api/client-projects', { credentials: 'include' }),
          fetch('/api/profile/activity', { credentials: 'include' }),
        ]);
        const [reqData, projData, actData] = await Promise.all([
          reqRes.json().catch(() => ({})),
          projRes.json().catch(() => ({})),
          actRes.json().catch(() => ({})),
        ]);
        if (!cancelled) {
          if (reqRes.ok) setRequests(reqData.requests || []);
          if (projRes.ok) setProjects(projData.projects || []);
          if (actRes.ok) setActivity(actData.activity || []);
        }
      } finally {
        if (!cancelled) {
          setLoadingRequests(false);
          setLoadingProjects(false);
        }
      }
    }

    loadWorkspaceData();
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.banned]);

  function handleToggleField(fieldName) {
    setSelectedFields((prev) =>
      prev.includes(fieldName)
        ? prev.filter((item) => item !== fieldName)
        : [...prev, fieldName]
    );
  }

  async function handleSaveFields() {
    setSavingFields(true);
    try {
      const res = await fetch('/api/auth/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ preferredFields: selectedFields }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save fields.');
      setUser(data.user);
      showToast('Fields saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSavingFields(false);
    }
  }

  async function handleSaveProfile(payload) {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not update profile.', 'error');
      return;
    }
    setUser(data.user);
    refreshActivity();
    showToast('Profile saved.');
  }

  async function handleCreateAndApproveProject(payload, approve) {
    const res = await fetch('/api/client-projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not create project.');
    let project = data.project;

    if (approve) {
      const appRes = await fetch(`/api/client-projects/${project.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ note: 'Initial approved brief (v1)' }),
      });
      const appData = await appRes.json().catch(() => ({}));
      if (appRes.ok && appData.project) project = appData.project;
    }

    setProjects((prev) => [project, ...prev]);
    refreshActivity();
    setActiveTab('projects');
    showToast(approve ? 'Project created & approved as v1.' : 'Project saved as draft.');
  }

  function handleRefreshProject(updated) {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    refreshActivity();
  }

  function handleExploreField(fieldName) {
    setFilters({ ...DEFAULT_FILTERS, field: fieldName });
    setActiveTab('freelancers');
  }

  async function handleAssignRequest(payload) {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to assign request.');
    setRequests((prev) => [data.request, ...prev]);
    setActiveTab('tracking');
    showToast(`Request assigned to ${data.request.freelancer?.name || 'freelancer'}.`);
  }

  async function handleUpdateStatus(requestId, status) {
    const res = await fetch(`/api/requests/${requestId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not update status.', 'error');
      return;
    }
    setRequests((prev) =>
      prev.map((item) => (item.id === requestId ? data.request : item))
    );
    showToast(`Status updated to ${status.replace('_', ' ')}.`);
  }

  async function handleSendMessage(requestId, body) {
    const res = await fetch(`/api/requests/${requestId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not post message.', 'error');
      return;
    }
    setRequests((prev) =>
      prev.map((item) => (item.id === requestId ? data.request : item))
    );
    showToast(
      typeof body.offerAmount === 'number'
        ? `Offer updated to ${formatMoney(body.offerAmount, data.request.currency)}.`
        : 'Message posted.'
    );
  }

  async function handleSimulatePriceRequest(requestId) {
    const res = await fetch(`/api/requests/${requestId}/price-request/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not simulate price request.', 'error');
      return;
    }
    setRequests((prev) =>
      prev.map((item) => (item.id === requestId ? data.request : item))
    );
    showToast('Freelancer requested a higher price.');
  }

  async function handleRespondPriceRequest(requestId, body) {
    const res = await fetch(`/api/requests/${requestId}/price-request`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not update budget.', 'error');
      return;
    }
    setRequests((prev) =>
      prev.map((item) => (item.id === requestId ? data.request : item))
    );
    showToast(
      body.action === 'approve'
        ? `Budget updated to ${formatMoney(data.request.budget, data.request.currency)}.`
        : 'Price request declined — budget unchanged.'
    );
  }

  async function handleSimulateStrike(reason) {
    const res = await fetch('/api/auth/strikes/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reason }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.user) {
      setUser(data.user);
      if (data.user.banned) {
        showToast('3 strikes reached — account suspended.', 'error');
      } else {
        showToast(`Strike ${data.user.strikes}/3 recorded.`, 'error');
      }
    } else if (!res.ok) {
      showToast(data.error || 'Could not record strike.', 'error');
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  if (user?.banned) {
    return (
      <main className="ban-screen">
        <div className="ban-card">
          <div className="ban-icon" aria-hidden="true">!</div>
          <h1>Account Suspended</h1>
          <p className="muted">
            Your account reached <strong>3 / 3 fake-request strikes</strong> and is locked. Contact support to appeal.
          </p>
          {(user.strikeHistory || []).length > 0 && (
            <ul className="strike-log ban-log">
              {user.strikeHistory.map((item, idx) => (
                <li key={`${item.createdAt}-${idx}`}>
                  <strong>Strike {idx + 1}</strong>
                  <span>{item.reason}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Return to Login
          </button>
        </div>
      </main>
    );
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarSections = [
    {
      title: 'Workspace',
      tone: 'var(--accent)',
      items: [
        { key: 'overview', label: 'Overview', icon: <GridIcon /> },
        { key: 'projects', label: 'Projects', icon: <LayersIcon />, count: projects.length },
        { key: 'create', label: 'New Project', icon: <PlusIcon /> },
        { key: 'freelancers', label: 'Freelancers', icon: <UsersIcon />, count: freelancers.length },
        { key: 'tracking', label: 'Tracking', icon: <ActivityIcon />, count: requests.length },
      ],
    },
    {
      title: 'Account & Safety',
      tone: 'var(--ink)',
      items: [
        { key: 'fields', label: 'Fields', icon: <GridIcon />, count: selectedFields.length },
        { key: 'profile', label: 'Profile', icon: <UsersIcon /> },
        {
          key: 'strikes',
          label: 'Trust & Safety',
          icon: <ShieldIcon />,
          count: `${user?.strikes || 0}/3`,
          warn: (user?.strikes || 0) > 0,
        },
        { key: 'review', label: 'Brief Review', icon: <FileTextIcon /> },
      ],
    },
  ];

  return (
    <div className={`workspace ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <motion.aside
        className="sidebar"
        animate={{ width: sidebarCollapsed ? 68 : 264 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        onMouseEnter={() => setSidebarCollapsed(false)}
      >
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onReplayIntro && onReplayIntro()}
            title="Replay BR intro"
          >
            <BrandLogo variant="inline" collapsed={sidebarCollapsed} />
          </button>
        </div>

        {sidebarCollapsed ? (
          <nav className="sidebar-nav" aria-label="Dashboard sections">
            {sidebarSections.map((sec) => {
              const isGroupActive = sec.items.some((i) => i.key === activeTab);
              const firstKey = sec.items[0].key;
              const SectionIcon = sec.title === 'Workspace' ? GridIcon : ShieldIcon;
              return (
                <button
                  key={sec.title}
                  type="button"
                  className={`nav-item ${isGroupActive ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(firstKey);
                    setSidebarCollapsed(false);
                  }}
                  title={sec.title}
                >
                  {isGroupActive && (
                    <motion.span
                      layoutId="collapsed-active-pill"
                      className="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className="nav-label">
                    <SectionIcon />
                  </span>
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="sidebar-submenu-wrap">
            <SidebarSubmenu
              sections={sidebarSections}
              activeKey={activeTab}
              onSelect={(item) => setActiveTab(item.key)}
            />
          </div>
        )}

        <div className="sidebar-footer">
          <button
            type="button"
            className="user-chip user-chip-btn"
            title="Open Profile"
            onClick={() => setActiveTab('profile')}
          >
            {user?.avatarUrl ? (
              <img className="avatar avatar-sm" src={user.avatarUrl} alt={user.name} style={{ objectFit: 'cover' }} />
            ) : (
              <span className="avatar avatar-sm">{initials}</span>
            )}
            {!sidebarCollapsed && (
              <div className="user-meta">
                <strong>{user?.name}</strong>
                <small>{user?.email}</small>
              </div>
            )}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-block"
            disabled={loggingOut}
            onClick={handleLogout}
            title="Log out"
          >
            <LogOutIcon />
            {!sidebarCollapsed && (loggingOut ? 'Logging out...' : 'Log out')}
          </button>
        </div>
      </motion.aside>

      <div
        className="workspace-content"
        onMouseEnter={() => setSidebarCollapsed(true)}
      >
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <PanelLeftIcon />
            </button>
            <div className="breadcrumb">
              <span className="muted">BriefReady</span>
              <span className="sep">/</span>
              <strong>{TAB_LABELS[activeTab]}</strong>
            </div>
          </div>
          <div className="topbar-right actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </header>

        <main className="workspace-main">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 14, scale: 0.99, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, scale: 0.99, filter: 'blur(4px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewSection
                  user={user}
                  projects={projects}
                  freelancers={freelancers}
                  activity={activity}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'create' && (
                <CreateProjectSection onCreateAndApprove={handleCreateAndApproveProject} />
              )}

              {activeTab === 'projects' && (
                <WorkspaceSection
                  projects={projects}
                  loading={loadingProjects}
                  onGoCreate={() => setActiveTab('create')}
                  onRefreshProject={handleRefreshProject}
                  showToast={showToast}
                />
              )}

              {activeTab === 'fields' && (
                <FieldsSection
                  selectedFields={selectedFields}
                  onToggleField={handleToggleField}
                  onSaveFields={handleSaveFields}
                  saving={savingFields}
                  onExploreField={handleExploreField}
                />
              )}

              {activeTab === 'freelancers' && (
                <FreelancersSection
                  freelancers={freelancers}
                  fields={fields}
                  loading={loadingFreelancers}
                  filters={filters}
                  projects={projects}
                  onChangeFilter={(key, value) =>
                    setFilters((prev) => ({ ...prev, [key]: value }))
                  }
                  onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                  onAssignRequest={handleAssignRequest}
                />
              )}

              {activeTab === 'tracking' && (
                <TrackingSection
                  requests={requests}
                  loading={loadingRequests}
                  onUpdateStatus={handleUpdateStatus}
                  onSendMessage={handleSendMessage}
                  onSimulatePriceRequest={handleSimulatePriceRequest}
                  onRespondPriceRequest={handleRespondPriceRequest}
                  onGoToFreelancers={() => setActiveTab('freelancers')}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileSection user={user} onSaveProfile={handleSaveProfile} />
              )}

              {activeTab === 'strikes' && (
                <StrikesSection
                  user={user}
                  freelancers={freelancers}
                  onSimulateStrike={handleSimulateStrike}
                  showToast={showToast}
                />
              )}

              {activeTab === 'review' && <BriefReviewSection />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.message}
            className={`toast toast-${toast.type}`}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default DashboardPage;
