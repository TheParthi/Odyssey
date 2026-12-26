import type { WorkspaceSnapshot, WorkspaceStore } from './store.js';

/**
 * EXPORT — ADR-0009 ships it in v0.1, and `Q-G4` requires the learner to be offered it rather
 * than told about it.
 *
 * Until this existed the product was in the one position it is built to avoid: the data-loss
 * message said *"Export your queries to keep them next time"* and there was no export. The
 * copy promised an affordance that did not exist.
 *
 * The file is plain SQL with comments, not JSON. A learner's queries are the thing worth
 * keeping, and SQL is the format every other database tool can already read — a JSON wrapper
 * would be faithful to Odyssey's internals and useless everywhere else.
 */

export interface ExportBundle {
  readonly exportedAt: string;
  readonly snapshots: ReadonlyArray<WorkspaceSnapshot>;
}

const KEY_PREFIX = 'odyssey:workspace:';

/** Everything the store holds, oldest save first so the file reads as a history. */
export async function collectExport(
  store: WorkspaceStore,
  now: () => string = () => new Date().toISOString(),
): Promise<ExportBundle> {
  const keys = await store.keys();
  const ids = keys.map((k) => (k.startsWith(KEY_PREFIX) ? k.slice(KEY_PREFIX.length) : k));
  const read = await Promise.all(ids.map((id) => store.read(id)));
  const snapshots = read
    .filter((s): s is WorkspaceSnapshot => s !== null)
    .slice()
    .sort((a, b) => a.savedAt.localeCompare(b.savedAt));
  return { exportedAt: now(), snapshots };
}

/**
 * The file's text. An empty export is still a valid file and says so: a learner who exports
 * before writing anything should get an explanation, not a zero-byte download.
 */
export function toExportText(bundle: ExportBundle, toAccount = false): string {
  const head = [
    '-- Odyssey — your saved queries',
    `-- Exported ${bundle.exportedAt}`,
    '--',
    ...(toAccount
      ? ['-- This file is yours. The same queries are saved to your Odyssey account.']
      : ['-- This file is yours. Odyssey keeps work in this browser only, so this export is the', '-- only copy that survives clearing site data or switching device.']),
    '',
  ];
  if (bundle.snapshots.length === 0) {
    return [...head, '-- Nothing has been saved yet, so there is nothing below this line.', ''].join('\n');
  }
  const body = bundle.snapshots.flatMap((s) => [
    `-- ${s.lessonId} — last saved ${s.savedAt}`,
    s.sql.trimEnd(),
    ';',
    '',
  ]);
  return [...head, ...body].join('\n');
}

/** A filename that sorts and does not collide: the export's own timestamp, date only. */
export function exportFilename(exportedAt: string): string {
  const day = exportedAt.slice(0, 10);
  return `odyssey-queries-${day}.sql`;
}

/**
 * Ask the browser to stop evicting this origin.
 *
 * `S7` measured eviction taking IndexedDB and localStorage together, so this is the only
 * mitigation that exists. The answer is reported to the learner VERBATIM — a refusal is a
 * fact about their browser, not something to hide behind a success message. `estimate()` is
 * never consulted: `S7` measured it under-reporting by roughly 400x.
 */
export type PersistOutcome = 'granted' | 'refused' | 'unsupported' | 'error';

export async function requestPersistentStorage(
  storage: { persist?: () => Promise<boolean>; persisted?: () => Promise<boolean> } | undefined,
): Promise<PersistOutcome> {
  if (storage?.persist === undefined) return 'unsupported';
  try {
    return (await storage.persist()) ? 'granted' : 'refused';
  } catch {
    return 'error';
  }
}

export function persistMessage(outcome: PersistOutcome): string {
  switch (outcome) {
    case 'granted':
      return 'Your browser agreed to keep this work until you remove it yourself.';
    case 'refused':
      return 'Your browser said no. It may still clear this work when space runs low, so export anything you want to keep.';
    case 'unsupported':
      return 'This browser does not offer that guarantee at all. Export anything you want to keep.';
    case 'error':
      return 'The browser failed to answer. Treat this work as temporary and export anything you want to keep.';
  }
}
