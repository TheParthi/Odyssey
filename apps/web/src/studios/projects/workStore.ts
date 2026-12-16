import { readLocal, stringRecord, writeLocal, type Decoded } from '@odyssey/persistence';

/**
 * The learner's own work in the Project Engineering Lab, kept between visits.
 *
 * A project is hours of work across six stages. Losing it to a reload would make the module
 * unusable, and it was unusable in exactly that way until this existed: only the decision
 * journal survived a refresh, and the code and SQL did not.
 *
 * Two keys, both read through `readLocal` so neither can be trusted blind:
 *
 *  - `odyssey:project-work` — the text in each editor, keyed by project and work item.
 *  - `odyssey:project-journal` — the recorded decisions. The key name is unchanged from the
 *    first version so a learner who already has a journal keeps it.
 *
 * Both are capped. 20,000 characters is far more than any milestone needs and far less than
 * enough to fill a browser's storage quota with one project, which matters because filling it
 * would break *progress* — a learner losing their lesson history to a runaway project editor
 * would be our fault, not theirs.
 */

const WORK_KEY = 'odyssey:project-work';
const JOURNAL_KEY = 'odyssey:project-journal';

export const MAX_WORK_CHARS = 20_000;
export const MAX_JOURNAL_CHARS = 200;

export type WorkText = Readonly<Record<string, string>>;

/** `project · stage · item` — unique across projects, so two projects cannot collide. */
export const workKey = (projectId: string, slot: string): string => `${projectId}/${slot}`;

export const readWork = (): Decoded<WorkText> =>
  readLocal(WORK_KEY, stringRecord(MAX_WORK_CHARS));

export const readJournal = (): Decoded<WorkText> =>
  readLocal(JOURNAL_KEY, stringRecord(MAX_JOURNAL_CHARS));

export function saveWork(all: WorkText): 'written' | 'refused' {
  return writeLocal(WORK_KEY, all);
}

export function saveJournal(all: WorkText): 'written' | 'refused' {
  return writeLocal(JOURNAL_KEY, all);
}

/**
 * Everything the lab holds, for the export the data controls offer.
 *
 * `malformed` is included rather than skipped: a learner exporting their work before clearing
 * a damaged record should get the damaged record too, because it is theirs and because it is
 * the only copy. The export says which it is.
 */
export interface ProjectExport {
  readonly work: WorkText | { readonly unreadable: string };
  readonly journal: WorkText | { readonly unreadable: string };
}

const shape = (d: Decoded<WorkText>): WorkText | { readonly unreadable: string } => {
  if (d.kind === 'ok') return d.value;
  if (d.kind === 'absent') return {};
  if (d.kind === 'malformed') return { unreadable: `${d.detail} The stored text was: ${d.raw}` };
  return { unreadable: d.detail };
};

export function exportProjectWork(): ProjectExport {
  return { work: shape(readWork()), journal: shape(readJournal()) };
}

export const PROJECT_KEYS: ReadonlyArray<string> = [WORK_KEY, JOURNAL_KEY];
