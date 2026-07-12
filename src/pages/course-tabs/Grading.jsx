import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { assignments as assignmentsApi, grades as gradesApi } from '../../api.js';
import { exportGradesCsv } from '../../lib/exports.js';
import Modal from '../../components/Modal.jsx';

export default function Grading({ course }) {
  const [assignmentList, setAssignmentList] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState('assignment'); // 'assignment' | 'sheet'
  const [rubricFor, setRubricFor] = useState(null); // { studentId, name }
  const [data, setData] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [exporting, setExporting] = useState(false);

  const assignmentId = searchParams.get('assignment') || '';

  useEffect(() => {
    assignmentsApi.listByCourse(course.id).then((list) => {
      setAssignmentList(list);
      if (!assignmentId && list.length > 0) {
        setSearchParams({ assignment: String(list[0].id) }, { replace: true });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  function reloadAssignment() {
    if (!assignmentId) return;
    gradesApi.forAssignment(assignmentId).then(setData);
  }

  useEffect(reloadAssignment, [assignmentId]);

  function reloadSheet() {
    gradesApi.sheet(course.id).then(setSheet);
  }

  useEffect(() => {
    if (view === 'sheet') reloadSheet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, course.id]);

  async function saveGrade(studentId, points, comments, rubric_scores) {
    await gradesApi.upsert({ assignment_id: Number(assignmentId), student_id: studentId, points, comments, rubric_scores });
    reloadAssignment();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn ${view === 'assignment' ? 'btn-primary' : ''}`} onClick={() => setView('assignment')}>
            By assignment
          </button>
          <button className={`btn ${view === 'sheet' ? 'btn-primary' : ''}`} onClick={() => setView('sheet')}>
            Grade sheet
          </button>
        </div>
        <button
          className="btn"
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              await exportGradesCsv(course.id);
            } finally {
              setExporting(false);
            }
          }}
        >
          {exporting ? 'Preparing…' : 'Export grade sheet (CSV)'}
        </button>
      </div>

      {view === 'assignment' ? (
        <AssignmentGrading
          assignmentList={assignmentList}
          assignmentId={assignmentId}
          onChangeAssignment={(id) => setSearchParams({ assignment: id })}
          data={data}
          onSave={saveGrade}
          onOpenRubric={setRubricFor}
        />
      ) : (
        <GradeSheet sheet={sheet} />
      )}

      {rubricFor && (
        <RubricModal
          rubricFor={rubricFor}
          onClose={() => setRubricFor(null)}
          onSave={async (rubric_scores, total) => {
            const row = data.grades.find((g) => g.student_id === rubricFor.studentId);
            await saveGrade(rubricFor.studentId, total, row?.comments ?? '', rubric_scores);
            setRubricFor(null);
          }}
        />
      )}
    </div>
  );
}

function AssignmentGrading({ assignmentList, assignmentId, onChangeAssignment, data, onSave, onOpenRubric }) {
  const [drafts, setDrafts] = useState({});

  const rows = useMemo(() => data?.grades ?? [], [data]);

  function draftFor(row) {
    return drafts[row.student_id] ?? { points: row.points ?? '', comments: row.comments ?? '' };
  }

  function setDraft(studentId, patch) {
    setDrafts((d) => ({ ...d, [studentId]: { ...draftFor({ student_id: studentId, ...d[studentId] }), ...patch } }));
  }

  if (assignmentList.length === 0) {
    return <div className="card empty-state">Add an assignment first to start grading.</div>;
  }

  return (
    <div>
      <div className="field" style={{ maxWidth: 320, marginBottom: 16 }}>
        <label>Assignment</label>
        <select value={assignmentId} onChange={(e) => onChangeAssignment(e.target.value)}>
          {assignmentList.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title} (/{a.max_points})
            </option>
          ))}
        </select>
      </div>

      {!data ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th style={{ width: 120 }}>Points (/{data.assignment.max_points})</th>
                <th>Comments</th>
                <th style={{ width: 100 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const draft = draftFor(row);
                return (
                  <tr key={row.student_id}>
                    <td>{row.name}</td>
                    <td>
                      <input
                        type="number"
                        value={draft.points}
                        onChange={(e) => setDraft(row.student_id, { points: e.target.value })}
                        onBlur={() =>
                          onSave(
                            row.student_id,
                            draft.points === '' ? null : Number(draft.points),
                            draft.comments,
                            row.rubric_scores ?? undefined
                          )
                        }
                      />
                    </td>
                    <td>
                      <input
                        value={draft.comments}
                        onChange={(e) => setDraft(row.student_id, { comments: e.target.value })}
                        onBlur={() =>
                          onSave(
                            row.student_id,
                            draft.points === '' ? null : Number(draft.points),
                            draft.comments,
                            row.rubric_scores ?? undefined
                          )
                        }
                      />
                    </td>
                    <td>
                      <button className="btn btn-sm" onClick={() => onOpenRubric({ studentId: row.student_id, name: row.name })}>
                        Rubric
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function GradeSheet({ sheet }) {
  if (!sheet) return <p className="muted">Loading…</p>;
  if (sheet.assignments.length === 0) return <div className="card empty-state">No assignments to grade yet.</div>;

  return (
    <div className="card" style={{ overflowX: 'auto' }}>
      <table>
        <thead>
          <tr>
            <th>Student</th>
            {sheet.assignments.map((a) => (
              <th key={a.id}>{a.title}</th>
            ))}
            <th>Final %</th>
          </tr>
        </thead>
        <tbody>
          {sheet.students.map((row) => (
            <tr key={row.student.id}>
              <td>{row.student.name}</td>
              {row.grades.map((g) => (
                <td key={g.assignment_id}>{g.points ?? '—'}</td>
              ))}
              <td style={{ fontWeight: 600 }}>{row.final_percentage === null ? '—' : `${row.final_percentage}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RubricModal({ rubricFor, onClose, onSave }) {
  const [criteria, setCriteria] = useState([{ criterion: '', points: '', max: '' }]);

  const total = criteria.reduce((sum, c) => sum + (Number(c.points) || 0), 0);

  function updateRow(i, patch) {
    setCriteria((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  return (
    <Modal title={`Rubric — ${rubricFor.name}`} onClose={onClose} width={640}>
      <table style={{ marginBottom: 12 }}>
        <thead>
          <tr>
            <th>Criterion</th>
            <th style={{ width: 100 }}>Points</th>
            <th style={{ width: 100 }}>Max</th>
            <th style={{ width: 40 }}></th>
          </tr>
        </thead>
        <tbody>
          {criteria.map((c, i) => (
            <tr key={i}>
              <td>
                <input value={c.criterion} onChange={(e) => updateRow(i, { criterion: e.target.value })} placeholder="Argument quality" />
              </td>
              <td>
                <input type="number" value={c.points} onChange={(e) => updateRow(i, { points: e.target.value })} />
              </td>
              <td>
                <input type="number" value={c.max} onChange={(e) => updateRow(i, { max: e.target.value })} />
              </td>
              <td>
                <button
                  className="btn btn-sm"
                  type="button"
                  onClick={() => setCriteria((rows) => rows.filter((_, idx) => idx !== i))}
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="btn btn-sm" type="button" onClick={() => setCriteria((rows) => [...rows, { criterion: '', points: '', max: '' }])}>
        + Add criterion
      </button>
      <p style={{ marginTop: 16 }}>
        Rubric total: <strong>{total}</strong>
      </p>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={() => onSave(criteria.filter((c) => c.criterion), total)}>
          Save rubric &amp; use total as grade
        </button>
      </div>
    </Modal>
  );
}
