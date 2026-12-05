import { EMPTY_PROGRESS, PROGRESS_VERSION, type Progress } from './types.js';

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
  load(): ProgressLoad {
    let raw: string | null = null;
    let crumb: string | null = null;
    try {
      raw = localStorage.getItem(KEY);
      crumb = localStorage.getItem(CRUMB);
    } catch {
      return {
        kind: 'unreadable',
        detail: 'This browser will not let Odyssey read stored data, so progress is not kept.',
        progress: EMPTY_PROGRESS,
      };
    }
    if (raw === null) {
      return crumb === null
        ? { kind: 'first-visit', progress: EMPTY_PROGRESS }
        : { kind: 'lost', lastSeenAt: crumb, progress: EMPTY_PROGRESS };
    }
    try {
      const parsed = JSON.parse(raw) as Progress;
      if (parsed.version !== PROGRESS_VERSION) {
        // A future format is not guessed at. The record is kept, not overwritten.
        return {
          kind: 'unreadable',
          detail: `Stored progress is version ${String(parsed.version)}; this build reads version ${String(PROGRESS_VERSION)}.`,
          progress: EMPTY_PROGRESS,
        };
      }
      return { kind: 'restored', progress: parsed };
    } catch {
      return {
        kind: 'unreadable',
        detail: 'The stored progress could not be read. It has been left alone, not replaced.',
        progress: EMPTY_PROGRESS,
      };
    }
  }

  save(progress: Progress, at: string): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
      localStorage.setItem(CRUMB, at);
    } catch {
      /* Storage refused. The session keeps working; the UI already says where work lives. */
    }
  }

  export(progress: Progress): string {
    return JSON.stringify(progress, null, 2);
  }
}
