import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Difficulty, Question, QuestionType } from '../api/types';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { EmptyState, Modal, PageHeader, Spinner, StatCard, useConfirm, useToast } from '../components/ui';
import { Errors, hasErrors, QuestionForm, validateQuestion } from '../utils/validation';

interface FormState extends QuestionForm {
  topic: string;
  difficulty: Difficulty;
  sampleInput: string;
}

const EMPTY: FormState = {
  type: 'MCQ', subject: '', topic: '', difficulty: 'MEDIUM', text: '', marks: 1,
  optionA: '', optionB: '', optionC: '', optionD: '', correctOption: '', sampleInput: '', sampleOutput: '',
};

function toForm(q: Question): FormState {
  return {
    type: q.type, subject: q.subject, topic: q.topic ?? '', difficulty: q.difficulty, text: q.text, marks: q.marks,
    optionA: q.optionA ?? '', optionB: q.optionB ?? '', optionC: q.optionC ?? '', optionD: q.optionD ?? '',
    correctOption: q.correctOption ?? '', sampleInput: q.sampleInput ?? '', sampleOutput: q.sampleOutput ?? '',
  };
}

/** Question bank management (MCQ and programming questions) for faculty and admins. */
export default function QuestionBankPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [type, setType] = useState<'' | QuestionType>('');
  const [difficulty, setDifficulty] = useState<'' | Difficulty>('');
  const [editing, setEditing] = useState<{ id: number | null; form: FormState } | null>(null);

  const load = useCallback(() => {
    api.get<Question[]>('/questions').then((r) => setQuestions(r.data))
      .catch((e) => { toast('error', errorMessage(e)); setQuestions([]); });
  }, [toast]);
  useEffect(load, [load]);

  const subjects = useMemo(() => [...new Set((questions ?? []).map((q) => q.subject))].sort(), [questions]);

  if (!questions) return <Spinner />;
  const shown = questions.filter((q) => (!subject || q.subject === subject) && (!type || q.type === type)
    && (!difficulty || q.difficulty === difficulty)
    && (!search || `${q.text} ${q.topic ?? ''}`.toLowerCase().includes(search.toLowerCase())));
  const mcq = questions.filter((q) => q.type === 'MCQ').length;

  async function remove(q: Question) {
    if (!(await confirm({ title: 'Delete question?', danger: true, confirmLabel: 'Delete',
      message: <>Question #{q.id} will be removed from the bank. Exams that already use it keep their own copy.</> }))) return;
    try {
      await api.delete(`/questions/${q.id}`);
      toast('success', 'Question deleted');
      load();
    } catch (e) {
      toast('error', errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader step="Step 1 · Build the question bank" title="Question Bank"
                  subtitle="Questions are grouped by subject. Multiple-choice questions are graded automatically; programming answers are reviewed by faculty."
                  actions={<>
                    <Link className="btn" to="/exams?create=1"><Icon name="clipboard" size={16} /> Create exam from bank</Link>
                    <button className="btn primary" onClick={() => setEditing({ id: null, form: { ...EMPTY, subject: subject || subjects[0] || '' } })}>
                      <Icon name="plus" size={16} /> Add question
                    </button>
                  </>} />

      <div className="stats-grid">
        <StatCard icon="book" label="Total questions" value={questions.length} />
        <StatCard icon="list" tone="sky" label="Multiple choice" value={mcq} hint="Auto-graded" />
        <StatCard icon="code" tone="amber" label="Programming" value={questions.length - mcq} hint="Faculty-graded" />
        <StatCard icon="database" tone="green" label="Subjects" value={subjects.length} />
      </div>

      <section className="card flush">
        <div className="card-head">
          <div className="search"><Icon name="search" size={16} />
            <input aria-label="Search questions" placeholder="Search question text or topic" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select aria-label="Filter subject" value={subject} onChange={(e) => setSubject(e.target.value)} style={{ width: 200 }}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="chips">
            {(['', 'MCQ', 'PROGRAMMING'] as const).map((t) => (
              <button key={t || 'all'} className={`chip ${type === t ? 'active' : ''}`} onClick={() => setType(t)}>
                {t === '' ? 'All types' : t === 'MCQ' ? 'MCQ' : 'Programming'}
              </button>
            ))}
          </div>
          <div className="chips">
            {(['', 'EASY', 'MEDIUM', 'HARD'] as const).map((d) => (
              <button key={d || 'any'} className={`chip ${difficulty === d ? 'active' : ''}`} onClick={() => setDifficulty(d)}>
                {d === '' ? 'Any level' : d[0] + d.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <EmptyState icon="book" title={questions.length ? 'No questions match the filters' : 'Your question bank is empty'}
                      text={questions.length ? 'Clear a filter to see more.' : 'Add your first question to get started.'}
                      action={!questions.length && <button className="btn primary" onClick={() => setEditing({ id: null, form: EMPTY })}>Add question</button>} />
        ) : (
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>#</th><th>Question</th><th>Type</th><th>Level</th><th>Marks</th><th>Answer</th><th /></tr></thead>
              <tbody>
                {shown.map((q) => (
                  <tr key={q.id}>
                    <td className="muted">{q.id}</td>
                    <td className="wrap"><div className="cell-title">{q.text}</div><div className="cell-sub">{q.subject}{q.topic ? ` · ${q.topic}` : ''}</div></td>
                    <td><span className={`badge ${q.type === 'MCQ' ? 'indigo' : 'sky'}`}>{q.type === 'MCQ' ? 'MCQ' : 'Programming'}</span></td>
                    <td><span className={`small diff-${q.difficulty.toLowerCase()}`}>● {q.difficulty[0] + q.difficulty.slice(1).toLowerCase()}</span></td>
                    <td>{q.marks}</td>
                    <td>{q.type === 'MCQ' ? <span className="badge green">{q.correctOption}</span> : <span className="muted small">Manual</span>}</td>
                    <td>
                      <div className="table-actions">
                        <button className="icon-btn" aria-label={`Edit question ${q.id}`} title="Edit" onClick={() => setEditing({ id: q.id, form: toForm(q) })}><Icon name="edit" size={16} /></button>
                        <button className="icon-btn" aria-label={`Delete question ${q.id}`} title="Delete" onClick={() => remove(q)}><Icon name="trash" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <QuestionEditor initial={editing.form} id={editing.id} subjects={subjects} onClose={() => setEditing(null)}
                        onSaved={(again) => {
                          toast('success', editing.id ? 'Question updated' : 'Question added to the bank');
                          load();
                          if (again) setEditing({ id: null, form: { ...EMPTY, subject: editing.form.subject, type: editing.form.type, difficulty: editing.form.difficulty } });
                          else setEditing(null);
                        }} />
      )}
      {dialog}
    </>
  );
}

function QuestionEditor({ initial, id, subjects, onClose, onSaved }: {
  initial: FormState; id: number | null; subjects: string[]; onClose: () => void; onSaved: (addAnother: boolean) => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Errors<QuestionForm>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setForm(initial); setErrors({}); }, [initial]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save(addAnother: boolean, e?: FormEvent) {
    e?.preventDefault();
    const v = validateQuestion(form);
    setErrors(v);
    setServerError('');
    if (hasErrors(v)) return;
    setBusy(true);
    const body = { ...form, subject: form.subject.trim(), correctOption: form.type === 'MCQ' ? form.correctOption : null };
    try {
      if (id) await api.put(`/questions/${id}`, body);
      else await api.post('/questions', body);
      onSaved(addAnother);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal wide title={id ? `Edit question #${id}` : 'Add question'} onClose={onClose} footer={
      <>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        {!id && <button className="btn" onClick={() => save(true)} disabled={busy}>Save & add another</button>}
        <button className="btn primary" onClick={() => save(false)} disabled={busy}><Icon name="check" size={16} /> {id ? 'Save changes' : 'Save question'}</button>
      </>
    }>
      <form onSubmit={(e) => save(false, e)} noValidate>
        {serverError && <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>}
        <div className="row" style={{ marginBottom: '1rem' }}>
          <div className="seg" role="radiogroup" aria-label="Question type">
            <button type="button" className={form.type === 'MCQ' ? 'active' : ''} onClick={() => set('type', 'MCQ')}><Icon name="list" size={15} /> Multiple choice</button>
            <button type="button" className={form.type === 'PROGRAMMING' ? 'active' : ''} onClick={() => set('type', 'PROGRAMMING')}><Icon name="code" size={15} /> Programming</button>
          </div>
          <span className="hint">{form.type === 'MCQ' ? 'Graded automatically when the student submits.' : 'Graded manually by faculty after submission.'}</span>
        </div>
        <div className="form-grid-3">
          <Field label="Subject" error={errors.subject}>
            <input value={form.subject} list="subject-list" placeholder="e.g. Java Programming" onChange={(e) => set('subject', e.target.value)} />
          </Field>
          <Field label="Topic (optional)"><input value={form.topic} placeholder="e.g. Collections" onChange={(e) => set('topic', e.target.value)} /></Field>
          <div className="form-grid">
            <Field label="Difficulty">
              <select value={form.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty)}>
                <option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
              </select>
            </Field>
            <Field label="Marks" error={errors.marks}>
              <input type="number" min={1} max={100} value={form.marks} onChange={(e) => set('marks', Number(e.target.value))} />
            </Field>
          </div>
        </div>
        <datalist id="subject-list">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        <Field label="Question" error={errors.text}>
          <textarea rows={3} value={form.text} placeholder="Type the question" onChange={(e) => set('text', e.target.value)} />
        </Field>
        {form.type === 'MCQ' ? (
          <>
            <div className="form-grid">
              {(['A', 'B', 'C', 'D'] as const).map((l) => {
                const key = `option${l}` as 'optionA';
                return (
                  <Field key={l} label={`Option ${l}`} error={errors[key]}>
                    <input value={form[key]} onChange={(e) => set(key, e.target.value)} />
                  </Field>
                );
              })}
            </div>
            <div className="field">
              <label id="correct-label">Correct answer</label>
              <div className="answer-pick" role="radiogroup" aria-labelledby="correct-label">
                {(['A', 'B', 'C', 'D'] as const).map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={form.correctOption === l}
                          className={form.correctOption === l ? 'active' : ''} onClick={() => set('correctOption', l)}>{l}</button>
                ))}
              </div>
              {errors.correctOption && <span className="field-error">{errors.correctOption}</span>}
            </div>
          </>
        ) : (
          <div className="form-grid">
            <Field label="Sample input">
              <textarea className="mono" rows={4} value={form.sampleInput} onChange={(e) => set('sampleInput', e.target.value)} />
            </Field>
            <Field label="Expected output" error={errors.sampleOutput}>
              <textarea className="mono" rows={4} value={form.sampleOutput} onChange={(e) => set('sampleOutput', e.target.value)} />
            </Field>
          </div>
        )}
      </form>
    </Modal>
  );
}
