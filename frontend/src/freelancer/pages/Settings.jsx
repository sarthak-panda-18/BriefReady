import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import {
  AVAILABILITY_STATUSES,
  WORK_PREFERENCES,
} from '../data/profileConstants.js';
import {
  fetchFreelancerSettings,
  updateFreelancerSettings,
} from '../services/settingsService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Australia/Sydney',
];

const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP'];

const NOTIFICATION_OPTIONS = [
  {
    key: 'proposalUpdates',
    label: 'Proposal Updates',
    description: 'Get notified when clients review, accept, or reject your proposals.',
  },
  {
    key: 'negotiationMessages',
    label: 'Negotiation Messages & Counteroffers',
    description: 'Stay alerted to new messages, budget revisions, and deadline offers.',
  },
  {
    key: 'deadlineReminders',
    label: 'Deadline Reminders',
    description: 'Alerts for approaching deadlines, overdue projects, and extension decisions.',
  },
  {
    key: 'workSubmissionUpdates',
    label: 'Work Submission Feedback',
    description: 'Notifications when submitted work receives approval or revision requests.',
  },
  {
    key: 'reviewAlerts',
    label: 'Ratings & Reviews',
    description: 'Know immediately when a client leaves a review on a completed project.',
  },
  {
    key: 'emailDigest',
    label: 'Email Digest Preference',
    description: 'Saved for future integration (external email delivery is not connected yet).',
  },
];

