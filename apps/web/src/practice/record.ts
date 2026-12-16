import { currentUid } from '../account/session.js';
import { loadAttempts, saveAttempts, withAttempt, type AttemptRecord } from './model/attempts.js';

/** Fired on this window after a write; `useAttempts` and the shell's due count listen for it. */
export const ATTEMPTS_CHANGE_EVENT = 'odyssey:attempts-changed';
/** Fired with the record as `detail` after a successful write; a running timed session listens. */
export const ATTEMPT_RECORDED_EVENT = 'odyssey:attempt-recorded';

/**
 * Record one judged (or deliberately unjudged) attempt. THE single entry point for every judge.
 *
 * Call it once per submission, with the judge's real verdict — never a guess. While a timed
 * session is running, pass `mode: useTimedLock().mode` so the attempt is stored as timed.
 *
 * Returns `'refused'` when the browser refused the write, or when the stored history could not
 * be read (it is never written over). The caller must then say that nothing was saved.
 */
export function recordAttempt(a: AttemptRecord): 'written' | 'refused' {
  const load = loadAttempts();
  if (load.kind === 'unreadable') return 'refused';
  const by = currentUid();
  const outcome = saveAttempts(withAttempt(load.log, by === null ? a : { ...a, by }));
  if (outcome === 'written' && typeof dispatchEvent === 'function') {
    dispatchEvent(new Event(ATTEMPTS_CHANGE_EVENT));
    dispatchEvent(new CustomEvent<AttemptRecord>(ATTEMPT_RECORDED_EVENT, { detail: a }));
  }
  return outcome;
}
