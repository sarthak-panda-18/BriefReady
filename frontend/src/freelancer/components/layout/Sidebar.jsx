import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import GlassSidebarMenu from '../../../components/ui/GlassSidebarMenu.jsx';
import { useFreelancerAuth } from '../../context/FreelancerAuthContext.jsx';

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

export default function Sidebar({ desktopOpen = true, isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useFreelancerAuth();
  const [recentMessages, setRecentMessages] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/requests', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { requests: [] }))
      .then((data) => {
        if (cancelled) return;
        const list = (data.requests || []).slice(0, 4).map((req) => ({
          id: req.id,
          name: req.client?.name || 'Client',
          subtitle: req.title,
          unread: (req.messages || []).length > 0 ? (req.messages || []).filter((m) => m.sender === 'client').length : 0,
        }));
        setRecentMessages(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  const activeNav = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const mappedItems = NAV_ITEMS.map((item) => ({
    key: item.to,
    label: item.label,
    icon: item.icon,
    count: item.to === '/freelancer/client-requests' && recentMessages.length > 0 ? recentMessages.length : undefined,
  }));

  return (
    <GlassSidebarMenu
      roleLabel="Freelancer Hub"
      navItems={mappedItems}
      activeKey={activeNav?.to || '/freelancer'}
      onSelectItem={(item) => navigate(item.key)}
      messages={recentMessages}
      onOpenMessages={() => navigate('/freelancer/client-requests')}
      onMessageClick={() => navigate('/freelancer/client-requests')}
      user={user}
      onProfileClick={() => navigate('/freelancer/profile')}
      onBrandClick={() => navigate('/home')}
      desktopOpen={desktopOpen}
      mobileOpen={isOpen}
      onMobileClose={onClose}
    />
  );
}
