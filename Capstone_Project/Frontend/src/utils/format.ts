/** 3725 -> "01:02:05", 65 -> "01:05" */
export function formatSeconds(total: number): string {
  const t = Math.max(0, Math.floor(total));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
}

/** Value for <input type="datetime-local"> in local time. */
export function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export type ExamPhase = 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';

export function examPhase(status: string, start?: string, end?: string, now = Date.now()): ExamPhase {
  if (status !== 'SCHEDULED' || !start || !end) return 'DRAFT';
  if (now < new Date(start).getTime()) return 'UPCOMING';
  if (now >= new Date(end).getTime()) return 'CLOSED';
  return 'OPEN';
}
