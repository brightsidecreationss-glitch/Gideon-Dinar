import { Router } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import db from '../db.js';

const router = Router();
const csvUpload = multer({ storage: multer.memoryStorage() });

router.get('/course/:courseId', (req, res) => {
  const { q } = req.query;
  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = db
      .prepare(
        'SELECT * FROM students WHERE course_id = ? AND (name LIKE ? OR email LIKE ? OR student_id LIKE ?) ORDER BY name'
      )
      .all(req.params.courseId, like, like, like);
  } else {
    rows = db.prepare('SELECT * FROM students WHERE course_id = ? ORDER BY name').all(req.params.courseId);
  }
  res.json(rows);
});

router.post('/', (req, res) => {
  const { course_id, name, email, student_id } = req.body;
  if (!course_id || !name) return res.status(400).json({ error: 'course_id and name are required' });
  const info = db
    .prepare('INSERT INTO students (course_id, name, email, student_id) VALUES (?, ?, ?, ?)')
    .run(course_id, name, email || null, student_id || null);
  res.status(201).json(db.prepare('SELECT * FROM students WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Student not found' });
  const { name, email, student_id } = req.body;
  db.prepare('UPDATE students SET name = ?, email = ?, student_id = ? WHERE id = ?').run(
    name ?? existing.name,
    email ?? existing.email,
    student_id ?? existing.student_id,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Student not found' });
  db.prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// CSV import: expects headers name,email,student_id (case-insensitive, flexible order)
router.post('/course/:courseId/import', csvUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'CSV file is required' });
  const courseId = req.params.courseId;
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });

  let records;
  try {
    records = parse(req.file.buffer.toString('utf-8'), {
      columns: (header) => header.map((h) => h.trim().toLowerCase().replace(/\s+/g, '_')),
      skip_empty_lines: true,
      trim: true,
    });
  } catch (err) {
    return res.status(400).json({ error: `Could not parse CSV: ${err.message}` });
  }

  const insert = db.prepare('INSERT INTO students (course_id, name, email, student_id) VALUES (?, ?, ?, ?)');
  const insertMany = db.transaction((rows) => {
    let count = 0;
    for (const row of rows) {
      const name = row.name || row.full_name || row.student_name;
      if (!name) continue;
      const email = row.email || row.email_address || null;
      const sid = row.student_id || row.id || row.studentid || null;
      insert.run(courseId, name, email, sid);
      count++;
    }
    return count;
  });

  const imported = insertMany(records);
  res.json({ imported, total: records.length });
});

export default router;
