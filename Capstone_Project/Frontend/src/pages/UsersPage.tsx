import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client';
import type { AccountStatus, Role, User } from '../api/types';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { EmptyState, Modal, PageHeader, Spinner, StatCard, useConfirm, useToast } from '../components/ui';
import { formatDateTime } from '../utils/format';
import { Errors, hasErrors, RegisterForm, validateRegister } from '../utils/validation';

const ROLE_TONE: Record<Role, string> = { ADMIN: 'rose', FACULTY: 'indigo', STUDENT: 'green' };
const STATUS_BADGE: Record<AccountStatus, { cls: string; label: string }> = {
  ACTIVE: { cls: 'green', label: 'Active' },
  PENDING: { cls: 'amber', label: 'Pending approval' },
  REJECTED: { cls: 'rose', label: 'Rejected' },
};

type Filter = '' | Role | 'PENDING';

/** Notifies the sidebar badge that the pending count changed. */
export const PENDING_CHANGED = 'pending-approvals-changed';

function initials(name: string) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

/** Admin only: approve faculty registrations, create accounts and see all users. */
export default function UsersPage() {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [users, setUsers] = useState<User[] | null>(null);
  const [filter, setFilter] = useState<Filter>('');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(() => {
    api.get<User[]>('/auth/users').then((r) => setUsers(r.data)).catch((e) => { toast('error', errorMessage(e)); setUsers([]); });
  }, [toast]);
  useEffect(load, [load]);

  async function decide(u: User, approve: boolean) {
    if (!approve && !(await confirm({
      title: 'Reject faculty registration?', danger: true, confirmLabel: 'Reject',
      message: <>{u.fullName} ({u.username}) will not be able to sign in. You can still approve the account later.</>,
    }))) return;
    setBusyId(u.id);
    try {
      await api.put(`/auth/users/${u.id}/${approve ? 'approve' : 'reject'}`);
      toast('success', approve ? `${u.fullName} can now sign in as faculty` : `Registration of ${u.fullName} rejected`);
      window.dispatchEvent(new Event(PENDING_CHANGED));
      load();
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  if (!users) return <Spinner />;
  const status = (u: User): AccountStatus => u.status ?? 'ACTIVE';
  const count = (r: Role) => users.filter((u) => u.role === r && status(u) === 'ACTIVE').length;
  const pending = users.filter((u) => status(u) === 'PENDING');
  const shown = users.filter((u) => (filter === '' || (filter === 'PENDING' ? status(u) === 'PENDING' : u.role === filter))
    && (!search || `${u.fullName} ${u.username} ${u.email}`.toLowerCase().includes(search.toLowerCase())));

  return (
    <>
      <PageHeader step="Setup · Accounts" title="User Management"
                  subtitle="Students are active as soon as they register. Faculty who register themselves must be approved here before they can sign in."
                  actions={<button className="btn primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /> Add user</button>} />

      <div className="stats-grid">
        <StatCard icon="clock" tone="amber" label="Pending approvals" value={pending.length} hint={pending.length ? 'Faculty waiting for you' : 'Nothing to review'} />
        <StatCard icon="book" tone="sky" label="Active faculty" value={count('FACULTY')} />
        <StatCard icon="award" tone="green" label="Students" value={count('STUDENT')} />
        <StatCard icon="shield" tone="rose" label="Administrators" value={count('ADMIN')} />
      </div>

      <section className={`card approvals ${pending.length ? 'has-pending' : ''}`}>
        <div className="card-head">
          <div><h2>Faculty approval requests</h2><p>Approve to let the faculty member sign in and create exams. Oldest first.</p></div>
          {pending.length > 0 && <span className="badge amber">{pending.length} waiting</span>}
        </div>
        {pending.length === 0 ? (
          <EmptyState icon="checkCircle" title="All caught up" text="New faculty registrations will appear here." />
        ) : (
          <ul className="approval-list">
            {pending.map((u) => (
              <li key={u.id}>
                <span className="avatar">{initials(u.fullName)}</span>
                <div className="approval-info">
                  <strong>{u.fullName}</strong>
                  <span className="muted small">@{u.username} · {u.email}</span>
                  <span className="muted small"><Icon name="calendar" size={12} /> Registered {formatDateTime(u.createdAt)}</span>
                </div>
                <div className="row">
                  <button className="btn small danger" disabled={busyId === u.id} onClick={() => decide(u, false)}>
                    <Icon name="x" size={14} /> Reject
                  </button>
                  <button className="btn small success" disabled={busyId === u.id} onClick={() => decide(u, true)}>
                    <Icon name="check" size={14} /> Approve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card flush">
        <div className="card-head">
          <div className="search"><Icon name="search" size={16} />
            <input aria-label="Search users" placeholder="Search by name, username or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="chips">
            {(['', 'PENDING', 'ADMIN', 'FACULTY', 'STUDENT'] as const).map((r) => (
              <button key={r || 'all'} className={`chip ${filter === r ? 'active' : ''}`} onClick={() => setFilter(r)}>
                {r === '' ? `All (${users.length})` : r === 'PENDING' ? `Pending (${pending.length})` : r[0] + r.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? <EmptyState icon="users" title="No users match" /> : (
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead>
              <tbody>
                {shown.map((u) => {
                  const st = status(u);
                  return (
                    <tr key={u.id}>
                      <td><div className="row" style={{ gap: '.6rem', flexWrap: 'nowrap' }}>
                        <span className="avatar" style={{ width: 30, height: 30, fontSize: '.72rem' }}>{initials(u.fullName)}</span>
                        <span className="cell-title">{u.fullName}</span>
                      </div></td>
                      <td className="mono small">{u.username}</td>
                      <td>{u.email}</td>
                      <td><span className={`badge ${ROLE_TONE[u.role]}`}>{u.role[0] + u.role.slice(1).toLowerCase()}</span></td>
                      <td>
                        <span className={`badge ${STATUS_BADGE[st].cls}`}>{STATUS_BADGE[st].label}</span>
                        {u.reviewedBy && <div className="cell-sub">by {u.reviewedBy}</div>}
                      </td>
                      <td><div className="table-actions">
                        {st === 'PENDING' && <>
                          <button className="btn small danger" disabled={busyId === u.id} onClick={() => decide(u, false)}>Reject</button>
                          <button className="btn small success" disabled={busyId === u.id} onClick={() => decide(u, true)}>Approve</button>
                        </>}
                        {st === 'REJECTED' && <button className="btn small" disabled={busyId === u.id} onClick={() => decide(u, true)}>Approve</button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {creating && <CreateUserModal onClose={() => setCreating(false)} onCreated={(name, role) => {
        toast('success', `${role[0] + role.slice(1).toLowerCase()} account “${name}” created`);
        setCreating(false);
        load();
      }} />}
      {dialog}
    </>
  );
}

function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: (username: string, role: Role) => void }) {
  const [form, setForm] = useState<RegisterForm & { role: Role }>({
    fullName: '', username: '', email: '', password: '', confirmPassword: '', role: 'FACULTY',
  });
  const [errors, setErrors] = useState<Errors<RegisterForm>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof RegisterForm) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const v = validateRegister(form);
    setErrors(v);
    setServerError('');
    if (hasErrors(v)) return;
    setBusy(true);
    try {
      await api.post('/auth/users', { fullName: form.fullName, username: form.username, email: form.email, password: form.password, role: form.role });
      onCreated(form.username, form.role);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Create account" onClose={onClose} footer={
      <>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={() => submit()} disabled={busy}><Icon name="check" size={16} /> {busy ? 'Creating...' : 'Create account'}</button>
      </>
    }>
      <form onSubmit={submit} noValidate>
        {serverError && <div className="alert error" role="alert"><Icon name="alert" /> {serverError}</div>}
        <p className="hint" style={{ marginBottom: '1rem' }}>Accounts created by an administrator are active immediately; no approval is needed.</p>
        <div className="field">
          <label>Role</label>
          <div className="seg">
            {(['FACULTY', 'STUDENT', 'ADMIN'] as Role[]).map((r) => (
              <button key={r} type="button" className={form.role === r ? 'active' : ''} onClick={() => setForm({ ...form, role: r })}>
                {r[0] + r.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
        <Field label="Full name" error={errors.fullName}><input value={form.fullName} onChange={set('fullName')} autoFocus /></Field>
        <div className="form-grid">
          <Field label="Username" error={errors.username}><input value={form.username} onChange={set('username')} /></Field>
          <Field label="Email" error={errors.email}><input value={form.email} onChange={set('email')} /></Field>
          <Field label="Password" error={errors.password}><input type="password" value={form.password} onChange={set('password')} /></Field>
          <Field label="Confirm password" error={errors.confirmPassword}><input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} /></Field>
        </div>
      </form>
    </Modal>
  );
}
