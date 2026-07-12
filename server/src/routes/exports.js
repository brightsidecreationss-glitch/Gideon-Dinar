import { Router } from 'express';
import PDFDocument from 'pdfkit';
import db from '../db.js';
import { toCsv } from '../utils/csv.js';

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

router.get('/course/:courseId/grades.csv', (req, res) => {
  const courseId = req.params.courseId;
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const students = db.prepare('SELECT * FROM students WHERE course_id = ? ORDER BY name').all(courseId);
  const assignments = db
    .prepare('SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date IS NULL, due_date')
    .all(courseId);
  const allGrades = db
    .prepare('SELECT g.* FROM grades g JOIN assignments a ON a.id = g.assignment_id WHERE a.course_id = ?')
    .all(courseId);

  const gradesByStudent = {};
  for (const g of allGrades) {
    gradesByStudent[g.student_id] ??= {};
    gradesByStudent[g.student_id][g.assignment_id] = g;
  }

  const header = ['Name', 'Email', 'Student ID', ...assignments.map((a) => `${a.title} (/${a.max_points})`), 'Final %'];
  const rows = [header];
  for (const s of students) {
    const byAssignment = gradesByStudent[s.id] || {};
    const row = [
      s.name,
      s.email || '',
      s.student_id || '',
      ...assignments.map((a) => byAssignment[a.id]?.points ?? ''),
      computeFinal(assignments, byAssignment) ?? '',
    ];
    rows.push(row);
  }

  const csv = toCsv(rows);
  const filename = `${course.name.replace(/[^a-z0-9]+/gi, '_')}_grades.csv`;
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

router.get('/course/:courseId/materials.pdf', (req, res) => {
  const courseId = req.params.courseId;
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const materials = db
    .prepare('SELECT * FROM materials WHERE course_id = ? ORDER BY week IS NULL, week, created_at')
    .all(courseId);

  const doc = new PDFDocument({ margin: 50 });
  const filename = `${course.name.replace(/[^a-z0-9]+/gi, '_')}_materials.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  doc.pipe(res);

  doc.fontSize(18).text(course.name, { align: 'left' });
  doc.fontSize(11).fillColor('#555').text(`${course.term}${course.code ? '  ·  ' + course.code : ''}`);
  doc.moveDown();
  doc.fillColor('#000').fontSize(14).text('Course Materials');
  doc.moveDown(0.5);

  let currentWeek = undefined;
  for (const m of materials) {
    if (m.week !== currentWeek) {
      currentWeek = m.week;
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#333').text(m.week ? `Week ${m.week}` : 'Unscheduled', { underline: true });
    }
    doc.fontSize(11).fillColor('#000').text(`• ${m.title} (${m.type})`);
    if (m.module) doc.fontSize(9).fillColor('#666').text(`  ${m.module}`);
    if (m.url) doc.fontSize(9).fillColor('#0645AD').text(`  ${m.url}`);
    if (m.file_name) doc.fontSize(9).fillColor('#666').text(`  File: ${m.file_name}`);
  }

  if (materials.length === 0) {
    doc.fontSize(11).fillColor('#666').text('No materials added yet.');
  }

  doc.end();
});

router.get('/course/:courseId/readings.pdf', (req, res) => {
  const courseId = req.params.courseId;
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const readings = db
    .prepare('SELECT * FROM readings WHERE course_id = ? ORDER BY week IS NULL, week, created_at')
    .all(courseId);

  const doc = new PDFDocument({ margin: 50 });
  const filename = `${course.name.replace(/[^a-z0-9]+/gi, '_')}_reading_list.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  doc.pipe(res);

  doc.fontSize(18).text(course.name);
  doc.fontSize(11).fillColor('#555').text(`${course.term}${course.code ? '  ·  ' + course.code : ''}`);
  doc.moveDown();
  doc.fillColor('#000').fontSize(14).text('Readings & Case Studies');
  doc.moveDown(0.5);

  let currentWeek = undefined;
  for (const r of readings) {
    if (r.week !== currentWeek) {
      currentWeek = r.week;
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#333').text(r.week ? `Week ${r.week}` : 'Unscheduled', { underline: true });
    }
    const label = r.required ? 'Required' : 'Supplementary';
    doc.moveDown(0.3);
    doc.fontSize(11).fillColor('#000').text(`${r.title}`, { continued: false });
    const citation = r.citation || `${r.authors || 'Unknown author'}. ${r.title}.`;
    doc.fontSize(9.5).fillColor('#333').text(citation);
    let tags = [];
    try {
      tags = [...JSON.parse(r.region_tags || '[]'), ...JSON.parse(r.topic_tags || '[]')];
    } catch {
      tags = [];
    }
    doc
      .fontSize(9)
      .fillColor('#666')
      .text(`${label} · ${r.source_type}${tags.length ? ' · ' + tags.join(', ') : ''}`);
    if (r.url) doc.fontSize(9).fillColor('#0645AD').text(r.url);
  }

  if (readings.length === 0) {
    doc.fontSize(11).fillColor('#666').text('No readings added yet.');
  }

  doc.end();
});

export default router;
