import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  const { archived } = req.query;
  let rows;
  if (archived === '1') {
    rows = db.prepare('SELECT * FROM courses WHERE archived = 1 ORDER BY term DESC, name').all();
  } else if (archived === 'all') {
    rows = db.prepare('SELECT * FROM courses ORDER BY archived, term DESC, name').all();
  } else {
    rows = db.prepare('SELECT * FROM courses WHERE archived = 0 ORDER BY term DESC, name').all();
  }
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

router.post('/', (req, res) => {
  const { name, code, term, description } = req.body;
  if (!name || !term) return res.status(400).json({ error: 'name and term are required' });
  const stmt = db.prepare(
    'INSERT INTO courses (name, code, term, description) VALUES (?, ?, ?, ?)'
  );
  const info = stmt.run(name, code || null, term, description || null);
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(course);
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  const { name, code, term, description, archived } = req.body;
  db.prepare(
    `UPDATE courses SET name = ?, code = ?, term = ?, description = ?, archived = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    name ?? existing.name,
    code ?? existing.code,
    term ?? existing.term,
    description ?? existing.description,
    archived ?? existing.archived,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// Duplicate a course's structure (materials, assignments, readings) into a new term.
router.post('/:id/duplicate', (req, res) => {
  const source = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!source) return res.status(404).json({ error: 'Course not found' });
  const { term, name, code, includeStudents } = req.body;
  if (!term) return res.status(400).json({ error: 'term is required' });

  const duplicate = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO courses (name, code, term, description) VALUES (?, ?, ?, ?)')
      .run(name || source.name, code ?? source.code, term, source.description);
    const newCourseId = info.lastInsertRowid;

    const materials = db.prepare('SELECT * FROM materials WHERE course_id = ?').all(source.id);
    const insertMaterial = db.prepare(
      'INSERT INTO materials (course_id, title, type, week, module, url, file_path, file_name, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const m of materials) {
      insertMaterial.run(newCourseId, m.title, m.type, m.week, m.module, m.url, m.file_path, m.file_name, m.notes);
    }

    const assignments = db.prepare('SELECT * FROM assignments WHERE course_id = ?').all(source.id);
    const insertAssignment = db.prepare(
      'INSERT INTO assignments (course_id, title, type, due_date, max_points, weight, rubric_json) VALUES (?, ?, ?, NULL, ?, ?, ?)'
    );
    for (const a of assignments) {
      insertAssignment.run(newCourseId, a.title, a.type, a.max_points, a.weight, a.rubric_json);
    }

    const readings = db.prepare('SELECT * FROM readings WHERE course_id = ?').all(source.id);
    const insertReading = db.prepare(
      `INSERT INTO readings (course_id, title, authors, source_type, region_tags, topic_tags, week, required, url, file_path, file_name, citation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of readings) {
      insertReading.run(
        newCourseId, r.title, r.authors, r.source_type, r.region_tags, r.topic_tags,
        r.week, r.required, r.url, r.file_path, r.file_name, r.citation
      );
    }

    if (includeStudents) {
      const students = db.prepare('SELECT * FROM students WHERE course_id = ?').all(source.id);
      const insertStudent = db.prepare(
        'INSERT INTO students (course_id, name, email, student_id) VALUES (?, ?, ?, ?)'
      );
      for (const s of students) {
        insertStudent.run(newCourseId, s.name, s.email, s.student_id);
      }
    }

    return newCourseId;
  })();

  res.status(201).json(db.prepare('SELECT * FROM courses WHERE id = ?').get(duplicate));
});

export default router;
