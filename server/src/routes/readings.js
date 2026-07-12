import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import db from '../db.js';
import { upload, uploadsDir } from '../utils/upload.js';

const router = Router();

function parseTags(json) {
  if (!json) return [];
  try {
    return JSON.parse(json);
  } catch {
    return [];
  }
}

function serialize(row) {
  return { ...row, region_tags: parseTags(row.region_tags), topic_tags: parseTags(row.topic_tags), required: !!row.required };
}

router.get('/course/:courseId', (req, res) => {
  const { q, region, topic, source_type, required } = req.query;
  let rows = db
    .prepare('SELECT * FROM readings WHERE course_id = ? ORDER BY week IS NULL, week, created_at')
    .all(req.params.courseId)
    .map(serialize);

  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(needle) ||
        (r.authors || '').toLowerCase().includes(needle) ||
        (r.citation || '').toLowerCase().includes(needle)
    );
  }
  if (region) rows = rows.filter((r) => r.region_tags.some((t) => t.toLowerCase() === region.toLowerCase()));
  if (topic) rows = rows.filter((r) => r.topic_tags.some((t) => t.toLowerCase() === topic.toLowerCase()));
  if (source_type) rows = rows.filter((r) => r.source_type === source_type);
  if (required === '1') rows = rows.filter((r) => r.required);
  if (required === '0') rows = rows.filter((r) => !r.required);

  res.json(rows);
});

router.post('/', upload.single('file'), (req, res) => {
  const { course_id, title, authors, source_type, week, required, url, citation } = req.body;
  if (!course_id || !title) return res.status(400).json({ error: 'course_id and title are required' });
  const region_tags = JSON.stringify(parseArrayField(req.body.region_tags));
  const topic_tags = JSON.stringify(parseArrayField(req.body.topic_tags));
  const filePath = req.file ? `/uploads/${req.file.filename}` : null;
  const fileName = req.file ? req.file.originalname : null;
  const info = db
    .prepare(
      `INSERT INTO readings (course_id, title, authors, source_type, region_tags, topic_tags, week, required, url, file_path, file_name, citation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      course_id,
      title,
      authors || null,
      source_type || 'journal article',
      region_tags,
      topic_tags,
      week || null,
      required === '0' || required === false ? 0 : 1,
      url || null,
      filePath,
      fileName,
      citation || null
    );
  res.status(201).json(serialize(db.prepare('SELECT * FROM readings WHERE id = ?').get(info.lastInsertRowid)));
});

function parseArrayField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // fall through to comma-split
  }
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

router.put('/:id', upload.single('file'), (req, res) => {
  const existing = db.prepare('SELECT * FROM readings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Reading not found' });
  const { title, authors, source_type, week, required, url, citation } = req.body;
  let filePath = existing.file_path;
  let fileName = existing.file_name;
  if (req.file) {
    if (existing.file_path) fs.unlink(path.join(uploadsDir, path.basename(existing.file_path)), () => {});
    filePath = `/uploads/${req.file.filename}`;
    fileName = req.file.originalname;
  }
  const region_tags =
    req.body.region_tags !== undefined ? JSON.stringify(parseArrayField(req.body.region_tags)) : existing.region_tags;
  const topic_tags =
    req.body.topic_tags !== undefined ? JSON.stringify(parseArrayField(req.body.topic_tags)) : existing.topic_tags;

  db.prepare(
    `UPDATE readings SET title = ?, authors = ?, source_type = ?, region_tags = ?, topic_tags = ?, week = ?, required = ?, url = ?, file_path = ?, file_name = ?, citation = ? WHERE id = ?`
  ).run(
    title ?? existing.title,
    authors ?? existing.authors,
    source_type ?? existing.source_type,
    region_tags,
    topic_tags,
    week ?? existing.week,
    required !== undefined ? (required === '0' || required === false ? 0 : 1) : existing.required,
    url ?? existing.url,
    filePath,
    fileName,
    citation ?? existing.citation,
    req.params.id
  );
  res.json(serialize(db.prepare('SELECT * FROM readings WHERE id = ?').get(req.params.id)));
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM readings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Reading not found' });
  if (existing.file_path) fs.unlink(path.join(uploadsDir, path.basename(existing.file_path)), () => {});
  db.prepare('DELETE FROM readings WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
