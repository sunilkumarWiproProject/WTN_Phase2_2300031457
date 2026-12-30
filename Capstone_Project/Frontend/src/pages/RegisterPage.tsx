import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import { AuthHero, AuthMobileBrand } from '../components/AuthHero';
import { Field, PasswordToggle } from '../components/Field';
import { Icon } from '../components/Icon';
import { Errors, hasErrors, RegisterForm, validateRegister } from '../utils/validation';

type AccountType = 'STUDENT' | 'FACULTY';

const EMPTY: RegisterForm = { fullName: '', username: '', email: '', password: '', confirmPassword: '' };
const STRENGTH = ['', 'Weak', 'Fair', 'Good', 'Strong'];

function strength(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;
  return p ? Math.max(1, s) : 0;
}

/** Self-registration. Students are active immediately; faculty accounts wait for administrator approval. */
export default function RegisterPage() {
  const navigate = useNavigate();
  const [type, setType] = useState<AccountType>('STUDENT');
  const [form, setForm] = useState<RegisterForm>(EMPTY);
  const [errors, setErrors] = useState<Errors<RegisterForm>>({});
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState<AccountType | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const set = (k: keyof RegisterForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validateRegister(form);
    setErrors(v);
    setServerError('');
    if (hasErrors(v)) return;
    setBusy(true);
    try {
      await api.post('/auth/register', {
        fullName: form.fullName.trim(), username: form.username.trim(),
        email: form.email.trim(), password: form.password, role: type,
      });
      setDone(type);
      if (type === 'STUDENT') setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const s = strength(form.password);

  if (done === 'FACULTY') {
    return (
      <div className="auth-shell">
        <AuthHero />
        <section className="auth-panel">
          <div className="auth-stack">
            <AuthMobileBrand />
            <div className="auth-card" role="status">
              <span className="auth-icon amber"><Icon name="clock" size={22} /></span>
              <h2>Registration submitted</h2>
              <p className="lead">Thank you, {form.fullName.split(' ')[0]}. Your faculty account has been sent to the administrator for approval.</p>
              <ol className="approval-steps">
                <li className="done"><span><Icon name="check" size={14} /></span><div><b>Registration received</b><small>@{form.username} · {form.email}</small></div></li>
                <li className="current"><span>2</span><div><b>Administrator review</b><small>Usually done the same day</small></div></li>
                <li><span>3</span><div><b>Sign in as faculty</b><small>Build question banks and create exams</small></div></li>
              </ol>
              <Link className="btn primary full lg" to="/login">Back to sign in</Link>
              <p className="auth-foot">Signing in before approval shows a "pending approval" message.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <AuthHero />
      <section className="auth-panel">
        <div className="auth-stack">
          <AuthMobileBrand />
          <form className="auth-card" onSubmit={submit} noValidate>
            <h2>Create an account</h2>
            <p className="lead">Join ExamPortal to take or create examinations.</p>

            <div className="seg seg-full" role="radiogroup" aria-label="Account type">
              {([['STUDENT', 'Student', 'user'], ['FACULTY', 'Faculty', 'book']] as const).map(([v, label, icon]) => (
                <button key={v} type="button" role="radio" aria-checked={type === v}
                        className={type === v ? 'active' : ''} onClick={() => setType(v)}>
                  <Icon name={icon} size={15} /> {label}
                </button>
              ))}
            </div>
            <p className="type-hint">
              {type === 'FACULTY'
                ? <><Icon name="info" size={14} /> You can sign in after an administrator approves your registration.</>
                : <><Icon name="checkCircle" size={14} /> Your account is ready to use as soon as you register.</>}
            </p>

            {done === 'STUDENT' && <div className="alert success" role="status"><Icon name="checkCircle" /> Account created. Redirecting to sign in...</div>}
            {serverError && <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>}
            <Field label="Full name" error={errors.fullName}>
              <input value={form.fullName} onChange={set('fullName')} placeholder={type === 'FACULTY' ? 'e.g. Dr. Priya Sharma' : 'e.g. Rahul Verma'} />
            </Field>
            <div className="form-grid">
              <Field label="Username" error={errors.username}>
                <input value={form.username} onChange={set('username')} autoComplete="username" placeholder={type === 'FACULTY' ? 'priya.s' : 'rahul.v'} />
              </Field>
              <Field label="Email" error={errors.email}>
                <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@college.edu" />
              </Field>
            </div>
            <Field label="Password" error={errors.password}
                   trailing={<PasswordToggle shown={showPw} onToggle={() => setShowPw(!showPw)} />}
                   hint={form.password ? (
                     <div className="pw-row">
                       <div className={`pw-meter s${s}`} aria-hidden="true"><span /><span /><span /><span /></div>
                       <span className={`pw-label s${s}`}>{STRENGTH[s]}</span>
                     </div>
                   ) : <span className="hint">At least 8 characters, including a digit</span>}>
              <input type={showPw ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password"
                     placeholder="Create a password" />
            </Field>
            <Field label="Confirm password" error={errors.confirmPassword}>
              <input type={showPw ? 'text' : 'password'} value={form.confirmPassword} onChange={set('confirmPassword')}
                     autoComplete="new-password" placeholder="Repeat the password" />
            </Field>
            <button className="btn primary full lg" disabled={busy || !!done}>
              {busy ? <><span className="spinner sm" /> Creating...</> : type === 'FACULTY' ? 'Submit for approval' : 'Register'}
            </button>
            <p className="auth-foot">Already registered? <Link to="/login">Sign in</Link></p>
          </form>
        </div>
      </section>
    </div>
  );
}
