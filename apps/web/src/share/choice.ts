import { accept, isRecord, readLocal, reject, writeLocal, type Decoder } from '@odyssey/persistence';
import { useEffect, useState } from 'react';
import { loadAttempts, type AttemptRecord } from '../practice/model/attempts.js';

/**
 * Whether somebody said yes to sharing their summary. Asked once for each account in each browser;
 * until there is an answer, nothing is sent.
 */
export interface Choice {
  readonly on: boolean;
  /** They said the tries recorded here before accounts existed, which carry no name, are theirs. */
  readonly old: boolean;
  /** When they answered. The latest answer counts, whichever browser it was given in. */
  readonly at: string;
  /** They said no, and the shared copy is known to be gone. */
  readonly cleared: boolean;
}

const decode: Decoder<Choice> = (raw) =>
  isRecord(raw) && typeof raw['on'] === 'boolean' && typeof raw['at'] === 'string'
    ? accept({ on: raw['on'], old: raw['old'] === true, at: raw['at'], cleared: raw['cleared'] === true })
    : reject('Not a sharing choice.');

const keyOf = (uid: string) => `odyssey:share:${uid}`;
/** The account that took the tries with no name: they can be only one person's. */
const TAKEN = 'odyssey:share-old-tries';
const CHANGED = 'odyssey:share-changed';

export function readChoice(uid: string): Choice | null {
  const d = readLocal(keyOf(uid), decode);
  return d.kind === 'ok' ? d.value : null;
}

/** Keep an answer given just now, or (with `at`) one learned from elsewhere. */
export function saveChoice(uid: string, given: { readonly on: boolean; readonly old: boolean; readonly at?: string; readonly cleared?: boolean }): boolean {
  const c: Choice = { cleared: false, at: new Date().toISOString(), ...given };
  if (c.old) writeLocal(TAKEN, uid);
  const ok = writeLocal(keyOf(uid), c) === 'written';
  dispatchEvent(new Event(CHANGED));
  return ok;
}

export function useChoice(uid: string): Choice | null {
  const [choice, setChoice] = useState(() => readChoice(uid));
  useEffect(() => {
    const again = () => setChoice(readChoice(uid));
    again();
    addEventListener(CHANGED, again);
    addEventListener('storage', again);
    return () => {
      removeEventListener(CHANGED, again);
      removeEventListener('storage', again);
    };
  }, [uid]);
  return choice;
}

/** What one person did, where two may use this browser. A try with no name is shown to everybody until somebody takes it. */
export function ownTries(attempts: ReadonlyArray<AttemptRecord>, uid: string | null): ReadonlyArray<AttemptRecord> {
  if (uid === null) return attempts;
  const owner = takenBy();
  return attempts.filter((a) => a.by === uid || (a.by === undefined && (owner === null || owner === uid)));
}

function takenBy(): string | null {
  const d = readLocal(TAKEN, (raw) => (typeof raw === 'string' ? accept(raw) : reject('Not an account.')));
  return d.kind === 'ok' ? d.value : null;
}

/** Tries in this browser that name no account, and that no account has taken. */
export function unnamedTries(): number {
  return takenBy() !== null ? 0 : loadAttempts().log.attempts.filter((a) => a.by === undefined).length;
}

/** Two people can use one browser: only the tries made under this account are this person's. */
export const theirs = (attempts: ReadonlyArray<AttemptRecord>, uid: string, c: Pick<Choice, 'old'>): ReadonlyArray<AttemptRecord> =>
  attempts.filter((a) => a.by === uid || (a.by === undefined && c.old));
