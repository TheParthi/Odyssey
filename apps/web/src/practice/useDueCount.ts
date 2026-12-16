import { useEffect, useState } from 'react';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { ATTEMPTS_KEY, loadAttempts } from './model/attempts.js';
import { revisionSchedule, splitByDue } from './model/schedule.js';
import { ATTEMPTS_CHANGE_EVENT } from './record.js';

/** Items due for revision today across every studio, for the shell's rail. 0 when unreadable. */
export function useDueCount(): number {
  const read = () => {
    const l = loadAttempts();
    return l.kind === 'unreadable' ? 0 : splitByDue(revisionSchedule(l.log.attempts), localDate()).due.length;
  };
  const [n, setN] = useState(read);
  useEffect(() => {
    const refresh = () => setN(read());
    const onStorage = (e: StorageEvent) => e.key === ATTEMPTS_KEY && refresh();
    addEventListener(ATTEMPTS_CHANGE_EVENT, refresh);
    addEventListener('storage', onStorage);
    return () => {
      removeEventListener(ATTEMPTS_CHANGE_EVENT, refresh);
      removeEventListener('storage', onStorage);
    };
  }, []);
  return n;
}
