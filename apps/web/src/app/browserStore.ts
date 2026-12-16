import {
  BREADCRUMB_PREFIX,
  accept,
  isRecord,
  readLocal,
  reject,
  type Breadcrumb,
  type Decoder,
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

/**
 * Stored text is not trusted, because `localStorage` is a place the learner, anything else on
 * this origin, a browser extension and an older build of Odyssey can all write to. Casting
 * `JSON.parse` output to `WorkspaceSnapshot` was the one read path left doing that, and it was
 * recorded as a finding in `docs/validation/15-security-and-production-readiness.md` §8 item 4.
 *
 * A snapshot that does not decode is reported as absent rather than repaired or deleted. With
 * the breadcrumb still present that makes `load()` say **lost**, which is the honest answer:
 * there was work here and this build cannot give it back.
 */
const MAX_SQL_CHARS = 20_000;

const decodeSnapshot: Decoder<WorkspaceSnapshot> = (raw) => {
  if (!isRecord(raw)) return reject('The stored workspace is not an object.');
  const { lessonId, sql, savedAt } = raw;
  if (typeof lessonId !== 'string' || typeof sql !== 'string' || typeof savedAt !== 'string') {
    return reject('The stored workspace needs lessonId, sql and savedAt, all as text.');
  }
  if (sql.length > MAX_SQL_CHARS) {
    return reject(`The stored query is ${String(sql.length)} characters, over the ${String(MAX_SQL_CHARS)} this build keeps.`);
  }
  return accept({ lessonId, sql, savedAt });
};

const decodeBreadcrumb: Decoder<Breadcrumb> = (raw) => {
  if (!isRecord(raw)) return reject('The stored breadcrumb is not an object.');
  const { lessonId, lastSeenAt } = raw;
  if (typeof lessonId !== 'string' || typeof lastSeenAt !== 'string') {
    return reject('The stored breadcrumb needs lessonId and lastSeenAt, both as text.');
  }
  return accept({ lessonId, lastSeenAt });
};

export class BrowserStore implements WorkspaceStore {
  async read(lessonId: string): Promise<WorkspaceSnapshot | null> {
    const decoded = readLocal(KEY(lessonId), decodeSnapshot);
    return decoded.kind === 'ok' ? decoded.value : null;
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
    const decoded = readLocal(`odyssey:${BREADCRUMB_PREFIX}${lessonId}`, decodeBreadcrumb);
    return decoded.kind === 'ok' ? decoded.value : null;
  }
}
