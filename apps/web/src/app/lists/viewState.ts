import { accept, isRecord, readLocal, reject, writeLocal } from '@odyssey/persistence';

/**
 * Where a learner was in a categorised list: which sections they had open, and how far down they
 * had scrolled.
 *
 * Mandate §14 ends with "browser back from a problem returns to the bank with the same section
 * expanded and scroll position". That has to survive a reload too, so it is `localStorage`, not
 * the session: a learner who closes the tab mid-topic comes back to the same place.
 *
 * It is a bookmark and nothing else — no marks, no attempts — so losing it loses nothing. A
 * stored value that cannot be read is ignored and the list opens at its default.
 */
const KEY = 'odyssey:ui:list:v1';

export interface ListView {
  /** Open group and section keys, as `ListPage` spells them. */
  readonly open: ReadonlyArray<string>;
  /** `scrollTop` of the list's own scroll container, in CSS pixels. */
  readonly scroll: number;
}

type Views = Record<string, ListView>;

function readViews(): Views {
  const d = readLocal<Views>(KEY, (raw: unknown) => {
    if (!isRecord(raw)) return reject('not an object');
    const out: Views = {};
    for (const [key, value] of Object.entries(raw)) {
      if (!isRecord(value)) continue;
      const open = Array.isArray(value.open) ? value.open.filter((x): x is string => typeof x === 'string') : [];
      const scroll = typeof value.scroll === 'number' && Number.isFinite(value.scroll) && value.scroll >= 0 ? value.scroll : 0;
      out[key] = { open, scroll };
    }
    return accept(out);
  });
  return d.kind === 'ok' ? d.value : {};
}

/** The stored view for one list, or null when there is none (a first visit). */
export function readListView(key: string): ListView | null {
  return readViews()[key] ?? null;
}

export function writeListView(key: string, view: ListView): void {
  const views = readViews();
  const had = views[key];
  if (had !== undefined && had.scroll === view.scroll && had.open.length === view.open.length && had.open.every((k, i) => k === view.open[i])) return;
  writeLocal(KEY, { ...views, [key]: { open: [...view.open], scroll: view.scroll } });
}

export function forgetListViews(): void {
  writeLocal(KEY, {});
}
