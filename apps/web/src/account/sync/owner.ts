/**
 * Whose work the browser holds.
 *
 * Before accounts could save, everything in a browser belonged to whoever sat at it. Now work
 * is a person's, and one browser may be used by two people in turn. A small marker names the
 * account whose work is here; these functions keep that true:
 *
 *  - work found in a browser with no marker is offered to the person, never taken silently;
 *  - a person who signs out with everything saved leaves nothing of theirs behind;
 *  - a person who could not save before leaving has their work set aside, out of the next
 *    person's sight and out of the next person's account, until they come back.
 */
import { ATTEMPTS_KEY } from '../../practice/model/attempts.js';
import { heldKey, heldPrefix, isCrumb, LEFT_KEY, NOBODY, notMineKey, OWNER_KEY, PREFIX, profileKey, ruleFor, stateKey } from './keys.js';
import { ownAttempts, withOwnAttempts } from './merge.js';

const TAKEN_KEY = 'odyssey:share-old-tries';

/** The account that claimed the attempts recorded before accounts existed, if any did. */
export function takenBy(store: Storage): string | null {
  try {
    const v: unknown = JSON.parse(store.getItem(TAKEN_KEY) ?? 'null');
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  }
}

/** Every key in the browser that is this person's work. */
export function personKeys(store: Storage, uid: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k !== null && k.startsWith(PREFIX) && ruleFor(k, uid)?.scope === 'person') out.push(k);
  }
  return out;
}

/** True when the browser holds work that could be this person's, beyond the profile they just filled in. */
export function hasWork(store: Storage, uid: string): boolean {
  return personKeys(store, uid).some((k) => {
    if (k === profileKey(uid)) return false;
    if (k === ATTEMPTS_KEY) return ownAttempts(store.getItem(k), uid, takenBy(store)) !== null;
    return store.getItem(k) !== null;
  });
}

export const hasState = (store: Storage, uid: string): boolean => store.getItem(stateKey(uid)) !== null;

/**
 * Write an account's name on the tries that name nobody, so that the next person to sign in here
 * is not taken for the one who made them.
 */
function nameAttempts(store: Storage, uid: string): void {
  const raw = store.getItem(ATTEMPTS_KEY);
  const taken = takenBy(store);
  const own = ownAttempts(raw, uid, taken);
  if (own === null || own === undefined) return;
  const next = withOwnAttempts(raw, own, uid, taken);
  if (typeof next === 'string' && next !== raw) store.setItem(ATTEMPTS_KEY, next);
}

/** The reverse, for tries set aside for nobody: they are unnamed again, and can be asked about. */
function unnameAttempts(store: Storage): void {
  const raw = store.getItem(ATTEMPTS_KEY);
  if (raw === null || !raw.includes(`"by":"${NOBODY}"`)) return;
  store.setItem(ATTEMPTS_KEY, raw.replaceAll(`,"by":"${NOBODY}"`, ''));
}

/**
 * Set another account's work aside. Attempts stay where they are: each record already names
 * its account, and nobody is shown another's. Answers false when the browser had no room, in
 * which case nothing more is moved and saving must not start.
 */
function hold(store: Storage, other: string): boolean {
  for (const key of personKeys(store, other)) {
    if (key === ATTEMPTS_KEY || key === profileKey(other)) continue;
    const value = store.getItem(key);
    if (value === null) continue;
    try {
      store.setItem(heldKey(other, key), value);
    } catch {
      return false;
    }
    store.removeItem(key);
  }
  return true;
}

const hasHeld = (store: Storage, uid: string): boolean => {
  for (let i = 0; i < store.length; i++) if (store.key(i)?.startsWith(heldPrefix(uid)) === true) return true;
  return false;
};

/**
 * Bring back what was set aside for this account, wherever the browser has nothing in its place.
 * False when some of it did not fit: saving must not start then, or a missing value would be
 * taken for one the person deleted.
 */
function restore(store: Storage, uid: string): boolean {
  const prefix = heldPrefix(uid);
  const names: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k !== null && k.startsWith(prefix)) names.push(k);
  }
  let whole = true;
  // Work before the crumb that says there was work.
  for (const name of names.sort((a, b) => Number(isCrumb(a.slice(prefix.length))) - Number(isCrumb(b.slice(prefix.length))))) {
    const key = name.slice(prefix.length);
    const value = store.getItem(name);
    if (value === null || store.getItem(key) !== null) continue;
    try {
      store.setItem(key, value);
    } catch {
      whole = false;
      continue;
    }
    store.removeItem(name);
  }
  return whole;
}

/**
 * Make the browser this person's before anything is saved.
 *
 *  - `mine`: the work here is theirs (or there is none); saving may start.
 *  - `asking`: the browser holds work from before and nobody has said whose it is.
 *  - `no-room`: the browser is too full to set somebody else's work aside, or to bring theirs back.
 */
