import { accept, isRecord, readLocal, reject, removeLocal, writeLocal, type Decoder } from '@odyssey/persistence';
import { localDate } from '../../studios/dsa/bank/bankStore.js';

/**
 * One record per attempt, across every studio (STUDIO-DEPTH-PLAN 3.5).
 *
 * Framework-free on purpose: the plan's home for this is `packages/progress`, which this
 * workstream may not edit. Everything here imports only `@odyssey/persistence` and one date
 * helper, so it can move into that package unchanged.
 *
 * Every field is a fact the caller observed. Nothing is inferred: `verdict` is the judge's
 * result passed in, never a guess, and `not-judged` exists so a self-assessed attempt is never
 * stored as if a judge had passed it.
 */

export const STUDIOS = ['sql', 'dsa', 'programming', 'system-design', 'lld', 'engineering'] as const;
export type Studio = (typeof STUDIOS)[number];

export const VERDICTS = ['passed', 'failed', 'not-judged'] as const;
export type Verdict = (typeof VERDICTS)[number];

export type AttemptMode = 'timed' | 'untimed';

export interface AttemptRecord {
  readonly studio: Studio;
  readonly problemId: string;
  /** `null` where a studio has no language (an SD design, a SQL query is always SQL). */
  readonly language: string | null;
  /** ISO time the attempt ended. */
  readonly at: string;
  /** Wall time spent, in milliseconds, excluding paused time. */
  readonly timeMs: number;
  readonly hintsUsed: number;
  readonly verdict: Verdict;
  readonly mode: AttemptMode;
  /** The account signed in at the time. Absent without accounts, and in records made before them. */
  readonly by?: string;
}

export interface AttemptLog {
  readonly version: number;
  readonly attempts: ReadonlyArray<AttemptRecord>;
}

export const ATTEMPTS_KEY = 'odyssey:attempts';
export const ATTEMPTS_VERSION = 1;
/** Oldest go first past this; the UI that records says so. */
export const MAX_ATTEMPTS = 2000;
export const EMPTY_LOG: AttemptLog = { version: ATTEMPTS_VERSION, attempts: [] };

const isOneOf = <T extends string>(list: ReadonlyArray<T>, v: unknown): v is T =>
  typeof v === 'string' && (list as ReadonlyArray<string>).includes(v);

function decodeRecord(x: unknown, i: number): AttemptRecord | string {
  if (!isRecord(x)) return `Attempt ${String(i)} is not an object.`;
  const { studio, problemId, language, at, timeMs, hintsUsed, verdict, mode, by } = x;
  if (!isOneOf(STUDIOS, studio)) return `Attempt ${String(i)} names a studio this build does not know.`;
  if (typeof problemId !== 'string' || problemId === '' || problemId.length > 200) return `Attempt ${String(i)} has no readable problem id.`;
  if (language !== null && typeof language !== 'string') return `Attempt ${String(i)} has a language that is not text.`;
  if (typeof at !== 'string' || Number.isNaN(Date.parse(at))) return `Attempt ${String(i)} has no readable time.`;
  if (typeof timeMs !== 'number' || !Number.isFinite(timeMs) || timeMs < 0) return `Attempt ${String(i)} has an impossible duration.`;
  if (typeof hintsUsed !== 'number' || !Number.isInteger(hintsUsed) || hintsUsed < 0) return `Attempt ${String(i)} has an impossible hint count.`;
  if (!isOneOf(VERDICTS, verdict)) return `Attempt ${String(i)} has a verdict this build does not know.`;
  if (mode !== 'timed' && mode !== 'untimed') return `Attempt ${String(i)} has an unknown mode.`;
  if (by !== undefined && typeof by !== 'string') return `Attempt ${String(i)} names an account that is not text.`;
  return { studio, problemId, language, at, timeMs, hintsUsed, verdict, mode, ...(by === undefined ? {} : { by }) };
}

/**
 * Versioned decode. The version is checked first so a record written by a NEWER build is
 * reported as such rather than as damage — and never overwritten by this older one.
 * A migration for version n → n+1 goes in `MIGRATIONS`; there are none yet because version 1
 * is the first shape.
 */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {};

export const decodeAttempts: Decoder<AttemptLog> = (raw) => {
  if (!isRecord(raw)) return reject('The stored attempt history is not an object.');
  let body: Record<string, unknown> = raw;
  const first = body['version'];
  if (typeof first !== 'number' || !Number.isInteger(first)) return reject('The stored attempt history has no version.');
  let v: number = first;
  if (v > ATTEMPTS_VERSION) return reject(`The attempt history was written by a newer version of Odyssey (format ${String(v)}).`);
  while (v < ATTEMPTS_VERSION) {
    const step = MIGRATIONS[v];
    if (step === undefined) return reject(`The attempt history is in format ${String(v)}, which this build cannot upgrade.`);
    body = step(body);
    v = body['version'] as number;
  }
  const list = body['attempts'];
  if (!Array.isArray(list)) return reject('The stored attempt history has no list of attempts.');
  if (list.length > MAX_ATTEMPTS) return reject('The stored attempt history holds more than this build keeps.');
  const attempts: AttemptRecord[] = [];
  for (const [i, x] of (list as unknown[]).entries()) {
    const r = decodeRecord(x, i);
    if (typeof r === 'string') return reject(r);
    attempts.push(r);
  }
  return accept({ version: ATTEMPTS_VERSION, attempts });
};

