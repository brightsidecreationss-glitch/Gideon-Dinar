import { useEffect, useState } from 'react';
import { readings as readingsApi } from '../../api.js';
import { exportReadingsPdf } from '../../lib/exports.js';
import { useFileUrl } from '../../lib/files.js';
import Modal from '../../components/Modal.jsx';
import FileDropZone from '../../components/FileDropZone.jsx';
import Fab from '../../components/Fab.jsx';

const SOURCE_TYPES = ['journal article', 'policy brief', 'case study', 'book chapter', 'news analysis'];
const emptyReading = {
  title: '',
  authors: '',
  source_type: 'journal article',
  region_tags: '',
  topic_tags: '',
  week: '',
  required: true,
  url: '',
  citation: '',
};

export default function Readings({ course }) {
  const [list, setList] = useState([]);
  const [filters, setFilters] = useState({ q: '', region: '', topic: '', source_type: '', required: '' });
  const [editing, setEditing] = useState(null);
  const [exporting, setExporting] = useState(false);

  function reload() {
    readingsApi.listByCourse(course.id, filters).then(setList);
  }

  useEffect(() => {
    const t = setTimeout(reload, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id, filters]);

  const allRegions = uniqueTags(list, 'region_tags');
  const allTopics = uniqueTags(list, 'topic_tags');

  async function handleSave(form, file) {
    if (editing === 'new') {
      await readingsApi.create({ ...form, course_id: course.id, file });
    } else {
      await readingsApi.update(editing.id, { ...form, file });
    }
    setEditing(null);
    reload();
  }

  async function handleDelete(r) {
    if (!confirm(`Delete "${r.title}"?`)) return;
    await readingsApi.remove(r.id);
    reload();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            style={{ maxWidth: 220 }}
            placeholder="Search readings…"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          <select value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} style={{ width: 150 }}>
            <option value="">All regions</option>
            {allRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} style={{ width: 150 }}>
            <option value="">All topics</option>
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select value={filters.source_type} onChange={(e) => setFilters({ ...filters, source_type: e.target.value })} style={{ width: 160 }}>
            <option value="">All source types</option>
            {SOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select value={filters.required} onChange={(e) => setFilters({ ...filters, required: e.target.value })} style={{ width: 190 }}>
            <option value="">Required &amp; supplementary</option>
            <option value="1">Required only</option>
            <option value="0">Supplementary only</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await exportReadingsPdf(course.id);
              } finally {
                setExporting(false);
              }
            }}
          >
            {exporting ? 'Preparing…' : 'Export reading list (PDF)'}
          </button>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            + Add reading
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card empty-state">No readings yet. Build your Readings &amp; Case Studies list for this course.</div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Week</th>
                <th>Title / Authors</th>
                <th>Type</th>
                <th>Tags</th>
                <th>Required</th>
                <th style={{ width: 140 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}>
                  <td>{r.week ?? '—'}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.title}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {r.authors}
                    </div>
                  </td>
                  <td>
                    <span className="tag tag-info">{r.source_type}</span>
                  </td>
                  <td>
                    {[...r.region_tags, ...r.topic_tags].map((t) => (
                      <span key={t} className="tag tag-muted">
                        {t}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className={`tag ${r.required ? 'tag-warning' : 'tag-muted'}`}>
                      {r.required ? 'Required' : 'Supplementary'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setEditing(r)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>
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
        <ReadingFormModal
          initial={
            editing === 'new'
              ? emptyReading
              : { ...editing, region_tags: editing.region_tags.join(', '), topic_tags: editing.topic_tags.join(', ') }
          }
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      <Fab onClick={() => setEditing('new')} label="Add reading" />
    </div>
  );
}

function uniqueTags(list, field) {
  const set = new Set();
  list.forEach((r) => r[field].forEach((t) => set.add(t)));
  return [...set].sort();
}

function ReadingFormModal({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  return (
    <Modal title={initial.id ? 'Edit reading' : 'Add reading'} onClose={onCancel} width={620}>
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
        <div className="field">
          <label>Author(s)</label>
          <input value={form.authors || ''} onChange={(e) => setForm({ ...form, authors: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Source type</label>
            <select value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value })}>
              {SOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Week / session</label>
            <input type="number" value={form.week ?? ''} onChange={(e) => setForm({ ...form, week: e.target.value })} />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.required ? '1' : '0'} onChange={(e) => setForm({ ...form, required: e.target.value === '1' })}>
              <option value="1">Required</option>
              <option value="0">Supplementary</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Region / country tags (comma-separated)</label>
            <input
              value={form.region_tags}
              onChange={(e) => setForm({ ...form, region_tags: e.target.value })}
              placeholder="Middle East, Israel"
            />
          </div>
          <div className="field">
            <label>Topic tags (comma-separated)</label>
            <input
              value={form.topic_tags}
              onChange={(e) => setForm({ ...form, topic_tags: e.target.value })}
              placeholder="trade, diplomacy"
            />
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
          <label>Citation (for the printed reading list)</label>
          <textarea
            rows={2}
            value={form.citation || ''}
            onChange={(e) => setForm({ ...form, citation: e.target.value })}
            placeholder="Author, A. (Year). Title. Journal, Vol(Issue), pages."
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
