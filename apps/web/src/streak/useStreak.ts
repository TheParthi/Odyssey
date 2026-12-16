import { useMemo } from 'react';
import { useAttempts } from '../practice/useAttempts.js';
import { currentStreak, wonDays } from '../profile/days.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';

/** Days in a row with a problem solved, and whether today already counts. */
export function useStreak() {
  const { attempts } = useAttempts();
  return useMemo(() => {
    const won = wonDays(attempts);
    return { won, days: currentStreak(won), today: won.has(localDate(new Date())) };
  }, [attempts]);
}
