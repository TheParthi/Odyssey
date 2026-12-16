import { createContext, useContext } from 'react';
import type { AttemptMode } from './model/attempts.js';

/**
 * What a problem page needs to know about a running timed session. Outside timed mode this is
 * the default: nothing locked, mode `untimed`. The problem page reads it with `useTimedLock()`
 * and hides hints and solutions while `locked` is true.
 */
export interface TimedLock {
  readonly locked: boolean;
  readonly mode: AttemptMode;
}

export const TimedLockContext = createContext<TimedLock>({ locked: false, mode: 'untimed' });

export const useTimedLock = (): TimedLock => useContext(TimedLockContext);
