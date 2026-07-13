import GlobeBackdrop from '../components/GlobeBackdrop.jsx';

export default function Login({ onEnter }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at 50% 0%, var(--accent-soft), transparent 60%), var(--bg)',
        padding: 16,
      }}
    >
      <GlobeBackdrop />
      <div className="card" style={{ padding: 40, maxWidth: 380, width: '100%', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div className="avatar" style={{ width: 76, height: 76, fontSize: 28, margin: '0 auto 20px' }}>
          SD
        </div>
        <h1 style={{ fontSize: 23, marginBottom: 4 }}>Dr. Dinar</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          Dean of International Relations
          <br />
          Course &amp; Grading Manager
        </p>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={onEnter}>
          Enter
        </button>
        <p className="muted" style={{ marginTop: 20, fontSize: 12 }}>
          All course data is stored locally on this device.
        </p>
      </div>
    </div>
  );
}
