import { FormEvent, useState } from 'react';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Field, PasswordToggle } from './Field';
import { Icon } from './Icon';
import { Errors, hasErrors, passwordStrength, PasswordChangeForm, validatePasswordChange } from '../utils/validation';

const EMPTY: PasswordChangeForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
const STRENGTH = ['', 'Weak', 'Fair', 'Good', 'Strong'];

/** Current / new / confirm password form, used on the Account page and on the forced-change screen. */
export function ChangePasswordForm({ onChanged, submitLabel = 'Update password' }: { onChanged?: () => void; submitLabel?: string }) {
  const { user, changePassword } = useAuth();
  const [form, setForm] = useState<PasswordChangeForm>(EMPTY);
  const [errors, setErrors] = useState<Errors<PasswordChangeForm>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const set = (k: keyof PasswordChangeForm) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validatePasswordChange(form, user?.username);
    setErrors(v);
    setServerError('');
    if (hasErrors(v)) return;
    setBusy(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY);
      onChanged?.();
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const s = passwordStrength(form.newPassword);
  const type = show ? 'text' : 'password';

  return (
    <form onSubmit={submit} noValidate className="pw-form">
      {serverError && <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>}
      <Field label="Current password" error={errors.currentPassword}
             trailing={<PasswordToggle shown={show} onToggle={() => setShow(!show)} />}>
        <input type={type} value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
      </Field>
      <Field label="New password" error={errors.newPassword}
             hint={form.newPassword ? (
               <div className="pw-row">
                 <div className={`pw-meter s${s}`} aria-hidden="true"><span /><span /><span /><span /></div>
                 <span className={`pw-label s${s}`}>{STRENGTH[s]}</span>
               </div>
             ) : <span className="hint">At least 8 characters, with letters and a digit</span>}>
        <input type={type} value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password" error={errors.confirmPassword}>
        <input type={type} value={form.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password" />
      </Field>
      <button className="btn primary full lg" disabled={busy}>
        {busy ? <><span className="spinner sm" /> Saving...</> : submitLabel}
      </button>
    </form>
  );
}
