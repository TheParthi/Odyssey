import { accept, isRecord, readLocal, reject, writeLocal, type Decoded, type Decoder } from '@odyssey/persistence';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { onOutsideChange } from '../../../account/sync/status.js';
import { BANK_CHANGE_EVENT, BANK_KEYS } from '../../../app/bankKeys.js';

/**
 * The learner's own marks on the problem bank: done, bookmarked, due for revision, and the
 * code they wrote in each playground. Kept in this browser, and copied to
 * the server by account/sync in a build that has one.
 *
 * "Done" is the learner's own claim — a box they ticked — and is labelled that way. It is not
 * evidence of competence; the playground's test results are, and they are kept separately in
 * `passed`, which only a full passing run of the tests writes.
 */

export const BANK_KEY = BANK_KEYS.dsa;
/** Longest code kept, for the playground and for one submission. A longer submission is refused, never cut. */
export const MAX_CODE = 20_000;
const MAX_IDS = 4000;

export interface BankState {
  readonly done: ReadonlyArray<string>;
  readonly bookmarked: ReadonlyArray<string>;
  /** Problem id → `YYYY-MM-DD#n`: the date it is next due, and how many reviews have been done. */
  readonly revision: Readonly<Record<string, string>>;
  /** Problem id → ISO time every test in its playground last passed. */
  readonly passed: Readonly<Record<string, string>>;
  /** Algorithm id → the learner's playground code. */
  readonly code: Readonly<Record<string, string>>;
  readonly lastOpened: string | null;
  /**
   * Problem id → the learner's own note. Added 2026-12-08; stored marks written before then do
   * not have it, and the decoder reads its absence as "no notes", never as damage.
   */
  readonly notes: Readonly<Record<string, string>>;
  /** Problem id → that problem's submissions, newest last. Same history as `notes`. */
  readonly submissions: Readonly<Record<string, ReadonlyArray<Submission>>>;
  /**
   * How many submissions the caps have dropped, oldest first, so the list can say so. Added
   * 2026-12-09; absent in older stored marks, read as 0.
   */
  readonly submissionsDropped: number;
  /** Problem id → how many of that problem's submissions the caps dropped. Added 2026-12-09; absent reads as none. */
  readonly submissionsDroppedBy: Readonly<Record<string, number>>;
  /** Problem id → how many hints the learner has revealed. Added 2026-12-09; absent reads as none. */
  readonly hints: Readonly<Record<string, number>>;
}

export interface Submission {
  /** ISO time. */
  readonly at: string;
  readonly lang: string;
  readonly verdict: string;
  readonly passed: number;
  readonly total: number;
  readonly code: string;
}

export const MAX_NOTE = 4000;
/** Per problem, and across the whole bank. The oldest drop first, and the UI says so. */
export const MAX_SUBMISSIONS_EACH = 20;
export const MAX_SUBMISSIONS_ALL = 200;

export const EMPTY_BANK: BankState = { done: [], bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null, notes: {}, submissions: {}, submissionsDropped: 0, submissionsDroppedBy: {}, hints: {} };

const ids = (v: unknown, name: string): string[] | string => {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) return `"${name}" is not a list of ids.`;
  if (v.length > MAX_IDS) return `"${name}" holds ${String(v.length)} ids, more than the bank has.`;
  return v as string[];
};

const strings = (v: unknown, name: string, max: number): Record<string, string> | string => {
  if (!isRecord(v)) return `"${name}" is not an object.`;
  for (const [k, x] of Object.entries(v)) {
    if (typeof x !== 'string') return `"${name}.${k}" is not text.`;
    if (x.length > max) return `"${name}.${k}" is longer than this build keeps.`;
  }
  return v as Record<string, string>;
};

const submissions = (v: unknown): Record<string, Submission[]> | string => {
  if (!isRecord(v)) return '"submissions" is not an object.';
  let all = 0;
  for (const [k, list] of Object.entries(v)) {
    if (!Array.isArray(list)) return `"submissions.${k}" is not a list.`;
    if (list.length > MAX_SUBMISSIONS_EACH) return `"submissions.${k}" holds more than this build keeps.`;
    all += list.length;
    for (const x of list as unknown[]) {
      if (!isRecord(x)) return `"submissions.${k}" holds an entry that is not an object.`;
      const ok =
        typeof x['at'] === 'string' &&
        typeof x['lang'] === 'string' &&
        typeof x['verdict'] === 'string' &&
        typeof x['passed'] === 'number' &&
        typeof x['total'] === 'number' &&
        typeof x['code'] === 'string' &&
        x['code'].length <= MAX_CODE;
      if (!ok) return `"submissions.${k}" holds an entry this build cannot read.`;
    }
  }
  if (all > MAX_SUBMISSIONS_ALL) return '"submissions" holds more than this build keeps.';
  return v as Record<string, Submission[]>;
};