function ToggleRow({ checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-1 last:pb-1">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-indigo-600' : 'bg-slate-200'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export default function Settings() {
  const { getAccessToken } = useFreelancerAuth();

  const [hasProfile, setHasProfile] = useState(true);
  const [account, setAccount] = useState({ name: null, email: null, authMode: 'single-profile-dev' });
  const [integrations, setIntegrations] = useState({
    database: 'unknown',
    ai: { configured: false, model: 'gemini-3.5-flash-lite' },
    emailDelivery: false,
  });

  const [notifications, setNotifications] = useState({
    proposalUpdates: true,
    negotiationMessages: true,
    deadlineReminders: true,
    workSubmissionUpdates: true,
    reviewAlerts: true,
    emailDigest: false,
  });

  const [display, setDisplay] = useState({
    compactMode: false,
    timezone: 'Asia/Kolkata',
    currency: 'USD',
    notificationPollingSeconds: 30,
  });

  const [availability, setAvailability] = useState({
    status: 'Available',
    workPreference: 'Remote',
    preferredWorkingHours: '',
    hourlyRate: '',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    setIsLoading(true);
    fetchFreelancerSettings({ token, signal: controller.signal })
      .then((res) => {
        const d = res?.data;
        if (!d) return;
        setHasProfile(Boolean(d.hasProfile));
        setAccount(d.account || { name: null, email: null, authMode: 'single-profile-dev' });
        setIntegrations(d.integrations || {});
        if (d.preferences?.notifications) setNotifications(d.preferences.notifications);
        if (d.preferences?.display) setDisplay(d.preferences.display);
        if (d.availability) setAvailability(d.availability);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load settings.' });
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [getAccessToken]);

  const handleSave = async () => {
    setIsSaving(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await updateFreelancerSettings(
        { notifications, display, availability },
        { token }
      );
      setToast({
        type: 'success',
        message: 'Workspace settings saved to MongoDB.',
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to save settings.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Loading your workspace preferences..."
        />
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure notification preferences, availability defaults, display options, and integration status."
        actions={
          <button
            type="button"
            disabled={!hasProfile || isSaving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            <Icon name="checkCircle" className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        }
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {!hasProfile && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p>Create your freelancer profile first to persist custom settings in MongoDB.</p>
          <Link
            to="/freelancer/profile"
            className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
          >
            Go to My Profile
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left main column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Notification preferences */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-3">
              <h3 className="text-base font-semibold text-slate-900">Notification Preferences</h3>
              <p className="text-xs text-slate-500">
                Choose which workspace events you want to be alerted about
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {NOTIFICATION_OPTIONS.map((opt) => (
                <ToggleRow
                  key={opt.key}
                  checked={Boolean(notifications[opt.key])}
                  disabled={!hasProfile}
                  label={opt.label}
                  description={opt.description}
                  onChange={(val) =>
                    setNotifications((prev) => ({ ...prev, [opt.key]: val }))
                  }
                />
              ))}
            </div>
          </section>

          {/* Availability defaults */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Availability Defaults</h3>
              <p className="text-xs text-slate-500">
                Synced directly with your Freelancer Profile availability section
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Default Status
                </label>
                <select
                  value={availability.status}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setAvailability((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {AVAILABILITY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Work Preference
                </label>
                <select
                  value={availability.workPreference}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setAvailability((prev) => ({ ...prev, workPreference: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {WORK_PREFERENCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Preferred Working Hours
                </label>
                <input
                  type="text"
                  value={availability.preferredWorkingHours}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setAvailability((prev) => ({
                      ...prev,
                      preferredWorkingHours: e.target.value,
                    }))
                  }
                  placeholder="e.g. Mon–Fri, 9:00 AM – 6:00 PM IST"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Default Hourly Rate (USD, optional)
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={availability.hourlyRate}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setAvailability((prev) => ({ ...prev, hourlyRate: e.target.value }))
                  }
                  placeholder="e.g. 40"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>
            </div>
          </section>

          {/* Display preferences */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Display Preferences</h3>
              <p className="text-xs text-slate-500">
                Customize formatting and notification refresh behavior
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Currency</label>
                <select
                  value={display.currency}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setDisplay((prev) => ({ ...prev, currency: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Timezone</label>
                <select
                  value={display.timezone}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setDisplay((prev) => ({ ...prev, timezone: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Notification Refresh
                </label>
                <select
                  value={display.notificationPollingSeconds}
                  disabled={!hasProfile}
                  onChange={(e) =>
                    setDisplay((prev) => ({
                      ...prev,
                      notificationPollingSeconds: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
                >
                  <option value={15}>Every 15 seconds</option>
                  <option value={30}>Every 30 seconds</option>
                  <option value={60}>Every 60 seconds</option>
                  <option value={0}>Manual only</option>
                </select>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <ToggleRow
                checked={Boolean(display.compactMode)}
                disabled={!hasProfile}
                label="Compact Workspace Layout"
                description="Save your preference for denser cards and tables across the dashboard."
                onChange={(val) =>
                  setDisplay((prev) => ({ ...prev, compactMode: val }))
                }
              />
            </div>
          </section>
        </div>

        {/* Right column: shared account & integration status */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h3 className="text-base font-semibold text-slate-900">Account & Integration</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Live status of connected BriefReady services
            </p>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-600">Account</dt>
                <dd className="truncate font-semibold text-slate-900">
                  {account.name || 'Not created'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-600">Auth Mode</dt>
                <dd className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-700">
                  {account.authMode === 'shared-auth' ? 'Shared JWT' : 'Single-profile dev'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-600">MongoDB Atlas</dt>
                <dd
                  className={`rounded-full border px-2.5 py-0.5 font-medium ${
                    integrations.database === 'connected'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {integrations.database || 'unknown'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-600">Google Gemini AI</dt>
                <dd
                  className={`rounded-full border px-2.5 py-0.5 font-medium ${
                    integrations.ai?.configured
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {integrations.ai?.configured
                    ? integrations.ai.model
                    : 'Not configured'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-600">Email Delivery</dt>
                <dd className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-600">
                  Not connected
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
              Password management, role switching, and connected login sessions will be managed automatically once BriefReady’s shared authentication module is merged.
            </p>

            <Link
              to="/freelancer/profile"
              className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Manage Profile Details
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
