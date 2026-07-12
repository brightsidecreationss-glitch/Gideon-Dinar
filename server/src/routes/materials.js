import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import db from '../db.js';
import { upload, uploadsDir } from '../utils/upload.js';

const router = Router();

router.get('/course/:courseId', (req, res) => {
  const { q, type, week } = req.query;
  const clauses = ['course_id = ?'];
  const params = [req.params.courseId];
  if (q) {
    clauses.push('(title LIKE ? OR module LIKE ? OR notes LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (type) {
    clauses.push('type = ?');
    params.push(type);
  }
  if (week) {
    clauses.push('week = ?');
    params.push(week);
  }
  const rows = db
    .prepare(`SELECT * FROM materials WHERE ${clauses.join(' AND ')} ORDER BY week IS NULL, week, created_at`)
    .all(...params);
  res.json(rows);
});

router.post('/', upload.single('file'), (req, res) => {
  const { course_id, title, type, week, module, url, notes } = req.body;
  if (!course_id || !title) return res.status(400).json({ error: 'course_id and title are required' });
  const filePath = req.file ? `/uploads/${req.file.filename}` : null;
  const fileName = req.file ? req.file.originalname : null;
  const info = db
    .prepare(
      'INSERT INTO materials (course_id, title, type, week, module, url, file_path, file_name, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(course_id, title, type || 'other', week || null, module || null, url || null, filePath, fileName, notes || null);
  res.status(201).json(db.prepare('SELECT * FROM materials WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', upload.single('file'), (req, res) => {
  const existing = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Material not found' });
  const { title, type, week, module, url, notes } = req.body;
  let filePath = existing.file_path;
  let fileName = existing.file_name;
  if (req.file) {
    if (existing.file_path) {
      const oldPath = path.join(uploadsDir, path.basename(existing.file_path));
      fs.unlink(oldPath, () => {});
    }
    filePath = `/uploads/${req.file.filename}`;
    fileName = req.file.originalname;
  }
  db.prepare(
    'UPDATE materials SET title = ?, type = ?, week = ?, module = ?, url = ?, file_path = ?, file_name = ?, notes = ? WHERE id = ?'
  ).run(
    title ?? existing.title,
    type ?? existing.type,
    week ?? existing.week,
    module ?? existing.module,
    url ?? existing.url,
    filePath,
    fileName,
    notes ?? existing.notes,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Material not found' });
  if (existing.file_path) {
    fs.unlink(path.join(uploadsDir, path.basename(existing.file_path)), () => {});
  }
  db.prepare('DELETE FROM materials WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
