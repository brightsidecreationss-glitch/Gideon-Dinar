import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  const courses = db.prepare('SELECT * FROM courses WHERE archived = 0 ORDER BY term DESC, name').all();

  const upcomingDeadlines = db
    .prepare(
      `SELECT a.*, c.name AS course_name, c.term AS course_term
       FROM assignments a JOIN courses c ON c.id = a.course_id
       WHERE c.archived = 0 AND a.due_date IS NOT NULL AND a.due_date >= date('now')
       ORDER BY a.due_date ASC LIMIT 10`
    )
    .all();

  const courseProgress = courses.map((course) => {
    const assignments = db.prepare('SELECT * FROM assignments WHERE course_id = ?').all(course.id);
    const students = db.prepare('SELECT id FROM students WHERE course_id = ?').all(course.id);
    const grades = db
      .prepare(`SELECT g.* FROM grades g JOIN assignments a ON a.id = g.assignment_id WHERE a.course_id = ?`)
      .all(course.id);
    const gradedCount = grades.filter((g) => g.points !== null).length;
    const possible = assignments.length * students.length;
    const pastDueAssignments = assignments.filter((a) => a.due_date && a.due_date <= new Date().toISOString().slice(0, 10));
    const gradedSet = new Set(grades.filter((g) => g.points !== null).map((g) => `${g.assignment_id}:${g.student_id}`));
    let ungraded = 0;
    for (const a of pastDueAssignments) {
      for (const s of students) {
        if (!gradedSet.has(`${a.id}:${s.id}`)) ungraded++;
      }
    }
    return {
      course,
      studentCount: students.length,
      assignmentCount: assignments.length,
      gradingProgress: possible > 0 ? Math.round((gradedCount / possible) * 100) : null,
      ungraded,
    };
  });

  const totalUngraded = courseProgress.reduce((sum, c) => sum + c.ungraded, 0);

  res.json({ upcomingDeadlines, courseProgress, totalUngraded });
});

export default router;
