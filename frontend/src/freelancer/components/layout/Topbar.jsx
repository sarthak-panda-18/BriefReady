import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../common/Icons.jsx';
import { NAV_ITEMS } from './Sidebar.jsx';
import { FREELANCER_PROFILE_PREVIEW } from '../../data/mockDashboardData.js';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService.js';
import { useFreelancerAuth } from '../../context/FreelancerAuthContext.jsx';
import SkyThemeToggle from '../../../components/ui/SkyThemeToggle.jsx';
import { useTheme } from '../../../hooks/useTheme.js';

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, getAccessToken, logout } = useFreelancerAuth();
  const { theme, toggleTheme } = useTheme();

  const displayName = user?.name || FREELANCER_PROFILE_PREVIEW.name;
  const displayRole = user?.email || FREELANCER_PROFILE_PREVIEW.role;
  const displayInitials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || FREELANCER_PROFILE_PREVIEW.initials;

  const handleLogout = async () => {
    setProfileOpen(false);
    if (logout) {
      await logout();
    }
    navigate('/login', { replace: true });
  };

  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const activeNav = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );
  const pageTitle = activeNav?.label || 'Dashboard';

  const loadNotifications = useCallback(
    async (signal) => {
      try {
        const token = getAccessToken?.() || undefined;
        const res = await fetchNotifications({ limit: 10, token, signal });
        setNotifications(res?.data?.notifications || []);
        setUnreadCount(res?.data?.unreadCount || 0);
      } catch {
        // Keep header non-blocking if backend is restarting
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadNotifications(controller.signal);

    // Lightweight 30s polling for database-backed notifications
    const timer = setInterval(() => loadNotifications(), 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [loadNotifications]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleOpenNotification = async (item) => {
    if (!item.isRead) {
      try {
        const token = getAccessToken?.() || undefined;
        await markNotificationRead(item._id, { token });
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Non-blocking
      }
    }
    setNotifOpen(false);
    if (item.link) navigate(item.link);
  };

  const handleMarkAllRead = async () => {
    try {
      const token = getAccessToken?.() || undefined;
      await markAllNotificationsRead({ token });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Non-blocking
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
            <span>Freelancer</span>
            <span>/</span>
            <span className="font-medium text-slate-700">{pageTitle}</span>
          </div>
          <h1 className="truncate text-base font-semibold text-slate-900 sm:hidden">
            {pageTitle}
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
                navigate('/freelancer/discover');
              }
            }}
            placeholder="Search projects, tasks..."
            aria-label="Search projects and tasks"
            className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 lg:w-72"
          />
        </div>

        {/* Animated Day/Night Sky Theme Toggle */}
        <SkyThemeToggle theme={theme} onToggle={toggleTheme} />

        {/* Live database-backed notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              setProfileOpen(false);
              if (next) loadNotifications();
            }}
            className="relative rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="View notifications"
          >
            <Icon name="bell" className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-sm font-semibold text-slate-900">Notifications</p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                <ul className="mt-1 max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((item) => (
                    <li key={item._id}>
                      <button
                        type="button"
                        onClick={() => handleOpenNotification(item)}
                        className={`w-full rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-slate-50 ${
                          item.isRead ? '' : 'bg-indigo-50/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                          {!item.isRead && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{item.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {new Date(item.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-100"
            aria-expanded={profileOpen}
            aria-label="Open profile menu"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
              {displayInitials}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold leading-tight text-slate-900">
                {displayName}
              </p>
              <p className="text-[11px] leading-tight text-slate-500">
                {displayRole}
              </p>
            </div>
            <Icon name="chevronDown" className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <Link
                to="/freelancer/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <Icon name="user" className="h-4 w-4 text-slate-400" />
                My Profile
              </Link>
              <Link
                to="/freelancer/my-proposals"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <Icon name="fileText" className="h-4 w-4 text-slate-400" />
                My Proposals
              </Link>
              <Link
                to="/freelancer/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <Icon name="settings" className="h-4 w-4 text-slate-400" />
                Settings
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <Link
                to="/freelancer"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <Icon name="layoutDashboard" className="h-4 w-4 text-slate-400" />
                Dashboard Overview
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
              >
                <Icon name="logOut" className="h-4 w-4 text-rose-500" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
