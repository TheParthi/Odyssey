import {
  BREADCRUMB_PREFIX,
  type Breadcrumb,
  type WorkspaceSnapshot,
  type WorkspaceStore,
} from '@odyssey/persistence';

/**
 * ADR-0009: local-first, one store. The breadcrumb lives in the SAME store as the snapshot on
 * purpose — S7 measured eviction taking IndexedDB and localStorage together, so a breadcrumb
 * kept elsewhere would report phantom losses.
 *
 * localStorage here, not IndexedDB, because v0.1 stores one short string per lesson and
 * OPFS/IndexedDB are reserved for engine data. Every call is guarded: a browser in private
 * mode can throw on write, and that is a state, not a crash.
 */
const KEY = (lessonId: string) => `odyssey:workspace:${lessonId}`;

export class BrowserStore implements WorkspaceStore {
  async read(lessonId: string): Promise<WorkspaceSnapshot | null> {
    try {
      const raw = localStorage.getItem(KEY(lessonId));
      return raw === null ? null : (JSON.parse(raw) as WorkspaceSnapshot);
    } catch {
      return null;
    }
  }
  async write(snapshot: WorkspaceSnapshot): Promise<void> {
    try {
      localStorage.setItem(KEY(snapshot.lessonId), JSON.stringify(snapshot));
      const crumb: Breadcrumb = { lessonId: snapshot.lessonId, lastSeenAt: snapshot.savedAt };
      localStorage.setItem(`odyssey:${BREADCRUMB_PREFIX}${snapshot.lessonId}`, JSON.stringify(crumb));
    } catch {
      /* Storage refused. The editor keeps the text in memory; the UI already tells the
         learner that work lives in this browser and may not survive. */
    }
  }
  async keys(): Promise<ReadonlyArray<string>> {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith('odyssey:workspace:'));
    } catch {
      return [];
    }
  }
  async clear(): Promise<void> {
    try {
      for (const k of await this.keys()) localStorage.removeItem(k);
    } catch {
      /* nothing to do */
    }
  }
  async readBreadcrumb(lessonId: string): Promise<Breadcrumb | null> {
    try {
      const raw = localStorage.getItem(`odyssey:${BREADCRUMB_PREFIX}${lessonId}`);
      return raw === null ? null : (JSON.parse(raw) as Breadcrumb);
    } catch {
      return null;
    }
  }
}
