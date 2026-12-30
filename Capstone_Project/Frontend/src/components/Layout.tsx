import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Role } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { PENDING_CHANGED } from '../pages/UsersPage';
import { Icon } from './Icon';

interface NavItem { to: string; label: string; icon: string; roles?: Role[]; end?: boolean }

// Order of the menu follows the order of the process, so the flow reads top to bottom.
const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/users', label: 'Users', icon: 'users', roles: ['ADMIN'] },
  { to: '/questions', label: 'Question Bank', icon: 'book', roles: ['FACULTY', 'ADMIN'] },
  { to: '/exams', label: 'Examinations', icon: 'clipboard' },
  { to: '/results', label: 'Results & Analytics', icon: 'chart' },
];

const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Administrator', FACULTY: 'Faculty', STUDENT: 'Student' };

/** Number of faculty registrations waiting for approval (admins only). */
function usePendingApprovals(enabled: boolean) {
  const [count, setCount] = useState(0);
  const location = useLocation();
  useEffect(() => {
    if (!enabled) return;
    const load = () => api.get<unknown[]>('/auth/users/pending').then((r) => setCount(r.data.length)).catch(() => {});
    load();
    window.addEventListener(PENDING_CHANGED, load);
    const id = window.setInterval(load, 30000);
    return () => { window.removeEventListener(PENDING_CHANGED, load); window.clearInterval(id); };
  }, [enabled, location.pathname]);
  return count;
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV.filter((n) => !n.roles || (user && n.roles.includes(user.role)));
  const pending = usePendingApprovals(user?.role === 'ADMIN');

  async function doLogout() {
    await logout();
    navigate('/login');
  }

  const initials = (user?.fullName ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Icon name="award" size={20} /></span>
          <span>
            <strong>ExamPortal</strong>
            <small>Online Assessment System</small>
          </span>
        </div>
        <nav className="side-nav">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              <Icon name={n.icon} /> <span>{n.label}</span>
              {n.to === '/users' && pending > 0 && <em className="nav-count" title={`${pending} faculty awaiting approval`}>{pending}</em>}
            </NavLink>
          ))}
        </nav>
        <div className="side-user">
          <NavLink to="/account" className="side-user-link" title="My account and password">
            <span className="avatar">{initials}</span>
            <span className="side-user-text">
              <strong>{user?.fullName}</strong>
              <small>{user ? ROLE_LABEL[user.role] : ''} · My account</small>
            </span>
          </NavLink>
          <button className="icon-btn light" onClick={doLogout} aria-label="Logout" title="Logout">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
