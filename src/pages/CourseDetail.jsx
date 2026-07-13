import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, useParams, Navigate, Link } from 'react-router-dom';
import { courses as coursesApi } from '../api.js';
import Students from './course-tabs/Students.jsx';
import Materials from './course-tabs/Materials.jsx';
import Assignments from './course-tabs/Assignments.jsx';
import Grading from './course-tabs/Grading.jsx';
import Readings from './course-tabs/Readings.jsx';

const SECTIONS = [
  { to: '', label: 'Students', caption: 'Roster', icon: 'students', end: true },
  { to: 'materials', label: 'Materials', caption: 'Slides & readings', icon: 'materials' },
  { to: 'assignments', label: 'Assignments', caption: 'Due dates & points', icon: 'assignments' },
  { to: 'grading', label: 'Grading', caption: 'Enter grades', icon: 'grading' },
  { to: 'readings', label: 'Readings', caption: 'Case studies', icon: 'readings' },
];

export default function CourseDetail() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setCourse(null);
    coursesApi
      .get(courseId)
      .then(setCourse)
      .catch((err) => setError(err.message));
  }, [courseId]);

  if (error) return <p style={{ color: 'var(--danger)' }}>{error}</p>;
  if (!course) return <p className="muted">Loading…</p>;

  return (
    <div>
      <Link to="/courses" className="muted" style={{ fontSize: 14, textDecoration: 'none' }}>
        ← All courses
      </Link>
      <h1 style={{ marginTop: 6 }}>{course.name}</h1>
      <p className="muted">
        {course.term}
        {course.code ? ` · ${course.code}` : ''}
        {course.archived ? ' · archived' : ''}
      </p>

      <div className="section-tiles">
        {SECTIONS.map((s) => (
          <SectionTile
            key={s.label}
            to={`/courses/${courseId}${s.to ? `/${s.to}` : ''}`}
            label={s.label}
            caption={s.caption}
            icon={s.icon}
            end={s.end}
          />
        ))}
      </div>

      <Routes>
        <Route index element={<Students course={course} />} />
        <Route path="materials" element={<Materials course={course} />} />
        <Route path="assignments" element={<Assignments course={course} />} />
        <Route path="grading" element={<Grading course={course} />} />
        <Route path="readings" element={<Readings course={course} />} />
        <Route path="*" element={<Navigate to="" replace />} />
      </Routes>
    </div>
  );
}

function SectionTile({ to, label, caption, icon, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `section-tile${isActive ? ' active' : ''}`}>
      <span className="section-tile-icon">
        <SectionIcon name={icon} />
      </span>
      <span className="section-tile-text">
        <span className="section-tile-label">{label}</span>
        <span className="section-tile-caption">{caption}</span>
      </span>
    </NavLink>
  );
}

function SectionIcon({ name }) {
  const props = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 };
  switch (name) {
    case 'students':
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c0.8-3.4 3.4-5.2 6-5.2s5.2 1.8 6 5.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17" cy="9" r="2.3" />
          <path d="M15.3 14.3c2.4 0.3 4 1.9 4.6 4.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'materials':
      return (
        <svg {...props}>
          <path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-10Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'assignments':
      return (
        <svg {...props}>
          <rect x="5" y="4.5" width="14" height="16" rx="2" />
          <path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v0.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 11h7M8.5 14.5h7M8.5 18h4.5" strokeLinecap="round" />
        </svg>
      );
    case 'grading':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8.3 12.3l2.3 2.3 5-5.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'readings':
      return (
        <svg {...props}>
          <path d="M12 6.5c-1.6-1.2-3.8-1.6-6-1.6v13c2.2 0 4.4.4 6 1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 6.5c1.6-1.2 3.8-1.6 6-1.6v13c-2.2 0-4.4.4-6 1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 6.5v13" />
        </svg>
      );
    default:
      return null;
  }
}
