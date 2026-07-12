export default function Login({ onEnter }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg)',
      }}
    >
      <div className="card" style={{ padding: 40, maxWidth: 380, width: '100%', textAlign: 'center' }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'var(--accent)',
            color: '#fff',
            fontFamily: 'var(--font-serif)',
            fontSize: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          SD
        </div>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Prof. Dinar</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          Dean of International Relations
          <br />
          Course &amp; Grading Manager
        </p>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={onEnter}>
          Enter
        </button>
        <p className="muted" style={{ marginTop: 20, fontSize: 12 }}>
          All course data is stored locally on this machine.
        </p>
      </div>
    </div>
  );
}
