import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboard } from '../api.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboard
      .get()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="muted">Could not load dashboard: {error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const { upcomingDeadlines, courseProgress, totalUngraded, upcomingEvents } = data;

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">Welcome back, Dr. Dinar. Here's where things stand.</p>

      {courseProgress.length === 0 && (
        <div
          className="card"
          style={{
            padding: 22,
            margin: '20px 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div className="icon-circle" style={{ width: 44, height: 44 }}>
              <BookIcon />
            </div>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>Start with a course</div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Students, materials, assignments, grading, and readings all live inside a course.
              </p>
            </div>
          </div>
          <Link className="btn btn-primary" to="/courses">
            + New course
          </Link>
        </div>
      )}

      <div className="stat-grid">
        <StatCard label="Active courses" value={courseProgress.length} icon={<BookIcon />} />
        <StatCard label="Ungraded submissions" value={totalUngraded} icon={<AlertIcon />} tone={totalUngraded > 0 ? 'warning' : undefined} />
        <StatCard label="Upcoming deadlines" value={upcomingDeadlines.length} icon={<ClockIcon />} />
      </div>

      <div className="dashboard-grid">
        <section className="card" style={{ padding: 22 }}>
          <h3>Course progress</h3>
          {courseProgress.length === 0 ? (
            <p className="muted">No active courses yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 14 }}>
              {courseProgress.map((c) => (
                <div key={c.course.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                    <div>
                      <Link to={`/courses/${c.course.id}`} style={{ fontWeight: 600, textDecoration: 'none' }}>
                        {c.course.name}
                      </Link>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {c.course.term} · {c.studentCount} student{c.studentCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="tabular" style={{ fontWeight: 600, fontSize: 14 }}>
                        {c.gradingProgress === null ? '—' : `${c.gradingProgress}%`}
                      </div>
                      {c.ungraded > 0 && (
                        <span className="tag tag-warning" style={{ marginTop: 2 }}>
                          {c.ungraded} ungraded
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill${c.gradingProgress === 100 ? ' success' : ''}`}
                      style={{ width: `${c.gradingProgress ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card" style={{ padding: 22 }}>
          <h3>Upcoming deadlines</h3>
          {upcomingDeadlines.length === 0 && <p className="muted">Nothing due soon.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {upcomingDeadlines.map((a) => (
              <ListRow key={a.id} date={a.due_date} title={a.title} subtitle={`${a.course_name} (${a.course_term})`} />
            ))}
          </ul>
        </section>

        <section className="card" style={{ padding: 22 }}>
          <h3>Upcoming events & travel</h3>
          {upcomingEvents.length === 0 && <p className="muted">Nothing scheduled.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {upcomingEvents.map((e) => (
              <ListRow
                key={e.id}
                date={e.start_date}
                dateEnd={e.end_date}
                title={e.title}
                subtitle={e.course_name || e.location || null}
              />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function ListRow({ date, dateEnd, title, subtitle }) {
  const d = new Date(`${date}T00:00:00`);
  const month = d.toLocaleDateString(undefined, { month: 'short' });
  const day = d.getDate();
  return (
    <li style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <div
        className="tabular"
        style={{
          flexShrink: 0,
          width: 44,
          textAlign: 'center',
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: 'var(--surface-2)',
          padding: '4px 0',
        }}
      >
        <div style={{ fontSize: 10, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.04em' }}>
          {month}
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.1 }}>{day}</div>
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
        {subtitle && (
          <div className="muted" style={{ fontSize: 12 }}>
            {subtitle}
            {dateEnd && dateEnd !== date ? ` · through ${dateEnd}` : ''}
          </div>
        )}
      </div>
    </li>
  );
}

function StatCard({ label, value, icon, tone }) {
  return (
    <div className="card" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
      <div className="icon-circle" style={tone === 'warning' ? { background: 'var(--warning-soft)', color: 'var(--warning)' } : undefined}>
        {icon}
      </div>
      <div>
        <div className="muted" style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </div>
        <div className="tabular" style={{ fontSize: 28, fontFamily: 'var(--font-serif)', color: tone === 'warning' ? 'var(--warning)' : 'var(--text)' }}>
          {value}
        </div>
      </div>
    </div>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3.5 21.5 20h-19L12 3.5Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 10v4" strokeLinecap="round" />
      <circle cx="12" cy="16.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
