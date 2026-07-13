import { NavLink } from 'react-router-dom';
import GlobeBackdrop from './GlobeBackdrop.jsx';

export default function Layout({ children, onSignOut, onTakeTour }) {
  return (
    <div className="app-shell">
      <GlobeBackdrop />
      <aside className="sidebar">
        <div style={{ padding: '0 20px 20px', borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17, fontWeight: 700 }}>Dinar</div>
          <div className="muted" style={{ fontSize: 12 }}>
            Course Manager
          </div>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '0 10px' }}>
          <SidebarItem to="/dashboard" label="Dashboard" />
          <SidebarItem to="/courses" label="Courses" />
          <SidebarItem to="/events" label="Events & Travel" />
        </nav>
        <div style={{ marginTop: 'auto', padding: '16px 20px 0', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Dr. Dinar</div>
          <button
            className="btn btn-sm"
            style={{
              marginTop: 8,
              width: '100%',
              background: 'none',
              border: 'none',
              color: 'var(--accent)',
              justifyContent: 'flex-start',
              padding: '4px 0',
            }}
            onClick={onTakeTour}
          >
            Take a tour
          </button>
          <button className="btn btn-sm" style={{ marginTop: 4, width: '100%' }} onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">{children}</main>

      <nav className="bottom-nav">
        <BottomNavItem to="/dashboard" label="Dashboard" icon={<HomeIcon />} />
        <BottomNavItem to="/courses" label="Courses" icon={<BookIcon />} />
        <BottomNavItem to="/events" label="Events" icon={<CalendarIcon />} />
        <BottomNavItem to="/profile" label="Profile" icon={<UserIcon />} />
      </nav>
    </div>
  );
}

function SidebarItem({ to, label }) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: 'block',
        padding: '8px 12px',
        borderRadius: 6,
        fontSize: 14,
        textDecoration: 'none',
        color: isActive ? 'var(--accent)' : 'var(--text)',
        background: isActive ? 'var(--accent-soft)' : 'transparent',
        fontWeight: isActive ? 600 : 400,
      })}
    >
      {label}
    </NavLink>
  );
}

function BottomNavItem({ to, label, icon }) {
  return (
    <NavLink to={to} className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}

function HomeIcon() {
  return (
    <svg className="bottom-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 11.5 12 4l8 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10v9a1 1 0 0 0 1 1h3v-5a2 2 0 0 1 4 0v5h3a1 1 0 0 0 1-1v-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg className="bottom-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className="bottom-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
      <path d="M4 9.5h16" strokeLinecap="round" />
      <path d="M8 3.5v3.5M16 3.5v3.5" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg className="bottom-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20c1-3.8 4-5.8 7-5.8s6 2 7 5.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
