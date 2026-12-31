import { useState } from 'react';
import { motion } from 'motion/react';
import Icon from '../../freelancer/components/common/Icons.jsx';

function getInitials(name = 'U') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Shared floating frosted-glass sidebar menu for both Client & Freelancer portals.
 * Uses BriefReady monochrome + emerald theme tokens in Light & Dark modes.
 *
 * - Sticky left-docked spring-animated sidebar (never overlaps content!)
 * - Expands smoothly on hover or toggle button; auto-compresses on tab select / mouse leave
 * - Floating emerald tooltip pill on hover when collapsed
 * - Embedded rounded MESSAGES card with overlapping "All messages" pill button
 */
export default function GlassSidebarMenu({
  roleLabel = 'Portal',
  navItems = [],
  activeKey,
  onSelectItem,
  messages = [],
  onOpenMessages,
  onMessageClick,
  user = null,
  onProfileClick,
  onBrandClick,
  mobileOpen = false,
  onMobileClose,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const initials = getInitials(user?.name || 'U');

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <motion.aside
        className={`br-gsb-wrap ${collapsed ? 'is-collapsed' : 'is-expanded'} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        animate={{ width: collapsed ? 88 : 268 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        onMouseEnter={() => {
          if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setCollapsed(false);
          }
        }}
        onMouseLeave={() => {
          if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setCollapsed(true);
          }
        }}
        aria-label={`${roleLabel} navigation`}
      >
        <div className="br-gsb-panel">
          {/* Collapse / Expand floating circular toggle */}
          <button
            type="button"
            className="br-gsb-toggle"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
          >
            <Icon
              name={collapsed ? 'chevronRight' : 'chevronLeft'}
              className="h-3.5 w-3.5"
            />
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            className="br-gsb-mobile-close"
            onClick={onMobileClose}
            aria-label="Close navigation menu"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>

          {/* Brand Header */}
          <button
            type="button"
            className="br-gsb-brand"
            onClick={onBrandClick}
            title={`BriefReady ${roleLabel}`}
          >
            <span className="br-gsb-logo">BR</span>
            {!collapsed && (
              <span className="br-gsb-brand-text">
                <strong>
                  BriefReady<span className="br-gsb-dot">.</span>
                </strong>
                <small>{roleLabel}</small>
              </span>
            )}
          </button>

          {/* Primary Menu Section */}
          <div className="br-gsb-scroll">
            {!collapsed && <p className="br-gsb-section-label">MENU</p>}
            <nav className="br-gsb-nav">
              {navItems.map((item) => {
                const isActive = item.key === activeKey;
                const showBadge =
                  item.count !== undefined &&
                  item.count !== null &&
                  item.count !== 0 &&
                  item.count !== '0';

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectItem?.(item);
                      setCollapsed(true);
                      onMobileClose?.();
                    }}
                    className={`br-gsb-item ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon name={item.icon} className="br-gsb-icon" />
                    {!collapsed && (
                      <>
                        <span className="br-gsb-label">{item.label}</span>
                        {showBadge && (
                          <span
                            className={`br-gsb-badge ${
                              item.warn
                                ? 'is-warn'
                                : isActive
                                  ? 'is-accent'
                                  : ''
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </>
                    )}

                    {/* Floating emerald pill tooltip in collapsed mode */}
                    {collapsed && (
                      <span className="br-gsb-tooltip" role="tooltip">
                        {item.label}
                        {showBadge ? ` · ${item.count}` : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Messages Card */}
            <div className="br-gsb-messages-block">
              <div className="br-gsb-messages-head">
                {!collapsed && <span className="br-gsb-section-label">TOP MESSAGES</span>}
              </div>

              <div className="br-gsb-messages-card">
                {messages.length === 0 ? (
                  !collapsed && (
                    <p className="br-gsb-msg-empty">No recent threads yet.</p>
                  )
                ) : (
                  <div className="br-gsb-msg-list" data-lenis-prevent>
                    {messages.map((msg) => (
                      <button
                        key={msg.id}
                        type="button"
                        className="br-gsb-msg-row"
                        onClick={() => {
                          (onMessageClick || onOpenMessages)?.(msg);
                          setCollapsed(true);
                          onMobileClose?.();
                        }}
                        title={msg.subtitle ? `${msg.name} — ${msg.subtitle}` : msg.name}
                      >
                        <span className="br-gsb-msg-avatar">
                          {msg.avatarUrl ? (
                            <img src={msg.avatarUrl} alt={msg.name} />
                          ) : (
                            getInitials(msg.name)
                          )}
                        </span>
                        {!collapsed && (
                          <>
                            <span className="br-gsb-msg-name">{msg.name}</span>
                            {msg.unread > 0 && (
                              <span className="br-gsb-msg-count">{msg.unread}</span>
                            )}
                          </>
                        )}
                        {collapsed && (
                          <span className="br-gsb-tooltip br-gsb-tooltip-dots" aria-hidden="true">
                            ···
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="br-gsb-msg-cta"
                  onClick={() => {
                    onOpenMessages?.();
                    setCollapsed(true);
                    onMobileClose?.();
                  }}
                  title="All messages"
                >
                  <Icon name="chevronDown" className="h-3.5 w-3.5 shrink-0" />
                  {!collapsed && <span>All messages</span>}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom User Profile Footer */}
          <button
            type="button"
            className="br-gsb-user"
            onClick={() => {
              onProfileClick?.();
              setCollapsed(true);
              onMobileClose?.();
            }}
            title={user?.name || 'Profile'}
          >
            <span className="br-gsb-user-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user?.name || 'User'} />
              ) : (
                initials
              )}
            </span>
            {!collapsed && (
              <span className="br-gsb-user-meta">
                <strong>{user?.name || 'User'}</strong>
                <small>{roleLabel}</small>
              </span>
            )}
          </button>
        </div>
      </motion.aside>
    </>
  );
}
