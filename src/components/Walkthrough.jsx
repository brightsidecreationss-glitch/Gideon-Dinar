import { useState } from 'react';

const STEPS = [
  {
    title: 'Welcome, Dr. Dinar',
    body: 'This is your course and grading manager — built to keep every course, term, and reading list organized in one place. Everything is stored locally on this machine, so it works offline and your data stays private.',
  },
  {
    title: 'Dashboard',
    body: 'Your home base. At a glance: upcoming deadlines across all active courses, how many submissions still need grading, and a progress snapshot for each course.',
  },
  {
    title: 'Courses',
    body: 'Create a course with its name, code, term, and description, then open it — that’s where its roster, materials, assignments, grading, and readings all live, each in its own tab. Archive courses you’re done with instead of deleting them, and use "Duplicate to new term" to carry a course’s materials, assignments, and reading list into the next semester without rebuilding it.',
  },
  {
    title: 'Students',
    body: 'Open a course, and its Students tab is where the roster lives. Add students one at a time or import a whole class from a CSV file (name, email, student ID). Search the roster as it grows.',
  },
  {
    title: 'Materials',
    body: 'Syllabi, lecture notes, slides, and readings, organized by week and module. Attach a link or upload a file, then filter by type or search when a course has a lot of content. Export the full materials list as a PDF handout.',
  },
  {
    title: 'Assignments & Grading',
    body: 'Set up assignments and exams with due dates, max points, and a weight toward the final grade. Enter grades per student, optionally break a grade down into rubric criteria with comments, and let the app compute weighted final grades automatically. Export the whole grade sheet to CSV.',
  },
  {
    title: 'Readings & Case Studies',
    body: 'A dedicated reading list for each course — built for International Relations coursework. Tag each entry by region, topic, and source type (journal article, policy brief, case study, and more), mark it required or supplementary, and assign it to a week. Filter across a course’s list, then export a formatted PDF reading list with citations to hand out to students.',
  },
  {
    title: 'Events & Travel',
    body: 'A separate section for everything that isn’t a course deadline: guest lectures, office hours, and field trips tied to a course, plus conferences and travel that aren’t. They show up on the Dashboard alongside upcoming assignment deadlines.',
  },
  {
    title: 'You’re set',
    body: 'Start by creating your first course. You can reopen this walkthrough anytime from the "Take a tour" link at the bottom of the sidebar.',
  },
];

export default function Walkthrough({ onDone }) {
  const [step, setStep] = useState(0);
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ maxWidth: 560 }}>
        <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
          {STEPS.map((_, i) => (
            <div
              key={i}
              style={{
                height: 4,
                flex: 1,
                borderRadius: 2,
                background: i <= step ? 'var(--accent)' : 'var(--border)',
              }}
            />
          ))}
        </div>

        <h3 style={{ marginBottom: 10 }}>{current.title}</h3>
        <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.6 }}>
          {current.body}
        </p>

        <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: 24 }}>
          <button className="btn btn-sm" onClick={onDone}>
            Skip
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            {!isFirst && (
              <button className="btn btn-sm" onClick={() => setStep((s) => s - 1)}>
                Back
              </button>
            )}
            {isLast ? (
              <button className="btn btn-primary btn-sm" onClick={onDone}>
                Get started
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => setStep((s) => s + 1)}>
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
