import { useEffect, useRef, useState } from 'react';
import { formatSeconds } from '../utils/format';
import { Icon } from './Icon';

/** Countdown to an absolute deadline (ms since epoch). Calls onExpire once when it reaches zero. */
export function Timer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.round((deadline - Date.now()) / 1000)));
  const fired = useRef(false);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    const tick = () => {
      const s = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !fired.current) {
        fired.current = true;
        expire.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [deadline]);

  const level = left <= 60 ? 'critical' : left <= 300 ? 'warning' : '';
  return (
    <span className={`timer ${level}`} role="timer" aria-live={left <= 60 ? 'assertive' : 'off'} title="Time left">
      <Icon name="clock" size={16} /> {formatSeconds(left)}
    </span>
  );
}
