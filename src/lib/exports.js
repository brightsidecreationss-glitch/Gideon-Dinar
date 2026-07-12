import { courses, students as studentsApi, materials as materialsApi, readings as readingsApi, grades as gradesApi } from '../api.js';
import { toCsv } from './csv.js';
import { downloadBlob } from './files.js';

function safeName(name) {
  return name.replace(/[^a-z0-9]+/gi, '_');
}

export async function exportGradesCsv(courseId) {
  const course = await courses.get(courseId);
  const sheet = await gradesApi.sheet(courseId);
  const header = ['Name', 'Email', 'Student ID', ...sheet.assignments.map((a) => `${a.title} (/${a.max_points})`), 'Final %'];
  const rows = [header];
  for (const row of sheet.students) {
    rows.push([
      row.student.name,
      row.student.email || '',
      row.student.student_id || '',
      ...row.grades.map((g) => g.points ?? ''),
      row.final_percentage ?? '',
    ]);
  }
  const csv = toCsv(rows);
  downloadBlob(new Blob([csv], { type: 'text/csv' }), `${safeName(course.name)}_grades.csv`);
}

async function loadJsPdf() {
  const { jsPDF } = await import('jspdf');
  return jsPDF;
}

export async function exportMaterialsPdf(courseId) {
  const course = await courses.get(courseId);
  const list = await materialsApi.listByCourse(courseId);
  const jsPDF = await loadJsPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const marginX = 56;
  let y = 64;

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text(course.name, marginX, y);
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(90);
  doc.text(`${course.term}${course.code ? '  ·  ' + course.code : ''}`, marginX, y);
  y += 28;
  doc.setTextColor(0);
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.text('Course Materials', marginX, y);
  y += 22;

  if (list.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(110);
    doc.text('No materials added yet.', marginX, y);
  }

  let currentWeek;
  for (const m of list) {
    if (y > 740) {
      doc.addPage();
      y = 64;
    }
    if (m.week !== currentWeek) {
      currentWeek = m.week;
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(50);
      doc.text(m.week ? `Week ${m.week}` : 'Unscheduled', marginX, y);
      y += 16;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text(`•  ${m.title} (${m.type})`, marginX, y);
    y += 14;
    if (m.module) {
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(`   ${m.module}`, marginX, y);
      y += 12;
    }
    if (m.url) {
      doc.setFontSize(9);
      doc.setTextColor(6, 69, 173);
      doc.text(`   ${m.url}`, marginX, y);
      y += 12;
    }
    if (m.file_name) {
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(`   File: ${m.file_name}`, marginX, y);
      y += 12;
    }
    y += 4;
  }

  doc.save(`${safeName(course.name)}_materials.pdf`);
}

export async function exportReadingsPdf(courseId) {
  const course = await courses.get(courseId);
  const list = await readingsApi.listByCourse(courseId);
  const jsPDF = await loadJsPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const marginX = 56;
  const maxWidth = 500;
  let y = 64;

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text(course.name, marginX, y);
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(90);
  doc.text(`${course.term}${course.code ? '  ·  ' + course.code : ''}`, marginX, y);
  y += 28;
  doc.setTextColor(0);
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.text('Readings & Case Studies', marginX, y);
  y += 22;

  if (list.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(110);
    doc.text('No readings added yet.', marginX, y);
  }

  let currentWeek;
  for (const r of list) {
    if (y > 720) {
      doc.addPage();
      y = 64;
    }
    if (r.week !== currentWeek) {
      currentWeek = r.week;
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(50);
      doc.text(r.week ? `Week ${r.week}` : 'Unscheduled', marginX, y);
      y += 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text(r.title, marginX, y);
    y += 13;

    const citation = r.citation || `${r.authors || 'Unknown author'}. ${r.title}.`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(50);
    const citationLines = doc.splitTextToSize(citation, maxWidth);
    doc.text(citationLines, marginX, y);
    y += citationLines.length * 11 + 2;

    const label = r.required ? 'Required' : 'Supplementary';
    const tags = [...r.region_tags, ...r.topic_tags];
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text(`${label} · ${r.source_type}${tags.length ? ' · ' + tags.join(', ') : ''}`, marginX, y);
    y += 12;

    if (r.url) {
      doc.setFontSize(9);
      doc.setTextColor(6, 69, 173);
      doc.text(r.url, marginX, y);
      y += 12;
    }
    y += 6;
  }

  doc.save(`${safeName(course.name)}_reading_list.pdf`);
}
