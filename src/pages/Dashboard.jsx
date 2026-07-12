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
        <div className="card" style={{ padding: 20, margin: '20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>Start with a course</div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Students, materials, assignments, grading, and readings all live inside a course. Create one to get going.
            </p>
          </div>
          <Link className="btn btn-primary" to="/courses">
            + New course
          </Link>
        </div>
      )}

      <div className="stat-grid">
        <StatCard label="Active courses" value={courseProgress.length} />
        <StatCard label="Ungraded submissions" value={totalUngraded} accent={totalUngraded > 0} />
        <StatCard label="Upcoming deadlines" value={upcomingDeadlines.length} />
      </div>

      <div className="dashboard-grid">
        <section className="card" style={{ padding: 20 }}>
          <h3>Course progress</h3>
          {courseProgress.length === 0 && <p className="muted">No active courses yet.</p>}
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Students</th>
                <th>Grading</th>
                <th>Ungraded</th>
              </tr>
            </thead>
            <tbody>
              {courseProgress.map((c) => (
                <tr key={c.course.id}>
                  <td>
                    <Link to={`/courses/${c.course.id}`}>{c.course.name}</Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {c.course.term}
                    </div>
                  </td>
                  <td>{c.studentCount}</td>
                  <td>{c.gradingProgress === null ? '—' : `${c.gradingProgress}%`}</td>
                  <td>{c.ungraded > 0 ? <span style={{ color: 'var(--warning)' }}>{c.ungraded}</span> : '0'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card" style={{ padding: 20 }}>
          <h3>Upcoming deadlines</h3>
          {upcomingDeadlines.length === 0 && <p className="muted">Nothing due soon.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {upcomingDeadlines.map((a) => (
              <li key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600 }}>{a.title}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {a.course_name} ({a.course_term}) · due {a.due_date}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" style={{ padding: 20 }}>
          <h3>Upcoming events & travel</h3>
          {upcomingEvents.length === 0 && <p className="muted">Nothing scheduled.</p>}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {upcomingEvents.map((e) => (
              <li key={e.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600 }}>{e.title}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {e.end_date && e.end_date !== e.start_date ? `${e.start_date} – ${e.end_date}` : e.start_date}
                  {e.course_name ? ` · ${e.course_name}` : e.location ? ` · ${e.location}` : ''}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="card" style={{ padding: '18px 20px' }}>
      <div className="muted" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div style={{ fontSize: 30, fontFamily: 'var(--font-serif)', color: accent ? 'var(--warning)' : 'var(--text)' }}>
        {value}
      </div>
    </div>
  );
}
