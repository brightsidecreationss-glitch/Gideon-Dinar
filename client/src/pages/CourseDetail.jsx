import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, useParams, Navigate, Link } from 'react-router-dom';
import { courses as coursesApi } from '../api.js';
import Students from './course-tabs/Students.jsx';
import Materials from './course-tabs/Materials.jsx';
import Assignments from './course-tabs/Assignments.jsx';
import Grading from './course-tabs/Grading.jsx';
import Readings from './course-tabs/Readings.jsx';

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
      <Link to="/courses" className="muted" style={{ fontSize: 13, textDecoration: 'none' }}>
        ← All courses
      </Link>
      <h1 style={{ marginTop: 6 }}>{course.name}</h1>
      <p className="muted">
        {course.term}
        {course.code ? ` · ${course.code}` : ''}
        {course.archived ? ' · archived' : ''}
      </p>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', margin: '20px 0 24px' }}>
        <Tab to={`/courses/${courseId}`} label="Students" end />
        <Tab to={`/courses/${courseId}/materials`} label="Materials" />
        <Tab to={`/courses/${courseId}/assignments`} label="Assignments" />
        <Tab to={`/courses/${courseId}/grading`} label="Grading" />
        <Tab to={`/courses/${courseId}/readings`} label="Readings & Case Studies" />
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

function Tab({ to, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      style={({ isActive }) => ({
        padding: '8px 14px',
        textDecoration: 'none',
        fontSize: 14,
        color: isActive ? 'var(--accent)' : 'var(--text-muted)',
        borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        marginBottom: -1,
        fontWeight: isActive ? 600 : 400,
      })}
    >
      {label}
    </NavLink>
  );
}
