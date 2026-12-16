import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TumblingInput {
  readonly size: number;
  readonly lateness: number;
  /** In arrival order: [eventTime, value]. */
  readonly events: ReadonlyArray<readonly [number, number]>;
}

export type WindowRow = readonly [number, number, number, number | null];

export interface TumblingOutput { readonly windows: ReadonlyArray<WindowRow>; readonly dropped: number }

export function solve(input: TumblingInput, rec: Recorder): TumblingOutput {
  if (!(input.size > 0) || input.lateness < 0) throw new Error('size must be positive and lateness non-negative');
  const acc = new Map<number, { count: number; sum: number; max: number }>();
  let maxT = -Infinity;
  let dropped = 0;
  for (const [t, v] of input.events) {
    maxT = Math.max(maxT, t);
    const watermark = maxT - input.lateness;
    const start = Math.floor(t / input.size) * input.size;
    if (start + input.size <= watermark) { dropped++; rec.step(`(${String(t)}, ${String(v)}) late: window ${String(start)} closed at watermark ${String(watermark)}`, { dropped }); continue; }
    const w = acc.get(start) ?? { count: 0, sum: 0, max: -Infinity };
    acc.set(start, { count: w.count + 1, sum: w.sum + v, max: Math.max(w.max, v) });
    rec.step(`(${String(t)}, ${String(v)}) → window ${String(start)}`, { start });
  }
  const starts = [...acc.keys()];
  const windows: WindowRow[] = [];
  if (starts.length > 0) {
    for (let s = Math.min(...starts); s <= Math.max(...starts); s += input.size) {
      const w = acc.get(s);
      windows.push(w === undefined ? [s, 0, 0, null] : [s, w.count, w.sum, w.max]);
    }
  }
  return { windows, dropped };
}

export const p125: BankProblem<TumblingInput, TumblingOutput> = {
  id: 'sd-125',
  source: { number: 125, title: 'Aggregate Tumbling Windows', section: 'Big Data Processing', topics: ['Stream Processing', 'Tumbling Windows', 'Arrays'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(125, 'Aggregate Tumbling Windows', 'Big Data Processing'),
  statement:
    'Events (eventTime, value) arrive in arrival order. Window k covers [k·size, (k+1)·size). The watermark is the largest event time seen so far minus `lateness`; an event whose window ends at or before the watermark is dropped as late. ' +
    'Return [start, count, sum, max] for every window from the first to the last non-empty one (empty windows as [start, 0, 0, null]) and the number of dropped events.',
  scenario: 'A dashboard plots orders per minute. Phones on bad networks deliver some orders late; the job waits a little for stragglers, then finalises the minute.',
  requirements: ['Fixed, non-overlapping windows.', 'Watermark-based lateness.', 'Empty windows reported.'],
  constraints: ['Integer times; windows aligned at 0.'],
  input: '{ size, lateness, events }',
  output: '{ windows, dropped }',
  concepts: ['tumbling windows', 'event time vs arrival time', 'watermarks', 'allowed lateness'],
  prerequisites: ['Problem 122'],
  intuition: 'Chop time into equal boxes and drop each event in its box. Boxes stay open until the stream has moved well past them; anything that arrives after a box closes is too late.',
  algorithm: ['Advance the watermark.', 'Drop if the window already closed.', 'Accumulate; then list windows including gaps.'],
  pseudocode: ['wm = max(t) − lateness', 'start = floor(t / size)·size', 'if start + size <= wm: drop'],
  solve,
  code: [
    { src: 'const watermark = maxT - input.lateness;', what: 'Event-time progress.', why: 'Decides when a window can be finalised.', how: 'Max seen minus allowed lateness.' },
    { src: 'const start = Math.floor(t / input.size) * input.size;', what: 'Window assignment.', why: 'Each event belongs to exactly one tumbling window.', how: 'Round down to the window size.' },
    { src: 'if (start + input.size <= watermark) {', what: 'Late check.', why: 'A finalised window cannot change without retractions.', how: 'Window end at or before the watermark.' },
    { src: "windows.push(w === undefined ? [s, 0, 0, null] : [s, w.count, w.sum, w.max]);", what: 'Fills gaps.', why: 'A chart needs zeros, not missing points.', how: 'Empty windows get count 0.', alternative: 'Sending late events to a side output lets a batch job correct the totals later.' },
  ],
  sample: { size: 10, lateness: 5, events: [[1, 5], [4, 3], [12, 7], [25, 1], [8, 2], [19, 4], [31, 6]] },
  cases: [
    { name: 'late events dropped', kind: 'example', input: { size: 10, lateness: 5, events: [[1, 5], [4, 3], [12, 7], [25, 1], [8, 2], [19, 4], [31, 6]] }, expected: { windows: [[0, 2, 8, 5], [10, 1, 7, 7], [20, 1, 1, 1], [30, 1, 6, 6]], dropped: 2 }, why: 'After t=25 the watermark is 20, closing windows 0 and 10.' },
    { name: 'gap between windows', kind: 'example', input: { size: 10, lateness: 100, events: [[1, 1], [35, 2]] }, expected: { windows: [[0, 1, 1, 1], [10, 0, 0, null], [20, 0, 0, null], [30, 1, 2, 2]], dropped: 0 }, why: 'Empty windows are listed.' },
    { name: 'no events', kind: 'edge', input: { size: 10, lateness: 0, events: [] }, expected: { windows: [], dropped: 0 }, why: 'Nothing to aggregate.' },
    { name: 'zero lateness', kind: 'failure', input: { size: 10, lateness: 0, events: [[5, 1], [15, 1], [9, 1]] }, expected: { windows: [[0, 1, 1, 1], [10, 1, 1, 1]], dropped: 1 }, why: 'The order at t=9 arrived slightly late and vanished from the dashboard.' },
  ],
  invalid: [{ name: 'zero size', input: { size: 0, lateness: 0, events: [] }, error: 'size must be positive', why: 'No windows.' }],
  failureScenarios: ['Too little lateness drops real data (the failure case).', 'Too much lateness delays every result.'],
  alternatives: [
    { name: 'Processing-time windows', tradeoff: 'No waiting; wrong under delays.' },
    { name: 'Hopping (sliding) windows', tradeoff: 'Smoother; each event counted in several windows.' },
  ],
  complexity: { time: 'O(events + windows)', space: 'O(windows)', note: '' },
  mistakes: ['Using arrival order as time.', 'Off-by-one at window ends.', 'Omitting empty windows.'],
  hints: ['Which window does the event belong to?', 'Where is the watermark now?', 'Has that window already closed?'],
  practice: ['Emit windows as soon as the watermark passes them.', 'Add a side output for late events.'],
  assessment: [
    { competency: 'predictive', prompt: 'size 5; t = 7 lands in which window start?', options: ['5', '0', '7'], answer: 0, why: 'floor(7/5)·5.' },
    { competency: 'conceptual', prompt: 'What does a watermark promise?', answer: 'That events with earlier times are not expected any more, so windows before it can be finalised.', why: 'Completeness signal.' },
  ],
};
