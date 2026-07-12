import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/course/:courseId', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date IS NULL, due_date, created_at')
    .all(req.params.courseId);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Assignment not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { course_id, title, type, due_date, max_points, weight, rubric } = req.body;
  if (!course_id || !title) return res.status(400).json({ error: 'course_id and title are required' });
  const info = db
    .prepare(
      'INSERT INTO assignments (course_id, title, type, due_date, max_points, weight, rubric_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      course_id,
      title,
      type || 'assignment',
      due_date || null,
      max_points ?? 100,
      weight ?? 0,
      rubric ? JSON.stringify(rubric) : null
    );
  res.status(201).json(db.prepare('SELECT * FROM assignments WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Assignment not found' });
  const { title, type, due_date, max_points, weight, rubric } = req.body;
  db.prepare(
    'UPDATE assignments SET title = ?, type = ?, due_date = ?, max_points = ?, weight = ?, rubric_json = ? WHERE id = ?'
  ).run(
    title ?? existing.title,
    type ?? existing.type,
    due_date ?? existing.due_date,
    max_points ?? existing.max_points,
    weight ?? existing.weight,
    rubric !== undefined ? JSON.stringify(rubric) : existing.rubric_json,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Assignment not found' });
  db.prepare('DELETE FROM assignments WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
