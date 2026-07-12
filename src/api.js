import { getDb, nowIso } from './lib/db.js';
import { storeFile, deleteFile } from './lib/files.js';

// ---------- courses ----------

export const courses = {
  async list(archived) {
    const db = await getDb();
    const all = await db.getAll('courses');
    let rows;
    if (archived === '1') rows = all.filter((c) => c.archived);
    else if (archived === 'all') rows = all;
    else rows = all.filter((c) => !c.archived);
    return rows.sort((a, b) => (a.archived === b.archived ? 0 : a.archived ? 1 : -1) || b.term.localeCompare(a.term) || a.name.localeCompare(b.name));
  },

  async get(id) {
    const db = await getDb();
    const course = await db.get('courses', Number(id));
    if (!course) throw new Error('Course not found');
    return course;
  },

  async create({ name, code, term, description }) {
    if (!name || !term) throw new Error('name and term are required');
    const db = await getDb();
    const record = {
      name,
      code: code || null,
      term,
      description: description || null,
      archived: 0,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    const id = await db.add('courses', record);
    return { ...record, id };
  },

  async update(id, patch) {
    const db = await getDb();
    const existing = await db.get('courses', Number(id));
    if (!existing) throw new Error('Course not found');
    const updated = {
      ...existing,
      ...('name' in patch ? { name: patch.name } : {}),
      ...('code' in patch ? { code: patch.code } : {}),
      ...('term' in patch ? { term: patch.term } : {}),
      ...('description' in patch ? { description: patch.description } : {}),
      ...('archived' in patch ? { archived: patch.archived ? 1 : 0 } : {}),
      updated_at: nowIso(),
    };
    await db.put('courses', updated);
    return updated;
  },

  async remove(id) {
    const courseId = Number(id);
    const db = await getDb();
    const tx = db.transaction(
      ['courses', 'students', 'materials', 'assignments', 'grades', 'readings', 'files'],
      'readwrite'
    );
    const [studentRows, materialRows, assignmentRows, readingRows] = await Promise.all([
      tx.objectStore('students').index('course_id').getAll(courseId),
      tx.objectStore('materials').index('course_id').getAll(courseId),
      tx.objectStore('assignments').index('course_id').getAll(courseId),
      tx.objectStore('readings').index('course_id').getAll(courseId),
    ]);

    const fileIds = [...materialRows, ...readingRows].map((r) => r.file_id).filter(Boolean);
    for (const fid of fileIds) await tx.objectStore('files').delete(fid);

    for (const s of studentRows) await tx.objectStore('students').delete(s.id);
    for (const m of materialRows) await tx.objectStore('materials').delete(m.id);
    for (const r of readingRows) await tx.objectStore('readings').delete(r.id);
    for (const a of assignmentRows) {
      const gradeRows = await tx.objectStore('grades').index('assignment_id').getAll(a.id);
      for (const g of gradeRows) await tx.objectStore('grades').delete(g.key);
      await tx.objectStore('assignments').delete(a.id);
    }
    await tx.objectStore('courses').delete(courseId);
    await tx.done;
  },

  async duplicate(id, { term, name, code, includeStudents }) {
    if (!term) throw new Error('term is required');
    const source = await courses.get(id);
    const created = await courses.create({ name: name || source.name, code: code ?? source.code, term, description: source.description });

    const db = await getDb();
    const materialRows = await db.getAllFromIndex('materials', 'course_id', Number(id));
    for (const { id: _id, ...m } of materialRows) {
      await db.add('materials', { ...m, course_id: created.id, created_at: nowIso() });
    }
    const assignmentRows = await db.getAllFromIndex('assignments', 'course_id', Number(id));
    for (const { id: _id, ...a } of assignmentRows) {
      await db.add('assignments', { ...a, course_id: created.id, due_date: null, created_at: nowIso() });
    }
    const readingRows = await db.getAllFromIndex('readings', 'course_id', Number(id));
    for (const { id: _id, ...r } of readingRows) {
      await db.add('readings', { ...r, course_id: created.id, created_at: nowIso() });
    }
    if (includeStudents) {
      const studentRows = await db.getAllFromIndex('students', 'course_id', Number(id));
      for (const { id: _id, ...s } of studentRows) {
        await db.add('students', { ...s, course_id: created.id, created_at: nowIso() });
      }
    }
    return created;
  },
};

// ---------- students ----------

export const students = {
  async listByCourse(courseId, q) {
    const db = await getDb();
    let rows = await db.getAllFromIndex('students', 'course_id', Number(courseId));
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter(
        (s) =>
          s.name.toLowerCase().includes(needle) ||
          (s.email || '').toLowerCase().includes(needle) ||
          (s.student_id || '').toLowerCase().includes(needle)
      );
    }
    return rows.sort((a, b) => a.name.localeCompare(b.name));
  },

  async create({ course_id, name, email, student_id }) {
    if (!course_id || !name) throw new Error('course_id and name are required');
    const db = await getDb();
    const record = { course_id: Number(course_id), name, email: email || null, student_id: student_id || null, created_at: nowIso() };
    const id = await db.add('students', record);
    return { ...record, id };
  },

  async update(id, patch) {
    const db = await getDb();
    const existing = await db.get('students', Number(id));
    if (!existing) throw new Error('Student not found');
    const updated = { ...existing, ...patch };
    await db.put('students', updated);
    return updated;
  },

  async remove(id) {
    const db = await getDb();
    const studentId = Number(id);
    const gradeRows = await db.getAllFromIndex('grades', 'student_id', studentId);
    const tx = db.transaction(['students', 'grades'], 'readwrite');
    for (const g of gradeRows) await tx.objectStore('grades').delete(g.key);
    await tx.objectStore('students').delete(studentId);
    await tx.done;
  },

  // Parses rows already extracted from a CSV file (see lib/csv.js) and inserts them.
  async importRows(courseId, rows) {
    const db = await getDb();
    let imported = 0;
    for (const row of rows) {
      const name = row.name || row.full_name || row.student_name;
      if (!name) continue;
      const email = row.email || row.email_address || null;
      const sid = row.student_id || row.id || row.studentid || null;
      await db.add('students', { course_id: Number(courseId), name, email, student_id: sid, created_at: nowIso() });
      imported++;
    }
    return { imported, total: rows.length };
  },
};

