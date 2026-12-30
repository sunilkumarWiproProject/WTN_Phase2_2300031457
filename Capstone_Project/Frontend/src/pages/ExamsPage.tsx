import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { AttemptSummary, ExamSummary, Question } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { EmptyState, Modal, PageHeader, PhaseBadge, Spinner, useConfirm, useToast } from '../components/ui';
import { examPhase, ExamPhase, formatDateTime, toLocalInput } from '../utils/format';
import { ExamForm, Errors, hasErrors, validateExam, validateSchedule } from '../utils/validation';
import { StudentExamCard } from './DashboardPage';

export default function ExamsPage() {
  const { hasRole } = useAuth();
  return hasRole('FACULTY', 'ADMIN') ? <ManageExams /> : <StudentExams />;
}

/* =================================================================== student */

type StudentTab = 'OPEN' | 'UPCOMING' | 'DONE' | 'ALL';

function StudentExams() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [exams, setExams] = useState<ExamSummary[] | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [tab, setTab] = useState<StudentTab>('OPEN');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<ExamSummary[]>('/exams').then((r) => setExams(r.data)).catch((e) => { setError(errorMessage(e)); setExams([]); });
    api.get<AttemptSummary[]>('/assessments/my').then((r) => setAttempts(r.data)).catch(() => {});
  }, []);

  const byExam = useMemo(() => new Map(attempts.map((a) => [a.examId, a])), [attempts]);
  const startId = Number(params.get('start')) || null;
  const starting = exams?.find((e) => e.id === startId);

  if (!exams) return <Spinner />;
  const finished = (e: ExamSummary) => { const a = byExam.get(e.id); return !!a && a.status !== 'IN_PROGRESS'; };
  const groups: Record<StudentTab, ExamSummary[]> = {
    OPEN: exams.filter((e) => examPhase(e.status, e.startTime, e.endTime) === 'OPEN' && !finished(e)),
    UPCOMING: exams.filter((e) => examPhase(e.status, e.startTime, e.endTime) === 'UPCOMING'),
    DONE: exams.filter(finished),
    ALL: exams,
  };
  const labels: Record<StudentTab, string> = { OPEN: 'Open now', UPCOMING: 'Upcoming', DONE: 'Completed', ALL: 'All' };

  return (
    <>
      <PageHeader step="Step 3 · Take the exam" title="Examinations"
                  subtitle="Start an open exam before its window closes. Your answers are saved as you go, and the exam is submitted automatically when time runs out." />
      {error && <div className="alert error"><Icon name="alert" /> {error}</div>}
      <div className="seg role-tabs" role="tablist">
        {(Object.keys(labels) as StudentTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {labels[t]} <span className="badge">{groups[t].length}</span>
          </button>
        ))}
      </div>
      {groups[tab].length === 0 ? (
        <div className="card"><EmptyState icon="calendar" title={`No ${labels[tab].toLowerCase()} exams`}
                                           text={tab === 'OPEN' ? 'Check the Upcoming tab for exams that open later.' : undefined} /></div>
      ) : (
        <div className="grid grid-3">
          {groups[tab].map((e) => <StudentExamCard key={e.id} exam={e} attempt={byExam.get(e.id)} />)}
        </div>
      )}

      {starting && (
        <Modal title="Before you begin" onClose={() => setParams({})} footer={
          <>
            <button className="btn ghost" onClick={() => setParams({})}>Not now</button>
            <button className="btn primary" onClick={() => navigate(`/take/${starting.id}`)}>
              <Icon name="play" size={16} /> {byExam.has(starting.id) ? 'Resume exam' : 'Start exam'}
            </button>
          </>
        }>
          <h3 style={{ marginBottom: '.25rem' }}>{starting.title}</h3>
          <p className="muted small" style={{ marginBottom: '1rem' }}>{starting.description || starting.subject}</p>
          <div className="review-grid" style={{ marginBottom: '1.25rem' }}>
            <div><small>Questions</small><strong>{starting.questionCount}</strong></div>
            <div><small>Duration</small><strong>{starting.durationMinutes} minutes</strong></div>
            <div><small>Total marks</small><strong>{starting.totalMarks}</strong></div>
            <div><small>Window closes</small><strong className="small">{formatDateTime(starting.endTime)}</strong></div>
          </div>
          <ul className="rules">
            <li><Icon name="clock" /> The timer starts when you press Start and keeps running if you close the page.</li>
            <li><Icon name="checkCircle" /> Every answer is saved immediately. You can change answers until you submit.</li>
            <li><Icon name="flag" /> Flag questions to come back to them. The palette shows your progress.</li>
            <li><Icon name="zap" /> When time is up the exam is submitted automatically and MCQs are graded instantly.</li>
          </ul>
        </Modal>
      )}
    </>
  );
}

