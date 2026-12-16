import { accept, isRecord, reject, type Decoder } from '@odyssey/persistence';
import type { AttemptRecord } from '../practice/model/attempts.js';
import { perDay, wonDays } from '../profile/days.js';

/**
 * The summary of somebody's practice that the person who runs Odyssey can see (ADR-0018). This file
 * is the whole list of what it holds: days, problems passed, the last tries, the last place opened.
 * No code, no query, no note, no draft, no answer.
 */
export interface Try {
  readonly studio: string;
  readonly problem: string;
  readonly at: string;
  readonly verdict: AttemptRecord['verdict'];
}

export interface Place {
  readonly studio: string;
  /** As in the address: `problem-t0002`, or a lesson's id. */
  readonly lesson: string;
  readonly at: string;
}

export interface Summary {
  /** Judged tries for each day, `YYYY-MM-DD` in the learner's own calendar. */
  readonly days: Readonly<Record<string, number>>;
  /** The days with at least one problem passed: what a streak is counted from. */
  readonly won: ReadonlyArray<string>;
  /** The problems passed, by studio. */
  readonly solved: Readonly<Record<string, ReadonlyArray<string>>>;
  /** The latest try at each of the last few problems, newest first. */
  readonly recent: ReadonlyArray<Try>;
  readonly opened: Place | null;
}

export const EMPTY_SUMMARY: Summary = { days: {}, won: [], solved: {}, recent: [], opened: null };

/** Two years: enough for the year's squares and for an honest longest streak. */
const MAX_DAYS = 730;
const MAX_RECENT = 12;
const MAX_SOLVED = 5000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const tidy = (s: Summary): Summary => {
  const seen = new Set<string>();
  const recent = [...s.recent]
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .filter((t) => {
      const k = `${t.studio}/${t.problem}`;
      return !seen.has(k) && seen.add(k);
    })
    .slice(0, MAX_RECENT);
  const sorted = <T>(r: Readonly<Record<string, T>>) => Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1));
  return {
    days: Object.fromEntries(sorted(s.days).slice(-MAX_DAYS)),
    won: [...new Set(s.won)].sort().slice(-MAX_DAYS),
    solved: Object.fromEntries(sorted(s.solved).map(([k, ids]) => [k, [...new Set(ids)].sort().slice(0, MAX_SOLVED)])),
    recent,
    opened: s.opened,
  };
};

export function summarise(attempts: ReadonlyArray<AttemptRecord>, opened: Place | null): Summary {
  const solved: Record<string, string[]> = {};
  for (const a of attempts) if (a.verdict === 'passed') (solved[a.studio] ??= []).push(a.problemId);
  return tidy({
    days: Object.fromEntries(perDay(attempts)),
    won: [...wonDays(attempts)],
    solved,
    recent: attempts.map((a) => ({ studio: a.studio, problem: a.problemId, at: a.at, verdict: a.verdict })),
    opened,
  });
}

/**
 * What this browser knows, added to what was sent before, perhaps from another browser. A day seen by
 * both keeps the larger count: the two may hold the same tries, and adding them would invent some.
 */
export function merge(a: Summary, b: Summary): Summary {
  const days: Record<string, number> = { ...a.days };
  for (const [d, n] of Object.entries(b.days)) days[d] = Math.max(days[d] ?? 0, n);
  const solved: Record<string, ReadonlyArray<string>> = { ...a.solved };
  for (const [s, ids] of Object.entries(b.solved)) solved[s] = [...(solved[s] ?? []), ...ids];
  const opened = a.opened === null ? b.opened : b.opened === null || a.opened.at >= b.opened.at ? a.opened : b.opened;
  return tidy({ days, won: [...a.won, ...b.won], solved, recent: [...a.recent, ...b.recent], opened });
}

const text = (x: unknown, max = 200): x is string => typeof x === 'string' && x !== '' && x.length <= max;
const time = (x: unknown): x is string => text(x, 40) && !Number.isNaN(Date.parse(x));

/** It came over the network and somebody could have written it by hand, so every part is checked. */
export const decodeSummary: Decoder<Summary> = (raw) => {
  if (!isRecord(raw) || raw['v'] !== 1 || 'off' in raw) return reject('Not a summary this version knows.');
  const days: Record<string, number> = {};
  if (isRecord(raw['days'])) for (const [k, n] of Object.entries(raw['days'])) if (DAY.test(k) && typeof n === 'number' && Number.isInteger(n) && n > 0) days[k] = n;
  const won = (Array.isArray(raw['won']) ? (raw['won'] as unknown[]) : []).filter((x): x is string => typeof x === 'string' && DAY.test(x));
  const solved: Record<string, string[]> = {};
  if (isRecord(raw['solved'])) for (const [k, ids] of Object.entries(raw['solved'])) if (Array.isArray(ids)) solved[k] = ids.filter((x): x is string => text(x));
  const recent = (Array.isArray(raw['recent']) ? (raw['recent'] as unknown[]) : []).flatMap((t): Try[] => {
    if (!isRecord(t)) return [];
    const { studio, problem, at, verdict } = t;
    return text(studio) && text(problem) && time(at) && (verdict === 'passed' || verdict === 'failed' || verdict === 'not-judged') ? [{ studio, problem, at, verdict }] : [];
  });
  const o = raw['opened'];
  const opened = isRecord(o) && text(o['studio']) && text(o['lesson']) && time(o['at']) ? { studio: o['studio'], lesson: o['lesson'], at: o['at'] } : null;
  return accept(tidy({ days, won, solved, recent, opened }));
};

export const encodeSummary = (s: Summary): string => JSON.stringify({ v: 1, ...s });

/** What takes a summary's place when somebody says no: only that they did, and when, so that their other browsers stop too. */
export const encodeOff = (at: string): string => JSON.stringify({ v: 1, off: at });

export function readOff(json: string): string | null {
  try {
    const raw: unknown = JSON.parse(json);
    return isRecord(raw) && time(raw['off']) ? raw['off'] : null;
  } catch {
    return null;
  }
}

export function parseSummary(json: string): Summary | null {
  try {
    const d = decodeSummary(JSON.parse(json));
    return d.ok ? d.value : null;
  } catch {
    return null;
  }
}

/** When they last did anything here, or null. */
export function lastActive(s: Summary): string | null {
  const times = [s.recent[0]?.at, s.opened?.at].filter((x) => x !== undefined);
  return times.length === 0 ? null : times.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}
