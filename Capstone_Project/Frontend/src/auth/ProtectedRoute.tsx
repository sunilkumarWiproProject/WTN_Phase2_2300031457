import { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../api/types';
import { EmptyState, Spinner } from '../components/ui';
import ForcePasswordChangePage from '../pages/ForcePasswordChangePage';
import { useAuth } from './AuthContext';

/** Renders children only for a logged-in user with one of the allowed roles. */
export function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Nothing else is usable until the initial password is replaced (the API blocks it too).
  if (user.mustChangePassword) return <ForcePasswordChangePage />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="card">
        <EmptyState icon="shield" title="Access denied"
                    text={`This page is for ${roles.join(' / ').toLowerCase()} accounts. You are signed in as ${user.role.toLowerCase()}.`}
                    action={<Link className="btn primary" to="/">Back to dashboard</Link>} />
      </div>
    );
  }
  return <>{children}</>;
}