export const decodeBank: Decoder<BankState> = (raw) => {
  if (!isRecord(raw)) return reject('The stored problem-bank marks are not an object.');
  const done = ids(raw['done'], 'done');
  const bookmarked = ids(raw['bookmarked'], 'bookmarked');
  const revision = strings(raw['revision'], 'revision', 40);
  const passed = strings(raw['passed'] ?? {}, 'passed', 40);
  const code = strings(raw['code'], 'code', MAX_CODE);
  // Both optional: marks stored before they existed must still load.
  const notes = strings(raw['notes'] ?? {}, 'notes', MAX_NOTE);
  const subs = submissions(raw['submissions'] ?? {});
  const droppedRaw = raw['submissionsDropped'] ?? 0;
  if (typeof droppedRaw !== 'number' || !Number.isInteger(droppedRaw) || droppedRaw < 0) return reject('"submissionsDropped" is not a count.');
  const byRaw = raw['submissionsDroppedBy'] ?? {};
  if (!isRecord(byRaw) || !Object.values(byRaw).every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0)) return reject('"submissionsDroppedBy" is not a map of counts.');
  const hintsRaw = raw['hints'] ?? {};
  if (!isRecord(hintsRaw) || !Object.values(hintsRaw).every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 50)) return reject('"hints" is not a map of counts.');
  for (const r of [done, bookmarked, revision, passed, code, notes, subs]) if (typeof r === 'string') return reject(r);
  const last = raw['lastOpened'];
  if (last !== null && typeof last !== 'string') return reject('"lastOpened" is not text.');
  return accept({
    done: done as string[],
    bookmarked: bookmarked as string[],
    revision: revision as Record<string, string>,
    passed: passed as Record<string, string>,
    code: code as Record<string, string>,
    lastOpened: last,
    notes: notes as Record<string, string>,
    submissions: subs as Record<string, Submission[]>,
    submissionsDropped: droppedRaw,
    submissionsDroppedBy: byRaw as Record<string, number>,
    hints: hintsRaw as Record<string, number>,
  });
};

/** The interval a revision is pushed to after the learner says they reviewed it: 1, 3, 7, 21 days. */
export const REVISION_STEPS_DAYS = [1, 3, 7, 21] as const;

/**
 * The learner's own calendar date, YYYY-MM-DD. Not `toISOString()`, which is UTC: just after
 * midnight in India that is still yesterday, and a revision due "today" would not show.
 */
