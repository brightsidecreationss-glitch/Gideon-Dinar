import { NavLink } from 'react-router-dom';

export default function Layout({ children, onSignOut, onTakeTour }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: 220,
          borderRight: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          padding: '20px 0',
        }}
      >
        <div style={{ padding: '0 20px 20px', borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17, fontWeight: 700 }}>Dinar</div>
          <div className="muted" style={{ fontSize: 12 }}>
            Course Manager
          </div>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '0 10px' }}>
          <NavItem to="/dashboard" label="Dashboard" />
          <NavItem to="/courses" label="Courses" />
        </nav>
        <div style={{ marginTop: 'auto', padding: '16px 20px 0', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Prof. Dinar</div>
          <button
            className="btn btn-sm"
            style={{ marginTop: 8, width: '100%', background: 'none', border: 'none', color: 'var(--accent)', justifyContent: 'flex-start', padding: '4px 0' }}
            onClick={onTakeTour}
          >
            Take a tour
          </button>
          <button className="btn btn-sm" style={{ marginTop: 4, width: '100%' }} onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '28px 36px', minWidth: 0 }}>{children}</main>
    </div>
  );
}

function NavItem({ to, label }) {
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
