/**
 * What the page is told about saving to the account: small, and loaded with the page, so the
 * screens that show it need not download the saving code to ask.
 */
import { useSyncExternalStore } from 'react';

/**
 *  - `off`: this build keeps work in the browser only, or nobody is signed in.
 *  - `loading`: the person's saved work is being fetched; their pages wait for it.
 *  - `asking`: this browser already holds work from before, and the person has not yet said it is theirs.
 *  - `failed`: the saved work could not be fetched in a browser that has none of it yet.
 *  - `unloaded`: the saving code itself could not be downloaded, so nobody has checked whose work is here.
 *  - `no-room`: the browser is too full to keep two people's work apart, or to bring this person's in.
 *  - `ready`: the pages are open and changes are saved as they are made.
 */
export type Phase = 'off' | 'loading' | 'asking' | 'failed' | 'unloaded' | 'no-room' | 'ready';

/**
 *  - `saved`: nothing here is waiting to be sent.
 *  - `pending`: there are changes not yet on the server.
 *  - `offline`: the server could not be reached; changes wait here.
 *  - `error`: the server answered, and refused or failed.
 *  - `signed-out`: the server no longer accepts this sign-in.
 */
export type Saving = 'saved' | 'pending' | 'offline' | 'error' | 'signed-out';

export interface Problems {
  /** Keys whose value is larger than one saved item may be. */
  readonly tooLarge: ReadonlyArray<string>;
  /** The account's space on the server is used up. */
  readonly full: boolean;
  /** Keys whose copy, here or on the server, this version of the page cannot read. */
  readonly unreadable: ReadonlyArray<string>;
  /** The browser refused to store saved work that arrived: it has no room left. */
  readonly noRoom: boolean;
}

export const NO_PROBLEMS: Problems = { tooLarge: [], full: false, unreadable: [], noRoom: false };

export interface SyncStatus {
  readonly phase: Phase;
  readonly saving: Saving;
  readonly problems: Problems;
  /** When everything here was last known to be on the server (epoch milliseconds). */
  readonly savedAt: number | null;
  /** How many items changed in this browser, since the page loaded, because of another device. */
  readonly fromElsewhere: number;
}

const START: SyncStatus = { phase: 'off', saving: 'saved', problems: NO_PROBLEMS, savedAt: null, fromElsewhere: 0 };

let current: SyncStatus = START;
const listeners = new Set<() => void>();

export const syncStatus = (): SyncStatus => current;

export function setSyncStatus(patch: Partial<SyncStatus>): void {
  const next = { ...current, ...patch };
  if ((Object.keys(next) as (keyof SyncStatus)[]).every((k) => next[k] === current[k])) return;
  current = next;
  for (const l of listeners) l();
}

export function resetSyncStatus(): void {
  setSyncStatus(START);
}

export function watchSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(watchSyncStatus, syncStatus);
}

/* ------------------------------------------------------------------ work that arrived */

/**
 * Fired on this window after saved work from another device was written into this browser.
 * A page that holds a copy of one of the keys in memory reads it again, so that its next save
 * does not put the old copy back over what arrived.
 */
export const ARRIVED_EVENT = 'odyssey:saved-work-arrived';

export interface Arrived {
  readonly keys: ReadonlyArray<string>;
}

/**
 * Call `again` when a key this page holds in memory was written by something other than the
 * page itself: saved work arriving in this tab, or any write in another tab.
 */
export function onOutsideChange(holds: (key: string) => boolean, again: () => void): () => void {
  const arrived = (e: Event): void => {
    const keys = (e as CustomEvent<Arrived | undefined>).detail?.keys ?? [];
    if (keys.some(holds)) again();
  };
  // A null key is "everything was cleared".
  const stored = (e: StorageEvent): void => {
    if (e.key === null || holds(e.key)) again();
  };
  addEventListener(ARRIVED_EVENT, arrived);
  addEventListener('storage', stored);
  return () => {
    removeEventListener(ARRIVED_EVENT, arrived);
    removeEventListener('storage', stored);
  };
}