export function claim(store: Storage, uid: string): 'mine' | 'asking' | 'no-room' {
  try {
    const owner = store.getItem(OWNER_KEY);
    if (owner !== uid) {
      if (owner !== null) {
        if (!hold(store, owner)) return 'no-room';
        store.removeItem(OWNER_KEY);
      }
      if (hasHeld(store, uid)) {
        // Theirs is on its way back: whatever a visitor left in its place gives way.
        if (hasWork(store, uid) && !holdForNobody(store)) return 'no-room';
      } else if (!hasState(store, uid)) {
        // Somebody new here may be the one whose work another person said was not theirs.
        if (store.getItem(notMineKey(uid)) === null && !hasWork(store, uid)) {
          if (!restore(store, NOBODY)) return 'no-room';
          unnameAttempts(store);
        }
        if (hasWork(store, uid)) return 'asking';
      }
      store.setItem(OWNER_KEY, uid);
    }
    if (!restore(store, uid)) return 'no-room';
    nameAttempts(store, uid);
    return 'mine';
  } catch {
    return 'no-room';
  }
}

/** Set aside work that has no account. Its tries are named too, or the next person would be given them. */
function holdForNobody(store: Storage): boolean {
  if (!hold(store, NOBODY)) return false;
  nameAttempts(store, NOBODY);
  return true;
}

/**
 * The person said the work found here is not theirs. It is kept, out of their account, and offered
 * to the next person who signs in here for the first time.
 */
export function refuse(store: Storage, uid: string): boolean {
  try {
    if (!holdForNobody(store)) return false;
    store.setItem(notMineKey(uid), '1');
    store.setItem(OWNER_KEY, uid);
    return true;
  } catch {
    return false;
  }
}

/** The person said the work found here is theirs. */
export function accept(store: Storage, uid: string): boolean {
  try {
    store.setItem(OWNER_KEY, uid);
    nameAttempts(store, uid);
    return true;
  } catch {
    return false;
  }
}

export interface Cleared {
  readonly removed: ReadonlyArray<string>;
  readonly failed: ReadonlyArray<string>;
}

/**
 * "Delete everything stored", in a browser that may also hold other people's work: everything of
 * this person's and of the browser's own goes, and nothing that is somebody else's.
 */
export function clearOwn(store: Storage, uid: string): Cleared {
  const removed: string[] = [];
  const failed: string[] = [];
  const names: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k !== null && k.startsWith(PREFIX)) names.push(k);
  }
  const taken = takenBy(store);
  for (const key of names.sort((a, b) => Number(isCrumb(b)) - Number(isCrumb(a)))) {
    const whose = /^odyssey:(?:profile|share):(.*)$/.exec(key);
    if (whose !== null && whose[1] !== uid) continue;
    if (key === TAKEN_KEY && taken !== uid) continue;
    try {
      const raw = store.getItem(key);
      const rest = key === ATTEMPTS_KEY ? withOwnAttempts(raw, null, uid, taken) : null;
      // An unreadable log goes whole: it cannot be told whose it is, and they asked for everything.
      if (typeof rest === 'string') store.setItem(key, rest);
      else store.removeItem(key);
      if (rest !== raw) removed.push(key);
    } catch {
      failed.push(key);
    }
  }
  return { removed, failed };
}

/**
 * Remove this person's work from the browser. Only ever called when all of it is on the server,
 * or when the person asked for it to be deleted. Other accounts' attempt records stay.
 */
export function wipe(store: Storage, uid: string, now: number): void {
  const taken = takenBy(store);
  // First what says the work is theirs: another tab that looks now must not take an emptying
  // browser for a person deleting everything.
  store.removeItem(OWNER_KEY);
  store.removeItem(stateKey(uid));
  // A crumb goes before the work it speaks for, so no moment says "your work was lost".
  for (const key of personKeys(store, uid).sort((a, b) => Number(isCrumb(b)) - Number(isCrumb(a)))) {
    if (key !== ATTEMPTS_KEY) {
      store.removeItem(key);
      continue;
    }
    const next = withOwnAttempts(store.getItem(key), null, uid, taken);
    if (next === undefined) continue;
    if (next === null) store.removeItem(key);
    else store.setItem(key, next);
  }
  try {
    store.setItem(LEFT_KEY, String(now));
  } catch {
    /* only a hint to this browser's other tabs */
  }
}

/** True for a few seconds after a sign-out cleared this browser, in any of its tabs. */
export function leftJustNow(store: Storage, now: number, withinMs = 10_000): boolean {
  const at = Number(store.getItem(LEFT_KEY) ?? 'NaN');
  return Number.isFinite(at) && now - at >= 0 && now - at < withinMs;
}
