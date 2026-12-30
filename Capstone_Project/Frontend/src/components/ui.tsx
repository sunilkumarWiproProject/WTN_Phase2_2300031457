import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';

/* ---------------------------------------------------------------- page header */

export function PageHeader({ title, subtitle, actions, step }: {
  title: string; subtitle?: string; actions?: ReactNode; step?: string;
}) {
  return (
    <div className="page-header">
      <div>
        {step && <div className="eyebrow">{step}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- empty state */

export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={28} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------- stat card */

export function StatCard({ icon, label, value, tone = 'indigo', hint }: {
  icon: string; label: string; value: ReactNode; tone?: 'indigo' | 'green' | 'amber' | 'rose' | 'sky'; hint?: string;
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon name={icon} size={20} /></div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- workflow (clear project flow) */

export interface FlowStep {
  title: string;
  text: string;
  icon: string;
  to?: string;
  done?: boolean;
  meta?: string;
}

/** Numbered, connected steps that show where the user is in the overall process. */
export function Workflow({ steps }: { steps: FlowStep[] }) {
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="workflow">
      {steps.map((s, i) => {
        const state = s.done ? 'done' : i === current ? 'current' : 'todo';
        const body = (
          <>
            <span className="wf-num">{s.done ? <Icon name="check" size={16} /> : i + 1}</span>
            <span className="wf-body">
              <span className="wf-title"><Icon name={s.icon} size={16} /> {s.title}</span>
              <span className="wf-text">{s.text}</span>
              {s.meta && <span className="wf-meta">{s.meta}</span>}
            </span>
          </>
        );
        return (
          <li key={s.title} className={`wf-step ${state}`}>
            {s.to ? <Link to={s.to}>{body}</Link> : <div>{body}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- badge */

const PHASE_LABEL: Record<string, string> = { DRAFT: 'Draft', UPCOMING: 'Upcoming', OPEN: 'Open now', CLOSED: 'Closed' };
export function PhaseBadge({ phase }: { phase: string }) {
  return <span className={`badge phase-${phase.toLowerCase()}`}>{PHASE_LABEL[phase] ?? phase}</span>;
}

/* ---------------------------------------------------------------- modal + confirm */

export function Modal({ title, onClose, children, footer, wide }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

interface ConfirmOptions { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean }

export function ConfirmDialog({ options, onResult }: { options: ConfirmOptions; onResult: (ok: boolean) => void }) {
  return (
    <Modal title={options.title} onClose={() => onResult(false)} footer={
      <>
        <button className="btn ghost" onClick={() => onResult(false)}>Cancel</button>
        <button className={`btn ${options.danger ? 'danger-solid' : 'primary'}`} onClick={() => onResult(true)} autoFocus>
          {options.confirmLabel ?? 'Confirm'}
        </button>
      </>
    }>
      <div className="confirm-text">{options.message}</div>
    </Modal>
  );
}

/** Promise-based confirm: `if (await confirm({...})) ...` */
export function useConfirm() {
  const [state, setState] = useState<{ options: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);
  const confirm = useCallback((options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => setState({ options, resolve })), []);
  const dialog = state ? (
    <ConfirmDialog options={state.options} onResult={(ok) => { state.resolve(ok); setState(null); }} />
  ) : null;
  return { confirm, dialog };
}

/* ---------------------------------------------------------------- toasts */

type Toast = { id: number; kind: 'success' | 'error' | 'info'; text: string };
const ToastContext = createContext<(kind: Toast['kind'], text: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            <Icon name={t.kind === 'success' ? 'checkCircle' : t.kind === 'error' ? 'alert' : 'info'} />
            <span>{t.text}</span>
            <button className="icon-btn" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------------------------------------------------------------- misc */

export function Spinner({ label = 'Loading...' }: { label?: string }) {
  return <div className="spinner-wrap"><span className="spinner" /> {label}</div>;
}

export function ScoreRing({ percentage, grade, size = 120 }: { percentage: number; grade?: string; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const tone = percentage >= 75 ? '#16a34a' : percentage >= 40 ? '#d97706' : '#dc2626';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="score-ring" role="img" aria-label={`${percentage}%`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#eef0f6" strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={tone} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={`${(Math.min(100, percentage) / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y={grade ? 58 : 66} textAnchor="middle" className="ring-value">{Math.round(percentage)}%</text>
      {grade && <text x="60" y="80" textAnchor="middle" className="ring-grade">Grade {grade}</text>}
    </svg>
  );
}
