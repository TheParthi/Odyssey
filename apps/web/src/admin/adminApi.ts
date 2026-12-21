import { useEffect, useState } from 'react';
import { ACCOUNTS_ON } from '../account/config.js';
import { loadClient, type AccountUser } from '../account/session.js';
import { parseSummary, type Summary } from '../share/model.js';

/**
 * The browser's side of the admin page. It decides nothing: `admin/server.ts` asks Google who is
 * calling on every request. That server exists only on the owner's computer, so a built site never asks.
 */
// DEV first: it is the constant `false` in a production build, so everything behind it is left out.
export const ADMIN_HERE = import.meta.env.DEV && ACCOUNTS_ON;

export interface Person {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly confirmed: boolean;
  readonly disabled: boolean;
  readonly providers: ReadonlyArray<string>;
  readonly created: string | null;
  readonly lastSignIn: string | null;
}

export interface People {
  readonly people: ReadonlyArray<Person>;
  /** There are more accounts than were listed. */
  readonly cut: boolean;
  readonly me: string;
}

const WORDS: Readonly<Record<string, string>> = {
  'signed-out': 'Your session has ended. Sign in again.',
  'not-admin': 'This account is not the administrator’s.',
  'not-here': 'The admin page works only on the computer that runs Odyssey.',
  'bad-key': 'Firebase did not accept the key file. Download a new one and replace it.',
  'google-refused': 'Firebase refused that. Try again in a moment.',
  offline: 'Firebase could not be reached. Check your connection and try again.',
  yourself: 'You cannot disable your own account.',
  'no-such-person': 'That account no longer exists. Refresh the list.',
};

export class AdminError extends Error {
  constructor(readonly code: string) {
    super(WORDS[code] ?? 'Something went wrong. Try again in a moment.');
  }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const token = await (await loadClient()).token();
  const res = await fetch(`/admin-api/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => {
    throw new AdminError('failed');
  });
  const value = (await res.json().catch(() => ({ error: 'failed' }))) as T & { error?: string };
  if (!res.ok || value.error !== undefined) throw new AdminError(value.error ?? 'failed');
  return value;
}

export const listPeople = () => call<People>('GET', 'people');

/** What each person agreed to share, by account. One that cannot be read counts as not shared. */
export async function listSummaries(): Promise<ReadonlyMap<string, Summary>> {
  const { shared } = await call<{ shared: ReadonlyArray<{ id: string; data: string }> }>('GET', 'summaries');
  return new Map(
    shared.flatMap(({ id, data }) => {
      const s = parseSummary(data);
      return s === null ? [] : [[id, s] as const];
    }),
  );
}
export const changePerson = (action: 'disable' | 'enable' | 'reset', id: string) => call<Person>('POST', action, { id });

/* ---------------- is this the administrator? ---------------- */

const asked = new Map<string, Promise<boolean>>();

/** Asked once for each account; confirming the email is a reason to ask again. */
export function askAdmin(user: Pick<AccountUser, 'uid' | 'verified'>): Promise<boolean> {
  if (!import.meta.env.DEV || !ADMIN_HERE || !user.verified) return Promise.resolve(false);
  let p = asked.get(user.uid);
  if (p === undefined) {
    p = call('GET', 'me').then(
      () => true,
      (err: unknown) => {
        // Only a plain "no" is remembered; a lost connection is not an answer.
        if (!(err instanceof AdminError && err.code === 'not-admin')) asked.delete(user.uid);
        return false;
      },
    );
    asked.set(user.uid, p);
  }
  return p;
}

export function useAdmin(user: AccountUser | null): 'asking' | 'yes' | 'no' {
  const uid = user?.uid ?? '';
  const verified = user?.verified ?? false;
  const key = ADMIN_HERE && verified ? uid : '';
  const [known, setKnown] = useState<{ key: string; admin: boolean } | null>(null);
  useEffect(() => {
    if (key === '') return;
    let here = true;
    void askAdmin({ uid: key, verified: true }).then((admin) => here && setKnown({ key, admin }));
    return () => {
      here = false;
    };
  }, [key]);
  if (key === '') return 'no';
  return known?.key !== key ? 'asking' : known.admin ? 'yes' : 'no';
}
