import { Button, Icon } from '@odyssey/ui';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { Flame } from './Flame.js';
import './StreakParty.css';

const SHORT = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const LONG = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

/** One true sentence about where they are. */
export function streakWords(days: number, today: boolean): string {
  if (!today) return days === 0 ? 'Solve one problem today to light the fire.' : 'Solve one problem today to keep it burning.';
  if (days === 1) return 'Your streak has started. Solve one problem tomorrow to make it 2.';
  if (days === 7) return 'A whole week without a miss.';
  if (days === 30) return 'Thirty days without a miss.';
  if (days % 100 === 0) return `${String(days)} days without a miss. Very few people get here.`;
  return `Solve one problem tomorrow to make it ${String(days + 1)}.`;
}

/** When the last mark of the week has landed (StreakParty.css). */
const PLAYS_MS = 2_700;
const still = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The streak, filling the window: grey embers catch fire, the number goes up by one, and the week
 * fills in. It cannot be left until it has finished, under three seconds. With reduced motion, or
 * opened from the top bar, it is the finished picture and can be left at once.
 */
export function StreakParty({ won, days, today, play, onClose }: { won: ReadonlySet<string>; days: number; today: boolean; play: boolean; onClose: () => void }) {
  const box = useRef<HTMLDialogElement | null>(null);
  useEffect(() => {
    const el = box.current;
    if (el !== null && !el.open) el.showModal();
  }, []);
  const [playing, setPlaying] = useState(() => play && !still());
  useEffect(() => {
    if (!playing) {
      box.current?.querySelector<HTMLButtonElement>('.party__go button')?.focus();
      return;
    }
    const t = setTimeout(() => setPlaying(false), PLAYS_MS);
    return () => clearTimeout(t);
  }, [playing]);
  const now = new Date();
  // Four days behind, today, and the two that come next.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 4 + i);
    return { key: localDate(d), short: SHORT.format(d), long: LONG.format(d), on: won.has(localDate(d)), today: i === 4, ahead: i > 4 };
  });
  return (
    <dialog className="party" ref={box} data-theme="dark" data-lit={today || undefined} data-play={play || undefined} tabIndex={-1} aria-labelledby="party-title" aria-describedby="party-say" onKeyDown={(e) => {
        if (playing && e.key === 'Escape') e.preventDefault();
      }}
      onCancel={(e) => {
        if (playing) e.preventDefault();
      }}
      // A browser may close a window on a second Escape whatever the page says.
      onClose={() => (playing ? box.current?.showModal() : onClose())}
    >
      <div className="party__col">
        <div className="party__fire" aria-hidden="true">
          <span className="party__glow" />
          <span className="party__ring" />
          <span className="party__shade" />
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="party__spark" style={{ '--turn': `${String(i * 30 + (i % 2) * 11)}deg`, '--far': String(1 + (i % 3) * 0.18) } as CSSProperties} />
          ))}
          <span className="party__cold">
            <Flame lit={false} size={220} />
          </span>
          {today && (
            <span className="party__hot">
              <Flame lit size={220} />
            </span>
          )}
        </div>
        <h2 className="party__title" id="party-title">
          <span className="party__n">
            {today && (
              <span className="party__n-was" aria-hidden="true">
                {days - 1}
              </span>
            )}
            <span className="party__n-is">{days}</span>
          </span>{' '}
          <span className="party__word">day streak</span>
        </h2>
        <ol className="party__week">
          {week.map((d, i) => (
            <li
              key={d.key}
              data-on={d.on || undefined}
              data-today={d.today || undefined}
              data-from={(d.on && week[i - 1]?.on !== true) || undefined}
              data-to={(d.on && week[i + 1]?.on !== true) || undefined}
              style={{ '--i': i } as CSSProperties}
            >
              <span aria-hidden="true">{d.short}</span>
              <span className="party__day" aria-hidden="true">
                {d.on && <Icon name="check" size={20} />}
              </span>
              <span className="u-visually-hidden">
                {d.long}: {d.on ? 'solved' : d.ahead ? 'still to come' : d.today ? 'not yet' : 'missed'}
              </span>
            </li>
          ))}
        </ol>
        <p className="party__say" id="party-say">
          {streakWords(days, today)}
        </p>
        <div className="party__go" data-wait={playing || undefined}>
          <Button variant="primary" onClick={() => box.current?.close()}>
            {today ? 'Keep going' : 'Back to practice'}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
