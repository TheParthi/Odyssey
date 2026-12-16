import { useEffect, useRef } from 'react';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { submittedWords, useDayTip } from '../app/DayTip.js';
import './YearGrid.css';

const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const MONTH = new Intl.DateTimeFormat(undefined, { month: 'short' });
const WEEKS = 53;
const level = (n: number): number => (n === 0 ? 0 : n === 1 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);

/** The last year, one square a day, a column a week. The sentence above the grid carries the same facts. */
export function YearGrid({ days, problems, now = new Date() }: { days: ReadonlyMap<string, number>; /** Different problems each day, where that is known. */ problems?: ReadonlyMap<string, number>; now?: Date }) {
  const box = useRef<HTMLDivElement>(null);
  // On a narrow screen the grid scrolls sideways: today is the end that matters.
  useEffect(() => {
    if (box.current !== null) box.current.scrollLeft = box.current.scrollWidth;
  }, []);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today);
  start.setDate(start.getDate() - today.getDay() - (WEEKS - 1) * 7);
  const cells: Array<{ key: string; n: number; date: string; words: string }> = [];
  const months: Array<{ col: number; name: string }> = [];
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const key = localDate(d);
    const n = days.get(key) ?? 0;
    const col = Math.floor(cells.length / 7) + 1;
    if (d.getDate() === 1 && col < WEEKS - 1) months.push({ col, name: MONTH.format(d) });
    cells.push({ key, n, date: DAY.format(d), words: submittedWords(n, problems?.get(key)) });
  }
  const total = cells.reduce((s, c) => s + c.n, 0);
  const active = cells.filter((c) => c.n > 0).length;
  const words = total === 0 ? 'No attempts in the last year' : `${total.toLocaleString('en')} ${total === 1 ? 'attempt' : 'attempts'} on ${String(active)} ${active === 1 ? 'day' : 'days'} in the last year`;
  const { grid, tip, chosen } = useDayTip(cells);
  return (
    <figure className="year">
      <figcaption className="year__say">{words}</figcaption>
      <div className="year__scroll" ref={box} {...grid} role="img" aria-label={`${words}. One square is one day.`}>
        <div className="year__months" aria-hidden="true">
          {months.map((m) => (
            <span key={m.col} style={{ gridColumn: m.col }}>
              {m.name}
            </span>
          ))}
        </div>
        <div className="year__grid" aria-hidden="true">
          {cells.map((c, i) => (
            <span key={c.key} className="year__day" data-level={level(c.n)} data-day={i} data-chosen={chosen === i || undefined} />
          ))}
        </div>
      </div>
      {tip}
      <p className="year__key" aria-hidden="true">
        Less
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="year__day" data-level={l} />
        ))}
        More
      </p>
    </figure>
  );
}
