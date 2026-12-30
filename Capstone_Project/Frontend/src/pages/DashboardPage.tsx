import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AttemptSummary, ExamSummary, Notification, Question, Result, StudentAnalytics, User } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Icon } from '../components/Icon';
import { EmptyState, FlowStep, PageHeader, PhaseBadge, Spinner, StatCard, Workflow } from '../components/ui';
import { examPhase, formatDateTime } from '../utils/format';

/** Loads several endpoints in parallel; a failing one leaves its value as the fallback. */
async function loadAll<T extends unknown[]>(calls: { [K in keyof T]: [string, T[K]] }): Promise<T> {
  const res = await Promise.allSettled(calls.map(([url]) => api.get(url)));
  return res.map((r, i) => (r.status === 'fulfilled' ? r.value.data : calls[i][1])) as T;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === 'STUDENT') return <StudentDashboard />;
  return <StaffDashboard />;
}

/* =================================================================== student */

function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<{
    exams: ExamSummary[]; attempts: AttemptSummary[]; results: Result[]; notes: Notification[]; stats: StudentAnalytics | null;
  } | null>(null);

  useEffect(() => {
    loadAll<[ExamSummary[], AttemptSummary[], Result[], Notification[], StudentAnalytics | null]>([
      ['/exams', []], ['/assessments/my', []], ['/results/me', []], ['/notifications/me', []],
      [`/results/analytics/student/${user!.id}`, null],
    ]).then(([exams, attempts, results, notes, stats]) => setData({ exams, attempts, results, notes, stats }));
  }, [user]);

  if (!data) return <Spinner />;
  const { exams, attempts, results, notes, stats } = data;
  const attemptByExam = new Map(attempts.map((a) => [a.examId, a]));
  const visible = exams.filter((e) => examPhase(e.status, e.startTime, e.endTime) !== 'CLOSED' || attemptByExam.has(e.id));
  const open = visible.filter((e) => examPhase(e.status, e.startTime, e.endTime) === 'OPEN' && attemptByExam.get(e.id)?.status !== 'SUBMITTED' && attemptByExam.get(e.id)?.status !== 'AUTO_SUBMITTED');
  const submitted = attempts.filter((a) => a.status !== 'IN_PROGRESS');

  const steps: FlowStep[] = [
    { title: 'Register', icon: 'users', text: 'Your student account is active.', done: true, meta: user?.username },
    { title: 'Exam scheduled', icon: 'calendar', text: 'Faculty schedule an exam for you.', done: exams.length > 0, to: '/exams',
      meta: exams.length ? `${exams.length} available` : 'Waiting for faculty' },
    { title: 'Take the exam', icon: 'clock', text: 'Answer within the time limit.', done: submitted.length > 0,
      to: open[0] ? `/take/${open[0].id}` : '/exams', meta: open.length ? `${open.length} open now` : undefined },
    { title: 'Auto evaluation', icon: 'zap', text: 'MCQs are graded on submit.', done: submitted.length > 0,
      meta: submitted.length ? `${submitted.length} evaluated` : undefined },
    { title: 'View result', icon: 'award', text: 'Score, grade and trend.', done: results.length > 0, to: '/results',
      meta: results.length ? `${results.length} published` : undefined },
  ];

  return (
    <>
      <PageHeader step="Student dashboard" title={`${greeting()}, ${user?.fullName.split(' ')[0]}`}
                  subtitle="Here is where you are in the examination process and what to do next." />

      <section className="card">
        <div className="card-head"><div><h2>Your exam journey</h2><p>Follow the steps from left to right.</p></div></div>
        <Workflow steps={steps} />
      </section>

      <div className="stats-grid">
        <StatCard icon="clipboard" label="Exams taken" value={stats?.examsTaken ?? 0} />
        <StatCard icon="chart" tone="sky" label="Average score" value={`${stats?.averagePercentage ?? 0}%`} />
        <StatCard icon="award" tone="green" label="Best score" value={`${stats?.bestPercentage ?? 0}%`} />
        <StatCard icon="checkCircle" tone="amber" label="Exams passed" value={stats?.passed ?? 0} />
      </div>

      <div className="grid grid-main">
        <section className="card">
          <div className="card-head">
            <div><h2>Your examinations</h2><p>Open exams can be started now. Upcoming ones open at the time shown.</p></div>
            <Link className="btn small" to="/exams">View all</Link>
          </div>
          {visible.length === 0 ? (
            <EmptyState icon="calendar" title="No exams scheduled yet" text="You will get a notification when faculty schedule one." />
          ) : (
            <div className="grid grid-2">
              {visible.slice(0, 4).map((e) => <StudentExamCard key={e.id} exam={e} attempt={attemptByExam.get(e.id)} />)}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head"><div><h2>Notifications</h2><p>Delivered through Kafka events.</p></div></div>
          {notes.length === 0 ? <EmptyState icon="bell" title="Nothing yet" /> : (
            <ul className="feed">
              {notes.slice(0, 6).map((n) => (
                <li key={n.id}>
                  <span className={`feed-icon ${n.type === 'RESULT' ? 'green' : n.type === 'EXAM_SCHEDULED' ? 'amber' : ''}`}>
                    <Icon name={n.type === 'RESULT' ? 'award' : n.type === 'EXAM_SCHEDULED' ? 'calendar' : 'bell'} size={16} />
                  </span>
                  <div>
                    <div className="feed-title">{n.title}</div>
                    <div className="feed-text">{n.message}</div>
                    <div className="feed-time">{formatDateTime(n.createdAt)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {stats && stats.trend.length > 0 && (
        <section className="card">
          <div className="card-head"><div><h2>Performance trend</h2><p>Percentage in each exam, oldest first.</p></div></div>
          <div className="bars">
            {stats.trend.map((t) => (
              <div key={t.examId} className="bar-row">
                <span className="bar-label">{t.examTitle}</span>
                <span className={`bar ${t.percentage >= 40 ? 'green' : ''}`}><span style={{ width: `${t.percentage}%` }} /></span>
                <span className="bar-value">{t.percentage}% · {t.grade}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function StudentExamCard({ exam, attempt }: { exam: ExamSummary; attempt?: AttemptSummary }) {
  const phase = examPhase(exam.status, exam.startTime, exam.endTime);
  const finished = attempt && attempt.status !== 'IN_PROGRESS';
  return (
    <div className={`exam-card ${phase === 'OPEN' && !finished ? 'open' : ''}`}>
      <div className="row">
        <PhaseBadge phase={phase} />
        {finished && <span className="badge green"><Icon name="check" size={12} /> Submitted</span>}
        {attempt?.status === 'IN_PROGRESS' && <span className="badge amber">In progress</span>}
      </div>
      <h3>{exam.title}</h3>
      <div className="exam-meta">
        <span><Icon name="list" size={14} /> {exam.questionCount} questions</span>
        <span><Icon name="clock" size={14} /> {exam.durationMinutes} min</span>
        <span><Icon name="award" size={14} /> {exam.totalMarks} marks</span>
      </div>
      <div className="exam-meta"><span><Icon name="calendar" size={14} /> {formatDateTime(exam.startTime)} → {formatDateTime(exam.endTime)}</span></div>
      <div className="foot">
        {finished ? (
          <Link className="btn small" to="/results"><Icon name="eye" size={14} /> {attempt.score} / {attempt.totalMarks} · View result</Link>
        ) : phase === 'OPEN' ? (
          <Link className="btn primary small" to={`/exams?start=${exam.id}`}>
            <Icon name="play" size={14} /> {attempt ? 'Resume exam' : 'Start exam'}
          </Link>
        ) : (
          <span className="muted small">Opens {formatDateTime(exam.startTime)}</span>
        )}
      </div>
    </div>
  );
}

/* =================================================================== faculty and admin */

function StaffDashboard() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const [data, setData] = useState<{
    questions: Question[]; exams: ExamSummary[]; users: User[]; attempts: AttemptSummary[];
  } | null>(null);

  useEffect(() => {
    loadAll<[Question[], ExamSummary[], User[]]>([
      ['/questions', []], ['/exams', []], [isAdmin ? '/auth/users' : '/auth/me', []],
    ]).then(async ([questions, exams, users]) => {
      const scheduled = exams.filter((e) => e.status === 'SCHEDULED').slice(0, 10);
      const lists = await Promise.allSettled(scheduled.map((e) => api.get<AttemptSummary[]>(`/assessments/exam/${e.id}/attempts`)));
      const attempts = lists.flatMap((r) => (r.status === 'fulfilled' ? r.value.data : []));
      setData({ questions, exams, users: Array.isArray(users) ? users : [], attempts });
    });
  }, [isAdmin]);

  if (!data) return <Spinner />;
  const { questions, exams, users, attempts } = data;
  const scheduled = exams.filter((e) => e.status === 'SCHEDULED');
  const submitted = attempts.filter((a) => a.status !== 'IN_PROGRESS');
  const pending = submitted.filter((a) => a.pendingReview).length;
  const isActive = (u: User) => (u.status ?? 'ACTIVE') === 'ACTIVE';
  const faculty = users.filter((u) => u.role === 'FACULTY' && isActive(u)).length;
  const students = users.filter((u) => u.role === 'STUDENT').length;
  const awaiting = users.filter((u) => u.status === 'PENDING').length;
  const mcq = questions.filter((q) => q.type === 'MCQ').length;

  const steps: FlowStep[] = [
    ...(isAdmin ? [{ title: 'Approve faculty', icon: 'users', text: 'Approve faculty registrations.', done: faculty > 0 && awaiting === 0, to: '/users',
      meta: awaiting ? `${awaiting} awaiting approval` : faculty ? `${faculty} active faculty` : undefined } as FlowStep] : []),
    { title: 'Question bank', icon: 'book', text: 'Add MCQ and programming questions.', done: questions.length > 0, to: '/questions',
      meta: questions.length ? `${questions.length} questions` : undefined },
    { title: 'Create exam', icon: 'clipboard', text: 'Pick questions and set the duration.', done: exams.length > 0, to: '/exams',
      meta: exams.length ? `${exams.length} exams` : undefined },
    { title: 'Schedule', icon: 'calendar', text: 'Set the window; students are notified.', done: scheduled.length > 0, to: '/exams',
      meta: scheduled.length ? `${scheduled.length} scheduled` : undefined },
    { title: 'Students attempt', icon: 'clock', text: 'Timed exam, auto-graded on submit.', done: submitted.length > 0, to: '/results',
      meta: submitted.length ? `${submitted.length} submissions` : undefined },
    { title: 'Review & analyse', icon: 'chart', text: 'Grade code answers, see analytics.', done: submitted.length > 0 && pending === 0, to: '/results',
      meta: pending ? `${pending} to review` : submitted.length ? 'All graded' : undefined },
  ];

  const live = scheduled
    .map((e) => ({ e, phase: examPhase(e.status, e.startTime, e.endTime) }))
    .filter((x) => x.phase !== 'CLOSED')
    .slice(0, 5);

  return (
    <>
      <PageHeader step={isAdmin ? 'Administrator dashboard' : 'Faculty dashboard'}
                  title={`${greeting()}, ${user?.fullName.split(' ').slice(-1)[0]}`}
                  subtitle="The examination process, step by step. Completed steps turn green and the next step is highlighted."
                  actions={<>
                    <Link className="btn" to="/questions"><Icon name="plus" size={16} /> Add question</Link>
                    <Link className="btn primary" to="/exams?create=1"><Icon name="clipboard" size={16} /> Create exam</Link>
                  </>} />

      {isAdmin && awaiting > 0 && (
        <div className="alert warning approval-alert">
          <Icon name="clock" />
          <span><b>{awaiting} faculty registration{awaiting > 1 ? 's are' : ' is'} waiting for your approval.</b> They cannot sign in until you approve.</span>
          <Link className="btn small primary" to="/users">Review now</Link>
        </div>
      )}

      <section className="card">
        <div className="card-head"><div><h2>Examination workflow</h2><p>Click any step to go there.</p></div></div>
        <Workflow steps={steps} />
      </section>

      <div className="stats-grid">
        <StatCard icon="book" label="Questions in bank" value={questions.length} hint={`${mcq} MCQ · ${questions.length - mcq} programming`} />
        <StatCard icon="clipboard" tone="sky" label="Examinations" value={exams.length} hint={`${scheduled.length} scheduled · ${exams.length - scheduled.length} draft`} />
        <StatCard icon="send" tone="green" label="Submissions" value={submitted.length} hint={`${attempts.length - submitted.length} in progress`} />
        {isAdmin
          ? <StatCard icon="users" tone="amber" label="Users" value={users.length} hint={`${faculty} faculty · ${students} students`} />
          : <StatCard icon="edit" tone="amber" label="Awaiting review" value={pending} hint="Programming answers" />}
      </div>

      <section className="card flush">
        <div className="card-head">
          <div><h2>Live and upcoming exams</h2><p>Scheduled examinations that have not closed yet.</p></div>
          <Link className="btn small" to="/exams">Manage exams</Link>
        </div>
        {live.length === 0 ? (
          <EmptyState icon="calendar" title="Nothing scheduled" text="Create an exam and schedule it to see it here."
                      action={<Link className="btn primary" to="/exams?create=1">Create exam</Link>} />
        ) : (
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Exam</th><th>Status</th><th>Window</th><th>Submissions</th><th /></tr></thead>
              <tbody>
                {live.map(({ e, phase }) => (
                  <tr key={e.id}>
                    <td><div className="cell-title">{e.title}</div><div className="cell-sub">{e.questionCount} questions · {e.durationMinutes} min · {e.totalMarks} marks</div></td>
                    <td><PhaseBadge phase={phase} /></td>
                    <td className="small">{formatDateTime(e.startTime)}<br />{formatDateTime(e.endTime)}</td>
                    <td>{attempts.filter((a) => a.examId === e.id && a.status !== 'IN_PROGRESS').length}</td>
                    <td><div className="table-actions"><Link className="btn small" to={`/results?exam=${e.id}`}>Results</Link></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
