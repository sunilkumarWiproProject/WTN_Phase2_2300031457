import { useAuth } from '../auth/AuthContext';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { Icon } from '../components/Icon';
import { PageHeader, useToast } from '../components/ui';
import { formatDateTime } from '../utils/format';

const ROLE_LABEL = { ADMIN: 'Administrator', FACULTY: 'Faculty', STUDENT: 'Student' } as const;

/** Profile details and password change for the signed-in user. */
export default function AccountPage() {
  const { user } = useAuth();
  const toast = useToast();
  if (!user) return null;
  const initials = user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <PageHeader step="Account" title="My Account" subtitle="Your profile and sign-in security." />
      <div className="grid grid-2">
        <section className="card">
          <div className="profile-head">
            <span className="avatar lg">{initials}</span>
            <div>
              <h2>{user.fullName}</h2>
              <span className="badge indigo">{ROLE_LABEL[user.role]}</span>
            </div>
          </div>
          <dl className="details">
            <div><dt>Username</dt><dd className="mono">{user.username}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Role</dt><dd>{ROLE_LABEL[user.role]}</dd></div>
            <div><dt>Member since</dt><dd>{formatDateTime(user.createdAt)}</dd></div>
            <div><dt>Password last changed</dt><dd>{user.passwordChangedAt ? formatDateTime(user.passwordChangedAt) : 'Never'}</dd></div>
          </dl>
        </section>

        <section className="card">
          <div className="card-head">
            <div><h2>Change password</h2><p>Use at least 8 characters with letters and a digit.</p></div>
            <Icon name="lock" />
          </div>
          <ChangePasswordForm onChanged={() => toast('success', 'Your password has been changed')} />
        </section>
      </div>
    </>
  );
}
