import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courses as coursesApi, students as studentsApi, assignments as assignmentsApi } from '../api.js';
import Modal from '../components/Modal.jsx';
import Fab from '../components/Fab.jsx';

const emptyCourse = { name: '', code: '', term: '', description: '' };

export default function Courses() {
  const [list, setList] = useState([]);
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState(null); // course object or 'new'
  const [duplicating, setDuplicating] = useState(null); // course object
  const [error, setError] = useState('');

  async function reload() {
    try {
      const courses = await coursesApi.list(showArchived ? '1' : '0');
      const withCounts = await Promise.all(
        courses.map(async (c) => {
          const [studentRows, assignmentRows] = await Promise.all([
            studentsApi.listByCourse(c.id),
            assignmentsApi.listByCourse(c.id),
          ]);
          return { ...c, studentCount: studentRows.length, assignmentCount: assignmentRows.length };
        })
      );
      setList(withCounts);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showArchived]);

  async function handleSave(form) {
    if (editing === 'new') {
      await coursesApi.create(form);
    } else {
      await coursesApi.update(editing.id, form);
    }
    setEditing(null);
    reload();
  }

  async function handleArchiveToggle(course) {
    await coursesApi.update(course.id, { archived: course.archived ? 0 : 1 });
    reload();
  }

  async function handleDelete(course) {
    if (!confirm(`Delete "${course.name}" and all its data? This cannot be undone.`)) return;
    await coursesApi.remove(course.id);
    reload();
  }

  async function handleDuplicate(form) {
    await coursesApi.duplicate(duplicating.id, form);
    setDuplicating(null);
    setShowArchived(false);
    reload();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Courses</h1>
          <p className="muted">Manage courses across terms.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? 'Show active' : 'Show archived'}
          </button>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            + New course
          </button>
        </div>
      </div>

      {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}

      {list.length === 0 ? (
        <div className="card empty-state">
          {showArchived
            ? 'No archived courses yet.'
            : 'No active courses yet. Create one, then open it to add students, materials, assignments, and readings.'}
        </div>
      ) : (
        <div className="course-grid">
          {list.map((c) => (
            <div key={c.id} className="course-card">
              <div>
                <Link to={`/courses/${c.id}`} style={{ fontWeight: 700, fontSize: 17, fontFamily: 'var(--font-serif)', textDecoration: 'none' }}>
                  {c.name}
                </Link>
                <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                  {c.term}
                  {c.code ? ` · ${c.code}` : ''}
                </div>
              </div>

              {c.description && (
                <p className="muted" style={{ fontSize: 13, margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {c.description}
                </p>
              )}

              <div style={{ display: 'flex', gap: 8 }}>
                <span className="tag tag-info">
                  {c.studentCount} student{c.studentCount === 1 ? '' : 's'}
                </span>
                <span className="tag tag-muted">
                  {c.assignmentCount} assignment{c.assignmentCount === 1 ? '' : 's'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 4 }}>
                <button className="btn btn-sm" onClick={() => setEditing(c)}>
                  Edit
                </button>
                <button className="btn btn-sm" onClick={() => setDuplicating(c)}>
                  Duplicate
                </button>
                <button className="btn btn-sm" onClick={() => handleArchiveToggle(c)}>
                  {c.archived ? 'Unarchive' : 'Archive'}
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <CourseFormModal
          initial={editing === 'new' ? emptyCourse : editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      {duplicating && (
        <DuplicateModal course={duplicating} onCancel={() => setDuplicating(null)} onSave={handleDuplicate} />
      )}

      <Fab onClick={() => setEditing('new')} label="New course" />
    </div>
  );
}

function CourseFormModal({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={initial.id ? 'Edit course' : 'New course'} onClose={onCancel}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave(form);
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="field">
          <label>Course name</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="International Conflict Resolution"
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Course code</label>
            <input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="INR 4400" />
          </div>
          <div className="field">
            <label>Term</label>
            <input
              required
              value={form.term}
              onChange={(e) => setForm({ ...form, term: e.target.value })}
              placeholder="Fall 2026"
            />
          </div>
        </div>
        <div className="field">
          <label>Description</label>
          <textarea
            rows={3}
            value={form.description || ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DuplicateModal({ course, onCancel, onSave }) {
  const [term, setTerm] = useState('');
  const [name, setName] = useState(course.name);
  const [includeStudents, setIncludeStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={`Duplicate "${course.name}" to a new term`} onClose={onCancel}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave({ term, name, includeStudents });
          } finally {
            setSaving(false);
          }
        }}
      >
        <p className="muted">Copies materials, assignments, and readings. Grades and roster are left behind unless selected below.</p>
        <div className="field">
          <label>New course name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label>New term</label>
          <input required value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Spring 2027" />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            style={{ width: 'auto' }}
            checked={includeStudents}
            onChange={(e) => setIncludeStudents(e.target.checked)}
          />
          Also copy the student roster
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Duplicating…' : 'Duplicate'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
