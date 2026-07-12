export default function Profile({ onTakeTour, onSignOut }) {
  return (
    <div style={{ maxWidth: 420 }}>
      <div style={{ textAlign: 'center', padding: '20px 0 28px' }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'var(--accent)',
            color: '#fff',
            fontFamily: 'var(--font-serif)',
            fontSize: 26,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
          }}
        >
          SD
        </div>
        <h1 style={{ fontSize: 20, marginBottom: 2 }}>Dr. Dinar</h1>
        <p className="muted" style={{ fontSize: 13 }}>
          Dean of International Relations
        </p>
      </div>

      <div className="card" style={{ padding: 4 }}>
        <button
          className="btn"
          style={{ width: '100%', justifyContent: 'flex-start', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0 }}
          onClick={onTakeTour}
        >
          Take a tour
        </button>
        <button className="btn" style={{ width: '100%', justifyContent: 'flex-start', border: 'none', borderRadius: 0 }} onClick={onSignOut}>
          Sign out
        </button>
      </div>

      <p className="muted" style={{ marginTop: 20, fontSize: 12, textAlign: 'center' }}>
        All course data is stored only on this device.
      </p>
    </div>
  );
}
