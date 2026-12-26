import { useEffect, useState } from 'react';
import { ACCOUNTS_ON } from '../account/config.js';
import { HAS_SERVER } from '../account/apiBase.js';
import { api } from '../account/cloud.js';
import { loadClient, type AccountUser } from '../account/session.js';
import { parseSummary, summarise, type Summary } from '../share/model.js';
import { ATTEMPTS_KEY, decodeAttempts } from '../practice/model/attempts.js';

/**
 * The browser's side of the admin page. It decides nothing: whichever server it asks checks who
 * is calling on every request. With the Odyssey server (`VITE_API_BASE`) that is apps/api, in any
 * build. Without one it is `admin/server.ts`, which exists only on the owner's computer.
 */
export const CLOUD_ADMIN = HAS_SERVER && ACCOUNTS_ON;
// DEV first: it is the constant `false` in a production build, so everything behind it is left out.
export const ADMIN_HERE = (import.meta.env.DEV && ACCOUNTS_ON) || CLOUD_ADMIN;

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
  'not-here': 'That can be done only on the computer that runs Odyssey.',
  'server-away': 'The Odyssey server could not be reached. Check your connection and try again.',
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

/* ---------------- the Odyssey server, when there is one ---------------- */

async function cloudGet<T>(path: string): Promise<T> {
  const res = await api(path).catch(() => {
    throw new AdminError('server-away');
  });
  if (res.status === 401) throw new AdminError('signed-out');
  if (res.status === 403) throw new AdminError('not-admin');
  if (!res.ok) throw new AdminError('failed');
  return (await res.json()) as T;
}

interface CloudUser { uid: string; email: string; name: string; createdAt: string; lastSeen: string; keys: number; bytes: number }

async function cloudCall<T>(method: 'GET' | 'POST', path: string): Promise<T> {
  if (method === 'POST') throw new AdminError('not-here');
  if (path === 'me') {
    const me = await cloudGet<{ admin: boolean }>('/v1/me');
    if (!me.admin) throw new AdminError('not-admin');
    return me as T;
  }
  if (path === 'people') {
    const [{ users }, me] = await Promise.all([cloudGet<{ users: CloudUser[] }>('/v1/admin/users'), cloudGet<{ uid: string }>('/v1/me')]);
    const people: Person[] = users.map((u) => ({
      id: u.uid, email: u.email, name: u.name, confirmed: true, disabled: false, providers: [], created: u.createdAt, lastSignIn: u.lastSeen,
    }));
    return { people, cut: false, me: me.uid } as T;
  }
  if (path === 'summaries') {
    const shared: { id: string; data: string }[] = [];
    // The server answers in parts; each is made small before the next is asked for.
    for (let after: string | null = ''; after !== null; ) {
      const part: { items: { uid: string; value: string }[]; after?: string | null } = await cloudGet(`/v1/admin/key?key=${encodeURIComponent(ATTEMPTS_KEY)}&after=${encodeURIComponent(after)}`);
      for (const { uid, value } of part.items) {
        try {
          const d = decodeAttempts(JSON.parse(value));
          if (d.ok) shared.push({ id: uid, data: JSON.stringify({ v: 1, ...summarise(d.value.attempts, null) }) });
        } catch {
          /* one unreadable log says nothing about the others */
        }
      }
      after = part.after ?? null;
    }
    return { shared } as T;
  }
  throw new AdminError('failed');
}

export interface SavedItem {
  readonly key: string;
  readonly value: string;
  readonly updatedAt: string;
  /** Earlier copies the server still has. */
  readonly kept: number;
}
export interface SavedWork {
  readonly items: ReadonlyArray<SavedItem>;
  /** Removed by the person, with an earlier copy still kept. */
  readonly removed: ReadonlyArray<{ readonly key: string; readonly removedAt: string; readonly kept: number }>;
}
export interface EarlierCopy {
  readonly id: number;
  readonly value: string;
  readonly keptAt: string;
}

/** Everything one person has saved: progress, code, notes, drafts. Server mode only. */
export const savedWork = (id: string) => cloudGet<SavedWork>(`/v1/admin/users/${encodeURIComponent(id)}`);
/** The earlier copies of one saved item, newest first. */
export const earlierCopies = async (id: string, key: string): Promise<ReadonlyArray<EarlierCopy>> =>
  (await cloudGet<{ items: ReadonlyArray<EarlierCopy> }>(`/v1/admin/users/${encodeURIComponent(id)}/history?key=${encodeURIComponent(key)}`)).items;

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  if (CLOUD_ADMIN) return cloudCall<T>(method, path);
  // The literal, so that a production build drops everything below it.
  if (!import.meta.env.DEV) throw new AdminError('not-here');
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
  if (!ADMIN_HERE || !user.verified) return Promise.resolve(false);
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
