import type { Parsed, Viz } from '../../../types.js';
import { N, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly intervals: number[][];
  readonly toBeRemoved: number[];
}

type Out = number[][];

const MAX = 6;
const LO = -20;
const HI = 20;
const INT = /^-?\d+$/;

const header = solveNote(
  'returns the parts of the sorted half-open intervals that are left after cutting out [x, y)',
  'intervals, a sorted list of [a, b) pairs, and toBeRemoved = [x, y]',
  'A plain function returning a fresh list; the input intervals are only read.',
  'Calendars and ranges: freeing a block of time, cutting a range out of reserved ids.',
);

function pair(part: string, field: string): Parsed<number[]> {
  const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
  if (t.length !== 2 || !t.every((x) => INT.test(x))) return err(field, `"${part}" should be two whole numbers: start and end.`);
  const a = Number(t[0]);
  const b = Number(t[1]);
  if (a < LO || a > HI || b < LO || b > HI) return err(field, `"${part}": numbers must be between ${String(LO)} and ${String(HI)}.`);
  if (a >= b) return err(field, `"${part}": the start must be smaller than the end.`);
  return { ok: true, input: [a, b] };
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.intervals.length;
  const items = input.intervals.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
  items.push({ id: n, start: input.toBeRemoved[0] ?? 0, end: input.toBeRemoved[1] ?? 0 });
  let current: number | null = null;
  if (typeof v['a'] === 'number' && typeof v['b'] === 'number') {
    const k = input.intervals.findIndex((r) => r[0] === v['a'] && r[1] === v['b']);
    current = k < 0 ? null : k;
  }
  const done = current === null ? [] : Array.from({ length: current }, (_, k) => k);
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: done, rejected: [n], current, boundary: typeof v['t'] === 'number' ? v['t'] : null };
}

