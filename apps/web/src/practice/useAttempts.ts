import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../account/session.js';
import { ownTries } from '../share/choice.js';
import { ATTEMPTS_CHANGE_EVENT, recordAttempt } from './record.js';
import {
  ATTEMPTS_KEY,
  discardAttempts,
  loadAttempts,
  type AttemptRecord,
  type AttemptsLoad,
} from './model/attempts.js';


/**
 * The attempt history as React state. One store for every studio; components read it through
 * the selectors in `model/attempts.ts` and never keep a copy of their own.
 *
 * An unreadable stored history is left in place and writes are refused — overwriting data we
 * could not read is the one move that cannot be undone. `startOver()` is the learner's explicit
 * choice to discard it.
 */
export function useAttempts(key: string = ATTEMPTS_KEY) {
  const [load, setLoad] = useState<AttemptsLoad>(() => loadAttempts(key));
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const refresh = () => setLoad(loadAttempts(key));
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) refresh();
    };
    addEventListener(ATTEMPTS_CHANGE_EVENT, refresh);
    addEventListener('storage', onStorage);
    return () => {
      removeEventListener(ATTEMPTS_CHANGE_EVENT, refresh);
      removeEventListener('storage', onStorage);
    };
  }, [key]);

  const record = useCallback((a: AttemptRecord): 'written' | 'refused' => {
    const outcome = recordAttempt(a);
    setSaveFailed(outcome !== 'written');
    return outcome;
  }, []);

  const startOver = useCallback(() => {
    discardAttempts(key);
    setLoad(loadAttempts(key));
    dispatchEvent(new Event(ATTEMPTS_CHANGE_EVENT));
  }, [key]);

  const session = useSession();
  const uid = session.kind === 'in' ? session.user.uid : null;
  const attempts = useMemo(() => ownTries(load.log.attempts, uid), [load, uid]);

  return { load, attempts, saveFailed, record, startOver };
}
