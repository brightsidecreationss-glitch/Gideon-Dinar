import { useEffect, useState } from 'react';
import { materials as materialsApi } from '../../api.js';
import { exportMaterialsPdf } from '../../lib/exports.js';
import { useFileUrl } from '../../lib/files.js';
import Modal from '../../components/Modal.jsx';
import FileDropZone from '../../components/FileDropZone.jsx';
import Fab from '../../components/Fab.jsx';

const TYPES = ['syllabus', 'reading', 'lecture notes', 'slides', 'other'];
const emptyMaterial = { title: '', type: 'other', week: '', module: '', url: '', notes: '' };

const TYPE_TAG = {
  syllabus: 'tag-danger',
  reading: 'tag-info',
  'lecture notes': 'tag-warning',
  slides: 'tag-success',
  other: 'tag-muted',
};

export default function Materials({ course }) {
  const [list, setList] = useState([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [exporting, setExporting] = useState(false);

  function reload() {
    materialsApi.listByCourse(course.id, { q: query, type: typeFilter }).then(setList);
  }

  useEffect(() => {
    const t = setTimeout(reload, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id, query, typeFilter]);

  async function handleSave(form, file) {
    if (editing === 'new') {
      await materialsApi.create({ ...form, course_id: course.id, file });
    } else {
      await materialsApi.update(editing.id, { ...form, file });
    }
    setEditing(null);
    reload();
  }

  async function handleDelete(m) {
    if (!confirm(`Delete "${m.title}"?`)) return;
    await materialsApi.remove(m.id);
    reload();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ maxWidth: 240 }} placeholder="Search materials…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: 160 }}>
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await exportMaterialsPdf(course.id);
              } finally {
                setExporting(false);
              }
            }}
          >
            {exporting ? 'Preparing…' : 'Export list (PDF)'}
          </button>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            + Add material
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card empty-state">No materials yet. Add a syllabus, reading, or slide deck.</div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Week</th>
                <th>Title</th>
                <th>Type</th>
                <th>Module</th>
                <th>Link / File</th>
                <th style={{ width: 140 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td>{m.week ?? '—'}</td>
                  <td>{m.title}</td>
                  <td>
                    <span className={`tag ${TYPE_TAG[m.type] || ''}`}>{m.type}</span>
                  </td>
                  <td>{m.module || '—'}</td>
                  <td>
                    <MaterialLink material={m} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setEditing(m)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(m)}>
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
        <MaterialFormModal initial={editing === 'new' ? emptyMaterial : editing} onCancel={() => setEditing(null)} onSave={handleSave} />
      )}

      <Fab onClick={() => setEditing('new')} label="Add material" />
    </div>
  );
}

function MaterialLink({ material: m }) {
  const fileUrl = useFileUrl(m.file_id);
  if (!m.url && !m.file_id) return '—';
  return (
    <>
      {m.url && (
        <a href={m.url} target="_blank" rel="noreferrer">
          Link
        </a>
      )}
      {m.file_id && (
        <a href={fileUrl || undefined} download={m.file_name} style={{ marginLeft: m.url ? 8 : 0 }}>
          {m.file_name || 'File'}
        </a>
      )}
    </>
  );
}

function MaterialFormModal({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={initial.id ? 'Edit material' : 'Add material'} onClose={onCancel}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await onSave(form, file);
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="field">
          <label>Title</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Week</label>
            <input type="number" value={form.week ?? ''} onChange={(e) => setForm({ ...form, week: e.target.value })} />
          </div>
          <div className="field">
            <label>Module</label>
            <input value={form.module || ''} onChange={(e) => setForm({ ...form, module: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label>Link (URL)</label>
          <input value={form.url || ''} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" />
        </div>
        <div className="field">
          <label>Or attach a file</label>
          <FileDropZone file={file} currentFileName={initial.file_name} onChange={setFile} />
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
