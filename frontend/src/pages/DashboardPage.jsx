import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import FieldsSection from '../components/dashboard/FieldsSection.jsx';
import FreelancersSection from '../components/dashboard/FreelancersSection.jsx';
import TrackingSection from '../components/dashboard/TrackingSection.jsx';
import PastProjectsSection from '../components/dashboard/PastProjectsSection.jsx';
import StrikesSection from '../components/dashboard/StrikesSection.jsx';
import BriefReviewSection from '../components/dashboard/BriefReviewSection.jsx';
import OverviewSection from '../components/dashboard/OverviewSection.jsx';
import ProfileSection from '../components/dashboard/ProfileSection.jsx';
import CreateProjectSection from '../components/dashboard/CreateProjectSection.jsx';
import WorkspaceSection from '../components/dashboard/WorkspaceSection.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import GlassSidebarMenu from '../components/ui/GlassSidebarMenu.jsx';
import Icon from '../freelancer/components/common/Icons.jsx';
import '../freelancer/freelancer.css';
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
  past: 'Past Projects',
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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const profileMenuRef = useRef(null);
  const [selectedFields, setSelectedFields] = useState(user?.preferredFields || []);

  useEffect(() => {
    function handleOutside(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);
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

  const clientNavItems = [
    { key: 'overview', label: 'Overview', icon: 'layoutDashboard' },
    { key: 'projects', label: 'Projects', icon: 'briefcase', count: projects.length },
    { key: 'create', label: 'New Project', icon: 'plus' },
    { key: 'freelancers', label: 'Freelancers', icon: 'compass', count: freelancers.length },
    { key: 'tracking', label: 'Tracking', icon: 'activity', count: requests.filter((r) => ['assigned', 'negotiating', 'in_progress'].includes(r.status)).length },
    { key: 'past', label: 'Past Projects', icon: 'checkCircle', count: requests.filter((r) => r.status === 'completed').length + projects.filter((p) => p.status === 'completed').length },
    { key: 'review', label: 'Brief Review', icon: 'fileText' },
    { key: 'strikes', label: 'Trust & Safety', icon: 'shieldCheck', count: `${user?.strikes || 0}/3`, warn: (user?.strikes || 0) > 0 },
    { key: 'profile', label: 'My Profile', icon: 'user' },
  ];

  const recentMessages = requests.map((req) => ({
    id: req.id,
    name: req.freelancer?.name || 'Freelancer',
    subtitle: req.title,
    unread: (req.messages || []).filter((m) => m.sender === 'freelancer').length,
  }));

  return (
    <div className="freelancer-scope min-h-screen bg-slate-50 text-slate-900 antialiased">
      <div className="flex min-h-screen w-full overflow-x-clip bg-slate-50">
        {/* Shared Floating Frosted-Glass Sidebar Menu */}
        <GlassSidebarMenu
          roleLabel="Client Portal"
          navItems={clientNavItems}
          activeKey={activeTab}
          onSelectItem={(item) => setActiveTab(item.key)}
          messages={recentMessages}
          onOpenMessages={() => setActiveTab('tracking')}
          onMessageClick={() => setActiveTab('tracking')}
          user={user}
          onProfileClick={() => setActiveTab('profile')}
          onBrandClick={() => navigate('/home')}
          desktopOpen
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />

        {/* Main area matching Freelancer Hub Topbar + Shell */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Icon name="menu" className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <div className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
                  <span>Client</span>
                  <span>/</span>
                  <span className="font-medium text-slate-700">{TAB_LABELS[activeTab]}</span>
                </div>
                <h1 className="truncate text-base font-semibold text-slate-900 sm:hidden">
                  {TAB_LABELS[activeTab]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative hidden md:block">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchValue.trim()) {
                      setFilters((prev) => ({ ...prev, q: searchValue.trim() }));
                      setActiveTab('freelancers');
                    }
                  }}
                  placeholder="Search freelancers, skills..."
                  aria-label="Search freelancers and skills"
                  className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none lg:w-72"
                />
              </div>

              <SkyThemeToggle theme={theme} onToggle={toggleTheme} />

              {/* Profile dropdown matching Freelancer Topbar */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-100"
                  aria-expanded={profileMenuOpen}
                  aria-label="Open profile menu"
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                      {initials}
                    </div>
                  )}
                  <div className="hidden text-left sm:block">
                    <p className="text-xs font-semibold leading-tight text-slate-900">
                      {user?.name}
                    </p>
                    <p className="text-[11px] leading-tight text-slate-500">
                      {user?.email}
                    </p>
                  </div>
                  <Icon name="chevronDown" className="hidden h-4 w-4 text-slate-400 sm:block" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Icon name="user" className="h-4 w-4 text-slate-400" />
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('projects');
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Icon name="briefcase" className="h-4 w-4 text-slate-400" />
                      Project Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('strikes');
                        setProfileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Icon name="shieldCheck" className="h-4 w-4 text-slate-400" />
                      Trust &amp; Safety
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                    >
                      <Icon name="logOut" className="h-4 w-4 text-rose-500" />
                      {loggingOut ? 'Logging out...' : 'Log out'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-7xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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
                      onOpenCommunication={() => setActiveTab('tracking')}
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

                  {activeTab === 'past' && (
                    <PastProjectsSection
                      projects={projects}
                      requests={requests}
                      loading={loadingProjects || loadingRequests}
                      onGoTracking={() => setActiveTab('tracking')}
                    />
                  )}

                  {activeTab === 'profile' && (
                    <ProfileSection
                      user={user}
                      projects={projects}
                      onSaveProfile={handleSaveProfile}
                      onSavePreferredFields={async (nextFields) => {
                        const res = await fetch('/api/auth/preferences', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          credentials: 'include',
                          body: JSON.stringify({ preferredFields: nextFields }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (res.ok && data.user) {
                          setSelectedFields(data.user.preferredFields || []);
                          setUser(data.user);
                        }
                      }}
                    />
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
            </div>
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
    </div>
  );
}

export default DashboardPage;
