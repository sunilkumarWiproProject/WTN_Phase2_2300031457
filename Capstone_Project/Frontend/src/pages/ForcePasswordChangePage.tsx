import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthHero, AuthMobileBrand } from '../components/AuthHero';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { Icon } from '../components/Icon';
import { useToast } from '../components/ui';

/**
 * Shown instead of every protected page while the account still uses its initial password
 * (the seeded administrator). The backend enforces the same rule for every API call.
 */
export default function ForcePasswordChangePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <div className="auth-shell">
      <AuthHero />
      <section className="auth-panel">
        <div className="auth-stack">
          <AuthMobileBrand />
          <div className="auth-card">
            <span className="auth-icon amber"><Icon name="lock" size={22} /></span>
            <h2>Set a new password</h2>
            <p className="lead">
              Welcome, {user?.fullName}. You are signed in with the initial administrator password.
              Replace it with your own before continuing.
            </p>
            <ChangePasswordForm submitLabel="Save and continue"
                                onChanged={() => { toast('success', 'Password updated. Welcome to ExamPortal.'); navigate('/', { replace: true }); }} />
            <p className="auth-foot">
              Not you? <button type="button" className="link-btn" onClick={async () => { await logout(); navigate('/login'); }}>Sign out</button>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
