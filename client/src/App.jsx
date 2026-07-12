import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';

const PROFILE_KEY = 'dinar_profile_active';

export default function App() {
  const [active, setActive] = useState(() => localStorage.getItem(PROFILE_KEY) === '1');

  if (!active) {
    return (
      <Login
        onEnter={() => {
          localStorage.setItem(PROFILE_KEY, '1');
          setActive(true);
        }}
      />
    );
  }

  return (
    <Layout
      onSignOut={() => {
        localStorage.removeItem(PROFILE_KEY);
        setActive(false);
      }}
    >
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:courseId/*" element={<CourseDetail />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}
