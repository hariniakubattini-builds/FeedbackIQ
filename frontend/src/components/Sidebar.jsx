import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  PieChart,
  BarChart3,
  GitCompare,
  TrendingUp,
  CheckSquare,
  Brain,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload Feedback', icon: Upload },
  { to: '/sentiment', label: 'Sentiment Analysis', icon: PieChart },
  { to: '/issues', label: 'Issue Ranking', icon: BarChart3 },
  { to: '/historical', label: 'Historical Comparison', icon: GitCompare },
  { to: '/trends', label: 'Trend Analysis', icon: TrendingUp },
  { to: '/actions', label: 'Action Tracking', icon: CheckSquare },
  { to: '/insights', label: 'AI Insights', icon: Brain, accentDot: true },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.full_name || 'User')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`} aria-label="Sidebar navigation">
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <NavLink to="/dashboard" className="brand-link" onClick={onClose}>
              <BrandLogo size={32} darkBg />
              <div>
                <div className="brand-title">FeedbackIQ</div>
                <div className="brand-subtitle">Customer Intelligence</div>
              </div>
            </NavLink>
            <button
              type="button"
              className="icon-btn-dark mobile-menu-btn"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-section-label">Workspace</div>
            {NAV_ITEMS.map(({ to, label, icon: Icon, accentDot }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{label}</span>
                </span>
                {accentDot ? <span className="nav-dot" title="Hindsight Memory" /> : null}
              </NavLink>
            ))}

            <div className="sidebar-divider" />
            <div className="nav-section-label">Account</div>

            <NavLink
              to="/settings"
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-item-left">
                <Settings size={17} />
                <span>Settings</span>
              </span>
            </NavLink>

            <button type="button" className="nav-item" onClick={handleLogout}>
              <span className="nav-item-left">
                <LogOut size={17} />
                <span>Logout</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar-fallback">{initials}</div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.full_name || 'Signed In User'}</div>
              <div className="sidebar-user-role">{user?.role || user?.email || 'Workspace Member'}</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn-dark"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}
