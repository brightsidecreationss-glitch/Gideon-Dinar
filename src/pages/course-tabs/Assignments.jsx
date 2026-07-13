import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { assignments as assignmentsApi } from '../../api.js';
import Modal from '../../components/Modal.jsx';
import Fab from '../../components/Fab.jsx';

const emptyAssignment = { title: '', type: 'assignment', due_date: '', max_points: 100, weight: 0 };

const TYPE_TAG = {
  assignment: 'tag-info',
  exam: 'tag-danger',
  quiz: 'tag-warning',
  participation: 'tag-success',
};

export default function Assignments({ course }) {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);

  function reload() {
    assignmentsApi.listByCourse(course.id).then(setList);
  }

  useEffect(reload, [course.id]);

  async function handleSave(form) {
    const payload = { ...form, max_points: Number(form.max_points), weight: Number(form.weight) };
    if (editing === 'new') {
      await assignmentsApi.create({ ...payload, course_id: course.id });
    } else {
      await assignmentsApi.update(editing.id, payload);
    }
    setEditing(null);
    reload();
  }

  async function handleDelete(a) {
    if (!confirm(`Delete "${a.title}"? Grades for it will also be removed.`)) return;
    await assignmentsApi.remove(a.id);
    reload();
  }

  const totalWeight = list.reduce((sum, a) => sum + a.weight, 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <p className="muted" style={{ margin: 0 }}>
          Total weight: <strong>{totalWeight}</strong>
          {totalWeight !== 100 && totalWeight !== 0 && (
            <span style={{ color: 'var(--warning)' }}> (doesn't add up to 100 — final grades will be normalized to graded work)</span>
          )}
        </p>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add assignment
        </button>
      </div>

      {list.length === 0 ? (
        <div className="card empty-state">No assignments yet.</div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Due</th>
                <th>Max points</th>
                <th>Weight</th>
                <th style={{ width: 180 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>
                    <span className={`tag ${TYPE_TAG[a.type] || ''}`}>{a.type}</span>
                  </td>
                  <td>{a.due_date || '—'}</td>
                  <td>{a.max_points}</td>
                  <td>{a.weight}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <Link className="btn btn-sm" to={`/courses/${course.id}/grading?assignment=${a.id}`}>
                        Grade
                      </Link>
                      <button className="btn btn-sm" onClick={() => setEditing(a)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(a)}>
                        Delete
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
        <AssignmentFormModal
          initial={editing === 'new' ? emptyAssignment : editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      <Fab onClick={() => setEditing('new')} label="Add assignment" />
    </div>
  );
}

function AssignmentFormModal({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={initial.id ? 'Edit assignment' : 'Add assignment'} onClose={onCancel}>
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
          <label>Title</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="assignment">Assignment</option>
              <option value="exam">Exam</option>
              <option value="quiz">Quiz</option>
              <option value="participation">Participation</option>
            </select>
          </div>
          <div className="field">
            <label>Due date</label>
            <input type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Max points</label>
            <input
              type="number"
              min="0"
              required
              value={form.max_points}
              onChange={(e) => setForm({ ...form, max_points: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Weight in final grade (%)</label>
            <input type="number" min="0" max="100" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
          </div>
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
