import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { AuthHero, AuthMobileBrand } from '../components/AuthHero';
import { Field, PasswordToggle } from '../components/Field';
import { Icon } from '../components/Icon';
import { Errors, hasErrors, LoginForm, validateLogin } from '../utils/validation';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState<LoginForm>({ username: '', password: '' });
  const [errors, setErrors] = useState<Errors<LoginForm>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function doLogin(username: string, password: string) {
    setServerError('');
    setBusy(true);
    try {
      await login(username, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = validateLogin(form);
    setErrors(v);
    setServerError('');
    if (hasErrors(v)) return;
    doLogin(form.username.trim(), form.password);
  }

  return (
    <div className="auth-shell">
      <AuthHero />
      <section className="auth-panel">
        <div className="auth-stack">
          <AuthMobileBrand />
          <form className="auth-card" onSubmit={submit} noValidate>
            <h2>Sign in</h2>
            <p className="lead">Welcome back. Enter your details to continue.</p>
            {serverError && (/awaiting administrator approval/i.test(serverError)
              ? <div className="alert warning" role="alert"><Icon name="clock" /> <span><b>Approval pending.</b> {serverError}</span></div>
              : <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>)}
            <Field label="Username" error={errors.username}>
              <input value={form.username} autoComplete="username" autoFocus placeholder="Enter your username"
                     onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </Field>
            <Field label="Password" error={errors.password}
                   trailing={<PasswordToggle shown={showPw} onToggle={() => setShowPw(!showPw)} />}>
              <input type={showPw ? 'text' : 'password'} value={form.password} autoComplete="current-password" placeholder="Enter your password"
                     onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <button className="btn primary full lg" disabled={busy}>
              {busy ? <><span className="spinner sm" /> Signing in...</> : 'Sign in'}
            </button>
            <p className="auth-foot">New here? <Link to="/register">Create an account</Link></p>
          </form>
        </div>
      </section>
    </div>
  );
}
