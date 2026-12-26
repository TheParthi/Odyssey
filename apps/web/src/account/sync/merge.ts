/**
 * Bringing two copies of one saved value together: the one in this browser and the one on the
 * server. Pure functions over text, so every rule here can be tested without a browser.
 *
 * A browser keeps most of a person's work in a few large values (every attempt in one, a whole
 * problem bank's marks in another). Two devices that each changed a different problem have both
 * "changed the value", and letting one whole copy win would silently drop the other device's
 * work. So the large values are merged by what they mean:
 *
 *  - records that are only ever added (attempts, submissions) are united;
 *  - facts that only move forward (progress, hints revealed, a passed time) take the further one;
 *  - things a person can undo (a done tick, a note, a line of the profile) are merged three ways,
 *    against a small fingerprint list of the copy both sides last agreed on, so that an untick on
 *    one device is not mistaken for a tick the other device has yet to hear about.
 *
 * Every merge reads both copies with the store's own decoder. A copy this build cannot read is
 * never merged and never replaced: the caller is told (`null`) and leaves both alone.
 */
import { decodeProgress, type Attempt, type ExerciseProgress, type LessonProgress, type Progress } from '@odyssey/progress';
import {
  decodeBank,
  MAX_SUBMISSIONS_ALL,
  MAX_SUBMISSIONS_EACH,
  parseRevision,
  type BankState,
  type Submission as BankSubmission,
} from '../../studios/dsa/bank/bankStore.js';
import { ATTEMPTS_VERSION, decodeAttempts, MAX_ATTEMPTS, type AttemptRecord } from '../../practice/model/attempts.js';
import { decodeProfile, EMPTY as EMPTY_PROFILE, type Profile } from '../../profile/model.js';
import { isBook as isNoteBook, NOTES_VERSION, type NoteBook } from '../../problem/notes.js';
import { isBook as isSubmissionBook, OVERALL_CAP, PER_PROBLEM_CAP, SUBMISSIONS_VERSION, type SubmissionBook } from '../../problem/submissions.js';
import type { Kind } from './keys.js';

/* ------------------------------------------------------------------ fingerprints */