export type AttemptsLoad =
  | { readonly kind: 'empty'; readonly log: AttemptLog }
  | { readonly kind: 'restored'; readonly log: AttemptLog }
  /** Stored data could not be read. It is left in place, and writes are refused until the learner chooses to start over. */
  | { readonly kind: 'unreadable'; readonly detail: string; readonly log: AttemptLog };

export function loadAttempts(key: string = ATTEMPTS_KEY): AttemptsLoad {
  const d = readLocal(key, decodeAttempts);
  switch (d.kind) {
    case 'absent':
      return { kind: 'empty', log: EMPTY_LOG };
    case 'ok':
      return { kind: 'restored', log: d.value };
    case 'malformed':
    case 'unavailable':
      return { kind: 'unreadable', detail: d.detail, log: EMPTY_LOG };
  }
}

export function saveAttempts(log: AttemptLog, key: string = ATTEMPTS_KEY): 'written' | 'refused' {
  return writeLocal(key, log);
}

export function discardAttempts(key: string = ATTEMPTS_KEY): void {
  removeLocal(key);
}

/** Append one attempt, oldest dropped past MAX_ATTEMPTS. Pure. */
export function withAttempt(log: AttemptLog, a: AttemptRecord): AttemptLog {
  const attempts = [...log.attempts, a];
  return { version: ATTEMPTS_VERSION, attempts: attempts.slice(-MAX_ATTEMPTS) };
}

/* ------------------------------------------------------------------ selectors */

export interface StudioCounts {
  readonly attempts: number;
  /** Distinct problems with at least one attempt. */
  readonly problemsTried: number;
  /** Distinct problems with at least one `passed` verdict. */
  readonly problemsPassed: number;
}

export function countsByStudio(attempts: ReadonlyArray<AttemptRecord>): Readonly<Record<Studio, StudioCounts>> {
  const tried = new Map<Studio, Set<string>>();
  const passed = new Map<Studio, Set<string>>();
  const n = new Map<Studio, number>();
  for (const a of attempts) {
    n.set(a.studio, (n.get(a.studio) ?? 0) + 1);
    (tried.get(a.studio) ?? tried.set(a.studio, new Set()).get(a.studio))?.add(a.problemId);
    if (a.verdict === 'passed') (passed.get(a.studio) ?? passed.set(a.studio, new Set()).get(a.studio))?.add(a.problemId);
  }
  const out = {} as Record<Studio, StudioCounts>;
  for (const s of STUDIOS) {
    out[s] = { attempts: n.get(s) ?? 0, problemsTried: tried.get(s)?.size ?? 0, problemsPassed: passed.get(s)?.size ?? 0 };
  }
  return out;
}

/**
 * Consecutive calendar days, in the learner's own time zone, with at least one problem passed,
 * ending today — or yesterday, so a streak is not shown as broken before today is over.
 * A plain count; the UI presents it as a fact, never a reward.
 */
export function streakDays(attempts: ReadonlyArray<AttemptRecord>, now: Date = new Date()): number {
  // A try that did not pass does not keep a streak (owner, 2026-12-16).
  const days = new Set(attempts.filter((a) => a.verdict === 'passed').map((a) => localDate(new Date(a.at))));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDate(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (days.has(localDate(cursor))) {
    n += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export function lastAttempted(attempts: ReadonlyArray<AttemptRecord>, studio?: Studio): AttemptRecord | null {
  let best: AttemptRecord | null = null;
  for (const a of attempts) {
    if (studio !== undefined && a.studio !== studio) continue;
    if (best === null || a.at >= best.at) best = a;
  }
  return best;
}

/**
 * The order to recommend from. Someone who has not passed anything in this studio yet is offered
 * an Easy problem first, never whatever happens to head the list; after a first pass, the list's
 * own order. Order within each group is the list's.
 */
export function startingOrder<T>(attempts: ReadonlyArray<AttemptRecord>, studio: Studio, items: ReadonlyArray<T>, isEasy: (item: T) => boolean): ReadonlyArray<T> {
  if (attempts.some((a) => a.studio === studio && a.verdict === 'passed')) return items;
  return [...items.filter(isEasy), ...items.filter((i) => !isEasy(i))];
}

/**
 * The first problem in the studio's own catalogue order that has no `passed` attempt.
 * `catalogue` is supplied by the caller; nothing is invented. `null` when the catalogue is
 * empty or every problem in it has passed.
 */
export function nextRecommended(
  attempts: ReadonlyArray<AttemptRecord>,
  studio: Studio,
  catalogue: ReadonlyArray<string>,
): string | null {
  const solved = new Set(attempts.filter((a) => a.studio === studio && a.verdict === 'passed').map((a) => a.problemId));
  return catalogue.find((id) => !solved.has(id)) ?? null;
}
