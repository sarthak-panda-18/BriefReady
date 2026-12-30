import { NavLink } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export const NAV_ITEMS = [
  { to: '/freelancer', label: 'Dashboard', icon: 'layoutDashboard', end: true },
  { to: '/freelancer/discover', label: 'Discover Projects', icon: 'compass' },
  { to: '/freelancer/client-requests', label: 'Client Requests', icon: 'messageSquare' },
  { to: '/freelancer/my-projects', label: 'My Projects', icon: 'briefcase' },
  { to: '/freelancer/ai-assistant', label: 'AI Assistant', icon: 'sparkles' },
  { to: '/freelancer/reviews', label: 'Reviews', icon: 'star' },
  { to: '/freelancer/profile', label: 'My Profile', icon: 'user' },
  { to: '/freelancer/settings', label: 'Settings', icon: 'settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`group/sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-all duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:w-20 lg:translate-x-0 lg:hover:w-64 lg:hover:shadow-lg ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex w-full items-center gap-2.5 overflow-hidden lg:justify-center lg:group-hover/sidebar:justify-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-xs">
              BR
            </div>
            <div className="min-w-0 leading-tight whitespace-nowrap lg:hidden lg:group-hover/sidebar:block">
              <p className="text-sm font-semibold text-slate-900">BriefReady</p>
              <p className="text-xs text-slate-500">Freelancer Hub</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Close navigation menu"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav
          className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-3 py-4"
          aria-label="Freelancer navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              title={item.label}
              className={({ isActive }) =>
                `group/item flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:justify-center lg:px-2 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-3 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    name={item.icon}
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-indigo-600'
                        : 'text-slate-400 group-hover/item:text-slate-700'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap lg:hidden lg:group-hover/sidebar:inline">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