export const removeInterval = problem<In, Out>({
  id: 'remove-interval',
  title: 'Remove Interval',
  source: restCredit(819, 'Remove Interval', [
    tufPage('remove-interval', 'Remove Interval'),
    doocs(1272, 'Remove Interval'),
    page('Code360: "Remove Interval" (similar problem; title checked, statement not compared)', 'https://www.naukri.com/code360/problems/remove-interval_1380268', 'related'),
    leetcode('remove-interval', 1272, 'Remove Interval'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0819'],
  fields: [
    { name: 'intervals', label: 'Intervals [a, b)', hint: `One interval per line (or separated by ;) as "a b", in increasing order and not overlapping. Whole numbers ${String(LO)} to ${String(HI)}, a < b. 1 to ${String(MAX)} intervals.` },
    { name: 'toBeRemoved', label: 'Remove [x, y)', hint: `Two whole numbers "x y" from ${String(LO)} to ${String(HI)}, x < y.` },
  ],
  limits: `1–${String(MAX)} intervals; every number from ${String(LO)} to ${String(HI)}. (The original allows 10,000 intervals with ends from −10^9 to 10^9.)`,
  parse(raw): Parsed<In> {
    const parts = (raw['intervals'] ?? '')
      .split(/[\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parts.length === 0) return err('intervals', 'Enter at least one interval as "a b", separated by ; or new lines.');
    if (parts.length > MAX) return err('intervals', `${String(parts.length)} intervals is over the limit of ${String(MAX)}.`);
    const intervals: number[][] = [];
    for (const part of parts) {
      const p = pair(part, 'intervals');
      if (!p.ok) return p;
      const prev = intervals[intervals.length - 1];
      if (prev !== undefined && (p.input[0] ?? 0) < (prev[1] ?? 0)) return err('intervals', `"${part}" starts before the previous interval ends; list them in increasing order without overlaps.`);
      intervals.push(p.input);
    }
    const r = pair((raw['toBeRemoved'] ?? '').trim(), 'toBeRemoved');
    if (!r.ok) return r;
    return { ok: true, input: { intervals, toBeRemoved: r.input } };
  },
  oracle({ intervals, toBeRemoved }) {
    const x = toBeRemoved[0] ?? 0;
    const y = toBeRemoved[1] ?? 0;
    const out: number[][] = [];
    for (const [a = 0, b = 0] of intervals) {
      const cuts = [...new Set([a, b, x, y])].filter((c) => c >= a && c <= b).sort((p, q) => p - q);
      let open: number[] | null = null;
      for (let k = 0; k + 1 < cuts.length; k++) {
        const lo = cuts[k] ?? 0;
        const hi = cuts[k + 1] ?? 0;
        const mid = (lo + hi) / 2;
        const kept = mid < x || mid >= y;
        if (kept && open !== null && open[1] === lo) open[1] = hi;
        else if (kept) {
          open = [lo, hi];
          out.push(open);
        }
      }
    }
    return out.map((r) => [r[0] ?? 0, r[1] ?? 0]);
  },
  format: (o) => (o.length === 0 ? '[] (nothing is left)' : o.map((r) => `[${String(r[0])}, ${String(r[1])})`).join(' ')),
  pic: picture,
  brute: {
    name: 'Walk every unit cell',
    idea: 'With whole-number ends, an interval [a, b) is the unit cells [t, t + 1) for t = a … b - 1. Walk the cells of each interval, keep a cell when it lies outside [x, y), and close a piece whenever a run of kept cells ends. Simple, but the work grows with the lengths, not the count.',
    watch: ['x', 'y', 'res', 'a', 'b', 'start', 'keep', 't'],
    listing: `function solve({ intervals, toBeRemoved }) {
  const [x, y] = toBeRemoved;
  const res = [];
  for (const [a, b] of intervals) {
    let start = null;
    let keep = false;
    for (let t = a; t < b; t++) {
      keep = t < x || t >= y;
      if (keep && start === null) start = t;
      if (!keep && start !== null) {
        res.push([start, t]);
        start = null;
      }
    }
    if (start !== null) res.push([start, b]);
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Unpacks the window to remove into x and y.', 'Every cell is compared with these two ends.', 'Array destructuring names the two entries.', 'toBeRemoved[0] and [1] everywhere would be harder to read.', 'Naming the parts of a pair.'),
      N(3, 'Starts the list of pieces that are left, res.', 'Pieces are added in increasing order as they are found.', 'A plain empty array.', 'Nothing simpler collects the output.', 'Building an output list.'),
      N(4, 'Takes each interval [a, b) in order.', 'Each interval is cut separately; they never overlap.', 'for…of with destructuring names the two ends.', 'An index loop works the same.', 'Processing intervals one by one.'),
      N(5, 'Clears the start of the current run of kept cells.', 'null means no kept run is open yet in this interval.', 'A new run opens at the first kept cell.', 'A separate boolean flag would duplicate the information.', 'Tracking an open run.'),
      N(6, 'Declares keep, the verdict for the current cell.', 'Declared before the loop so the trace can show it on every pass.', 'Starts false; the loop overwrites it.', 'Declaring it inside the loop works but cannot be watched at the loop head.', 'Hoisting a loop variable.'),
      N(7, 'Walks the unit cells [t, t + 1) of this interval.', 'With whole-number ends, these cells make up the interval exactly.', 't runs from a up to b - 1.', 'This walk is why the brute force costs the total length.', 'Discretising a range into cells.'),
      N(8, 'Decides whether cell t survives the cut.', 'A cell survives when it lies left of x or at or right of y.', 'The cell [t, t + 1) is inside [x, y) exactly when x ≤ t < y.', 'Comparing cell midpoints with x and y gives the same answer.', 'Testing membership in a half-open range.'),
      N(9, 'Opens a run if this cell is kept and no run is open.', 'A new remaining piece starts here.', 'start records t as the left end.', 'Opening on every kept cell would split pieces into single cells.', 'Starting a run of kept cells.'),
      N(10, 'Checks whether a run just ended at a removed cell.', 'The cells before t form a finished piece.', 'Both a removed cell and an open run are needed.', 'Waiting until the interval ends would merge pieces on both sides of the window.', 'Closing a run of kept cells.'),
      N(11, 'Saves the finished piece [start, t).', 'Cell t is removed, so the piece ends where it begins.', 'push adds the pair in order.', 'Pushing t - 1 as the end would turn half-open into closed.', 'Emitting a finished run of cells.'),
      N(12, 'Marks that no run is open now.', 'Kept cells after the window must start a new piece.', 'start goes back to null.', 'Leaving it set would emit the piece twice.', 'Resetting run state.'),
      N(15, 'Saves a run still open at the end of the interval.', 'The last piece ends where the interval ends, at b.', 'If start is set, [start, b) is pushed.', 'Treating b as a removed cell would do the same with more code.', 'Flushing the last run.'),
      N(17, 'Returns the pieces that are left, in order.', 'Each interval was cut in order, so res is sorted and disjoint.', 'res may be empty if the window covers everything.', 'Merging touching pieces is not wanted: the input pieces stay separate.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(L)', space: 'O(n)', reason: 'Every unit cell of every interval is visited, L cells in total (up to 2 · 10^9 in the original); the output holds at most n + 1 pieces.' },
  },
  optimal: {
    name: 'Case split per interval',
    idea: 'Each interval relates to [x, y) in one of a few ways: no overlap (keep it whole), or overlap, in which case the part left of x (if a < x) and the part right of y (if b > y) survive. One pass, constant work per interval.',
    watch: ['x', 'y', 'res', 'a', 'b'],
    listing: `function solve({ intervals, toBeRemoved }) {
  const [x, y] = toBeRemoved;
  const res = [];
  for (const [a, b] of intervals) {
    if (b <= x || a >= y) {
      res.push([a, b]);
      continue;
    }
    if (a < x) res.push([a, x]);
    if (b > y) res.push([y, b]);
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Unpacks the window to remove into x and y.', 'Every interval is compared with these two ends.', 'Array destructuring names the two entries.', 'toBeRemoved[0] and [1] everywhere would be harder to read.', 'Naming the parts of a pair.'),
      N(3, 'Starts the list of pieces that are left, res.', 'Pieces are added in increasing order as they are found.', 'A plain empty array.', 'Nothing simpler collects the output.', 'Building an output list.'),
      N(4, 'Takes each interval [a, b) in order.', 'Each interval is cut on its own; the input is sorted, so the output will be too.', 'for…of with destructuring names the two ends.', 'Binary searching the first overlapping interval saves time only on the comparisons, not the copying.', 'A single pass over sorted intervals.'),
      N(5, 'Checks whether the interval misses the window completely.', 'Half-open ends: [a, b) and [x, y) share nothing when b ≤ x or a ≥ y.', 'Two comparisons joined by ||.', 'Using < instead of ≤ would wrongly cut an interval that only touches the window.', 'The standard overlap test for half-open intervals.'),
      N(6, 'Keeps the whole interval.', 'Nothing of it lies inside [x, y).', 'push copies the pair into the output.', 'Pushing the same array object would share it with the input.', 'Passing an untouched item through.'),
      N(7, 'Moves on to the next interval.', 'This interval is fully handled.', 'continue skips the cutting code below.', 'An else block around the cuts does the same with deeper nesting.', 'Early exit from a loop body.'),
      N(9, 'Keeps the part left of the window, if any.', 'When the interval starts before x, the piece [a, x) survives.', 'One comparison, then push.', 'Checking a <= x would add an empty piece [x, x).', 'Cutting off a left remainder.'),
      N(10, 'Keeps the part right of the window, if any.', 'When the interval ends after y, the piece [y, b) survives.', 'One comparison, then push.', 'Checking b >= y would add an empty piece [y, y).', 'Cutting off a right remainder.'),
      N(12, 'Returns the pieces that are left, in order.', 'Left pieces come before right pieces, and intervals were taken in order, so res is sorted.', 'res may be empty if the window covers everything.', 'Sorting at the end is unnecessary.', 'The end of a single pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Constant work per interval; apart from the output list (at most n + 1 pieces), only x and y are stored.' },
  },
  teaching: {
    statement: 'A set of numbers is written as a sorted list of non-overlapping half-open intervals [a, b), each holding every number from a up to but not including b. Remove every number in a second half-open interval [x, y) from the set and return what is left, again as a sorted list of non-overlapping half-open intervals.',
    inputFormat: 'intervals: pairs "a b" with a < b, in increasing order, not overlapping. toBeRemoved: one pair "x y" with x < y.',
    outputFormat: 'The intervals [a, b) that remain, in increasing order; an empty list if nothing remains.',
    intuition: 'The window [x, y) can only touch an interval in three ways: miss it, cover a middle part, or cover one or both ends. In every case at most two pieces survive: [a, x) when a < x and [y, b) when b > y.',
    bruteForce: 'With whole-number ends, walk the unit cells of every interval and rebuild pieces from runs of kept cells: O(total length).',
    optimal: 'One pass, one overlap test per interval, and up to two pushes: O(n) time and O(1) extra memory.',
    edgeCases: ['The window covers everything → an empty list.', 'An interval that only touches the window (b = x or a = y) stays whole.', 'The window lies inside one interval → that interval splits into two.', 'Negative ends are allowed; ends near ±10^9 fit in a 32-bit int, but lengths like b − a may not.'],
    mistakes: ['Treating the intervals as closed, so touching intervals get cut or empty pieces [x, x) appear.', 'Pushing [a, x) and [y, b) without checking a < x and b > y.', 'Merging two separate input intervals that happen to touch.'],
    hints: ['When does [a, b) share nothing with [x, y)?', 'If they do overlap, which two pieces could possibly survive?'],
    interview: 'Settle the interval convention first (half-open, sorted, disjoint). Then the whole solution is a case split per interval; mention that output order comes for free from the input order.',
  },
  examples: [
    { name: 'Window inside one interval', raw: { intervals: '-5 5', toBeRemoved: '-1 2' }, why: 'The single interval splits into [-5, -1) and [2, 5); negative ends are fine.' },
    { name: 'Window across several', raw: { intervals: '-8 -4; -2 1; 3 7; 9 12', toBeRemoved: '0 10' }, why: 'The first is untouched, the second loses its right end, the third vanishes, the fourth loses its left end.' },
    { name: 'Window only touches', raw: { intervals: '1 3; 5 6', toBeRemoved: '3 5' }, why: 'Half-open ends: 3 is not in [1, 3) and 5 is not in [3, 5), so both intervals stay whole.' },
    { name: 'Everything removed', raw: { intervals: '2 4', toBeRemoved: '0 10' }, why: 'The window covers the only interval, so the answer is an empty list.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const points = new Set<number>();
    while (points.size < 2 * n) points.add(randInt(rand, LO, HI));
    const sorted = [...points].sort((p, q) => p - q);
    const rows: string[] = [];
    for (let k = 0; k < n; k++) {
      const a = sorted[2 * k] ?? 0;
      const b = sorted[2 * k + 1] ?? 0;
      const prev = sorted[2 * k - 1];
      const start = prev !== undefined && rand() < 0.2 ? prev : a;
      rows.push(`${String(start)} ${String(b)}`);
    }
    const x = randInt(rand, LO, HI - 1);
    const y = randInt(rand, x + 1, Math.min(HI, x + (rand() < 0.5 ? 6 : 40)));
    return { intervals: rows.join('; '), toBeRemoved: `${String(x)} ${String(y)}` };
  },
});