// ---------- materials ----------

export const materials = {
  async listByCourse(courseId, { q, type, week } = {}) {
    const db = await getDb();
    let rows = await db.getAllFromIndex('materials', 'course_id', Number(courseId));
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter(
        (m) =>
          m.title.toLowerCase().includes(needle) ||
          (m.module || '').toLowerCase().includes(needle) ||
          (m.notes || '').toLowerCase().includes(needle)
      );
    }
    if (type) rows = rows.filter((m) => m.type === type);
    if (week) rows = rows.filter((m) => String(m.week) === String(week));
    return rows.sort((a, b) => (a.week ?? Infinity) - (b.week ?? Infinity) || a.created_at.localeCompare(b.created_at));
  },

  async create({ course_id, title, type, week, module, url, notes, file }) {
    if (!course_id || !title) throw new Error('course_id and title are required');
    const { file_id, file_name } = await storeFile(file);
    const db = await getDb();
    const record = {
      course_id: Number(course_id),
      title,
      type: type || 'other',
      week: week ? Number(week) : null,
      module: module || null,
      url: url || null,
      file_id,
      file_name,
      notes: notes || null,
      created_at: nowIso(),
    };
    const id = await db.add('materials', record);
    return { ...record, id };
  },

  async update(id, { title, type, week, module, url, notes, file }) {
    const db = await getDb();
    const existing = await db.get('materials', Number(id));
    if (!existing) throw new Error('Material not found');
    let file_id = existing.file_id;
    let file_name = existing.file_name;
    if (file) {
      if (existing.file_id) await deleteFile(existing.file_id);
      ({ file_id, file_name } = await storeFile(file));
    }
    const updated = {
      ...existing,
      title: title ?? existing.title,
      type: type ?? existing.type,
      week: week !== undefined ? (week ? Number(week) : null) : existing.week,
      module: module ?? existing.module,
      url: url ?? existing.url,
      file_id,
      file_name,
      notes: notes ?? existing.notes,
    };
    await db.put('materials', updated);
    return updated;
  },

  async remove(id) {
    const db = await getDb();
    const existing = await db.get('materials', Number(id));
    if (existing?.file_id) await deleteFile(existing.file_id);
    await db.delete('materials', Number(id));
  },
};