/* =================================================================== faculty / admin */

type StatusFilter = 'ALL' | ExamPhase;

function ManageExams() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [params, setParams] = useSearchParams();
  const [exams, setExams] = useState<ExamSummary[] | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [scheduling, setScheduling] = useState<ExamSummary | null>(null);
  const creating = params.get('create') === '1';

  const load = useCallback(() => {
    api.get<ExamSummary[]>('/exams').then((r) => setExams(r.data))
      .catch((e) => { toast('error', errorMessage(e)); setExams([]); });
  }, [toast]);
  useEffect(load, [load]);

  async function remove(e: ExamSummary) {
    if (!(await confirm({ title: 'Delete draft exam?', message: <>“{e.title}” will be removed. This cannot be undone.</>, confirmLabel: 'Delete', danger: true }))) return;
    try {
      await api.delete(`/exams/${e.id}`);
      toast('success', 'Draft deleted');
      load();
    } catch (err) {
      toast('error', errorMessage(err));
    }
  }

  if (!exams) return <Spinner />;
  const withPhase = exams.map((e) => ({ e, phase: examPhase(e.status, e.startTime, e.endTime) }));
  const counts = withPhase.reduce<Record<string, number>>((m, x) => ({ ...m, [x.phase]: (m[x.phase] ?? 0) + 1 }), {});
  const shown = withPhase.filter((x) => (filter === 'ALL' || x.phase === filter)
    && (!search || `${x.e.title} ${x.e.subject}`.toLowerCase().includes(search.toLowerCase())));

  return (
    <>
      <PageHeader step="Steps 2-3 · Create and schedule" title="Examinations"
                  subtitle="Create an exam from the question bank, then schedule when students may take it. Scheduling notifies every student."
                  actions={<button className="btn primary" onClick={() => setParams({ create: '1' })}><Icon name="plus" size={16} /> Create exam</button>} />

      <section className="card flush">
        <div className="card-head">
          <div className="search"><Icon name="search" size={16} />
            <input aria-label="Search exams" placeholder="Search by title or subject" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="chips">
            {(['ALL', 'DRAFT', 'UPCOMING', 'OPEN', 'CLOSED'] as StatusFilter[]).map((f) => (
              <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                {f === 'ALL' ? `All (${exams.length})` : `${f[0] + f.slice(1).toLowerCase()} (${counts[f] ?? 0})`}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <EmptyState icon="clipboard" title={exams.length ? 'No exams match' : 'No exams yet'}
                      text={exams.length ? 'Try another filter.' : 'Create your first exam from the question bank.'}
                      action={!exams.length && <button className="btn primary" onClick={() => setParams({ create: '1' })}>Create exam</button>} />
        ) : (
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Exam</th><th>Questions</th><th>Duration</th><th>Window</th><th>Status</th><th /></tr></thead>
              <tbody>
                {shown.map(({ e, phase }) => (
                  <tr key={e.id}>
                    <td><div className="cell-title">{e.title}</div><div className="cell-sub">{e.subject} · by {e.createdBy}</div></td>
                    <td>{e.questionCount} <span className="muted small">({e.totalMarks} marks)</span></td>
                    <td>{e.durationMinutes} min</td>
                    <td className="small">{e.startTime ? <>{formatDateTime(e.startTime)}<br />{formatDateTime(e.endTime)}</> : <span className="muted">Not scheduled</span>}</td>
                    <td><PhaseBadge phase={phase} /></td>
                    <td>
                      <div className="table-actions">
                        <button className={`btn small ${phase === 'DRAFT' ? 'primary' : ''}`} onClick={() => setScheduling(e)}>
                          <Icon name="calendar" size={14} /> {phase === 'DRAFT' ? 'Schedule' : 'Reschedule'}
                        </button>
                        {phase !== 'DRAFT' && <Link className="btn small" to={`/results?exam=${e.id}`}><Icon name="chart" size={14} /> Results</Link>}
                        {phase === 'DRAFT' && <button className="icon-btn" aria-label="Delete" title="Delete draft" onClick={() => remove(e)}><Icon name="trash" size={16} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {creating && (
        <CreateExamWizard onClose={() => setParams({})} onCreated={(exam) => {
          setParams({});
          load();
          toast('success', `“${exam.title}” created with ${exam.questionCount} questions`);
          setScheduling(exam);   // natural next step
        }} />
      )}
      {scheduling && (
        <ScheduleModal exam={scheduling} onClose={() => setScheduling(null)} onDone={() => {
          toast('success', `“${scheduling.title}” scheduled. Students have been notified.`);
          setScheduling(null);
          load();
        }} />
      )}
      {dialog}
    </>
  );
}

/* ---------------------------------------------------------------- create wizard */

function CreateExamWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (e: ExamSummary) => void }) {
  const [step, setStep] = useState(0);
  const [bank, setBank] = useState<Question[] | null>(null);
  const [form, setForm] = useState({ title: '', subject: '', description: '', durationMinutes: 60 });
  const [mode, setMode] = useState<'pick' | 'random'>('pick');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [random, setRandom] = useState({ count: 60, difficulty: '', type: '' });
  const [filter, setFilter] = useState('');
  const [errors, setErrors] = useState<Errors<ExamForm>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<Question[]>('/questions').then((r) => setBank(r.data)).catch((e) => { setServerError(errorMessage(e)); setBank([]); });
  }, []);

  const subjects = useMemo(() => {
    const m = new Map<string, number>();
    (bank ?? []).forEach((q) => m.set(q.subject, (m.get(q.subject) ?? 0) + 1));
    return [...m.entries()].sort();
  }, [bank]);
  const pool = useMemo(() => (bank ?? []).filter((q) => q.subject === form.subject), [bank, form.subject]);
  const visiblePool = pool.filter((q) => !filter || q.text.toLowerCase().includes(filter.toLowerCase()));
  const picked = pool.filter((q) => selected.has(q.id));
  const randomPool = pool.filter((q) => (!random.type || q.type === random.type) && (!random.difficulty || q.difficulty === random.difficulty));
  const count = mode === 'pick' ? picked.length : random.count;
  const marks = mode === 'pick' ? picked.reduce((s, q) => s + q.marks, 0) : null;

  function next() {
    if (step === 0) {
      const v = validateExam({ ...form, questionCount: 1 });
      setErrors(v);
      if (hasErrors(v)) return;
    }
    if (step === 1) {
      const v = validateExam({ ...form, questionCount: count });
      if (mode === 'random' && random.count > randomPool.length) v.questionCount = `Only ${randomPool.length} matching questions are available`;
      setErrors(v);
      if (hasErrors(v)) return;
    }
    setStep(step + 1);
  }

  function toggle(id: number) {
    const s = new Set(selected);
    if (s.has(id)) s.delete(id); else s.add(id);
    setSelected(s);
  }

  async function create() {
    setBusy(true);
    setServerError('');
    try {
      const r = await api.post('/exams', {
        ...form,
        questionIds: mode === 'pick' ? picked.map((q) => q.id) : null,
        random: mode === 'random' ? { subject: form.subject, count: random.count, difficulty: random.difficulty || null, type: random.type || null } : null,
      });
      onCreated(r.data.exam);
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const STEPS = ['Exam details', 'Select questions', 'Review & create'];

  return (
    <Modal wide title="Create examination" onClose={onClose} footer={
      <>
        {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon name="arrowLeft" size={16} /> Back</button>}
        <span className="spacer" />
        {step < 2
          ? <button className="btn primary" onClick={next} disabled={!bank}>Continue <Icon name="arrowRight" size={16} /></button>
          : <button className="btn primary" onClick={create} disabled={busy}><Icon name="check" size={16} /> {busy ? 'Creating...' : 'Create exam'}</button>}
      </>
    }>
      <div className="steps">
        {STEPS.map((s, i) => (
          <div key={s} className={`s ${i === step ? 'active' : i < step ? 'done' : ''}`}>
            <span className="n">{i < step ? <Icon name="check" size={14} /> : i + 1}</span>{s}
          </div>
        ))}
      </div>
      {serverError && <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>}
      {!bank ? <Spinner /> : step === 0 ? (
        subjects.length === 0 ? (
          <EmptyState icon="book" title="The question bank is empty" text="Add questions first, then come back to create an exam."
                      action={<Link className="btn primary" to="/questions">Go to question bank</Link>} />
        ) : (
          <>
            <Field label="Exam title" error={errors.title}>
              <input value={form.title} autoFocus placeholder="e.g. Java Final Examination" onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <div className="form-grid">
              <Field label="Subject" error={errors.subject}>
                <select value={form.subject} onChange={(e) => { setForm({ ...form, subject: e.target.value }); setSelected(new Set()); }}>
                  <option value="">Choose a subject</option>
                  {subjects.map(([s, n]) => <option key={s} value={s}>{s} ({n} questions)</option>)}
                </select>
              </Field>
              <Field label="Duration (minutes)" error={errors.durationMinutes}>
                <input type="number" min={1} max={300} value={form.durationMinutes}
                       onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Instructions for students (optional)">
              <textarea rows={3} value={form.description} placeholder="e.g. Each question carries 1 mark. No negative marking."
                        onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </>
        )
      ) : step === 1 ? (
        <>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <div className="seg">
              <button className={mode === 'pick' ? 'active' : ''} onClick={() => setMode('pick')}><Icon name="list" size={15} /> Pick questions</button>
              <button className={mode === 'random' ? 'active' : ''} onClick={() => setMode('random')}><Icon name="refresh" size={15} /> Random from bank</button>
            </div>
            <span className="spacer" />
            <span className="badge indigo">{form.subject}: {pool.length} available</span>
          </div>
          {errors.questionCount && <div className="alert error"><Icon name="alert" /> {errors.questionCount}</div>}
          {mode === 'pick' ? (
            <>
              <div className="row" style={{ marginBottom: '.75rem' }}>
                <div className="search"><Icon name="search" size={16} />
                  <input aria-label="Filter questions" placeholder="Filter questions" value={filter} onChange={(e) => setFilter(e.target.value)} />
                </div>
                <button className="btn small" onClick={() => setSelected(new Set([...selected, ...visiblePool.map((q) => q.id)]))}>Select all shown</button>
                <button className="btn small ghost" onClick={() => setSelected(new Set())}>Clear</button>
              </div>
              <div className="pick-list">
                {visiblePool.map((q) => (
                  <label key={q.id} className={`pick ${selected.has(q.id) ? 'selected' : ''}`}>
                    <input type="checkbox" checked={selected.has(q.id)} onChange={() => toggle(q.id)} />
                    <span className="pick-text">{q.text}</span>
                    <span className={`badge ${q.type === 'MCQ' ? 'indigo' : 'sky'}`}>{q.type === 'MCQ' ? 'MCQ' : 'Code'}</span>
                    <span className={`small diff-${q.difficulty.toLowerCase()}`}>{q.difficulty.toLowerCase()}</span>
                    <span className="small muted nowrap">{q.marks} m</span>
                  </label>
                ))}
              </div>
              <p className="hint" style={{ marginTop: '.6rem' }}><b>{picked.length}</b> selected · <b>{marks}</b> marks total</p>
            </>
          ) : (
            <div className="form-grid-3">
              <Field label="Number of questions">
                <input type="number" min={1} max={200} value={random.count} onChange={(e) => setRandom({ ...random, count: Number(e.target.value) })} />
              </Field>
              <Field label="Type">
                <select value={random.type} onChange={(e) => setRandom({ ...random, type: e.target.value })}>
                  <option value="">Any type</option><option value="MCQ">MCQ only</option><option value="PROGRAMMING">Programming only</option>
                </select>
              </Field>
              <Field label="Difficulty">
                <select value={random.difficulty} onChange={(e) => setRandom({ ...random, difficulty: e.target.value })}>
                  <option value="">Any difficulty</option><option>EASY</option><option>MEDIUM</option><option>HARD</option>
                </select>
              </Field>
              <p className="hint">{randomPool.length} questions match these filters.</p>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="review-grid">
            <div><small>Title</small><strong>{form.title}</strong></div>
            <div><small>Subject</small><strong>{form.subject}</strong></div>
            <div><small>Questions</small><strong>{count}{mode === 'random' ? ' (random)' : ''}</strong></div>
            <div><small>Duration</small><strong>{form.durationMinutes} minutes</strong></div>
            <div><small>Total marks</small><strong>{marks ?? 'Calculated on create'}</strong></div>
            <div><small>Status after creation</small><strong>Draft</strong></div>
          </div>
          <div className="alert info" style={{ marginTop: '1rem' }}>
            <Icon name="info" /> The exam stores a copy of each question, so later edits to the bank do not change it.
            After creating it you will be asked to schedule it.
          </div>
        </>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------- schedule */

function ScheduleModal({ exam, onClose, onDone }: { exam: ExamSummary; onClose: () => void; onDone: () => void }) {
  const now = new Date();
  const [start, setStart] = useState(exam.startTime?.slice(0, 16) ?? toLocalInput(new Date(now.getTime() + 5 * 60000)));
  const [end, setEnd] = useState(exam.endTime?.slice(0, 16) ?? toLocalInput(new Date(now.getTime() + (5 + exam.durationMinutes + 60) * 60000)));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function preset(startDate: Date, hours: number) {
    setStart(toLocalInput(startDate));
    setEnd(toLocalInput(new Date(startDate.getTime() + Math.max(hours * 60, exam.durationMinutes) * 60000)));
  }
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(10, 0, 0, 0);
  const windowMin = start && end ? Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000) : 0;

  async function save() {
    const v = validateSchedule(start, end, exam.durationMinutes);
    setError(v ?? '');
    if (v) return;
    setBusy(true);
    try {
      await api.put(`/exams/${exam.id}/schedule`, { startTime: `${start}:00`, endTime: `${end}:00` });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Schedule “${exam.title}”`} onClose={onClose} footer={
      <>
        <button className="btn ghost" onClick={onClose}>Later</button>
        <button className="btn primary" onClick={save} disabled={busy}><Icon name="send" size={16} /> {busy ? 'Saving...' : 'Schedule & notify students'}</button>
      </>
    }>
      <p className="muted small" style={{ marginBottom: '1rem' }}>
        Students may start any time inside the window. Each student gets the full {exam.durationMinutes} minutes,
        but never beyond the closing time.
      </p>
      {error && <div className="alert error" role="alert"><Icon name="alert" /> {error}</div>}
      <div className="chips" style={{ marginBottom: '1rem' }}>
        <button className="chip" onClick={() => preset(new Date(Date.now() - 60000), 2)}>Open now · 2 hours</button>
        <button className="chip" onClick={() => preset(new Date(Date.now() - 60000), 24)}>Open now · 24 hours</button>
        <button className="chip" onClick={() => preset(tomorrow, 3)}>Tomorrow 10:00 · 3 hours</button>
      </div>
      <div className="form-grid">
        <Field label="Opens at"><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="Closes at"><input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
      </div>
      <p className={`hint ${windowMin > 0 && windowMin < exam.durationMinutes ? 'field-error' : ''}`}>
        Window: {windowMin > 0 ? `${Math.floor(windowMin / 60)} h ${windowMin % 60} min` : '-'} (exam duration {exam.durationMinutes} min)
      </p>
    </Modal>
  );
}
