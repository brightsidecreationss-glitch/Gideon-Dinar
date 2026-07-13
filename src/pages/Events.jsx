import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { events as eventsApi, courses as coursesApi } from '../api.js';
import Modal from '../components/Modal.jsx';
import Fab from '../components/Fab.jsx';

const COURSE_TYPES = ['guest lecture', 'office hours', 'field trip', 'review session', 'other'];
const TRAVEL_TYPES = ['conference', 'diplomatic visit', 'research trip', 'meeting', 'other'];

const emptyEvent = {
  title: '',
  category: 'course',
  type: 'guest lecture',
  course_id: '',
  start_date: '',
  end_date: '',
  location: '',
  notes: '',
};

export default function Events() {
  const [list, setList] = useState([]);
  const [courseList, setCourseList] = useState([]);
  const [filter, setFilter] = useState(''); // '' | 'course' | 'travel'
  const [editing, setEditing] = useState(null);

  function reload() {
    eventsApi.list({ category: filter || undefined }).then(setList);
  }

  useEffect(reload, [filter]);
  useEffect(() => {
    coursesApi.list('0').then(setCourseList);
  }, []);

  async function handleSave(form) {
    const payload = { ...form, course_id: form.category === 'course' && form.course_id ? Number(form.course_id) : null };
    if (editing === 'new') {
      await eventsApi.create(payload);
    } else {
      await eventsApi.update(editing.id, payload);
    }
    setEditing(null);
    reload();
  }

  async function handleDelete(e) {
    if (!confirm(`Delete "${e.title}"?`)) return;
    await eventsApi.remove(e.id);
    reload();
  }

  const courseById = Object.fromEntries(courseList.map((c) => [c.id, c]));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Events & Travel</h1>
          <p className="muted">Guest lectures, office hours, and field trips tied to a course — plus conferences and travel that aren't.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add event
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button className={`btn ${filter === '' ? 'btn-primary' : ''}`} onClick={() => setFilter('')}>
          All
        </button>
        <button className={`btn ${filter === 'course' ? 'btn-primary' : ''}`} onClick={() => setFilter('course')}>
          Course events
        </button>
        <button className={`btn ${filter === 'travel' ? 'btn-primary' : ''}`} onClick={() => setFilter('travel')}>
          Travel
        </button>
      </div>

      {list.length === 0 ? (
        <div className="card empty-state">No events yet.</div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Dates</th>
                <th>Title</th>
                <th>Type</th>
                <th>Location / Course</th>
                <th style={{ width: 140 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id}>
                  <td>{formatDates(e.start_date, e.end_date)}</td>
                  <td>{e.title}</td>
                  <td>
                    <span className={`tag ${e.category === 'travel' ? 'tag-warning' : 'tag-info'}`}>{e.type}</span>
                  </td>
                  <td>
                    {e.category === 'course' && e.course_id && courseById[e.course_id] ? (
                      <Link to={`/courses/${e.course_id}`}>{courseById[e.course_id].name}</Link>
                    ) : (
                      e.location || '—'
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setEditing(e)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(e)}>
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
        <EventFormModal
          initial={editing === 'new' ? emptyEvent : { ...editing, course_id: editing.course_id ?? '' }}
          courseList={courseList}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      <Fab onClick={() => setEditing('new')} label="Add event" />
    </div>
  );
}

function formatDates(start, end) {
  if (end && end !== start) return `${start} – ${end}`;
  return start;
}

function EventFormModal({ initial, courseList, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const typeOptions = form.category === 'course' ? COURSE_TYPES : TRAVEL_TYPES;

  function setCategory(category) {
    const types = category === 'course' ? COURSE_TYPES : TRAVEL_TYPES;
    setForm({ ...form, category, type: types[0] });
  }

  return (
    <Modal title={initial.id ? 'Edit event' : 'Add event'} onClose={onCancel}>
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
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Guest lecture: EU trade policy" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Category</label>
            <select value={form.category} onChange={(e) => setCategory(e.target.value)}>
              <option value="course">Course event</option>
              <option value="travel">Travel</option>
            </select>
          </div>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {form.category === 'course' && (
          <div className="field">
            <label>Course</label>
            <select value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
              <option value="">— None —</option>
              {courseList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.term})
                </option>
              ))}
            </select>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Start date</label>
            <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div className="field">
            <label>End date (optional)</label>
            <input type="date" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
          </div>
        </div>

        <div className="field">
          <label>Location</label>
          <input
            value={form.location || ''}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder={form.category === 'travel' ? 'Geneva, Switzerland' : 'Room 302 / Zoom'}
          />
        </div>

        <div className="field">
          <label>Notes</label>
          <textarea rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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
