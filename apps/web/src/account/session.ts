import { useSyncExternalStore } from 'react';
import { ACCOUNTS, type AccountsConfig } from './config.js';

/**
 * Who is signed in, without loading the sign-in SDK unless it is needed.
 *
 * The SDK keeps its session in localStorage under a key of its own. If that key is absent nobody is
 * signed in, which can be known without downloading anything: a visitor who never opens the account
 * page makes no request to anyone.
 */
export interface AccountUser {
  readonly uid: string;
  readonly email: string;
  readonly name: string;
  readonly photo: string | null;
  readonly verified: boolean;
  /** Firebase's own provider ids, such as `password` and `google.com`. */
  readonly providers: ReadonlyArray<string>;
  readonly created: string | null;
  readonly lastSignIn: string | null;
}

export type Session =
  | { readonly kind: 'checking' }
  | { readonly kind: 'out' }
  | { readonly kind: 'in'; readonly user: AccountUser }
  /** The SDK could not be downloaded or started. */
  | { readonly kind: 'failed' };

export type Client = typeof import('./client.js');

export function storedSessionKey(config: Pick<AccountsConfig, 'apiKey'>): string {
  return `firebase:authUser:${config.apiKey}:[DEFAULT]`;
}

function hasStoredSession(): boolean {
  if (ACCOUNTS.kind !== 'on') return false;
  try {
    return localStorage.getItem(storedSessionKey(ACCOUNTS.config)) !== null;
  } catch {
    return false;
  }
}

let current: Session = hasStoredSession() ? { kind: 'checking' } : { kind: 'out' };
const listeners = new Set<() => void>();

export function publishSession(next: Session): void {
  current = next;
  for (const l of listeners) l();
}

/** The session now, outside React. */
export const sessionNow = (): Session => current;

/** Be told of every session change, outside React. Returns a function that stops it. */
export function watchSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The account in use now, to name a try as it is recorded. */
export const currentUid = (): string | null => (current.kind === 'in' ? current.user.uid : null);

let client: Promise<Client> | null = null;

/** Download and start the SDK, once. A failed download can be tried again. */
export function loadClient(): Promise<Client> {
  client ??= import('./client.js')
    .then(async (m) => {
      await m.start();
      return m;
    })
    .catch((err: unknown) => {
      client = null;
      throw err;
    });
  return client;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (client === null && current.kind === 'checking') {
    loadClient().catch(() => publishSession({ kind: 'failed' }));
  }
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => current);
}

export function retrySession(): void {
  publishSession({ kind: 'checking' });
  loadClient().catch(() => publishSession({ kind: 'failed' }));
}
