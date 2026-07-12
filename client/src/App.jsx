import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Walkthrough from './components/Walkthrough.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';

const PROFILE_KEY = 'dinar_profile_active';
const WALKTHROUGH_KEY = 'dinar_walkthrough_seen';

export default function App() {
  const [active, setActive] = useState(() => localStorage.getItem(PROFILE_KEY) === '1');
  const [showWalkthrough, setShowWalkthrough] = useState(
    () => active && localStorage.getItem(WALKTHROUGH_KEY) !== '1'
  );

  if (!active) {
    return (
      <Login
        onEnter={() => {
          localStorage.setItem(PROFILE_KEY, '1');
          setActive(true);
          if (localStorage.getItem(WALKTHROUGH_KEY) !== '1') setShowWalkthrough(true);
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
      onTakeTour={() => setShowWalkthrough(true)}
    >
      {showWalkthrough && (
        <Walkthrough
          onDone={() => {
            localStorage.setItem(WALKTHROUGH_KEY, '1');
            setShowWalkthrough(false);
          }}
        />
      )}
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
