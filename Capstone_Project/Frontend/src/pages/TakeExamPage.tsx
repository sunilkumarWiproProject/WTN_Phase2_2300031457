import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { AttemptSummary, AttemptView, Option, PaperQuestion } from '../api/types';
import { Icon } from '../components/Icon';
import { Timer } from '../components/Timer';
import { Modal, ScoreRing, Spinner } from '../components/ui';

type Answer = { selectedOption?: Option; codeAnswer?: string };
const LETTERS: Option[] = ['A', 'B', 'C', 'D'];

/**
 * Online examination with timer.
 * - The server owns the deadline; the countdown uses the server's remainingSeconds,
 *   so a wrong or modified client clock cannot extend the exam.
 * - Every answer is saved immediately, so a refresh or crash loses nothing (start = resume).
 * - At 00:00 the page submits automatically; the server also auto-submits expired attempts.
 */
export default function TakeExamPage() {
  const { examId } = useParams();
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [current, setCurrent] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [result, setResult] = useState<AttemptSummary | null>(null);
  const [confirming, setConfirming] = useState(false);
  const submitting = useRef(false);
  const codeTimers = useRef<Record<number, number>>({});

  useEffect(() => {
    api.post<AttemptView>(`/assessments/start/${examId}`)
      .then((r) => {
        const a = r.data;
        if (a.status !== 'IN_PROGRESS') {
          setResult({ id: a.attemptId, examId: a.examId, examTitle: a.examTitle, studentId: 0, studentName: '',
            status: a.status, score: a.score, totalMarks: a.totalMarks, pendingReview: a.pendingReview, startedAt: a.startedAt });
          return;
        }
        setAttempt(a);
        setDeadline(Date.now() + a.remainingSeconds * 1000);
        const map: Record<number, Answer> = {};
        a.answers.forEach((x) => { map[x.examQuestionId] = { selectedOption: x.selectedOption, codeAnswer: x.codeAnswer }; });
        setAnswers(map);
        const saved = sessionStorage.getItem(`flags-${a.attemptId}`);   // flags are a UI aid only
        if (saved) setFlags(new Set(JSON.parse(saved)));
      })
      .catch((e) => setError(errorMessage(e)));
  }, [examId]);

  useEffect(() => {
    if (attempt) sessionStorage.setItem(`flags-${attempt.attemptId}`, JSON.stringify([...flags]));
  }, [flags, attempt]);

  // Warn before leaving the page while the exam is running.
  useEffect(() => {
    if (!attempt || result) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [attempt, result]);

  const save = useCallback(async (q: PaperQuestion, a: Answer) => {
    if (!attempt) return;
    setSaveState('saving');
    try {
      await api.put(`/assessments/attempts/${attempt.attemptId}/answers`, {
        examQuestionId: q.id, selectedOption: a.selectedOption ?? null, codeAnswer: a.codeAnswer ?? null,
      });
      setSaveState('saved');
    } catch (e) {
      setSaveState('error');
      setError(errorMessage(e));
    }
  }, [attempt]);

  // Plain function: the keyboard effect re-subscribes every render, so it always sees current answers.
  function choose(q: PaperQuestion, opt: Option) {
    if (answers[q.id]?.selectedOption === opt) return;
    const a = { ...answers[q.id], selectedOption: opt };
    setAnswers((prev) => ({ ...prev, [q.id]: a }));
    save(q, a);
  }

  function typeCode(q: PaperQuestion, code: string) {
    const a = { ...answers[q.id], codeAnswer: code };
    setAnswers((prev) => ({ ...prev, [q.id]: a }));
    setSaveState('saving');
    window.clearTimeout(codeTimers.current[q.id]);
    codeTimers.current[q.id] = window.setTimeout(() => save(q, a), 800);   // debounce typing
  }

  const submit = useCallback(async () => {
    if (!attempt || submitting.current) return;
    submitting.current = true;
    setConfirming(false);
    try {
      const r = await api.post<AttemptSummary>(`/assessments/attempts/${attempt.attemptId}/submit`);
      sessionStorage.removeItem(`flags-${attempt.attemptId}`);
      setResult(r.data);
    } catch (e) {
      submitting.current = false;
      setError(errorMessage(e));
    }
  }, [attempt]);

  const qs = attempt ? [...attempt.questions].sort((a, b) => a.position - b.position) : [];
  const q = qs[current];

  // Keyboard: A-D choose, arrows navigate, F flags. Ignored while typing code.
  useEffect(() => {
    if (!q) return;
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || confirming) return;
      const k = e.key.toUpperCase();
      if (q.type === 'MCQ' && LETTERS.includes(k as Option)) choose(q, k as Option);
      else if (e.key === 'ArrowRight') setCurrent((c) => Math.min(qs.length - 1, c + 1));
      else if (e.key === 'ArrowLeft') setCurrent((c) => Math.max(0, c - 1));
      else if (k === 'F') toggleFlag(q.id);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  function toggleFlag(id: number) {
    setFlags((f) => { const n = new Set(f); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  /* ------------------------------------------------------------ result */
  if (result) {
    const total = result.totalMarks ?? 0;
    const pct = total ? Math.round(((result.score ?? 0) * 10000) / total) / 100 : 0;
    return (
      <div className="exam-page">
        <div className="result-screen">
          <div className="card">
            <span className="badge green"><Icon name="checkCircle" size={14} /> {result.status === 'AUTO_SUBMITTED' ? 'Submitted automatically' : 'Submitted'}</span>
            <h1>{result.examTitle}</h1>
            <p className="muted">{result.status === 'AUTO_SUBMITTED' ? 'Time ran out, so your saved answers were submitted for you.' : 'Your answers were evaluated automatically.'}</p>
            <div style={{ margin: '1.5rem 0 .5rem' }}><ScoreRing percentage={pct} size={150} /></div>
            <div className="result-big">{result.score} / {result.totalMarks}</div>
            {result.pendingReview
              ? <div className="alert warning"><Icon name="code" /> Programming answers are awaiting faculty review. Your score may increase.</div>
              : <p className="muted small">Your full result, grade and rank are on the Results page.</p>}
            <div className="row" style={{ justifyContent: 'center', marginTop: '1.25rem' }}>
              <Link className="btn" to="/">Dashboard</Link>
              <Link className="btn primary" to="/results"><Icon name="award" size={16} /> View my results</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="exam-page"><div className="result-screen"><div className="card">
        <div className="empty-icon"><Icon name="alert" size={28} /></div>
        <h1>Cannot open this exam</h1>
        <p className="muted" style={{ margin: '.5rem 0 1.25rem' }}>{error}</p>
        <Link className="btn primary" to="/exams">Back to examinations</Link>
      </div></div></div>
    );
  }
  if (!attempt || !q) return <Spinner label="Preparing your exam..." />;

  const isDone = (x: PaperQuestion) => !!(answers[x.id]?.selectedOption || answers[x.id]?.codeAnswer?.trim());
  const answered = qs.filter(isDone).length;
  const unanswered = qs.length - answered;

  /* ------------------------------------------------------------ exam */
  return (
    <div className="exam-page">
      <header className="exam-top">
        <div className="exam-top-inner">
          <span className="brand-mark"><Icon name="award" size={18} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>{attempt.examTitle}</h1>
            <div className="row" style={{ gap: '.6rem' }}>
              <div className="progress" aria-label={`${answered} of ${qs.length} answered`}><span style={{ width: `${(answered / qs.length) * 100}%` }} /></div>
              <span className="small muted">{answered}/{qs.length} answered</span>
            </div>
          </div>
          <span className={`save ${saveState}`}>
            <Icon name={saveState === 'error' ? 'alert' : saveState === 'saving' ? 'refresh' : 'checkCircle'} size={14} />
            {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'All answers saved' : 'Save failed, retrying on next answer'}
          </span>
          <Timer deadline={deadline} onExpire={submit} />
          <button className="btn primary" onClick={() => setConfirming(true)}><Icon name="send" size={16} /> Submit</button>
        </div>
      </header>

      <div className="exam-body">
        <main>
          {error && <div className="alert error"><Icon name="alert" /> {error}</div>}
          <article className="q-card">
            <div className="q-head">
              <span className="q-num">Question {current + 1}</span>
              <span className="muted small">of {qs.length}</span>
              <span className={`badge ${q.type === 'MCQ' ? 'indigo' : 'sky'}`}>{q.type === 'MCQ' ? 'Multiple choice' : 'Programming'}</span>
              <span className="badge">{q.marks} mark{q.marks > 1 ? 's' : ''}</span>
              <span className="spacer" />
              <button className="btn small" onClick={() => toggleFlag(q.id)} aria-pressed={flags.has(q.id)}
                      style={flags.has(q.id) ? { background: 'var(--amber)', borderColor: 'var(--amber)', color: '#fff' } : undefined}>
                <Icon name="flag" size={14} /> {flags.has(q.id) ? 'Flagged' : 'Flag for review'}
              </button>
            </div>
            <p className="q-text">{q.text}</p>

            {q.type === 'MCQ' ? (
              <div className="options" role="radiogroup" aria-label={`Question ${current + 1} options`}>
                {LETTERS.map((l) => {
                  const chosen = answers[q.id]?.selectedOption === l;
                  return (
                    <label key={l} className={`option ${chosen ? 'chosen' : ''}`}>
                      <input type="radio" name={`q${q.id}`} checked={chosen} onChange={() => choose(q, l)} />
                      <span className="letter">{l}</span>
                      <span>{q[`option${l}` as 'optionA']}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <>
                {q.sampleInput && <pre className="sample"><b>Sample input</b>{q.sampleInput}</pre>}
                {q.sampleOutput && <pre className="sample"><b>Expected output</b>{q.sampleOutput}</pre>}
                <textarea className="code" rows={14} spellCheck={false} placeholder="// Write your solution here"
                          aria-label="Your solution" value={answers[q.id]?.codeAnswer ?? ''} onChange={(e) => typeCode(q, e.target.value)} />
              </>
            )}

            <div className="q-nav">
              <button className="btn" disabled={current === 0} onClick={() => setCurrent(current - 1)}><Icon name="arrowLeft" size={16} /> Previous</button>
              <span className="small muted">
                {q.type === 'MCQ' && <>Press <kbd className="kbd">A</kbd>-<kbd className="kbd">D</kbd> to answer, </>}
                <kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd> to move
              </span>
              {current < qs.length - 1
                ? <button className="btn primary" onClick={() => setCurrent(current + 1)}>Next <Icon name="arrowRight" size={16} /></button>
                : <button className="btn primary" onClick={() => setConfirming(true)}><Icon name="send" size={16} /> Review & submit</button>}
            </div>
          </article>
        </main>

        <aside className="side-panel">
          <section className="card" style={{ marginBottom: 0 }}>
            <div className="card-head" style={{ marginBottom: '.75rem' }}><h2>Questions</h2><span className="small muted">{answered} done</span></div>
            <nav className="palette" aria-label="Question palette">
              {qs.map((x, i) => (
                <button key={x.id} className={`pal ${i === current ? 'current' : ''} ${isDone(x) ? 'done' : ''} ${flags.has(x.id) ? 'flagged' : ''}`}
                        onClick={() => setCurrent(i)} aria-label={`Question ${i + 1}${isDone(x) ? ', answered' : ''}${flags.has(x.id) ? ', flagged' : ''}`}>
                  {i + 1}
                </button>
              ))}
            </nav>
            <div className="legend">
              <span><i className="done" /> Answered</span>
              <span><i /> Not answered</span>
              <span><i className="flag" /> Flagged</span>
              <span><i className="cur" /> Current</span>
            </div>
          </section>
          <section className="card" style={{ marginBottom: 0 }}>
            <ul className="rules small">
              <li><Icon name="checkCircle" size={16} /> Answers are saved instantly.</li>
              <li><Icon name="clock" size={16} /> Submitted automatically at 00:00.</li>
              <li><Icon name="shield" size={16} /> Refreshing the page will not lose answers or time.</li>
            </ul>
          </section>
        </aside>
      </div>

      {confirming && (
        <Modal title="Submit your exam?" onClose={() => setConfirming(false)} footer={
          <>
            <button className="btn ghost" onClick={() => setConfirming(false)}>Keep working</button>
            <button className="btn primary" onClick={submit}><Icon name="send" size={16} /> Submit now</button>
          </>
        }>
          <div className="review-grid" style={{ marginBottom: '1rem' }}>
            <div><small>Answered</small><strong style={{ color: 'var(--green)' }}>{answered}</strong></div>
            <div><small>Not answered</small><strong style={{ color: unanswered ? 'var(--rose)' : undefined }}>{unanswered}</strong></div>
            <div><small>Flagged for review</small><strong style={{ color: flags.size ? 'var(--amber)' : undefined }}>{flags.size}</strong></div>
            <div><small>Questions</small><strong>{qs.length}</strong></div>
          </div>
          {unanswered > 0
            ? <div className="alert warning"><Icon name="alert" /> {unanswered} question{unanswered > 1 ? 's are' : ' is'} unanswered and will score zero.</div>
            : <div className="alert success"><Icon name="checkCircle" /> All questions answered.</div>}
          <p className="muted small">After submitting you cannot change your answers.</p>
        </Modal>
      )}
    </div>
  );
}
