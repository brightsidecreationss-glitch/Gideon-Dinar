import { Router } from 'express';
import db from '../db.js';

const router = Router();

function computeFinal(assignments, gradesByAssignment) {
  let weightedSum = 0;
  let weightTotal = 0;
  for (const a of assignments) {
    const g = gradesByAssignment[a.id];
    if (g && g.points !== null && g.points !== undefined && a.max_points > 0) {
      weightedSum += a.weight * (g.points / a.max_points);
      weightTotal += a.weight;
    }
  }
  if (weightTotal === 0) return null;
  return Math.round((weightedSum / weightTotal) * 10000) / 100;
}

// All grades for one assignment, joined with every student in the course.
router.get('/assignment/:assignmentId', (req, res) => {
  const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.assignmentId);
  if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
  const rows = db
    .prepare(
      `SELECT s.id AS student_id, s.name, s.email, s.student_id AS student_number,
              g.id AS grade_id, g.points, g.rubric_scores_json, g.comments
       FROM students s
       LEFT JOIN grades g ON g.student_id = s.id AND g.assignment_id = ?
       WHERE s.course_id = ?
       ORDER BY s.name`
    )
    .all(req.params.assignmentId, assignment.course_id);
  res.json({ assignment, grades: rows });
});

// Upsert one grade.
router.put('/', (req, res) => {
  const { assignment_id, student_id, points, rubric_scores, comments } = req.body;
  if (!assignment_id || !student_id) {
    return res.status(400).json({ error: 'assignment_id and student_id are required' });
  }
  const existing = db
    .prepare('SELECT * FROM grades WHERE assignment_id = ? AND student_id = ?')
    .get(assignment_id, student_id);
  const rubricJson = rubric_scores !== undefined ? JSON.stringify(rubric_scores) : existing?.rubric_scores_json ?? null;
  if (existing) {
    db.prepare(
      `UPDATE grades SET points = ?, rubric_scores_json = ?, comments = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(points ?? null, rubricJson, comments ?? existing.comments ?? null, existing.id);
  } else {
    db.prepare(
      'INSERT INTO grades (assignment_id, student_id, points, rubric_scores_json, comments) VALUES (?, ?, ?, ?, ?)'
    ).run(assignment_id, student_id, points ?? null, rubricJson, comments ?? null);
  }
  const row = db
    .prepare('SELECT * FROM grades WHERE assignment_id = ? AND student_id = ?')
    .get(assignment_id, student_id);
  res.json(row);
});

// Full grade sheet + computed final grades for a course.
router.get('/course/:courseId/sheet', (req, res) => {
  const courseId = req.params.courseId;
  const students = db.prepare('SELECT * FROM students WHERE course_id = ? ORDER BY name').all(courseId);
  const assignments = db
    .prepare('SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date IS NULL, due_date')
    .all(courseId);
  const allGrades = db
    .prepare(
      `SELECT g.* FROM grades g JOIN assignments a ON a.id = g.assignment_id WHERE a.course_id = ?`
    )
    .all(courseId);

  const gradesByStudent = {};
  for (const g of allGrades) {
    gradesByStudent[g.student_id] ??= {};
    gradesByStudent[g.student_id][g.assignment_id] = g;
  }

  const sheet = students.map((s) => {
    const gradesByAssignment = gradesByStudent[s.id] || {};
    return {
      student: s,
      grades: assignments.map((a) => ({
        assignment_id: a.id,
        points: gradesByAssignment[a.id]?.points ?? null,
        max_points: a.max_points,
      })),
      final_percentage: computeFinal(assignments, gradesByAssignment),
    };
  });

  res.json({ assignments, students: sheet });
});

// Dashboard helper: ungraded submissions count per course (assignments past due with missing grades).
router.get('/course/:courseId/ungraded-count', (req, res) => {
  const courseId = req.params.courseId;
  const students = db.prepare('SELECT id FROM students WHERE course_id = ?').all(courseId);
  const assignments = db
    .prepare("SELECT * FROM assignments WHERE course_id = ? AND due_date IS NOT NULL AND due_date <= date('now')")
    .all(courseId);
  const allGrades = db
    .prepare(`SELECT g.* FROM grades g JOIN assignments a ON a.id = g.assignment_id WHERE a.course_id = ?`)
    .all(courseId);
  const gradedSet = new Set(allGrades.filter((g) => g.points !== null).map((g) => `${g.assignment_id}:${g.student_id}`));
  let ungraded = 0;
  for (const a of assignments) {
    for (const s of students) {
      if (!gradedSet.has(`${a.id}:${s.id}`)) ungraded++;
    }
  }
  res.json({ ungraded });
});

export default router;