export function localDate(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Calendar arithmetic on a YYYY-MM-DD date; done in UTC only so no time zone can shift it. */
export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * `key` lets another studio keep its own marks in the same shape — SQL Studio's bank uses
 * `odyssey:sql-bank:v1` — without sharing, or overwriting, the DSA bank's.
 */
export function useBank(key: string = BANK_KEY) {
  const [loaded, setLoaded] = useState<Decoded<BankState>>(() => readLocal(key, decodeBank));
  const [state, setState] = useState<BankState>(loaded.kind === 'ok' ? loaded.value : EMPTY_BANK);
  const [saveFailed, setSaveFailed] = useState(false);

  // Every write puts the whole bank back, so marks that arrived from elsewhere must be in hand
  // first. While this page could not store its own marks, memory is their only copy: it stays.
  useEffect(() => {
    if (saveFailed) return undefined;
    return onOutsideChange(
      (k) => k === key,
      () => {
        const now = readLocal(key, decodeBank);
        setLoaded(now);
        if (now.kind === 'ok') setState(now.value);
        else if (now.kind === 'absent') setState(EMPTY_BANK);
      },
    );
  }, [key, saveFailed]);

  const update = useCallback(
    (fn: (s: BankState) => BankState) => {
      // A malformed stored value is left in place: writing over data we could not read is the
      // one move that cannot be undone. The learner is told instead (see BankView).
      if (loaded.kind === 'malformed') return;
      setState((prev) => {
        const next = fn(prev);
        if (next === prev) return prev;
        setSaveFailed(writeLocal(key, next) !== 'written');
        // The shell's "n marked done" count listens for this; a storage event only crosses tabs.
        queueMicrotask(() => {
          if (typeof dispatchEvent === 'function') dispatchEvent(new Event(BANK_CHANGE_EVENT));
        });
        return next;
      });
    },
    [loaded.kind, key],
  );

  const actions = useMemo(() => {
    const toggle = (list: 'done' | 'bookmarked', id: string) =>
    update((s) => ({ ...s, [list]: s[list].includes(id) ? s[list].filter((x) => x !== id) : [...s[list], id] }));

  return {
    toggleDone: (id: string) => toggle('done', id),
    toggleBookmark: (id: string) => toggle('bookmarked', id),
    scheduleRevision: (id: string, today: string) =>
      update((s) => {
        // Each review pushes the next one further out; the first is tomorrow.
        const prev = parseRevision(s.revision[id]);
        const done = prev === null ? 0 : prev.reviews + 1;
        const days = REVISION_STEPS_DAYS[Math.min(done, REVISION_STEPS_DAYS.length - 1)] ?? 1;
        return { ...s, revision: { ...s.revision, [id]: `${addDays(today, days)}#${String(done)}` } };
      }),
    clearRevision: (id: string) =>
      update((s) => {
        const { [id]: _gone, ...rest } = s.revision;
        return { ...s, revision: rest };
      }),
    saveCode: (algorithmId: string, code: string) =>
      update((s) => ({ ...s, code: { ...s.code, [algorithmId]: code.slice(0, MAX_CODE) } })),
    recordPassed: (id: string, at: string) => update((s) => ({ ...s, passed: { ...s.passed, [id]: at } })),
    opened: (id: string) => update((s) => (s.lastOpened === id ? s : { ...s, lastOpened: id })),
    /** An empty note removes the entry rather than storing "". */
    setNote: (id: string, text: string) =>
      update((s) => {
        const { [id]: _old, ...rest } = s.notes;
        const t = text.slice(0, MAX_NOTE);
        return { ...s, notes: t.trim() === '' ? rest : { ...rest, [id]: t } };
      }),
    /**
     * Adds a submission. Returns false, and stores nothing, when its code is longer than MAX_CODE:
     * a submission is never cut short, because "Load this code" would restore a broken design.
     */
    addSubmission: (id: string, sub: Submission): boolean => {
      if (sub.code.length > MAX_CODE) return false;
      update((s) => {
        const submissions = withSubmission(s.submissions, id, sub);
        const by: Record<string, number> = { ...s.submissionsDroppedBy };
        let total = 0;
        for (const k of new Set([...Object.keys(s.submissions), id])) {
          const before = (s.submissions[k]?.length ?? 0) + (k === id ? 1 : 0);
          const lost = before - (submissions[k]?.length ?? 0);
          if (lost > 0) {
            by[k] = (by[k] ?? 0) + lost;
            total += lost;
          }
        }
        return { ...s, submissions, submissionsDropped: s.submissionsDropped + total, submissionsDroppedBy: by };
      });
      return true;
    },
    /** Remembers how many hints are revealed for a problem (only ever grows). */
    revealHint: (id: string, count: number) => update((s) => ((s.hints[id] ?? 0) >= count ? s : { ...s, hints: { ...s.hints, [id]: Math.min(50, count) } })),
    /** Clears the learner's done ticks for these ids only (a list's "Reset my ticks"). */
    clearDone: (ids: ReadonlyArray<string>) =>
      update((s) => {
        const drop = new Set(ids);
        const done = s.done.filter((x) => !drop.has(x));
        return done.length === s.done.length ? s : { ...s, done };
      }),
  };
  }, [update]);
  return { state, loaded, saveFailed, ...actions };
}

/**
 * Append one submission, keeping at most MAX_SUBMISSIONS_EACH per problem and
 * MAX_SUBMISSIONS_ALL overall; the oldest go first in both cases.
 */
export function withSubmission(
  all: Readonly<Record<string, ReadonlyArray<Submission>>>,
  id: string,
  sub: Submission,
): Record<string, ReadonlyArray<Submission>> {
  const next: Record<string, Submission[]> = {};
  for (const [k, v] of Object.entries(all)) next[k] = [...v];
  next[id] = [...(next[id] ?? []), sub].slice(-MAX_SUBMISSIONS_EACH);
  let total = Object.values(next).reduce((n, v) => n + v.length, 0);
  while (total > MAX_SUBMISSIONS_ALL) {
    // Drop the single oldest entry across every problem.
    let oldestKey: string | null = null;
    let oldestAt = '';
    for (const [k, v] of Object.entries(next)) {
      const first = v[0];
      if (first !== undefined && (oldestKey === null || first.at < oldestAt)) {
        oldestKey = k;
        oldestAt = first.at;
      }
    }
    if (oldestKey === null) break;
    const list = next[oldestKey] ?? [];
    list.shift();
    if (list.length === 0) delete next[oldestKey];
    total -= 1;
  }
  return next;
}

/** Read a stored revision entry; `null` for one this build cannot read. */
export function parseRevision(v: string | undefined): { due: string; reviews: number } | null {
  if (v === undefined) return null;
  const m = /^(\d{4}-\d{2}-\d{2})#(\d+)$/.exec(v);
  return m === null ? null : { due: m[1] ?? '', reviews: Number(m[2]) };
}
