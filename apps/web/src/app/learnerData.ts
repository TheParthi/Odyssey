import { HAS_SERVER } from '../account/apiBase.js';
import { exportProjectWork } from '../studios/projects/workStore.js';
import { ATTEMPTS_KEY, decodeAttempts } from '../practice/model/attempts.js';
import { PROGRAM_PREFIX } from './programStore.js';

/**
 * Everything Odyssey has stored about one learner — exported together, deleted together.
 *
 * This module exists because of a defect in the copy. The dashboard's button said **"Delete
 * everything stored"** and cleared the progress record only: the decision journal, the project
 * editors, the saved SQL per lesson and the engine opt-in all survived it. And "Export my
 * progress" exported the progress record alone, so a learner who exported, deleted and came
 * back had lost the project they spent an evening on and had been told they had a copy.
 *
 * A product whose argument is that it does not claim more than it can support does not get to
 * ship a delete button that deletes some of it. So the list of keys lives in one place, both
 * buttons read from that one place, and `ODYSSEY_KEY_PREFIXES` is what makes the delete total:
 * anything under `odyssey:` goes, including a key a future version adds and forgets to list
 * here.
 */

/** Every key Odyssey writes begins with this. The delete sweeps by prefix for that reason. */
export const ODYSSEY_PREFIX = 'odyssey:';

export interface LearnerDataExport {
  readonly exportedAt: string;
  readonly whatThisIs: string;
  readonly progress: unknown;
  readonly projectWork: unknown;
  readonly savedSql: Readonly<Record<string, unknown>>;
  readonly savedPrograms: Readonly<Record<string, string>>;
  readonly otherKeys: Readonly<Record<string, string>>;
}

function allOdysseyKeys(): ReadonlyArray<string> {
  try {
    return Object.keys(globalThis.localStorage ?? {}).filter((k) => k.startsWith(ODYSSEY_PREFIX));
  } catch {
    return [];
  }
}

const readRaw = (key: string): string | null => {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

/** What of one stored value is this person's, when a browser is used by more than one. */
function ownPart(key: string, raw: string | null, uid: string): string | null {
  const whose = /^odyssey:(?:profile|share):(.*)$/.exec(key);
  if (whose !== null && whose[1] !== uid) return null;
  if (key !== ATTEMPTS_KEY || raw === null) return raw;
  try {
    const log = decodeAttempts(JSON.parse(raw));
    if (log.ok) return JSON.stringify({ ...log.value, attempts: log.value.attempts.filter((a) => a.by === undefined || a.by === uid) });
  } catch {
    /* damaged: exported as it is, like everything that cannot be read */
  }
  return raw;
}

/**
 * Collect everything, including anything that cannot be parsed.
 *
 * A value that will not parse is exported as its raw text under `otherKeys` rather than
 * dropped. It is the learner's only copy, and an export that silently omits the damaged part
 * is how someone discovers after deleting that the export was incomplete.
 */
export function collectLearnerData(
  progressJson: string,
  now: () => string = () => new Date().toISOString(),
  /** With a server: whose copy this is. Other people's profiles and tries in this browser stay out of it. */
  uid: string | null = null,
): LearnerDataExport {
  const keys = allOdysseyKeys();
  const savedSql: Record<string, unknown> = {};
  const savedPrograms: Record<string, string> = {};
  const otherKeys: Record<string, string> = {};

  for (const key of keys) {
    const raw = uid === null ? readRaw(key) : ownPart(key, readRaw(key), uid);
    if (raw === null) continue;
    if (key.startsWith(`${ODYSSEY_PREFIX}workspace:`)) {
      try {
        savedSql[key.slice(`${ODYSSEY_PREFIX}workspace:`.length)] = JSON.parse(raw);
      } catch {
        otherKeys[key] = raw;
      }
      continue;
    }
    if (key.startsWith(PROGRAM_PREFIX)) {
      savedPrograms[key.slice(PROGRAM_PREFIX.length)] = raw;
      continue;
    }
    // Progress and the project work are carried in their own fields, parsed and validated.
    if (key === `${ODYSSEY_PREFIX}progress` || key === `${ODYSSEY_PREFIX}project-work` || key === `${ODYSSEY_PREFIX}project-journal`) {
      continue;
    }
    otherKeys[key] = raw;
  }

  let progress: unknown;
  try {
    progress = JSON.parse(progressJson);
  } catch {
    progress = progressJson;
  }

  return {
    exportedAt: now(),
    whatThisIs:
      'Everything Odyssey had stored in this browser for you: lesson progress, your project ' +
      'work and decision journal, the SQL and the programs you saved in each lesson, and the ' +
      'remaining preferences. ' +
      (HAS_SERVER ? 'The same work is saved to your account.' : 'This file is the only copy: if you shared your progress, only a short summary of it was sent.'),
    progress,
    projectWork: exportProjectWork(),
    savedSql,
    savedPrograms,
    otherKeys,
  };
}

export interface DeleteReport {
  /** Keys removed, so the interface can say how much went rather than just "done". */
  readonly removed: ReadonlyArray<string>;
  readonly failed: ReadonlyArray<string>;
}

/**
 * Delete everything under the `odyssey:` prefix.
 *
 * Sweeping by prefix rather than by a list of known keys is deliberate: the list was wrong
 * once already, and a key that a later version adds would otherwise survive a delete the
 * learner was told was total.
 */
export function deleteLearnerData(): DeleteReport {
  const removed: string[] = [];
  const failed: string[] = [];
  for (const key of allOdysseyKeys()) {
    try {
      globalThis.localStorage?.removeItem(key);
      removed.push(key);
    } catch {
      failed.push(key);
    }
  }
  return { removed, failed };
}
