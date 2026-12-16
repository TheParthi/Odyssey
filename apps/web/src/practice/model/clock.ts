/**
 * The timed session's clock, as plain data. Elapsed time is computed from timestamps rather
 * than by counting ticks, so a throttled background tab or a slow device cannot make the clock
 * lose time: the interval only decides how often the display refreshes.
 */

export type ClockStatus = 'idle' | 'running' | 'paused' | 'ended';
export type EndReason = 'time-up' | 'finished' | 'stopped';

export interface Clock {
  readonly status: ClockStatus;
  readonly limitMs: number;
  /** Time banked from earlier running spans. */
  readonly bankedMs: number;
  /** When the current running span began (epoch ms), or null when not running. */
  readonly since: number | null;
  readonly endReason: EndReason | null;
  readonly pauses: number;
}

export const idleClock = (limitMs: number): Clock => ({ status: 'idle', limitMs, bankedMs: 0, since: null, endReason: null, pauses: 0 });

export function elapsed(c: Clock, now: number): number {
  const live = c.status === 'running' && c.since !== null ? now - c.since : 0;
  return Math.min(c.limitMs, c.bankedMs + Math.max(0, live));
}

export const remaining = (c: Clock, now: number): number => Math.max(0, c.limitMs - elapsed(c, now));

export type ClockAction =
  | { readonly type: 'start'; readonly now: number; readonly limitMs?: number }
  | { readonly type: 'pause'; readonly now: number }
  | { readonly type: 'resume'; readonly now: number }
  | { readonly type: 'tick'; readonly now: number }
  | { readonly type: 'end'; readonly now: number; readonly reason: EndReason };

export function clockReducer(c: Clock, a: ClockAction): Clock {
  switch (a.type) {
    case 'start':
      return c.status === 'idle' ? { ...c, status: 'running', since: a.now, limitMs: a.limitMs ?? c.limitMs } : c;
    case 'pause':
      return c.status === 'running' ? { ...c, status: 'paused', bankedMs: elapsed(c, a.now), since: null, pauses: c.pauses + 1 } : c;
    case 'resume':
      return c.status === 'paused' ? { ...c, status: 'running', since: a.now } : c;
    case 'tick':
      return c.status === 'running' && elapsed(c, a.now) >= c.limitMs
        ? { ...c, status: 'ended', bankedMs: c.limitMs, since: null, endReason: 'time-up' }
        : c;
    case 'end':
      return c.status === 'running' || c.status === 'paused'
        ? { ...c, status: 'ended', bankedMs: elapsed(c, a.now), since: null, endReason: a.reason }
        : c;
  }
}

/** m:ss, or h:mm:ss past an hour. Tabular in the UI. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${ss}` : `${String(m)}:${ss}`;
}

/** "12 min 5 s" — for summaries and screen readers, where "12:05" is ambiguous. */
export function spokenDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${String(h)} h`);
  if (m > 0) parts.push(`${String(m)} min`);
  if (s > 0 || parts.length === 0) parts.push(`${String(s)} s`);
  return parts.join(' ');
}

export interface Phase {
  readonly id: string;
  readonly label: string;
  /** The caller's planned minutes for this phase at the caller's own total. */
  readonly minutes: number;
}

/**
 * Scale the caller's phase plan to the duration the learner picked, in whole minutes, keeping
 * the total exact (largest-remainder rounding). Each phase keeps at least one minute.
 */
export function scalePhases(phases: ReadonlyArray<Phase>, totalMinutes: number): Phase[] {
  const planned = phases.reduce((n, p) => n + Math.max(0, p.minutes), 0);
  if (phases.length === 0 || planned <= 0) return [...phases];
  if (planned === totalMinutes) return [...phases];
  const raw = phases.map((p) => (Math.max(0, p.minutes) / planned) * totalMinutes);
  const floored = raw.map((x) => Math.max(1, Math.floor(x)));
  let left = totalMinutes - floored.reduce((n, x) => n + x, 0);
  const order = raw.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r);
  for (let k = 0; left > 0 && order.length > 0; k = (k + 1) % order.length) {
    const o = order[k];
    if (o === undefined) break;
    floored[o.i] = (floored[o.i] ?? 0) + 1;
    left -= 1;
  }
  return phases.map((p, i) => ({ ...p, minutes: floored[i] ?? p.minutes }));
}
