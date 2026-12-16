import type { AttemptRecord } from '../practice/model/attempts.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';

/** Judged attempts per calendar day, in the learner's own time zone. */
export function perDay(attempts: ReadonlyArray<AttemptRecord>): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const a of attempts) {
    const k = localDate(new Date(a.at));
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/** A set of days, or a map keyed by them. */
interface Days {
  has(day: string): boolean;
  keys(): Iterable<string>;
}

/** The days that count for a streak: those with at least one problem passed. */
export const wonDays = (attempts: ReadonlyArray<AttemptRecord>): ReadonlySet<string> => new Set(perDay(attempts.filter((a) => a.verdict === 'passed')).keys());

/** How many different problems were submitted on each day. */
export function problemsPerDay(attempts: ReadonlyArray<AttemptRecord>): ReadonlyMap<string, number> {
  const seen = new Map<string, Set<string>>();
  for (const a of attempts) {
    const k = localDate(new Date(a.at));
    const set = seen.get(k) ?? new Set<string>();
    seen.set(k, set.add(`${a.studio}/${a.problemId}`));
  }
  return new Map([...seen].map(([k, set]) => [k, set.size]));
}

/** Days in a row up to today, or to yesterday while today is not over. The same count as `streakDays`, from days alone. */
export function currentStreak(days: Days, now: Date = new Date()): number {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDate(at))) at.setDate(at.getDate() - 1);
  let n = 0;
  while (days.has(localDate(at))) {
    n += 1;
    at.setDate(at.getDate() - 1);
  }
  return n;
}

/** The most days in a row with anything on them. */
export function longestStreak(days: Days): number {
  let best = 0;
  for (const k of days.keys()) {
    const d = new Date(`${k}T12:00:00`);
    d.setDate(d.getDate() - 1);
    if (days.has(localDate(d))) continue; // not the first day of its run
    let n = 0;
    const at = new Date(`${k}T12:00:00`);
    while (days.has(localDate(at))) {
      n += 1;
      at.setDate(at.getDate() + 1);
    }
    best = Math.max(best, n);
  }
  return best;
}
