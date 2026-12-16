import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import './DayTip.css';

/**
 * What one day's square holds, shown at once beside it: by pointing, by tapping, or with the arrow
 * keys once the grid has focus. The browser's own `title` waits a second and never shows on touch.
 */
export interface DayFact {
  readonly date: string;
  readonly words: string;
}

/** "3 problems submitted", or both figures when one problem was submitted more than once. */
export function submittedWords(submissions: number, problems?: number): string {
  const count = (n: number, one: string) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`;
  if (submissions === 0) return 'Nothing submitted';
  if (problems === undefined) return count(submissions, 'submission');
  return problems === submissions ? `${count(problems, 'problem')} submitted` : `${count(problems, 'problem')}, ${count(submissions, 'submission')}`;
}

const EDGE = 110;

export function useDayTip(facts: ReadonlyArray<DayFact>) {
  const [at, setAt] = useState<{ readonly i: number; readonly x: number; readonly y: number; readonly below: boolean } | null>(null);

  const show = (square: Element) => {
    const i = Number(square.getAttribute('data-day'));
    const r = square.getBoundingClientRect();
    const below = r.top < 80;
    setAt({ i, x: Math.min(Math.max(r.left + r.width / 2, EDGE), Math.max(EDGE, innerWidth - EDGE)), y: below ? r.bottom : r.top, below });
  };
  const open = at !== null;
  useEffect(() => {
    if (!open) return;
    // The square moves away from under the words.
    const close = () => setAt(null);
    addEventListener('scroll', close, true);
    addEventListener('resize', close);
    return () => {
      removeEventListener('scroll', close, true);
      removeEventListener('resize', close);
    };
  }, [open]);

  const grid = {
    tabIndex: 0,
    onPointerOver: (e: PointerEvent) => {
      const square = (e.target as Element).closest('[data-day]');
      if (square !== null) show(square);
    },
    onPointerLeave: () => setAt(null),
    onBlur: () => setAt(null),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setAt(null);
      const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (by === undefined) return;
      e.preventDefault();
      const last = facts.length - 1;
      const i = at === null ? last : Math.min(last, Math.max(0, at.i + by));
      const square = e.currentTarget.querySelector(`[data-day="${String(i)}"]`);
      if (square === null) return;
      square.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      // After the scroll this may have caused, which closes the words.
      requestAnimationFrame(() => requestAnimationFrame(() => show(square)));
    },
  };

  const fact = at === null ? undefined : facts[at.i];
  const tip = createPortal(
    <div className="daytip" role="status" data-below={at?.below === true || undefined} hidden={fact === undefined} style={at === null ? undefined : { left: at.x, top: at.y }}>
      {fact !== undefined && (
        <>
          <strong>{fact.words}</strong>
          <span>{fact.date}</span>
        </>
      )}
    </div>,
    document.body,
  );
  return { grid, tip, chosen: at?.i ?? null };
}
