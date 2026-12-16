import { localDate } from '../studios/dsa/bank/bankStore.js';
import type { AttemptRecord } from '../practice/model/attempts.js';
import { perDay as countDays, problemsPerDay } from '../profile/days.js';
import { submittedWords, useDayTip } from './DayTip.js';
import './ActivityGrid.css';

/**
 * The learner's judged attempts, one square a day, for the last few weeks.
 *
 * Drawn only from the timestamps the attempt record really holds. The sentence above the grid
 * states the same facts in words (how many attempts, on how many days), so the shading is never
 * the only carrier; each square also names its own day and count.
 */
const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

const level = (n: number): 0 | 1 | 2 | 3 => (n === 0 ? 0 : n === 1 ? 1 : n < 4 ? 2 : 3);

export function ActivityGrid({ attempts, weeks, now = new Date() }: { attempts: ReadonlyArray<AttemptRecord>; weeks: number; now?: Date }) {
  const perDay = countDays(attempts);
  const problems = problemsPerDay(attempts);
  // Columns are weeks starting on Sunday; the last column is this week, cut off after today.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today);
  start.setDate(start.getDate() - today.getDay() - (weeks - 1) * 7);
  const days: Array<{ key: string; date: string; words: string; n: number }> = [];
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const key = localDate(d);
    const n = perDay.get(key) ?? 0;
    days.push({ key, n, date: DAY.format(d), words: submittedWords(n, problems.get(key)) });
  }
  const total = days.reduce((sum, d) => sum + d.n, 0);
  const active = days.filter((d) => d.n > 0).length;
  const summary =
    total === 0
      ? `No attempts in the last ${String(weeks)} weeks`
      : `${String(total)} ${total === 1 ? 'attempt' : 'attempts'} on ${String(active)} ${active === 1 ? 'day' : 'days'} in the last ${String(weeks)} weeks`;

  const { grid, tip, chosen } = useDayTip(days);

  return (
    <div className="act">
      <p className="act__summary">{summary}</p>
      <div className="act__grid" {...grid} role="img" aria-label={`${summary}. One square is one day.`}>
        {days.map((d, i) => (
          <span key={d.key} className="act__day" data-level={level(d.n)} data-day={i} data-chosen={chosen === i || undefined} />
        ))}
      </div>
      {tip}
      <p className="act__key" aria-hidden="true">
        <span>Fewer</span>
        {[0, 1, 2, 3].map((l) => (
          <span key={l} className="act__day" data-level={l} />
        ))}
        <span>More attempts in a day</span>
      </p>
    </div>
  );
}
