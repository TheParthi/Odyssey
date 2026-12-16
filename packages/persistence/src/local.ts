/**
 * Reading from `localStorage` without trusting it.
 *
 * Everything Odyssey stores is in a place the learner — and anything else running on the
 * origin, and a browser extension, and a previous version of this application — can write to.
 * `JSON.parse(raw) as Progress` is therefore a lie told to the type checker: the value has the
 * shape the cast claims only if nothing has ever gone wrong. Odyssey's whole argument is about
 * not making claims it cannot support, so it does not get to make that one.
 *
 * Four outcomes, and the application has to handle all four:
 *
 *  - `absent` — nothing stored. A first visit.
 *  - `ok` — stored, parsed, and **validated** against the shape the caller asked for.
 *  - `malformed` — stored and unusable. The raw text is handed back and **left in place**:
 *    overwriting someone's data because we could not read it is the one unrecoverable move.
 *  - `unavailable` — storage itself refused, as it does in some private modes.
 *
 * Nothing here throws. A corrupt key must not be able to stop the application from rendering,
 * and `storage-corruption.spec.ts` plants each shape of damage and proves it cannot.
 */

export type Decoded<T> =
  | { readonly kind: 'absent' }
  | { readonly kind: 'ok'; readonly value: T }
  | { readonly kind: 'malformed'; readonly detail: string; readonly raw: string }
  | { readonly kind: 'unavailable'; readonly detail: string };

/**
 * A decoder returns the value, or a string saying what is wrong with it.
 *
 * Returning the reason rather than `null` is what lets the interface say "stored progress is
 * version 4; this build reads version 1" instead of "could not read your progress".
 */
export type Decoder<T> = (raw: unknown) => { readonly ok: true; readonly value: T } | { readonly ok: false; readonly why: string };

export const accept = <T>(value: T): { readonly ok: true; readonly value: T } => ({ ok: true, value });
export const reject = (why: string): { readonly ok: false; readonly why: string } => ({ ok: false, why });

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // Access itself can throw before any key is read.
    return null;
  }
}

export function readLocal<T>(key: string, decode: Decoder<T>): Decoded<T> {
  const store = storage();
  if (store === null) {
    return {
      kind: 'unavailable',
      detail: 'This browser will not let Odyssey read stored data, so nothing is kept between visits.',
    };
  }
  let raw: string | null;
  try {
    raw = store.getItem(key);
  } catch (err) {
    return {
      kind: 'unavailable',
      detail: err instanceof Error ? err.message : 'stored data could not be read',
    };
  }
  if (raw === null) return { kind: 'absent' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      kind: 'malformed',
      detail: 'The stored value is not valid JSON. It has been left alone, not replaced.',
      raw,
    };
  }
  const result = decode(parsed);
  return result.ok
    ? { kind: 'ok', value: result.value }
    : { kind: 'malformed', detail: result.why, raw };
}

export type WriteOutcome = 'written' | 'refused';

/**
 * Write, and say whether it happened.
 *
 * The return value is the point. A silent `catch` lets the interface claim work was saved when
 * the quota was full or the mode was private, and `Q-G4` forbids exactly that claim.
 */
export function writeLocal(key: string, value: unknown): WriteOutcome {
  const store = storage();
  if (store === null) return 'refused';
  try {
    store.setItem(key, JSON.stringify(value));
    return 'written';
  } catch {
    return 'refused';
  }
}

export function removeLocal(key: string): WriteOutcome {
  const store = storage();
  if (store === null) return 'refused';
  try {
    store.removeItem(key);
    return 'written';
  } catch {
    return 'refused';
  }
}

/* ------------------------------------------------------- decoder building blocks */

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const isStringRecord = (v: unknown): v is Record<string, string> =>
  isRecord(v) && Object.values(v).every((x) => typeof x === 'string');

/** A record of strings, with every value capped. Unbounded stored text is a denial of service
 *  against the learner's own browser, and a 50 KB journal entry is not a journal entry. */
export function stringRecord(maxLength: number): Decoder<Record<string, string>> {
  return (raw) => {
    if (!isRecord(raw)) return reject('The stored value is not an object.');
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v !== 'string') return reject(`The entry "${k}" is not text.`);
      if (v.length > maxLength) {
        return reject(`The entry "${k}" is ${String(v.length)} characters, over the ${String(maxLength)} this build keeps.`);
      }
      out[k] = v;
    }
    return accept(out);
  };
}
