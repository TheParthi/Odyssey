/**
 * A versioned envelope in localStorage: `{ v, data }`.
 *
 * Reading never throws. Data that is not JSON, has another version, or fails the shape check is
 * IGNORED (the caller gets the empty value) and reported as `corrupt`, so the page can say so
 * instead of silently showing nothing. The unreadable text is copied to `<key>:unreadable` before
 * the first write replaces it, so nothing the learner had is destroyed without a copy.
 */
export type ReadNotice = null | 'corrupt' | 'blocked';

export interface Envelope<T> {
  readonly data: T;
  readonly notice: ReadNotice;
}

export function readEnvelope<T>(key: string, version: number, isData: (v: unknown) => v is T, empty: () => T): Envelope<T> {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { data: empty(), notice: 'blocked' };
  }
  if (raw === null) return { data: empty(), notice: null };
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v === 'object' && v !== null && (v as { v?: unknown }).v === version && isData((v as { data?: unknown }).data)) {
      return { data: (v as { data: T }).data, notice: null };
    }
  } catch {
    /* fall through: unreadable */
  }
  return { data: empty(), notice: 'corrupt' };
}

/** Returns false when the browser refused to store it (full, or blocked). */
export function writeEnvelope<T>(key: string, version: number, data: T, wasCorrupt: boolean): boolean {
  try {
    if (wasCorrupt) {
      const old = localStorage.getItem(key);
      if (old !== null && localStorage.getItem(`${key}:unreadable`) === null) localStorage.setItem(`${key}:unreadable`, old);
    }
    localStorage.setItem(key, JSON.stringify({ v: version, data }));
    return true;
  } catch {
    return false;
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
