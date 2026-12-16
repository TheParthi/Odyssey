import { accept, isRecord, readLocal, reject, writeLocal } from '@odyssey/persistence';
import { isPracticeStudio, problemRoute } from '../practice/catalogues.js';

/**
 * Where a studio opens, and where its Continue learning card points.
 *
 * The learning mandate §14: clicking a studio opens its problem bank — the categorised list with
 * progress above it — and a row opens the problem workspace with nothing in between. The bank's
 * Continue card uses `resolveEntry`, which invents nothing: the place comes from the learner's own
 * history in this browser, and the recommendation walks the studio's own catalogue order.
 *
 * It is stored per studio, separately from marks and attempts, so clearing it loses nothing but
 * the bookmark. A stored value that cannot be read is ignored and entry falls back.
 */
const KEY = 'odyssey:place:v1';

type Places = Record<string, string>;

function readPlaces(): Places {
  const d = readLocal<Places>(KEY, (raw: unknown) => {
    if (!isRecord(raw)) return reject('not an object');
    const out: Places = {};
    for (const [k, value] of Object.entries(raw)) if (typeof value === 'string' && value !== '') out[k] = value;
    return accept(out);
  });
  return d.kind === 'ok' ? d.value : {};
}

/** Remember the lesson or problem a learner is on, so the studio reopens there. */
export function rememberPlace(studioId: string, lessonId: string | null): void {
  if (lessonId === null || lessonId === '') return;
  const places = readPlaces();
  if (places[studioId] === lessonId) return;
  writeLocal(KEY, { ...places, [studioId]: lessonId });
}

/**
 * The remembered place for one studio, read synchronously. `resolveEntry` is the async entry
 * decision; the bank's Continue card needs the same bookmark during render, and both read this
 * one store, so they can never disagree.
 */
export function readPlace(studioId: string): string | null {
  return readPlaces()[studioId] ?? null;
}

export function forgetPlaces(): void {
  writeLocal(KEY, {});
}

/**
 * The lesson-route segment that opens a studio's problem bank (for Programming, its compiler; for Git and Tools, its Git page), or null for a studio that has no
 * bank (its lessons are the list). Spelled out here so routing downloads no bank.
 */
export function bankRouteFor(studioId: string): string | null {
  switch (studioId) {
    case 'dsa':
    case 'sql':
    case 'lld':
    case 'system-design':
      return 'bank';
    case 'programming':
      return 'compiler';
    case 'engineering':
      return 'git';
    default:
      return null;
  }
}

/**
 * The lesson route a studio address really shows, so no address is a stop of its own.
 *
 * A bare `#/<studio>` is the problem bank, every time it is asked for; a studio with no bank
 * reopens the lesson the learner was on. `lessons` is what a bank's "Back to the lessons" asks
 * for: the last lesson read there, else the studio's first (every studio shows its first lesson
 * for an id it does not know). Anything else is shown as written.
 */
export function entryRoute(studioId: string, lessonId: string | null): string | null {
  if (lessonId === null) return bankRouteFor(studioId) ?? readPlace(studioId);
  if (lessonId === 'lessons') return readPlace(lessonKey(studioId)) ?? lessonId;
  return lessonId;
}

/**
 * Remember where the learner is. A list (bank, sheet, prompts) is not a place to continue from,
 * so it is not stored; a lesson is also kept on its own, for "Back to the lessons".
 */
export function rememberVisit(studioId: string, lessonId: string): void {
  if (['bank', 'sheet', 'interview', 'lessons', 'compiler', 'git'].includes(lessonId)) return;
  rememberPlace(studioId, lessonId);
  if (!lessonId.startsWith('problem-') && !lessonId.startsWith('interview-')) rememberPlace(lessonKey(studioId), lessonId);
  rememberPlace(LAST_KEY, `${studioId}/${lessonId}`);
}

/**
 * The one place the learner was most recently, across every studio: what the home page's Continue
 * points at. Kept in the same store as the per-studio bookmarks (a studio id never contains a
 * colon, so the key cannot collide with one), and cleared with them.
 */
const LAST_KEY = ':last';

export function readLastVisit(): { readonly studioId: string; readonly lessonId: string } | null {
  const raw = readPlaces()[LAST_KEY];
  if (raw === undefined) return null;
  const cut = raw.indexOf('/');
  if (cut <= 0 || cut === raw.length - 1) return null;
  return { studioId: raw.slice(0, cut), lessonId: raw.slice(cut + 1) };
}

const lessonKey = (studioId: string): string => `${studioId}:lesson`;

export interface Entry {
  /** The lesson route to open, or null to open the studio's first lesson. */
  readonly lessonId: string | null;
  /** Why, in the learner's words: shown nowhere yet, but it keeps the reason inspectable. */
  readonly reason: 'continue' | 'next' | 'first-lesson';
}

/**
 * Resolve a studio's entry. Returns the remembered place first; otherwise, for a studio with a
 * problem catalogue, the first problem with no passing attempt; otherwise the first lesson.
 *
 * Loading the attempt record and the catalogue is deferred, so a studio that needs neither (a
 * first visit to a lesson studio) downloads neither.
 */
export async function resolveEntry(studioId: string): Promise<Entry> {
  const remembered = readPlaces()[studioId];
  if (remembered !== undefined) return { lessonId: remembered, reason: 'continue' };
  if (!isPracticeStudio(studioId)) return { lessonId: null, reason: 'first-lesson' };
  try {
    const [{ loadAttempts, nextRecommended }, { catalogue }] = await Promise.all([import('../practice/model/attempts.js'), import('../practice/catalogues.js')]);
    const attempts = loadAttempts().log.attempts;
    // A first visit has no attempts: `nextRecommended` then returns the first catalogue entry,
    // which is exactly "start learning".
    const next = nextRecommended(attempts, studioId, (await catalogue(studioId)).map((c) => c.id));
    return next === null ? { lessonId: null, reason: 'first-lesson' } : { lessonId: problemRoute(studioId, next), reason: 'next' };
  } catch {
    // A catalogue that will not load must not block entry: the studio opens at its first lesson.
    return { lessonId: null, reason: 'first-lesson' };
  }
}
