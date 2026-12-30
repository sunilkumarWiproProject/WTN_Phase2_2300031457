import { cloneElement, ReactElement, ReactNode, useId } from 'react';
import { Icon } from './Icon';

/**
 * Label + input + error message, wired up for accessibility (label/for, aria-invalid).
 * Optional `icon` (leading) and `trailing` (e.g. a show-password button) wrap the input
 * without breaking the label-to-input association.
 */
export function Field({ label, error, children, icon, trailing, hint }: {
  label: string; error?: string; children: ReactElement; icon?: string; trailing?: ReactNode; hint?: ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const control = cloneElement(children, {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  });
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {icon || trailing ? (
        <div className={`input-wrap${icon ? ' has-icon' : ''}${trailing ? ' has-trailing' : ''}`}>
          {icon && <Icon name={icon} size={17} className="input-icon" />}
          {control}
          {trailing && <span className="input-trailing">{trailing}</span>}
        </div>
      ) : control}
      {error ? <span id={errorId} className="field-error"><Icon name="alert" size={13} /> {error}</span> : hint}
    </div>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="icon-btn" onClick={onToggle} aria-label={shown ? 'Hide password' : 'Show password'}
            title={shown ? 'Hide password' : 'Show password'}>
      <Icon name={shown ? 'eyeOff' : 'eye'} size={17} />
    </button>
  );
}
