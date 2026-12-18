import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  Brain,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/upload': 'Upload Feedback',
  '/sentiment': 'Sentiment Analysis',
  '/issues': 'Issue Ranking',
  '/historical': 'Historical Comparison',
  '/trends': 'Trend Analysis',
  '/actions': 'Action Tracking',
  '/insights': 'AI Insights & Memory',
  '/settings': 'Settings',
};

export default function Topbar({ onOpenSidebar }) {
  const { user, logout, dateRange, setDateRange, searchQuery, setSearchQuery } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const wrapRef = useRef(null);

  const pageTitle = PAGE_TITLES[location.pathname] || 'FeedbackIQ';

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="app-topbar" ref={wrapRef}>
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-icon-btn mobile-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <h2 className="topbar-page-title">{pageTitle}</h2>
        <div className="topbar-search">
          <Search size={15} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search feedback, issues, actions..."
            aria-label="Search feedback, issues, and actions"
          />
        </div>
      </div>

      <div className="topbar-right">
        <div className="date-select-wrap">
          <Calendar size={15} color="#4F46E5" />
          <select
            aria-label="Date range selector"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>

        <div className="dropdown-wrap">
          <button
            type="button"
            className="topbar-icon-btn"
            aria-label="Notifications"
            onClick={() => setOpenMenu(openMenu === 'notif' ? null : 'notif')}
          >
            <Bell size={17} />
            <span className="notif-badge">2</span>
          </button>
          {openMenu === 'notif' ? (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <span>Workspace Alerts</span>
                <span className="badge badge-primary">Live</span>
              </div>
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13 }}>
                  <strong>Upload & Analyze</strong>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>
                    Upload a CSV or load the sample dataset to trigger Groq analysis & Hindsight retain.
                  </p>
                </div>
                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 10, fontSize: 13 }}>
                  <strong>AI Memory Chat</strong>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>
                    Ask questions across historical periods on the AI Insights page.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="dropdown-wrap">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 8px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              background: 'var(--color-card)',
            }}
          >
            <div className="avatar-fallback" style={{ width: 28, height: 28, fontSize: 11 }}>
              {initials}
            </div>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-text)' }}>
              {user?.full_name || 'Account'}
            </span>
            <ChevronDown size={14} color="#64748B" />
          </button>

          {openMenu === 'profile' ? (
            <div className="dropdown-menu narrow">
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  navigate('/settings');
                }}
              >
                <Settings size={15} />
                <span>Settings</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  navigate('/insights');
                }}
              >
                <Brain size={15} />
                <span>AI Insights</span>
              </button>
              <div style={{ borderTop: '1px solid var(--color-border)' }} />
              <button
                type="button"
                className="dropdown-item danger"
                onClick={() => {
                  setOpenMenu(null);
                  logout();
                  navigate('/login');
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
