import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { AttemptSummary, ExamAnalytics, ExamSummary, Result, ReviewAnswer, StudentAnalytics } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Icon } from '../components/Icon';
import { EmptyState, Modal, PageHeader, PhaseBadge, ScoreRing, Spinner, StatCard, useToast } from '../components/ui';
import { examPhase, formatDateTime } from '../utils/format';

export default function ResultsPage() {
  const { hasRole } = useAuth();
  return hasRole('FACULTY', 'ADMIN') ? <ExamResults /> : <MyResults />;
}

function ResultStatus({ r }: { r: Pick<Result, 'pendingReview' | 'passed'> }) {
  if (r.pendingReview) return <span className="badge amber"><Icon name="code" size={12} /> Under review</span>;
  return r.passed ? <span className="badge green"><Icon name="check" size={12} /> Passed</span> : <span className="badge rose">Not passed</span>;
}

/* =================================================================== student */

function MyResults() {
  const { user } = useAuth();
  const [results, setResults] = useState<Result[] | null>(null);
  const [stats, setStats] = useState<StudentAnalytics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Result[]>('/results/me').then((r) => setResults(r.data)).catch((e) => { setError(errorMessage(e)); setResults([]); });
    api.get<StudentAnalytics>(`/results/analytics/student/${user!.id}`).then((r) => setStats(r.data)).catch(() => {});
  }, [user]);

  if (!results) return <Spinner />;
  const latest = results[0];

  return (
    <>
      <PageHeader step="Step 5 · View result" title="My Results"
                  subtitle="Results are generated automatically after you submit. Pass mark is 40%." />
      {error && <div className="alert error"><Icon name="alert" /> {error}</div>}
      {results.length === 0 ? (
        <div className="card"><EmptyState icon="award" title="No results yet" text="Take an exam and your result appears here right after you submit."
                                          action={<Link className="btn primary" to="/exams">Go to examinations</Link>} /></div>
      ) : (
        <>
          <div className="grid grid-main">
            <section className="card">
              <div className="card-head"><div><h2>Latest result</h2><p>{formatDateTime(latest.submittedAt)}</p></div><ResultStatus r={latest} /></div>
              <div className="row" style={{ gap: '2rem' }}>
                <ScoreRing percentage={latest.percentage} grade={latest.grade} size={140} />
                <div>
                  <h3 style={{ fontSize: '1.25rem' }}>{latest.examTitle}</h3>
                  <div className="result-big" style={{ margin: '.25rem 0' }}>{latest.score}<span className="muted" style={{ fontSize: '1.2rem' }}> / {latest.totalMarks}</span></div>
                  <p className="muted">{latest.percentage}% · Grade {latest.grade}</p>
                </div>
              </div>
            </section>
            <div className="grid" style={{ alignContent: 'start' }}>
              <StatCard icon="clipboard" label="Exams taken" value={stats?.examsTaken ?? results.length} />
              <StatCard icon="chart" tone="sky" label="Average" value={`${stats?.averagePercentage ?? 0}%`} />
              <StatCard icon="award" tone="green" label="Passed" value={`${stats?.passed ?? 0} of ${stats?.examsTaken ?? results.length}`} />
            </div>
          </div>

          <section className="card flush">
            <div className="card-head"><div><h2>All results</h2></div></div>
            <div className="table-wrap" style={{ marginTop: '1rem' }}>
              <table>
                <thead><tr><th>Exam</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Status</th><th>Submitted</th></tr></thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="cell-title">{r.examTitle}</td>
                      <td>{r.score} / {r.totalMarks}</td>
                      <td style={{ minWidth: 160 }}>
                        <div className="row" style={{ gap: '.5rem' }}>
                          <div className={`bar ${r.passed ? 'green' : ''}`} style={{ flex: 1 }}><span style={{ width: `${r.percentage}%` }} /></div>
                          <span className="small">{r.percentage}%</span>
                        </div>
                      </td>
                      <td><b>{r.grade}</b></td>
                      <td><ResultStatus r={r} /></td>
                      <td className="small muted">{formatDateTime(r.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}

/* =================================================================== faculty / admin */

function ExamResults() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [exams, setExams] = useState<ExamSummary[] | null>(null);
  const examId = params.get('exam') ?? '';
  const [results, setResults] = useState<Result[]>([]);
  const [analytics, setAnalytics] = useState<ExamAnalytics | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'rank' | 'subs'>('rank');
  const [reviewId, setReviewId] = useState<number | null>(null);

  useEffect(() => {
    api.get<ExamSummary[]>('/exams').then((r) => {
      const scheduled = r.data.filter((e) => e.status === 'SCHEDULED');
      setExams(scheduled);
      if (!params.get('exam') && scheduled[0]) setParams({ exam: String(scheduled[0].id) }, { replace: true });
    }).catch((e) => { toast('error', errorMessage(e)); setExams([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    if (!examId) return;
    setLoading(true);
    const [r, a, s] = await Promise.allSettled([
      api.get<Result[]>(`/results/exam/${examId}`),
      api.get<ExamAnalytics>(`/results/analytics/exam/${examId}`),
      api.get<AttemptSummary[]>(`/assessments/exam/${examId}/attempts`),
    ]);
    setResults(r.status === 'fulfilled' ? r.value.data : []);
    setAnalytics(a.status === 'fulfilled' ? a.value.data : null);
    setAttempts(s.status === 'fulfilled' ? s.value.data : []);
    setLoading(false);
  }, [examId]);
  useEffect(() => { load(); }, [load]);

  if (!exams) return <Spinner />;
  const exam = exams.find((e) => String(e.id) === examId);
  const pending = attempts.filter((a) => a.pendingReview).length;
  const maxGrade = analytics ? Math.max(1, ...Object.values(analytics.gradeDistribution)) : 1;

  return (
    <>
      <PageHeader step="Steps 5-6 · Review and analyse" title="Results & Analytics"
                  subtitle="Results arrive automatically after each submission. Grade programming answers here to complete a student's result." />

      {exams.length === 0 ? (
        <div className="card"><EmptyState icon="chart" title="No scheduled exams yet" text="Results appear here once an exam is scheduled and students submit it."
                                          action={<Link className="btn primary" to="/exams">Go to examinations</Link>} /></div>
      ) : (
        <>
          <section className="card">
            <div className="row">
              <label htmlFor="exam-select" className="small" style={{ fontWeight: 600 }}>Exam</label>
              <select id="exam-select" value={examId} style={{ maxWidth: 420 }}
                      onChange={(e) => setParams(e.target.value ? { exam: e.target.value } : {})}>
                {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
              {exam && <>
                <PhaseBadge phase={examPhase(exam.status, exam.startTime, exam.endTime)} />
                <span className="muted small">{exam.questionCount} questions · {exam.durationMinutes} min · {exam.totalMarks} marks</span>
              </>}
              <span className="spacer" />
              <button className="btn small" onClick={load}><Icon name="refresh" size={14} /> Refresh</button>
            </div>
          </section>

          {loading ? <Spinner /> : (
            <>
              <div className="stats-grid">
                <StatCard icon="send" label="Submissions" value={analytics?.attempts ?? 0} hint={`${attempts.filter((a) => a.status === 'IN_PROGRESS').length} still in progress`} />
                <StatCard icon="chart" tone="sky" label="Average score" value={analytics ? `${analytics.averageScore}` : '-'} hint={analytics ? `${analytics.averagePercentage}%` : undefined} />
                <StatCard icon="award" tone="green" label="Pass rate" value={analytics ? `${analytics.passPercentage}%` : '-'} hint={analytics ? `High ${analytics.highestScore} · Low ${analytics.lowestScore}` : undefined} />
                <StatCard icon="edit" tone="amber" label="Awaiting review" value={pending} hint="Programming answers" />
              </div>

              {pending > 0 && (
                <div className="alert warning"><Icon name="code" /> {pending} submission{pending > 1 ? 's have' : ' has'} programming answers to grade.
                  Open the Submissions tab and choose Review.</div>
              )}

              <div className="grid grid-main">
                <section className="card flush">
                  <div className="card-head">
                    <div className="seg">
                      <button className={tab === 'rank' ? 'active' : ''} onClick={() => setTab('rank')}><Icon name="award" size={15} /> Ranking</button>
                      <button className={tab === 'subs' ? 'active' : ''} onClick={() => setTab('subs')}><Icon name="list" size={15} /> Submissions {pending > 0 && <span className="badge amber">{pending}</span>}</button>
                    </div>
                  </div>
                  {tab === 'rank' ? (
                    results.length === 0 ? <EmptyState icon="award" title="No results yet" text="Results appear as soon as students submit." /> : (
                      <div className="table-wrap" style={{ marginTop: '1rem' }}>
                        <table>
                          <thead><tr><th>Rank</th><th>Student</th><th>Score</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
                          <tbody>
                            {results.map((r) => (
                              <tr key={r.id}>
                                <td><b>{r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : `#${r.rank}`}</b></td>
                                <td className="cell-title">{r.studentName}</td>
                                <td>{r.score} / {r.totalMarks}</td>
                                <td>{r.percentage}</td>
                                <td><b>{r.grade}</b></td>
                                <td><ResultStatus r={r} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  ) : attempts.length === 0 ? <EmptyState icon="send" title="No submissions yet" /> : (
                    <div className="table-wrap" style={{ marginTop: '1rem' }}>
                      <table>
                        <thead><tr><th>Student</th><th>Status</th><th>Score</th><th>Submitted</th><th /></tr></thead>
                        <tbody>
                          {attempts.map((a) => (
                            <tr key={a.id}>
                              <td className="cell-title">{a.studentName}</td>
                              <td>
                                {a.status === 'IN_PROGRESS' ? <span className="badge sky">In progress</span>
                                  : a.status === 'AUTO_SUBMITTED' ? <span className="badge">Auto-submitted</span>
                                  : <span className="badge green">Submitted</span>}
                                {a.pendingReview && <> <span className="badge amber">Needs review</span></>}
                              </td>
                              <td>{a.score ?? '-'} / {a.totalMarks}</td>
                              <td className="small muted">{formatDateTime(a.submittedAt)}</td>
                              <td><div className="table-actions">
                                {a.status !== 'IN_PROGRESS' && <button className={`btn small ${a.pendingReview ? 'primary' : ''}`} onClick={() => setReviewId(a.id)}>
                                  <Icon name={a.pendingReview ? 'edit' : 'eye'} size={14} /> {a.pendingReview ? 'Grade' : 'Review'}
                                </button>}
                              </div></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="card">
                  <div className="card-head"><div><h2>Grade distribution</h2><p>A+ ≥ 90 · A ≥ 80 · B ≥ 70 · C ≥ 60 · D ≥ 50 · E ≥ 40</p></div></div>
                  {!analytics ? <EmptyState icon="chart" title="No data yet" /> : (
                    <div className="bars">
                      {Object.entries(analytics.gradeDistribution).map(([g, n]) => (
                        <div key={g} className="bar-row" style={{ gridTemplateColumns: '36px 1fr 30px' }}>
                          <span className="bar-label"><b>{g}</b></span>
                          <span className={`bar ${g === 'F' ? '' : 'green'}`}><span style={{ width: `${(n / maxGrade) * 100}%`, ...(g === 'F' ? { background: 'var(--rose)' } : {}) }} /></span>
                          <span className="bar-value">{n}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}

      {reviewId && <ReviewModal attemptId={reviewId} onClose={() => setReviewId(null)} onGraded={() => setTimeout(load, 1200)} />}
    </>
  );
}

/* ---------------------------------------------------------------- review / grading */

function ReviewModal({ attemptId, onClose, onGraded }: { attemptId: number; onClose: () => void; onGraded: () => void }) {
  const toast = useToast();
  const [review, setReview] = useState<{ attempt: AttemptSummary; answers: ReviewAnswer[] } | null>(null);
  const [only, setOnly] = useState<'all' | 'code' | 'wrong'>('all');

  useEffect(() => {
    api.get(`/assessments/attempts/${attemptId}/review`).then((r) => {
      setReview(r.data);
      if (r.data.attempt.pendingReview) setOnly('code');
    }).catch((e) => { toast('error', errorMessage(e)); onClose(); });
    // Fetch once per attempt; onClose is a new function on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  async function grade(a: ReviewAnswer, marks: number) {
    if (!Number.isInteger(marks) || marks < 0 || marks > a.maxMarks) {
      toast('error', `Marks must be between 0 and ${a.maxMarks}`);
      return;
    }
    try {
      const r = await api.put(`/assessments/attempts/${attemptId}/grade`, { examQuestionId: a.examQuestionId, marks });
      setReview(r.data);
      toast('success', 'Marks saved. The result is being updated.');
      onGraded();
    } catch (e) {
      toast('error', errorMessage(e));
    }
  }

  const items = (review?.answers ?? []).map((a, i) => ({ a, i }))
    .filter(({ a }) => only === 'all' || (only === 'code' ? a.questionType === 'PROGRAMMING' : a.questionType === 'MCQ' && a.selectedOption !== a.correctOption));

  return (
    <Modal wide title={review ? `${review.attempt.studentName} · ${review.attempt.score} / ${review.attempt.totalMarks}` : 'Loading...'}
           onClose={onClose} footer={<button className="btn primary" onClick={onClose}>Done</button>}>
      {!review ? <Spinner /> : (
        <>
          <div className="row" style={{ marginBottom: '.75rem' }}>
            <div className="chips">
              <button className={`chip ${only === 'all' ? 'active' : ''}`} onClick={() => setOnly('all')}>All ({review.answers.length})</button>
              <button className={`chip ${only === 'code' ? 'active' : ''}`} onClick={() => setOnly('code')}>Programming</button>
              <button className={`chip ${only === 'wrong' ? 'active' : ''}`} onClick={() => setOnly('wrong')}>Wrong MCQs</button>
            </div>
            <span className="spacer" />
            {review.attempt.pendingReview ? <span className="badge amber">Needs grading</span> : <span className="badge green">Fully graded</span>}
          </div>
          {items.length === 0 && <EmptyState icon="check" title="Nothing in this filter" />}
          {items.map(({ a, i }) => (
            <div key={a.examQuestionId} className="review-item">
              <div className="review-q"><b>Q{i + 1}.</b> <span style={{ flex: 1 }}>{a.questionText}</span> <span className="badge">{a.maxMarks} m</span></div>
              {a.questionType === 'MCQ' ? (
                <div className={`answer-line ${!a.selectedOption ? 'none' : a.selectedOption === a.correctOption ? 'ok' : 'bad'}`}>
                  <Icon name={a.selectedOption === a.correctOption ? 'check' : 'x'} size={14} />
                  Answered <b>{a.selectedOption ?? '-'}</b> · correct <b>{a.correctOption}</b> · {a.marksAwarded} mark{a.marksAwarded === 1 ? '' : 's'}
                </div>
              ) : (
                <>
                  <pre className="sample">{a.codeAnswer || '(no answer)'}</pre>
                  <GradeBox answer={a} onSave={(m) => grade(a, m)} />
                </>
              )}
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}

function GradeBox({ answer, onSave }: { answer: ReviewAnswer; onSave: (marks: number) => void }) {
  const [value, setValue] = useState(answer.marksAwarded?.toString() ?? '');
  return (
    <div className="grade-box">
      <label className="small" htmlFor={`g-${answer.examQuestionId}`}>Marks (0-{answer.maxMarks})</label>
      <input id={`g-${answer.examQuestionId}`} type="number" min={0} max={answer.maxMarks} value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn small primary" disabled={value === ''} onClick={() => onSave(Number(value))}><Icon name="check" size={14} /> Save</button>
      {answer.marksAwarded == null ? <span className="badge amber">Not graded</span> : <span className="badge green">Graded</span>}
    </div>
  );
}