/** A short fingerprint of a text, to notice a change without keeping a second copy (cyrb53). */
export function fp(s: string): string {
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${s.length.toString(36)}.${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}`;
}

/**
 * What a three-way merge remembers of the copy both sides last agreed on: one short mark for
 * each small part ("atom") of the value. A tick is a few bytes; a 20,000 character program is a
 * fingerprint, not a second copy.
 */
export type Digest = Readonly<Record<string, string>>;

const mark = (v: string): string => (v.length <= 16 ? `=${v}` : `#${fp(v)}`);

/* ------------------------------------------------------------------ the result */

export interface Merged {
  /** The merged text, or null when nothing is left to keep. */
  readonly value: string | null;
  /** Writing on the server gave way to this browser's: the caller asks the server to keep its copy. */
  readonly lossy: boolean;
  /** Writing in this browser gave way to the server's: the caller sets this browser's copy aside. */
  readonly lost: boolean;
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * Hand back one of the two original texts when the merge changed nothing about it, so a value
 * that merely spells the same thing differently is not rewritten or sent again.
 */
function settle(merged: string, local: { text: string; canon: string }, remote: { text: string; canon: string } | null): string {
  if (remote !== null && merged === remote.canon) return remote.text;
  if (merged === local.canon) return local.text;
  return merged;
}

/* ------------------------------------------------------------------ three ways, atom by atom */

type Atoms = Map<string, string>;
type Pick = (path: string, local: string, remote: string) => string;

const keepLocal: Pick = (_path, local) => local;
const always = (): boolean => true;

/**
 * `writing` says which atoms hold something a person typed. Only those make the merge "lossy":
 * a later date or a higher count replacing an earlier one loses nothing worth keeping.
 */
function merge3(local: Atoms, remote: Atoms, base: Digest | undefined, pick: Pick, writing: (path: string) => boolean = always): { atoms: Atoms; lossy: boolean } {
  const out: Atoms = new Map();
  let lossy = false;
  const was = (path: string): string | undefined => base?.[path];
  for (const [path, l] of local) {
    const r = remote.get(path);
    if (r === undefined) {
      // Only here. Removed over there, unless it is new here or was changed here since.
      if (base === undefined || was(path) === undefined || was(path) !== mark(l)) out.set(path, l);
    } else if (r === l) {
      out.set(path, l);
    } else if (was(path) === mark(l)) {
      out.set(path, r);
    } else if (was(path) === mark(r)) {
      out.set(path, l);
    } else {
      const chosen = pick(path, l, r);
      if (chosen !== r && r !== '' && writing(path)) lossy = true;
      out.set(path, chosen);
    }
  }
  for (const [path, r] of remote) {
    if (local.has(path)) continue;
    // Only there. Removed here, unless it is new there or was changed there since.
    if (base === undefined || was(path) === undefined || was(path) !== mark(r)) out.set(path, r);
  }
  return { atoms: out, lossy };
}

const digestOfAtoms = (atoms: Atoms): Digest => {
  const d: Record<string, string> = {};
  for (const [path, v] of atoms) d[path] = mark(v);
  return d;
};

/* ------------------------------------------------------------------ problem bank */

const bankOf = (text: string): BankState | null => {
  const d = decodeBank(parse(text));
  return d.ok ? d.value : null;
};

/** In the order the store itself writes its fields, so an unchanged bank is the same text. */
const bankCanon = (b: BankState): string =>
  JSON.stringify({
    done: b.done,
    bookmarked: b.bookmarked,
    revision: b.revision,
    passed: b.passed,
    code: b.code,
    lastOpened: b.lastOpened,
    notes: b.notes,
    submissions: b.submissions,
    submissionsDropped: b.submissionsDropped,
    submissionsDroppedBy: b.submissionsDroppedBy,
    hints: b.hints,
  });

function bankAtoms(b: BankState): Atoms {
  const a: Atoms = new Map();
  for (const id of b.done) a.set(`d/${id}`, '1');
  for (const id of b.bookmarked) a.set(`b/${id}`, '1');
  for (const [id, v] of Object.entries(b.revision)) a.set(`r/${id}`, v);
  for (const [id, v] of Object.entries(b.passed)) a.set(`p/${id}`, v);
  for (const [id, v] of Object.entries(b.code)) a.set(`c/${id}`, v);
  for (const [id, v] of Object.entries(b.notes)) a.set(`n/${id}`, v);
  for (const [id, n] of Object.entries(b.hints)) a.set(`h/${id}`, String(n));
  if (b.lastOpened !== null) a.set('o', b.lastOpened);
  return a;
}

const pickBank: Pick = (path, l, r) => {
  if (path.startsWith('r/')) {
    // The schedule that is further along: more reviews done, then the later date.
    const a = parseRevision(l);
    const b = parseRevision(r);
    if (a === null || b === null) return a === null && b !== null ? r : l;
    if (a.reviews !== b.reviews) return a.reviews > b.reviews ? l : r;
    return a.due >= b.due ? l : r;
  }
  if (path.startsWith('p/')) return l >= r ? l : r;
  if (path.startsWith('h/')) return Number(l) >= Number(r) ? l : r;
  return l;
};

const subId = (s: BankSubmission): string => `${s.at}|${s.lang}|${s.verdict}|${String(s.passed)}/${String(s.total)}|${fp(s.code)}`;

/** Every submission either side has, newest last, inside the store's two limits. */
function bankSubmissions(l: BankState['submissions'], r: BankState['submissions']): Record<string, BankSubmission[]> {
  const out: Record<string, BankSubmission[]> = {};
  for (const id of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const seen = new Set<string>();
    const all: BankSubmission[] = [];
    for (const s of [...(l[id] ?? []), ...(r[id] ?? [])]) {
      const k = subId(s);
      if (seen.has(k)) continue;
      seen.add(k);
      all.push(s);
    }
    all.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (all.length > 0) out[id] = all.slice(-MAX_SUBMISSIONS_EACH);
  }
  let total = Object.values(out).reduce((n, v) => n + v.length, 0);
  while (total > MAX_SUBMISSIONS_ALL) {
    let oldest: string | null = null;
    for (const [id, list] of Object.entries(out)) {
      const first = list[0];
      if (first !== undefined && (oldest === null || first.at < (out[oldest]?.[0]?.at ?? ''))) oldest = id;
    }
    if (oldest === null) break;
    const list = out[oldest] ?? [];
    list.shift();
    if (list.length === 0) delete out[oldest];
    total -= 1;
  }
  return out;
}

function bankFrom(atoms: Atoms, l: BankState, r: BankState | null): BankState {
  const done: string[] = [];
  const bookmarked: string[] = [];
  const revision: Record<string, string> = {};
  const passed: Record<string, string> = {};
  const code: Record<string, string> = {};
  const notes: Record<string, string> = {};
  const hints: Record<string, number> = {};
  let lastOpened: string | null = null;
  for (const [path, v] of atoms) {
    const id = path.slice(2);
    if (path === 'o') lastOpened = v;
    else if (path.startsWith('d/')) done.push(id);
    else if (path.startsWith('b/')) bookmarked.push(id);
    else if (path.startsWith('r/')) revision[id] = v;
    else if (path.startsWith('p/')) passed[id] = v;
    else if (path.startsWith('c/')) code[id] = v;
    else if (path.startsWith('n/')) notes[id] = v;
    else if (path.startsWith('h/')) hints[id] = Number(v);
  }
  const by: Record<string, number> = { ...l.submissionsDroppedBy };
  for (const [id, n] of Object.entries(r?.submissionsDroppedBy ?? {})) by[id] = Math.max(by[id] ?? 0, n);
  return {
    done,
    bookmarked,
    revision,
    passed,
    code,
    lastOpened,
    notes,
    submissions: r === null ? l.submissions : bankSubmissions(l.submissions, r.submissions),
    submissionsDropped: Math.max(l.submissionsDropped, r?.submissionsDropped ?? 0),
    submissionsDroppedBy: by,
    hints,
  };
}

const bankIsEmpty = (b: BankState): boolean =>
  b.done.length === 0 &&
  b.bookmarked.length === 0 &&
  b.lastOpened === null &&
  [b.revision, b.passed, b.code, b.notes, b.submissions, b.hints].every((m) => Object.keys(m).length === 0);

function mergeBank(localText: string, remoteText: string | null, base: Digest | undefined): Merged | null {
  const l = bankOf(localText);
  const r = remoteText === null ? null : bankOf(remoteText);
  if (l === null || (remoteText !== null && r === null)) return null;
  const { atoms, lossy } = merge3(bankAtoms(l), r === null ? new Map() : bankAtoms(r), base, pickBank, (path) => path.startsWith('c/') || path.startsWith('n/'));
  const merged = bankFrom(atoms, l, r);
  if (r === null && bankIsEmpty(merged)) return { value: null, lossy, lost: false };
  const value = settle(bankCanon(merged), { text: localText, canon: bankCanon(l) }, r === null || remoteText === null ? null : { text: remoteText, canon: bankCanon(r) });
  return { value, lossy, lost: false };
}

/* ------------------------------------------------------------------ small maps, lists and the profile */

const isTextMap = (v: unknown): v is Record<string, string> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string');
const isIdList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

interface Shape<T> {
  readonly read: (text: string) => T | null;
  readonly atoms: (v: T) => Atoms;
  readonly write: (atoms: Atoms) => string;
  readonly pick: Pick;
}

const TEXTMAP: Shape<Record<string, string>> = {
  read: (text) => {
    const v = parse(text);
    return isTextMap(v) ? v : null;
  },
  atoms: (v) => new Map(Object.entries(v)),
  write: (atoms) => JSON.stringify(Object.fromEntries(atoms)),
  pick: keepLocal,
};

const IDSET: Shape<string[]> = {
  read: (text) => {
    const v = parse(text);
    return isIdList(v) ? v : null;
  },
  atoms: (v) => new Map(v.map((id) => [id, '1'])),
  write: (atoms) => JSON.stringify([...atoms.keys()]),
  pick: keepLocal,
};

const PROFILE_TEXTS = ['college', 'year', 'phone', 'headline', 'about', 'city', 'github', 'linkedin', 'website'] as const;

const PROFILE: Shape<Profile> = {
  read: (text) => {
    const d = decodeProfile(parse(text));
    return d.ok ? d.value : null;
  },
  atoms: (p) => {
    const a: Atoms = new Map([['status', p.status as string]]);
    for (const k of PROFILE_TEXTS) a.set(k, p[k]);
    a.set('skills', JSON.stringify(p.skills));
    return a;
  },
  write: (atoms) => {
    // Every field is always present, so nothing here can be missing; the order is the form's own.
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(EMPTY_PROFILE)) out[k] = k === 'skills' ? (parse(atoms.get('skills') ?? '[]') ?? []) : (atoms.get(k) ?? '');
    return JSON.stringify(out);
  },
  // An answer never gives way to a blank: a form saved half-filled on a new device must not
  // wipe what the person wrote on the old one.
  pick: (_path, l, r) => (l === '' || l === '[]' ? r : l),
};

function mergeShape<T>(shape: Shape<T>, localText: string, remoteText: string | null, base: Digest | undefined): Merged | null {
  const l = shape.read(localText);
  const r = remoteText === null ? null : shape.read(remoteText);
  if (l === null || (remoteText !== null && r === null)) return null;
  const la = shape.atoms(l);
  const ra = r === null ? new Map<string, string>() : shape.atoms(r);
  const { atoms, lossy } = merge3(la, ra, base, shape.pick);
  if (r === null && atoms.size === 0) return { value: null, lossy, lost: false };
  const value = settle(shape.write(atoms), { text: localText, canon: shape.write(la) }, r === null || remoteText === null ? null : { text: remoteText, canon: shape.write(ra) });
  return { value, lossy, lost: false };
}

/* ------------------------------------------------------------------ records that are only added */

const attemptId = (a: AttemptRecord): string =>
  `${a.studio}|${a.problemId}|${a.language ?? ''}|${a.at}|${String(a.timeMs)}|${a.verdict}|${a.mode}|${String(a.hintsUsed)}`;

/** The attempt log as text, in the one spelling every device uses. */
export const attemptsText = (attempts: ReadonlyArray<AttemptRecord>): string => JSON.stringify({ version: ATTEMPTS_VERSION, attempts });

export function attemptsOf(text: string): AttemptRecord[] | null {
  const d = decodeAttempts(parse(text));
  return d.ok ? [...d.value.attempts] : null;
}

/** Oldest first; two with the same time keep the order they came in. Newest kept past the limit. */
export function inTimeOrder(list: ReadonlyArray<AttemptRecord>): AttemptRecord[] {
  return list
    .map((a, i) => ({ a, i, t: Date.parse(a.at) }))
    .sort((x, y) => x.t - y.t || x.i - y.i)
    .map((x) => x.a)
    .slice(-MAX_ATTEMPTS);
}

function mergeAttempts(localText: string, remoteText: string): Merged | null {
  const l = attemptsOf(localText);
  const r = attemptsOf(remoteText);
  if (l === null || r === null) return null;
  const seen = new Set<string>();
  const all: AttemptRecord[] = [];
  for (const a of [...l, ...r]) {
    const k = attemptId(a);
    if (seen.has(k)) continue;
    seen.add(k);
    all.push(a);
  }
  const merged = attemptsText(inTimeOrder(all));
  return { value: settle(merged, { text: localText, canon: attemptsText(l) }, { text: remoteText, canon: attemptsText(r) }), lossy: false, lost: false };
}

/**
 * One browser can be used by two accounts, and the attempt log is one value for all of them:
 * each record names who made it. What is saved for a person is only their own records.
 *
 * `taken` is the account that claimed the records made before accounts existed, which name
 * nobody; with no claim they go to whoever is saved first, and are named from then on.
 *
 * Answers the person's own log as text, null when they have none here, and undefined when the
 * stored log cannot be read (it is then left exactly as it is).
 */
export function ownAttempts(raw: string | null, uid: string, taken: string | null): string | null | undefined {
  if (raw === null) return null;
  const all = attemptsOf(raw);
  if (all === null) return undefined;
  const own = all.filter((a) => isOwn(a, uid, taken)).map((a) => (a.by === uid ? a : { ...a, by: uid }));
  return own.length === 0 ? null : attemptsText(own);
}

const isOwn = (a: AttemptRecord, uid: string, taken: string | null): boolean => a.by === uid || (a.by === undefined && (taken === null || taken === uid));

/**
 * Put a person's own log (as text; null for none) back among everybody's records. Answers the
 * whole log to store, null when nothing at all is left, undefined when either side cannot be read.
 */
export function withOwnAttempts(raw: string | null, own: string | null, uid: string, taken: string | null): string | null | undefined {
  const all = raw === null ? [] : attemptsOf(raw);
  const mine = own === null ? [] : attemptsOf(own);
  if (all === null || mine === null) return undefined;
  const others = all.filter((a) => !isOwn(a, uid, taken));
  const next = inTimeOrder([...others, ...mine]);
  return next.length === 0 ? null : attemptsText(next);
}

function mergeSubmissions(localText: string, remoteText: string): Merged | null {
  const read = (text: string): SubmissionBook | null => {
    const v = parse(text) as { v?: unknown; data?: unknown } | undefined;
    return typeof v === 'object' && v !== null && v.v === SUBMISSIONS_VERSION && isSubmissionBook(v.data) ? v.data : null;
  };
  const l = read(localText);
  const r = read(remoteText);
  if (l === null || r === null) return null;
  const canon = (b: SubmissionBook): string => JSON.stringify({ v: SUBMISSIONS_VERSION, data: b });
  const out: SubmissionBook = {};
  for (const key of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const seen = new Set<string>();
    const all = [...(l[key] ?? []), ...(r[key] ?? [])].filter((s) => {
      const k = `${String(s.at)}|${s.lang}|${s.verdict}|${String(s.passed)}/${String(s.total)}|${fp(JSON.stringify(s.code))}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    // Newest first, as the store keeps them.
    all.sort((a, b) => b.at - a.at);
    if (all.length > 0) out[key] = all.slice(0, PER_PROBLEM_CAP);
  }
  let total = Object.values(out).reduce((n, v) => n + v.length, 0);
  while (total > OVERALL_CAP) {
    let oldest: string | null = null;
    let at = Infinity;
    for (const [key, list] of Object.entries(out)) {
      const last = list[list.length - 1];
      if (last !== undefined && last.at < at) {
        oldest = key;
        at = last.at;
      }
    }
    if (oldest === null) break;
    const list = out[oldest] ?? [];
    list.pop();
    if (list.length === 0) delete out[oldest];
    total -= 1;
  }
  return { value: settle(canon(out), { text: localText, canon: canon(l) }, { text: remoteText, canon: canon(r) }), lossy: false, lost: false };
}

function mergeNotes(localText: string, remoteText: string): Merged | null {
  const read = (text: string): NoteBook | null => {
    const v = parse(text) as { v?: unknown; data?: unknown } | undefined;
    return typeof v === 'object' && v !== null && v.v === NOTES_VERSION && isNoteBook(v.data) ? v.data : null;
  };
  const l = read(localText);
  const r = read(remoteText);
  if (l === null || r === null) return null;
  const canon = (b: NoteBook): string => JSON.stringify({ v: NOTES_VERSION, data: b });
  const out: NoteBook = {};
  let lossy = false;
  let lost = false;
  for (const key of [...Object.keys(l), ...Object.keys(r).filter((k) => !Object.hasOwn(l, k))]) {
    const a = l[key];
    const b = r[key];
    if (a === undefined || b === undefined) {
      const only = a ?? b;
      if (only !== undefined) out[key] = only;
      continue;
    }
    // The later writing wins; hints revealed never go back. Whichever text gives way is kept
    // by the caller, because two devices' clocks are not to be trusted with somebody's notes.
    const mine = a.updatedAt >= b.updatedAt;
    if (a.text !== b.text) {
      if (mine && b.text !== '') lossy = true;
      if (!mine && a.text !== '') lost = true;
    }
    out[key] = { text: mine ? a.text : b.text, hints: Math.max(a.hints, b.hints), updatedAt: Math.max(a.updatedAt, b.updatedAt) };
  }
  return { value: settle(canon(out), { text: localText, canon: canon(l) }, { text: remoteText, canon: canon(r) }), lossy, lost };
}

function mergeDismissed(localText: string, remoteText: string): Merged | null {
  const read = (text: string): string[] | null => {
    const v = parse(text) as { dismissed?: unknown } | undefined;
    return typeof v === 'object' && v !== null && isIdList(v.dismissed) ? v.dismissed : null;
  };
  const l = read(localText);
  const r = read(remoteText);
  if (l === null || r === null) return null;
  const canon = (d: string[]): string => JSON.stringify({ dismissed: d });
  const all = [...new Set([...l, ...r])].slice(0, 100);
  return { value: settle(canon(all), { text: localText, canon: canon(l) }, { text: remoteText, canon: canon(r) }), lossy: false, lost: false };
}

function mergeWords(localText: string, remoteText: string): Merged | null {
  const read = (text: string): string[] | null => {
    const v = parse(text);
    return typeof v === 'string' ? v.split(' ').filter((x) => x !== '') : null;
  };
  const l = read(localText);
  const r = read(remoteText);
  if (l === null || r === null) return null;
  const canon = (w: string[]): string => JSON.stringify(w.join(' '));
  return { value: settle(canon([...new Set([...l, ...r])]), { text: localText, canon: canon(l) }, { text: remoteText, canon: canon(r) }), lossy: false, lost: false };
}

/* ------------------------------------------------------------------ progress */

const progressOf = (text: string): Progress | null => {
  const d = decodeProgress(parse(text));
  return d.ok ? d.value : null;
};
const earlier = (a: string, b: string): string => (a <= b ? a : b);
const later = (a: string, b: string): string => (a >= b ? a : b);

function mergeExercise(a: ExerciseProgress, b: ExerciseProgress): ExerciseProgress {
  const seen = new Set<string>();
  const attempts: Attempt[] = [];
  for (const x of [...a.attempts, ...b.attempts]) {
    const k = `${x.at}|${x.result}`;
    if (seen.has(k)) continue;
    seen.add(k);
    attempts.push(x);
  }
  attempts.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  // A prediction is locked by the first lock; a second device cannot replace it with a later one.
  const prediction = a.prediction === null ? b.prediction : b.prediction === null ? a.prediction : a.prediction.at <= b.prediction.at ? a.prediction : b.prediction;
  return { exerciseId: a.exerciseId, attempts, prediction, hintsRevealed: Math.max(a.hintsRevealed, b.hintsRevealed), settled: a.settled || b.settled };
}

function mergeLesson(a: LessonProgress, b: LessonProgress): LessonProgress {
  const exercises: Record<string, ExerciseProgress> = {};
  for (const id of [...Object.keys(a.exercises), ...Object.keys(b.exercises).filter((k) => !(k in a.exercises))]) {
    const x = a.exercises[id];
    const y = b.exercises[id];
    const one = x !== undefined && y !== undefined ? mergeExercise(x, y) : (x ?? y);
    if (one !== undefined) exercises[id] = one;
  }
  const firstExecutedAt = a.firstExecutedAt === null ? b.firstExecutedAt : b.firstExecutedAt === null ? a.firstExecutedAt : earlier(a.firstExecutedAt, b.firstExecutedAt);
  return { lessonId: a.lessonId, firstOpenedAt: earlier(a.firstOpenedAt, b.firstOpenedAt), lastOpenedAt: later(a.lastOpenedAt, b.lastOpenedAt), firstExecutedAt, exercises };
}

function mergeProgress(localText: string, remoteText: string): Merged | null {
  const l = progressOf(localText);
  const r = progressOf(remoteText);
  if (l === null || r === null) return null;
  const lessons: Record<string, LessonProgress> = {};
  for (const id of [...Object.keys(l.lessons), ...Object.keys(r.lessons).filter((k) => !(k in l.lessons))]) {
    const x = l.lessons[id];
    const y = r.lessons[id];
    const one = x !== undefined && y !== undefined ? mergeLesson(x, y) : (x ?? y);
    if (one !== undefined) lessons[id] = one;
  }
  const merged = JSON.stringify({ version: l.version, lessons });
  return { value: settle(merged, { text: localText, canon: JSON.stringify(l) }, { text: remoteText, canon: JSON.stringify(r) }), lossy: false, lost: false };
}

/* ------------------------------------------------------------------ the one entry point */

/** Kinds that are merged by meaning. The rest (`doc`, `clocked`) win or lose whole. */
export type MergedKind = Exclude<Kind, 'doc' | 'clocked'>;
export const isMerged = (kind: Kind): kind is MergedKind => kind !== 'doc' && kind !== 'clocked';

/** True when this build can read the value as its kind. A `doc` is any text. */
export function readable(kind: Kind, text: string): boolean {
  switch (kind) {
    case 'doc':
      return true;
    case 'clocked':
      return true;
    case 'bank':
      return bankOf(text) !== null;
    case 'textmap':
      return TEXTMAP.read(text) !== null;
    case 'idset':
      return IDSET.read(text) !== null;
    case 'profile':
      return PROFILE.read(text) !== null;
    case 'attempts':
      return attemptsOf(text) !== null;
    case 'progress':
      return progressOf(text) !== null;
    default:
      // The two-way kinds read both sides the same way: a value merges with itself when readable.
      return mergeAs(kind, text, text, undefined) !== null;
  }
}

/**
 * Merge this browser's copy with the server's. `remote` null means the server's copy was removed.
 * `base` is the digest of the copy both last agreed on, when there is one. `removedAt` is when the
 * server's copy was removed: of a list that only grows, what is older than that goes too.
 *
 * Answers null when a side cannot be read: the caller then changes nothing.
 */
export function merge(kind: MergedKind, local: string, remote: string | null, base: Digest | undefined, removedAt?: number): Merged | null {
  if (remote === null && removedAt !== undefined && kind !== 'textmap' && kind !== 'idset' && kind !== 'profile') return since(kind, local, removedAt, base);
  const m = mergeAs(kind, local, remote, base);
  // Two readable copies can still add up to more than the store accepts (a list past its limit).
  // What this build could not read back is never written: both copies are left as they are.
  if (m !== null && m.value !== null && m.value !== local && m.value !== remote && !readable(kind, m.value)) return null;
  return m;
}

/**
 * What is left of this browser's copy after the person deleted the saved one on another device at
 * `at`: only what they did later. Without this, one new try here would send the whole deleted
 * history back.
 */
function since(kind: Exclude<MergedKind, 'textmap' | 'idset' | 'profile'>, local: string, at: number, base: Digest | undefined): Merged | null {
  const left = (value: string | null): Merged => ({ value, lossy: false, lost: false });
  const after = (iso: string): boolean => Date.parse(iso) > at;
  switch (kind) {
    case 'attempts': {
      const all = attemptsOf(local);
      if (all === null) return null;
      const keep = all.filter((a) => after(a.at));
      return left(keep.length === 0 ? null : attemptsText(keep));
    }
    case 'notes': {
      if (!readable(kind, local)) return null;
      const { data } = JSON.parse(local) as { data: NoteBook };
      const keep = Object.entries(data).filter(([, n]) => n.updatedAt > at);
      return left(keep.length === 0 ? null : JSON.stringify({ v: NOTES_VERSION, data: Object.fromEntries(keep) }));
    }
    case 'submissions': {
      if (!readable(kind, local)) return null;
      const { data } = JSON.parse(local) as { data: SubmissionBook };
      const keep = Object.entries(data).map(([k, list]) => [k, list.filter((s) => s.at > at)] as const).filter(([, list]) => list.length > 0);
      return left(keep.length === 0 ? null : JSON.stringify({ v: SUBMISSIONS_VERSION, data: Object.fromEntries(keep) }));
    }
    case 'progress': {
      const p = progressOf(local);
      if (p === null) return null;
      const lessons: Record<string, LessonProgress> = {};
      for (const [id, l] of Object.entries(p.lessons)) {
        if (!after(l.lastOpenedAt)) continue;
        const exercises: Record<string, ExerciseProgress> = {};
        for (const [x, e] of Object.entries(l.exercises)) {
          const attempts = e.attempts.filter((t) => after(t.at));
          const prediction = e.prediction !== null && after(e.prediction.at) ? e.prediction : null;
          if (attempts.length > 0 || prediction !== null) exercises[x] = { ...e, attempts, prediction };
        }
        lessons[id] = {
          ...l,
          firstOpenedAt: after(l.firstOpenedAt) ? l.firstOpenedAt : l.lastOpenedAt,
          firstExecutedAt: l.firstExecutedAt !== null && after(l.firstExecutedAt) ? l.firstExecutedAt : null,
          exercises,
        };
      }
      return left(Object.keys(lessons).length === 0 ? null : JSON.stringify({ version: p.version, lessons }));
    }
    case 'bank': {
      const b = bankOf(local);
      if (b === null) return null;
      const submissions: Record<string, BankSubmission[]> = {};
      for (const [id, list] of Object.entries(b.submissions)) {
        const keep = list.filter((s) => after(s.at));
        if (keep.length > 0) submissions[id] = keep;
      }
      return mergeBank(bankCanon({ ...b, submissions, submissionsDropped: 0, submissionsDroppedBy: {} }), null, base);
    }
    default:
      // A plain list of names carries no dates, and none of it is worth bringing back.
      return readable(kind, local) ? left(null) : null;
  }
}

function mergeAs(kind: MergedKind, local: string, remote: string | null, base: Digest | undefined): Merged | null {
  switch (kind) {
    case 'bank':
      return mergeBank(local, remote, base);
    case 'textmap':
      return mergeShape(TEXTMAP, local, remote, base);
    case 'idset':
      return mergeShape(IDSET, local, remote, base);
    case 'profile':
      // A profile is whole or absent: one with some answers taken away is not a profile.
      if (remote !== null) return mergeShape(PROFILE, local, remote, base);
      break;
    default:
      break;
  }
  // Records that only grow. A copy removed over there while this one changed: this one stays whole.
  if (remote === null) return readable(kind, local) ? { value: local, lossy: false, lost: false } : null;
  switch (kind) {
    case 'attempts':
      return mergeAttempts(local, remote);
    case 'progress':
      return mergeProgress(local, remote);
    case 'notes':
      return mergeNotes(local, remote);
    case 'submissions':
      return mergeSubmissions(local, remote);
    case 'dismissed':
      return mergeDismissed(local, remote);
    case 'words':
      return mergeWords(local, remote);
    case 'profile':
      return mergeShape(PROFILE, local, remote, base);
  }
}

/** The digest to remember for a value, for the kinds merged three ways. Undefined for the rest. */
export function digestOf(kind: Kind, text: string): Digest | undefined {
  const of = <T>(shape: Shape<T>): Digest | undefined => {
    const v = shape.read(text);
    return v === null ? undefined : digestOfAtoms(shape.atoms(v));
  };
  switch (kind) {
    case 'bank': {
      const b = bankOf(text);
      return b === null ? undefined : digestOfAtoms(bankAtoms(b));
    }
    case 'textmap':
      return of(TEXTMAP);
    case 'idset':
      return of(IDSET);
    case 'profile':
      return of(PROFILE);
    default:
      return undefined;
  }
}

/** The save time a `clocked` document carries, as a number to compare; null when it has none. */
export function savedAtOf(text: string): number | null {
  const v = parse(text) as { savedAt?: unknown } | undefined;
  if (typeof v !== 'object' || v === null || typeof v.savedAt !== 'string') return null;
  const t = Date.parse(v.savedAt);
  return Number.isNaN(t) ? null : t;
}
