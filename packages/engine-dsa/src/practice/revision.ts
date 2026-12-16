/**
 * D-7 revision queue: spaced repetition from pass/fail history. Pure logic; the screen is A's.
 *
 * Each problem's history (attempts with a time and a pass/fail) is replayed through an SM-2 style
 * rule, simplified to what the judge can actually tell us:
 * - a pass grows the interval (1 day, then 3, then × ease) and nudges ease up a little when it was
 *   clean (first try in that review);
 * - a fail sends the interval back to 1 day and lowers ease (never below 1.3);
 * - several attempts on the same day count as one review: the day's result is its last attempt,
 *   and "clean" means the first attempt that day passed.
 * The queue is everything due by `now`, most overdue (relative to its interval) first; problems
 * that have never passed come before ones that have. Time is passed in, never read.
 */

export const DAY_MS = 86_400_000;

export interface Attempt {
  /** Wall time, ms. */
  readonly at: number;
  readonly passed: boolean;
}

export interface Schedule {
  readonly id: string;
  /** Reviews counted (days with attempts). */
  readonly reviews: number;
  /** Passing reviews in a row, up to the last one. */
  readonly streak: number;
  readonly ease: number;
  readonly intervalDays: number;
  /** When it is next due, ms. */
  readonly dueAt: number;
  readonly lastAt: number;
  readonly everPassed: boolean;
  readonly lapses: number;
}

const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_INTERVAL_DAYS = 180;

/** Group attempts into reviews by day (in the learner's time zone offset, minutes east of UTC). */
function reviewsOf(attempts: ReadonlyArray<Attempt>, tzOffsetMin: number): Array<{ at: number; passed: boolean; clean: boolean }> {
  const sorted = [...attempts].filter((a) => Number.isFinite(a.at)).sort((a, b) => a.at - b.at);
  const out: Array<{ at: number; passed: boolean; clean: boolean; day: number }> = [];
  for (const a of sorted) {
    const day = Math.floor((a.at + tzOffsetMin * 60_000) / DAY_MS);
    const last = out[out.length - 1];
    if (last !== undefined && last.day === day) {
      last.at = a.at;
      last.passed = a.passed;
    } else out.push({ at: a.at, passed: a.passed, clean: a.passed, day });
  }
  return out;
}

export function scheduleOf(id: string, attempts: ReadonlyArray<Attempt>, opts: { readonly tzOffsetMin?: number } = {}): Schedule | null {
  const reviews = reviewsOf(attempts, opts.tzOffsetMin ?? 0);
  if (reviews.length === 0) return null;
  let ease = START_EASE;
  let interval = 0;
  let streak = 0;
  let lapses = 0;
  let everPassed = false;
  for (const r of reviews) {
    if (r.passed) {
      everPassed = true;
      streak++;
      interval = streak === 1 ? 1 : streak === 2 ? 3 : Math.min(MAX_INTERVAL_DAYS, Math.round(interval * ease));
      ease = r.clean ? ease + 0.1 : Math.max(MIN_EASE, ease - 0.15);
    } else {
      if (streak > 0 || everPassed) lapses++;
      streak = 0;
      interval = 1;
      ease = Math.max(MIN_EASE, ease - 0.2);
    }
  }
  const last = reviews[reviews.length - 1];
  const lastAt = last === undefined ? 0 : last.at;
  return { id, reviews: reviews.length, streak, ease: Math.round(ease * 100) / 100, intervalDays: interval, dueAt: lastAt + interval * DAY_MS, lastAt, everPassed, lapses };
}

export interface QueueItem {
  readonly schedule: Schedule;
  /** How late it is, in intervals (0 = due exactly now). */
  readonly overdue: number;
}

export function revisionQueue(history: Readonly<Record<string, ReadonlyArray<Attempt>>>, now: number, opts: { readonly limit?: number; readonly tzOffsetMin?: number } = {}): ReadonlyArray<QueueItem> {
  const items: QueueItem[] = [];
  for (const [id, attempts] of Object.entries(history)) {
    const s = scheduleOf(id, attempts, opts);
    if (s === null || s.dueAt > now) continue;
    items.push({ schedule: s, overdue: (now - s.dueAt) / (s.intervalDays * DAY_MS) });
  }
  items.sort((a, b) => Number(a.schedule.everPassed) - Number(b.schedule.everPassed) || b.overdue - a.overdue || a.schedule.id.localeCompare(b.schedule.id));
  return opts.limit === undefined ? items : items.slice(0, Math.max(0, opts.limit));
}

/** When the next problem comes due after `now` (for "next review in 3 h"), or null if none is scheduled. */
export function nextDue(history: Readonly<Record<string, ReadonlyArray<Attempt>>>, now: number, opts: { readonly tzOffsetMin?: number } = {}): number | null {
  let best: number | null = null;
  for (const [id, attempts] of Object.entries(history)) {
    const s = scheduleOf(id, attempts, opts);
    if (s !== null && s.dueAt > now && (best === null || s.dueAt < best)) best = s.dueAt;
  }
  return best;
}
