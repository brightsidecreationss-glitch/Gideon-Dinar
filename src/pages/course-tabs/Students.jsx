import { useEffect, useRef, useState } from 'react';
import { students as studentsApi } from '../../api.js';
import { parseCsvFile } from '../../lib/csv.js';
import Modal from '../../components/Modal.jsx';
import Fab from '../../components/Fab.jsx';

const emptyStudent = { name: '', email: '', student_id: '' };

export default function Students({ course }) {
  const [list, setList] = useState([]);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [importMsg, setImportMsg] = useState('');
  const fileInput = useRef(null);

  function reload(q = query) {
    studentsApi.listByCourse(course.id, q).then(setList);
  }

  useEffect(() => {
    reload('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  useEffect(() => {
    const timeout = setTimeout(() => reload(query), 200);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function handleSave(form) {
    if (editing === 'new') {
      await studentsApi.create({ ...form, course_id: course.id });
    } else {
      await studentsApi.update(editing.id, form);
    }
    setEditing(null);
    reload();
  }

  async function handleDelete(student) {
    if (!confirm(`Remove ${student.name} from the roster?`)) return;
    await studentsApi.remove(student.id);
    reload();
  }

  async function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const rows = await parseCsvFile(file);
      const result = await studentsApi.importRows(course.id, rows);
      setImportMsg(`Imported ${result.imported} of ${result.total} rows.`);
      reload();
    } catch (err) {
      setImportMsg(`Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          style={{ maxWidth: 280 }}
          placeholder="Search students…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => fileInput.current.click()}>
            Import CSV
          </button>
          <input type="file" accept=".csv" ref={fileInput} style={{ display: 'none' }} onChange={handleImport} />
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            + Add student
          </button>
        </div>
      </div>

      {importMsg && (
        <p className="muted" style={{ fontSize: 13 }}>
          {importMsg}
        </p>
      )}

      {list.length === 0 ? (
        <div className="card empty-state">
          No students yet. Add one manually or import a CSV with <code>name, email, student_id</code> columns.
        </div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Student ID</th>
                <th style={{ width: 140 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.email || '—'}</td>
                  <td>{s.student_id || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setEditing(s)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(s)}>
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <StudentFormModal
          initial={editing === 'new' ? emptyStudent : editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      <Fab onClick={() => setEditing('new')} label="Add student" />
    </div>
  );
}

function StudentFormModal({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={initial.id ? 'Edit student' : 'Add student'} onClose={onCancel}>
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
          <label>Full name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label>Student ID</label>
          <input value={form.student_id || ''} onChange={(e) => setForm({ ...form, student_id: e.target.value })} />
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