// ---------- assignments ----------

export const assignments = {
  async listByCourse(courseId) {
    const db = await getDb();
    const rows = await db.getAllFromIndex('assignments', 'course_id', Number(courseId));
    return rows.sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999') || a.created_at.localeCompare(b.created_at));
  },

  async get(id) {
    const db = await getDb();
    const row = await db.get('assignments', Number(id));
    if (!row) throw new Error('Assignment not found');
    return row;
  },

  async create({ course_id, title, type, due_date, max_points, weight, rubric }) {
    if (!course_id || !title) throw new Error('course_id and title are required');
    const db = await getDb();
    const record = {
      course_id: Number(course_id),
      title,
      type: type || 'assignment',
      due_date: due_date || null,
      max_points: max_points ?? 100,
      weight: weight ?? 0,
      rubric: rubric ?? null,
      created_at: nowIso(),
    };
    const id = await db.add('assignments', record);
    return { ...record, id };
  },

  async update(id, patch) {
    const db = await getDb();
    const existing = await db.get('assignments', Number(id));
    if (!existing) throw new Error('Assignment not found');
    const updated = { ...existing, ...patch };
    await db.put('assignments', updated);
    return updated;
  },

  async remove(id) {
    const db = await getDb();
    const assignmentId = Number(id);
    const gradeRows = await db.getAllFromIndex('grades', 'assignment_id', assignmentId);
    const tx = db.transaction(['assignments', 'grades'], 'readwrite');
    for (const g of gradeRows) await tx.objectStore('grades').delete(g.key);
    await tx.objectStore('assignments').delete(assignmentId);
    await tx.done;
  },
};

// ---------- grades ----------

function gradeKey(assignmentId, studentId) {
  return `${assignmentId}:${studentId}`;
}

export function computeFinal(assignmentsList, gradesByAssignment) {
  let weightedSum = 0;
  let weightTotal = 0;
  for (const a of assignmentsList) {
    const g = gradesByAssignment[a.id];
    if (g && g.points !== null && g.points !== undefined && a.max_points > 0) {
      weightedSum += a.weight * (g.points / a.max_points);
      weightTotal += a.weight;
    }
  }
  if (weightTotal === 0) return null;
  return Math.round((weightedSum / weightTotal) * 10000) / 100;
}

