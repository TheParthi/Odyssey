import { accept, isRecord, reject, type Decoder } from '@odyssey/persistence';
import { PROGRESS_VERSION, type Attempt, type ExerciseProgress, type LessonProgress, type Prediction, type Progress } from './types.js';

/**
 * Validating stored progress, field by field.
 *
 * The store used to do `JSON.parse(raw) as Progress` and check only `version`. A record with
 * the right version number and the wrong shape therefore sailed through, and the first thing
 * to touch it crashed — `progress.lessons` being a string, say, makes `Object.values` throw
 * inside the dashboard's render, which takes the whole page down rather than one panel.
 *
 * Two rules shape what follows.
 *
 *  1. **A field that cannot be trusted is not repaired, it is reported.** Nothing here
 *     substitutes a default for a bad value. Silently reading `attempts: "lots"` as `[]` would
 *     tell a learner they have no attempts recorded, which is a data-loss event dressed up as
 *     a clean record.
 *  2. **An unknown future version is not guessed at.** It is refused by name, and the record
 *     is left on disk for a build that understands it.
 *
 * `migrate` is the forward path: there is exactly one version today, so it has nothing to do
 * yet and says so rather than pretending to a migration framework nobody has needed.
 */

const RESULTS = new Set(['correct', 'incorrect', 'needs-engine', 'self-marked']);

function attempt(v: unknown, where: string): Attempt | string {
  if (!isRecord(v)) return `${where} is not an object`;
  if (typeof v['at'] !== 'string') return `${where}.at is not a timestamp`;
  if (typeof v['result'] !== 'string' || !RESULTS.has(v['result'])) {
    return `${where}.result is not one of the four recorded outcomes`;
  }
  return { at: v['at'], result: v['result'] as Attempt['result'] };
}

function prediction(v: unknown, where: string): Prediction | null | string {
  if (v === null) return null;
  if (!isRecord(v)) return `${where} is neither null nor an object`;
  if (typeof v['value'] !== 'number' || !Number.isFinite(v['value'])) {
    return `${where}.value is not a number`;
  }
  if (typeof v['at'] !== 'string') return `${where}.at is not a timestamp`;
  if (typeof v['afterExecution'] !== 'boolean') {
    // This one matters more than it looks: `afterExecution` is what keeps a prediction locked
    // after running the query from counting as predictive evidence (Q-G3). A record where it
    // is missing cannot be read as `false`, because `false` is the generous reading.
    return `${where}.afterExecution is missing, and it is the field that decides whether this counts as a prediction`;
  }
  return { value: v['value'], at: v['at'], afterExecution: v['afterExecution'] };
}

function exercise(v: unknown, where: string): ExerciseProgress | string {
  if (!isRecord(v)) return `${where} is not an object`;
  if (typeof v['exerciseId'] !== 'string') return `${where}.exerciseId is not text`;
  if (!Array.isArray(v['attempts'])) return `${where}.attempts is not a list`;
  const attempts: Attempt[] = [];
  for (const [i, a] of (v['attempts'] as ReadonlyArray<unknown>).entries()) {
    const parsed = attempt(a, `${where}.attempts[${String(i)}]`);
    if (typeof parsed === 'string') return parsed;
    attempts.push(parsed);
  }
  const pred = prediction(v['prediction'], `${where}.prediction`);
  if (typeof pred === 'string') return pred;
  if (typeof v['hintsRevealed'] !== 'number' || !Number.isInteger(v['hintsRevealed']) || v['hintsRevealed'] < 0) {
    return `${where}.hintsRevealed is not a count`;
  }
  if (typeof v['settled'] !== 'boolean') return `${where}.settled is not true or false`;
  return {
    exerciseId: v['exerciseId'],
    attempts,
    prediction: pred,
    hintsRevealed: v['hintsRevealed'],
    settled: v['settled'],
  };
}

function lesson(v: unknown, where: string): LessonProgress | string {
  if (!isRecord(v)) return `${where} is not an object`;
  if (typeof v['lessonId'] !== 'string') return `${where}.lessonId is not text`;
  if (typeof v['firstOpenedAt'] !== 'string') return `${where}.firstOpenedAt is not a timestamp`;
  if (typeof v['lastOpenedAt'] !== 'string') return `${where}.lastOpenedAt is not a timestamp`;
  const first = v['firstExecutedAt'];
  if (first !== null && typeof first !== 'string') {
    return `${where}.firstExecutedAt is neither null nor a timestamp`;
  }
  if (!isRecord(v['exercises'])) return `${where}.exercises is not an object`;
  const exercises: Record<string, ExerciseProgress> = {};
  for (const [k, e] of Object.entries(v['exercises'])) {
    const parsed = exercise(e, `${where}.exercises["${k}"]`);
    if (typeof parsed === 'string') return parsed;
    exercises[k] = parsed;
  }
  return {
    lessonId: v['lessonId'],
    firstOpenedAt: v['firstOpenedAt'],
    lastOpenedAt: v['lastOpenedAt'],
    firstExecutedAt: first,
    exercises,
  };
}

export const decodeProgress: Decoder<Progress> = (raw) => {
  if (!isRecord(raw)) return reject('Stored progress is not an object.');
  const version = raw['version'];
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    return reject('Stored progress has no version number, so this build will not read it.');
  }
  if (version !== PROGRESS_VERSION) {
    return reject(
      `Stored progress is version ${String(version)}; this build reads version ${String(PROGRESS_VERSION)}. ` +
        'The record has been left alone rather than replaced.',
    );
  }
  if (!isRecord(raw['lessons'])) return reject('Stored progress has no lessons object.');
  const lessons: Record<string, LessonProgress> = {};
  for (const [k, v] of Object.entries(raw['lessons'])) {
    const parsed = lesson(v, `lessons["${k}"]`);
    if (typeof parsed === 'string') return reject(`Stored progress is damaged: ${parsed}.`);
    lessons[k] = parsed;
  }
  return accept({ version: PROGRESS_VERSION, lessons });
};

/**
 * Bring an older record forward, where that is possible without inventing anything.
 *
 * There is one version, so today this returns `null` for everything it is given, which means
 * "no migration exists for this". It is here, with its shape fixed and tested, so that the
 * first real migration has somewhere to go that is not the middle of the store.
 */
export function migrate(version: number): ((raw: unknown) => Progress) | null {
  void version;
  return null;
}
