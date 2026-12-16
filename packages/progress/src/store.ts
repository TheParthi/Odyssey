import { readLocal, removeLocal, writeLocal } from '@odyssey/persistence';
import { EMPTY_PROGRESS, type Progress } from './types.js';
import { decodeProgress } from './validate.js';

/**
 * ADR-0009 applies here too: local-first, one store, and the three load states. Progress that
 * the browser removed is reported as removed — showing a fresh, empty history to a learner who
 * had one is a data-loss event presented as a clean start.
 */
export type ProgressLoad =
  | { readonly kind: 'first-visit'; readonly progress: Progress }
  | { readonly kind: 'restored'; readonly progress: Progress }
  | { readonly kind: 'lost'; readonly lastSeenAt: string; readonly progress: Progress }
  | {
      readonly kind: 'unreadable';
      readonly detail: string;
      readonly progress: Progress;
    };

const KEY = 'odyssey:progress';
const CRUMB = 'odyssey:progress-seen';

export class ProgressStore {
  /**
   * Read what is stored, and say honestly which of the five situations we are in.
   *
   * The decoding is `decodeProgress`, which checks the whole shape rather than the version
   * alone. Before that, a record with the right version and a damaged body was returned as
   * `restored`, and the dashboard crashed on it — a corrupt key could take down the page.
   */
  load(): ProgressLoad {
    const decoded = readLocal(KEY, decodeProgress);

    if (decoded.kind === 'unavailable') {
      return { kind: 'unreadable', detail: decoded.detail, progress: EMPTY_PROGRESS };
    }
    if (decoded.kind === 'malformed') {
      return { kind: 'unreadable', detail: decoded.detail, progress: EMPTY_PROGRESS };
    }

    // The crumb only matters when the progress key itself is absent: it is how "you have never
    // been here" is told apart from "your work was here and the browser removed it" (S7).
    let crumb: string | null = null;
    try {
      crumb = globalThis.localStorage?.getItem(CRUMB) ?? null;
    } catch {
      crumb = null;
    }

    if (decoded.kind === 'absent') {
      return crumb === null
        ? { kind: 'first-visit', progress: EMPTY_PROGRESS }
        : { kind: 'lost', lastSeenAt: crumb, progress: EMPTY_PROGRESS };
    }
    return { kind: 'restored', progress: decoded.value };
  }

  /** Returns whether the write happened, so nothing can claim work was saved when it was not. */
  save(progress: Progress, at: string): 'written' | 'refused' {
    const first = writeLocal(KEY, progress);
    const second = writeLocal(CRUMB, at);
    return first === 'written' && second === 'written' ? 'written' : 'refused';
  }

  export(progress: Progress): string {
    return JSON.stringify(progress, null, 2);
  }

  /**
   * Remove everything Odyssey has stored for this learner.
   *
   * The crumb goes too. Keeping it would make the next visit report progress as *lost* —
   * which is the state for *something went wrong*, and a deletion the learner asked for is
   * not that. Telling someone their data was lost when they deleted it is a small lie that
   * would undermine every other state this store distinguishes.
   */
  clear(): void {
    removeLocal(KEY);
    removeLocal(CRUMB);
  }
}