export const grades = {
  async forAssignment(assignmentId) {
    const db = await getDb();
    const assignment = await assignments.get(assignmentId);
    const studentRows = await db.getAllFromIndex('students', 'course_id', assignment.course_id);
    const gradeRows = await db.getAllFromIndex('grades', 'assignment_id', Number(assignmentId));
    const gradeByStudent = Object.fromEntries(gradeRows.map((g) => [g.student_id, g]));
    const rows = studentRows
      .map((s) => {
        const g = gradeByStudent[s.id];
        return {
          student_id: s.id,
          name: s.name,
          email: s.email,
          student_number: s.student_id,
          points: g?.points ?? null,
          rubric_scores: g?.rubric_scores ?? null,
          comments: g?.comments ?? null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    return { assignment, grades: rows };
  },

  async upsert({ assignment_id, student_id, points, comments, rubric_scores }) {
    if (!assignment_id || !student_id) throw new Error('assignment_id and student_id are required');
    const db = await getDb();
    const key = gradeKey(assignment_id, student_id);
    const existing = await db.get('grades', key);
    const record = {
      key,
      assignment_id: Number(assignment_id),
      student_id: Number(student_id),
      points: points ?? null,
      comments: comments ?? existing?.comments ?? null,
      rubric_scores: rubric_scores !== undefined ? rubric_scores : existing?.rubric_scores ?? null,
      created_at: existing?.created_at ?? nowIso(),
      updated_at: nowIso(),
    };
    await db.put('grades', record);
    return record;
  },

  async sheet(courseId) {
    const db = await getDb();
    const studentRows = (await db.getAllFromIndex('students', 'course_id', Number(courseId))).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    const assignmentRows = await assignments.listByCourse(courseId);
    const gradeRows = [];
    for (const a of assignmentRows) {
      gradeRows.push(...(await db.getAllFromIndex('grades', 'assignment_id', a.id)));
    }
    const byStudent = {};
    for (const g of gradeRows) {
      byStudent[g.student_id] ??= {};
      byStudent[g.student_id][g.assignment_id] = g;
    }
    const sheetStudents = studentRows.map((s) => {
      const gradesByAssignment = byStudent[s.id] || {};
      return {
        student: s,
        grades: assignmentRows.map((a) => ({
          assignment_id: a.id,
          points: gradesByAssignment[a.id]?.points ?? null,
          max_points: a.max_points,
        })),
        final_percentage: computeFinal(assignmentRows, gradesByAssignment),
      };
    });
    return { assignments: assignmentRows, students: sheetStudents };
  },
};

// ---------- readings ----------

export const readings = {
  async listByCourse(courseId, { q, region, topic, source_type, required } = {}) {
    const db = await getDb();
    let rows = await db.getAllFromIndex('readings', 'course_id', Number(courseId));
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
    return rows.sort((a, b) => (a.week ?? Infinity) - (b.week ?? Infinity) || a.created_at.localeCompare(b.created_at));
  },

  async create({ course_id, title, authors, source_type, region_tags, topic_tags, week, required, url, citation, file }) {
    if (!course_id || !title) throw new Error('course_id and title are required');
    const { file_id, file_name } = await storeFile(file);
    const db = await getDb();
    const record = {
      course_id: Number(course_id),
      title,
      authors: authors || null,
      source_type: source_type || 'journal article',
      region_tags: toTagArray(region_tags),
      topic_tags: toTagArray(topic_tags),
      week: week ? Number(week) : null,
      required: required === false || required === '0' || required === 0 ? 0 : 1,
      url: url || null,
      file_id,
      file_name,
      citation: citation || null,
      created_at: nowIso(),
    };
    const id = await db.add('readings', record);
    return { ...record, id };
  },

  async update(id, { title, authors, source_type, region_tags, topic_tags, week, required, url, citation, file }) {
    const db = await getDb();
    const existing = await db.get('readings', Number(id));
    if (!existing) throw new Error('Reading not found');
    let file_id = existing.file_id;
    let file_name = existing.file_name;
    if (file) {
      if (existing.file_id) await deleteFile(existing.file_id);
      ({ file_id, file_name } = await storeFile(file));
    }
    const updated = {
      ...existing,
      title: title ?? existing.title,
      authors: authors ?? existing.authors,
      source_type: source_type ?? existing.source_type,
      region_tags: region_tags !== undefined ? toTagArray(region_tags) : existing.region_tags,
      topic_tags: topic_tags !== undefined ? toTagArray(topic_tags) : existing.topic_tags,
      week: week !== undefined ? (week ? Number(week) : null) : existing.week,
      required: required !== undefined ? (required === false || required === '0' || required === 0 ? 0 : 1) : existing.required,
      url: url ?? existing.url,
      file_id,
      file_name,
      citation: citation ?? existing.citation,
    };
    await db.put('readings', updated);
    return updated;
  },

  async remove(id) {
    const db = await getDb();
    const existing = await db.get('readings', Number(id));
    if (existing?.file_id) await deleteFile(existing.file_id);
    await db.delete('readings', Number(id));
  },
};

function toTagArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// ---------- events & travel ----------

export const events = {
  async list({ category } = {}) {
    const db = await getDb();
    let rows = await db.getAll('events');
    if (category) rows = rows.filter((e) => e.category === category);
    return rows.sort((a, b) => a.start_date.localeCompare(b.start_date));
  },

  async upcoming(limit = 10) {
    const today = nowIso().slice(0, 10);
    const all = await events.list();
    return all.filter((e) => (e.end_date || e.start_date) >= today).slice(0, limit);
  },

  async get(id) {
    const db = await getDb();
    const row = await db.get('events', Number(id));
    if (!row) throw new Error('Event not found');
    return row;
  },

  async create({ title, category, type, course_id, start_date, end_date, location, notes }) {
    if (!title || !start_date) throw new Error('title and start_date are required');
    if (!category || !['course', 'travel'].includes(category)) throw new Error('category must be "course" or "travel"');
    const db = await getDb();
    const record = {
      title,
      category,
      type: type || 'other',
      course_id: category === 'course' && course_id ? Number(course_id) : null,
      start_date,
      end_date: end_date || null,
      location: location || null,
      notes: notes || null,
      created_at: nowIso(),
    };
    const id = await db.add('events', record);
    return { ...record, id };
  },

  async update(id, patch) {
    const db = await getDb();
    const existing = await db.get('events', Number(id));
    if (!existing) throw new Error('Event not found');
    const updated = {
      ...existing,
      ...patch,
      course_id: patch.category === 'travel' ? null : (patch.course_id ?? existing.course_id),
    };
    await db.put('events', updated);
    return updated;
  },

  async remove(id) {
    const db = await getDb();
    await db.delete('events', Number(id));
  },
};

// ---------- dashboard ----------

export const dashboard = {
  async get() {
    const allCourses = await courses.list('0');
    const today = nowIso().slice(0, 10);

    const upcomingDeadlines = [];
    const courseProgress = [];

    for (const course of allCourses) {
      const courseAssignments = await assignments.listByCourse(course.id);
      const db = await getDb();
      const studentRows = await db.getAllFromIndex('students', 'course_id', course.id);

      for (const a of courseAssignments) {
        if (a.due_date && a.due_date >= today) {
          upcomingDeadlines.push({ ...a, course_name: course.name, course_term: course.term });
        }
      }

      const gradeRows = [];
      for (const a of courseAssignments) {
        gradeRows.push(...(await db.getAllFromIndex('grades', 'assignment_id', a.id)));
      }
      const gradedCount = gradeRows.filter((g) => g.points !== null).length;
      const possible = courseAssignments.length * studentRows.length;

      const pastDueAssignments = courseAssignments.filter((a) => a.due_date && a.due_date <= today);
      const gradedSet = new Set(gradeRows.filter((g) => g.points !== null).map((g) => `${g.assignment_id}:${g.student_id}`));
      let ungraded = 0;
      for (const a of pastDueAssignments) {
        for (const s of studentRows) {
          if (!gradedSet.has(`${a.id}:${s.id}`)) ungraded++;
        }
      }

      courseProgress.push({
        course,
        studentCount: studentRows.length,
        assignmentCount: courseAssignments.length,
        gradingProgress: possible > 0 ? Math.round((gradedCount / possible) * 100) : null,
        ungraded,
      });
    }

    upcomingDeadlines.sort((a, b) => a.due_date.localeCompare(b.due_date));
    const totalUngraded = courseProgress.reduce((sum, c) => sum + c.ungraded, 0);

    const courseById = Object.fromEntries(allCourses.map((c) => [c.id, c]));
    const upcomingEvents = (await events.upcoming(10)).map((e) => ({
      ...e,
      course_name: e.course_id ? courseById[e.course_id]?.name ?? null : null,
    }));

    return { upcomingDeadlines: upcomingDeadlines.slice(0, 10), courseProgress, totalUngraded, upcomingEvents };
  },
};
