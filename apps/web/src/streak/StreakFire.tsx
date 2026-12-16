import { Suspense, lazy, useEffect, useState } from 'react';
import { accept, readLocal, reject, writeLocal } from '@odyssey/persistence';
import { loadAttempts, type AttemptRecord } from '../practice/model/attempts.js';
import { ATTEMPT_RECORDED_EVENT } from '../practice/record.js';
import { wonDays } from '../profile/days.js';
import { ownTries } from '../share/choice.js';
import { currentUid } from '../account/session.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { Quiet } from '../app/Quiet.js';
import { Flame } from './Flame.js';
import { useStreak } from './useStreak.js';
import './StreakFire.css';

const StreakParty = lazy(() => import('./StreakParty.js').then((m) => ({ default: m.StreakParty })));

/** Long enough to read "Accepted" before the fire takes the screen. */
const AFTER_PASS_MS = 1_100;

/** Did this try make today count? Only the first problem solved in a day does. */
export function lightsToday(a: AttemptRecord, all: ReadonlyArray<AttemptRecord>): boolean {
  const day = localDate(new Date(a.at));
  if (a.verdict !== 'passed' || day !== localDate(new Date())) return false;
  return all.filter((x) => x.verdict === 'passed' && localDate(new Date(x.at)) === day).length === 1 && wonDays(all).has(day);
}

const playedKey = () => `odyssey:fire:${currentUid() ?? 'here'}`;

/** True once for each person each day: the moment is kept rare on purpose (owner, 2026-12-16). */
export function claimTodaysFire(): boolean {
  const today = localDate(new Date());
  const last = readLocal(playedKey(), (raw) => (typeof raw === 'string' ? accept(raw) : reject('Not a day.')));
  if (last.kind === 'ok' && last.value === today) return false;
  writeLocal(playedKey(), today);
  return true;
}

/** The fire and the number in the top bar. Pressing it shows the finished picture; the fire catching plays by itself, on the first solve of a day. */
export function StreakFire() {
  const { won, days, today } = useStreak();
  const [open, setOpen] = useState<'no' | 'playing' | 'still'>('no');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let waiting = false;
    // A timed session is not interrupted: the fire waits until the person leaves it.
    const timed = () => location.hash.startsWith('#/timed');
    const show = () => {
      if (timed()) waiting = true;
      else timer = setTimeout(() => claimTodaysFire() && setOpen('playing'), AFTER_PASS_MS);
    };
    const recorded = (e: Event) => {
      const a = (e as CustomEvent<AttemptRecord>).detail;
      if (lightsToday(a, ownTries(loadAttempts().log.attempts, currentUid()))) show();
    };
    const moved = () => {
      if (!waiting || timed()) return;
      waiting = false;
      show();
    };
    addEventListener(ATTEMPT_RECORDED_EVENT, recorded);
    addEventListener('hashchange', moved);
    return () => {
      clearTimeout(timer);
      removeEventListener(ATTEMPT_RECORDED_EVENT, recorded);
      removeEventListener('hashchange', moved);
    };
  }, []);

  return (
    <>
      <button
        className="fire"
        type="button"
        data-lit={today || undefined}
        aria-label={`Streak: ${String(days)} ${days === 1 ? 'day' : 'days'}. ${today ? 'Today is done.' : 'Solve one problem today.'}`}
        // While developing, Shift and a press plays it again: it would otherwise be seen once a day.
        onClick={(e) => setOpen(import.meta.env.DEV && e.shiftKey && today ? 'playing' : 'still')}
      >
        <Flame lit={today} size={22} />
        <span className="fire__n">{days}</span>
      </button>
      {open !== 'no' && (
        <Quiet>
          <Suspense fallback={null}>
            <StreakParty won={won} days={days} today={today} play={open === 'playing'} onClose={() => setOpen('no')} />
          </Suspense>
        </Quiet>
      )}
    </>
  );
}
