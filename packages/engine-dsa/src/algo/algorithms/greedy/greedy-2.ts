import { err, intList, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The Odyssey sheet's interval greedy problems (positions 260–264; 259, N meetings in one room,
 * lives in ../meetings.ts). Each brute approach tries every choice or repeats a plainly slower
 * scan; each optimal approach sorts and sweeps once, and its teaching says why the greedy choice
 * is safe.
 */

const S = String;
type Pair = [number, number];

const fnNote = (does: string, fields: string): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input object.',
    `The input object is destructured so ${fields} can be used by name.`,
    'A plain function keeps the idea visible; a class would add nothing here.',
    'Any small greedy routine over a short list of intervals.',
  );

/**
 * Reads intervals typed as "1-3, 2-6, 8-10" (spaces around the dash allowed) or as
 * "[[1,3],[2,6]]". Times are whole numbers from 0 to `hi`.
 */
function intervalList(
  raw: string | undefined,
  field: string,
  opts: { min: number; max: number; hi: number; strict: boolean },
): Parsed<Pair[]> {
  const text = (raw ?? '').trim();
  if (text === '') return opts.min === 0 ? { ok: true, input: [] } : err(field, 'Enter at least one interval, like 1-3, 2-6.');
  const pairs: Pair[] = [];
  if (/[[\]]/.test(text)) {
    if (!/^[[\]\s,\d]*$/.test(text)) return err(field, 'Use whole numbers from 0 up, like [[1,3],[2,6]] or 1-3, 2-6.');
    const nums = (text.match(/\d+/g) ?? []).map(Number);
    if (nums.length % 2 !== 0) return err(field, 'Every interval needs a start and an end: the numbers do not pair up.');
    for (let k = 0; k < nums.length; k += 2) pairs.push([nums[k] ?? 0, nums[k + 1] ?? 0]);
  } else {
    const tokens = text.replace(/\s*-\s*/g, '-').split(/[\s,;]+/).filter((p) => p.length > 0);
    for (const tok of tokens) {
      const m = /^(\d+)-(\d+)$/.exec(tok);
      if (!m) return err(field, `"${tok}" is not an interval. Write start-end, like 2-6.`);
      pairs.push([Number(m[1]), Number(m[2])]);
    }
  }
  if (pairs.length < opts.min) return err(field, `Enter at least ${S(opts.min)} interval(s).`);
  if (pairs.length > opts.max) return err(field, `${S(pairs.length)} intervals is over the limit of ${S(opts.max)} — the picture would stop being readable.`);
  for (const [s, e] of pairs) {
    if (s > opts.hi || e > opts.hi) return err(field, `${S(s)}-${S(e)} goes past ${S(opts.hi)}, the largest time allowed here.`);
    if (opts.strict ? s >= e : s > e) return err(field, `${S(s)}-${S(e)}: the end must be ${opts.strict ? 'after' : 'at or after'} the start.`);
  }
  return { ok: true, input: pairs };
}

const showPairs = (o: ReadonlyArray<readonly [number, number]>) => `[${o.map(([s, e]) => `[${S(s)}, ${S(e)}]`).join(', ')}]`;
const pairsText = (o: ReadonlyArray<readonly [number, number]>) => o.map(([s, e]) => `${S(s)}-${S(e)}`).join(', ');
const idList = (ids: ReadonlyArray<number>) => (ids.length === 0 ? '(none)' : ids.map((i) => `#${S(i)}`).join(', '));

/**
 * An independent merge for the oracles: mark every covered point on a doubled axis (so 4 and 5
 * stay apart while 4 and 4 touch), then read off the runs of marked cells.
 */
function coverMerge(list: ReadonlyArray<readonly [number, number]>): Pair[] {
  const top = 2 * Math.max(0, ...list.map((p) => p[1])) + 2;
  const on = Array.from({ length: top + 1 }, () => false);
  for (const [s, e] of list) for (let x = 2 * s; x <= 2 * e; x++) on[x] = true;
  const out: Pair[] = [];
  let from = -1;
  for (let x = 0; x <= top; x++) {
    if (on[x] && from < 0) from = x;
    if (!on[x] && from >= 0) {
      out.push([from / 2, (x - 1) / 2]);
      from = -1;
    }
  }
  return out;
}

/** Random intervals for the generators. */
function randomPairs(rand: () => number, n: number, hi: number, strict: boolean): Pair[] {
  return Array.from({ length: n }, () => {
    const s = randInt(rand, 0, hi - 1);
    const e = Math.min(hi, s + randInt(rand, strict ? 1 : 0, 8));
    return [s, e] as Pair;
  });
}

// ───────────────────────────── 260 · Non-overlapping Intervals ─────────────────────────────

export interface NonOverlapIn {
  readonly intervals: Pair[];
}

const intervalsPic = (
  list: ReadonlyArray<readonly [number, number]>,
  more: { order?: number[] | undefined; chosen?: number[] | undefined; rejected?: number[] | undefined; current?: number | null | undefined; boundary?: number | null | undefined } = {},
): Viz => ({
  kind: 'intervals',
  items: list.map(([s, e], id) => ({ id, start: s, end: e })),
  order: more.order ?? list.map((_, id) => id),
  chosen: more.chosen ?? [],
  rejected: more.rejected ?? [],
  current: more.current ?? null,
  boundary: more.boundary ?? null,
});

const nonOverlapBrute: Approach<NonOverlapIn, number> = {
  key: 'brute',
  name: 'Try every subset to keep',
  idea: 'Look at every non-empty group of intervals, check whether its members are pairwise free of overlap, and keep the largest such group; the answer is everything outside it. It is plainly right, but there are 2ⁿ − 1 groups, so it only suits a handful of intervals.',
  listing: `function solve({ intervals }) {
  const n = intervals.length;
  let bestKeep = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    const kept = intervals.filter((_, i) => (mask >> i) & 1).sort((a, b) => a[0] - b[0]);
    const ok = kept.every((iv, k) => k === 0 || iv[0] >= kept[k - 1][1]);
    if (ok) bestKeep = Math.max(bestKeep, kept.length);
  }
  return n - bestKeep;
}`,
  syntaxLines: [8, 10],
  notes: [
    fnNote('returns the fewest intervals to remove so the rest never overlap', 'intervals'),
    N(2, 'Stores how many intervals there are in n.', 'The number of groups to try, 2 to the power n, depends on it.', 'Reads the length of the interval list once.', 'Reading intervals.length each time works too but repeats itself.', 'Sizing a bitmask search before it starts.'),
    N(3, 'Starts the largest keepable group at zero intervals.', 'No group has been checked yet, so nothing is known to be keepable.', 'A plain number that only grows as valid groups are found.', 'Counting removals directly would need a minimum that starts at n instead.', 'Keeping a running maximum over many candidates.'),
    N(4, 'Walks through every non-empty group of intervals as a bitmask.', 'The best group to keep could be any of them, so every one is tried.', 'Bit i of mask says whether interval i is kept; 1 << n is 2 to the power n.', 'Recursion with keep-or-remove visits the same groups; a mask is shorter.', 'Brute-force search over all subsets of a small set.'),
    N(5, 'Lists the intervals in this group, sorted by start.', 'After sorting, an overlap can only show up between neighbours.', 'filter keeps the intervals whose bit is set; sort orders them by start.', 'Checking every pair would also work but costs more comparisons.', 'Turning a bitmask into the items it stands for.'),
    N(6, 'Checks that each interval starts at or after the previous one ends.', 'Touching at an end point is allowed here; only a real overlap breaks the group.', 'every stops at the first failing neighbour pair; the first one has nothing before it.', 'The comparison is >= because sharing an end point is not an overlap here.', 'Validating a candidate set of intervals.'),
    N(7, 'Keeps the larger of the best group so far and this one.', 'A group with no overlaps is a set of intervals that can all stay.', 'Math.max only raises bestKeep, never lowers it.', 'An if statement does the same thing in more words.', 'Recording the best candidate in an exhaustive search.'),
    N(9, 'Returns how many intervals fall outside the largest keepable group.', 'Removing the fewest is the same as keeping the most.', 'Subtracts the best group size from the total.', 'Counting removals directly needs the same search with a minimum.', 'Turning a "keep the most" answer into a "remove the fewest" one.'),
  ],
  complexity: { time: 'O(2ⁿ · n log n)', space: 'O(n)', reason: 'There are 2ⁿ − 1 groups; each is listed, sorted and checked, which costs up to n log n. Only one group is held at a time.' },
  run({ intervals }, t) {
    const n = intervals.length;
    let bestKeep = 0;
    t.emit('size', 2, `There are ${S(n)} interval(s), so ${S(2 ** n - 1)} non-empty groups to try.`, intervalsPic(intervals), [['n', n]]);
    t.emit('init', 3, 'No group has been checked yet, so the largest keepable group has 0 intervals.', intervalsPic(intervals), [['bestKeep', bestKeep]]);
    for (let mask = 1; mask < 1 << n; mask++) {
      const ids = intervals.map((_, i) => i).filter((i) => ((mask >> i) & 1) === 1).sort((a, b) => (intervals[a]?.[0] ?? 0) - (intervals[b]?.[0] ?? 0));
      t.emit('subset', 4, `Group ${S(mask)}: try keeping intervals ${idList(ids)}.`, intervalsPic(intervals, { chosen: ids }), [['mask', mask], ['bestKeep', bestKeep]]);
      t.emit('order', 5, `In start order the group is ${ids.map((i) => pairsText([intervals[i] ?? ([0, 0] as Pair)])).join(', ')}.`, intervalsPic(intervals, { chosen: ids }), [['mask', mask]]);
      let clash = -1;
      for (let k = 1; k < ids.length; k++) {
        if ((intervals[ids[k] ?? 0]?.[0] ?? 0) < (intervals[ids[k - 1] ?? 0]?.[1] ?? 0)) {
          clash = k;
          break;
        }
      }
      if (clash === -1) {
        t.emit('fits', 6, ids.length === 1 ? 'A single interval cannot overlap anything.' : 'Each interval starts at or after the one before it ends: no overlap.', intervalsPic(intervals, { chosen: ids }), [['mask', mask], ['ok', true]]);
        bestKeep = Math.max(bestKeep, ids.length);
        t.emit('best', 7, `This group keeps ${S(ids.length)} interval(s); the most kept so far is ${S(bestKeep)}.`, intervalsPic(intervals, { chosen: ids }), [['mask', mask], ['bestKeep', bestKeep]]);
      } else {
        const a = ids[clash - 1] ?? 0;
        const b = ids[clash] ?? 0;
        t.emit('clash', 6, `#${S(b)} starts at ${S(intervals[b]?.[0])}, before #${S(a)} ends at ${S(intervals[a]?.[1])}: this group overlaps.`, intervalsPic(intervals, { rejected: [a, b] }), [['mask', mask], ['ok', false]]);
      }
    }
    t.emit('done', 9, `At most ${S(bestKeep)} interval(s) can stay, so ${S(n - bestKeep)} must go.`, intervalsPic(intervals), [['answer', n - bestKeep]]);
    return n - bestKeep;
  },
};

export const nonOverlappingIntervals: AlgorithmDef<NonOverlapIn, number> = {
  id: 'non-overlapping-intervals',
  title: 'Non-overlapping Intervals',
  source: credit(89, 'Non-overlapping Intervals', 260, 'non-overlapping-intervals'),
  family: 'greedy',
  catalogueIds: ['t0089'],
  optimalName: 'Sort by end, keep each interval that fits',
  approaches: [nonOverlapBrute],
  fields: [{ name: 'intervals', label: 'Intervals', hint: 'start-end pairs, commas between, like 1-2, 2-3, 1-3. Up to 8.' }],
  limits: '1–8 intervals, times from 0 to 30, each start before its end (the original allows up to 100,000).',
  parse(raw) {
    const iv = intervalList(raw['intervals'], 'intervals', { min: 1, max: 8, hi: 30, strict: true });
    return iv.ok ? { ok: true, input: { intervals: iv.input } } : iv;
  },
  run({ intervals }, t) {
    let order = intervals.map((_, i) => i);
    const chosen: number[] = [];
    const rejected: number[] = [];
    let kept = 0;
    let freeFrom = -Infinity;
    const pic = (current: number | null): Viz => intervalsPic(intervals, { order, chosen, rejected, current, boundary: freeFrom === -Infinity ? null : freeFrom });
    order = [...order].sort((a, b) => (intervals[a]?.[1] ?? 0) - (intervals[b]?.[1] ?? 0) || a - b);
    t.emit('sort', 2, `Sort by end, earliest first: ${idList(order)}. The interval that ends first leaves the most room for the others.`, pic(null), [['order', order]]);
    t.emit('init', 3, 'Nothing kept yet, so the line is free from the very beginning.', pic(null), [['kept', kept], ['freeFrom', freeFrom]]);
    for (const i of order) {
      const [s, e] = intervals[i] ?? ([0, 0] as Pair);
      t.emit('consider', 4, `Look at #${S(i)}: ${S(s)} to ${S(e)}.`, pic(i), [['i', i], ['kept', kept], ['freeFrom', freeFrom]]);
      if (s >= freeFrom) {
        t.emit('fits', 5, freeFrom === -Infinity ? 'Nothing is kept yet, so it fits.' : `It starts at ${S(s)}, at or after ${S(freeFrom)}: it fits.`, pic(i), [['i', i], ['freeFrom', freeFrom]]);
        kept++;
        chosen.push(i);
        t.emit('keep', 6, `Keep it. ${S(kept)} interval(s) kept so far.`, pic(i), [['i', i], ['kept', kept]]);
        freeFrom = e;
        t.emit('boundary', 7, `The next kept interval must start at ${S(freeFrom)} or later.`, pic(i), [['i', i], ['freeFrom', freeFrom]]);
      } else {
        rejected.push(i);
        t.emit('drop', 5, `It starts at ${S(s)}, before ${S(freeFrom)}: it overlaps a kept interval, so remove it.`, pic(i), [['i', i], ['freeFrom', freeFrom]]);
      }
    }
    t.emit('done', 10, `${S(kept)} of ${S(intervals.length)} kept, so ${S(intervals.length - kept)} removed.`, pic(null), [['answer', intervals.length - kept]]);
    return intervals.length - kept;
  },
  oracle({ intervals }) {
    // Decide keep-or-remove for each interval in turn, never keeping two that overlap.
    const go = (i: number, keptList: Pair[]): number => {
      if (i === intervals.length) return 0;
      const cur = intervals[i] ?? ([0, 0] as Pair);
      let best = 1 + go(i + 1, keptList);
      if (keptList.every(([s, e]) => e <= cur[0] || cur[1] <= s)) best = Math.min(best, go(i + 1, [...keptList, cur]));
      return best;
    };
    return go(0, []);
  },
  format: (o) => S(o),
  listing: `function solve({ intervals }) {
  const order = intervals.slice().sort((a, b) => a[1] - b[1]);
  let kept = 0, freeFrom = -Infinity;
  for (const [s, e] of order) {
    if (s >= freeFrom) {
      kept++;
      freeFrom = e;
    }
  }
  return intervals.length - kept;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fnNote('returns the fewest intervals to remove so the rest never overlap', 'intervals'),
    N(2, 'Sorts a copy of the intervals by end time, earliest first.', 'Keeping the interval that ends first leaves the most room for everything after it, so it is never a worse choice.', 'slice() copies the list; the comparator compares the end values.', 'By end, not by start: a long interval that starts early would block many short ones.', 'Activity selection and any "keep the most non-overlapping" task.'),
    N(3, 'Starts with nothing kept and the line free from the beginning.', 'freeFrom is the earliest time the next kept interval may start.', '-Infinity means any start time fits before anything is kept.', '-Infinity rather than -1 so the code works for any time values.', 'Initialising a "last end" boundary in a sweep.'),
    N(4, 'Looks at the intervals in end-time order.', 'The greedy choice has to be made in this order to be safe.', 'Destructuring gives each interval\'s start s and end e by name.', 'One pass after the sort; the sort is what costs n log n.', 'The scan of any greedy interval algorithm.'),
    N(5, 'Checks that the interval starts at or after the last kept one ends.', 'Touching at a single point is not an overlap here, so equal times are fine.', 'Only the last kept end matters: every earlier kept interval ended no later.', 'The comparison is >= because sharing an end point is allowed.', 'Testing compatibility with the latest greedy choice.'),
    N(6, 'Keeps this interval and counts it.', 'It fits, and among the ones that fit it ends earliest, so keeping it costs nothing later.', 'Adds one to kept; removed intervals are simply not counted.', 'Counting keeps and subtracting at the end avoids a second counter.', 'Committing to a greedy choice.'),
    N(7, 'Moves the boundary to this interval\'s end.', 'Anything kept next must start at or after this time.', 'Overwrites freeFrom with e.', 'One number is all the state the greedy needs to remember.', 'Advancing a boundary in an interval sweep.'),
    N(10, 'Returns how many intervals were not kept.', 'The greedy kept the most possible, so the rest is the fewest to remove.', 'Total count minus the number kept.', 'Counting removals inside the loop gives the same number.', 'Turning a "keep the most" answer into a "remove the fewest" one.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n intervals costs O(n log n); the scan after it is O(n). The sorted copy holds n intervals (sorting in place would make it O(1) extra).' },
  teaching: {
    statement: 'You are given a list of intervals, each a start and an end with the start before the end. Remove as few of them as you can so that no two of those left overlap. Two intervals that only meet at one end point, like 1-3 and 3-4, do not count as overlapping. Return how many you removed.',
    inputFormat: 'A list of intervals written start-end, such as 1-2, 2-3, 1-3.',
    outputFormat: 'One whole number: the fewest intervals to remove.',
    intuition: 'Removing the fewest is the same as keeping the most. Among all intervals, keep the one that ends first: whatever a best answer kept first, swapping it for this one frees the line at least as early, so nothing is lost. Then repeat on what is left.',
    bruteForce: 'Try every group of intervals, keep the largest group with no overlaps, and remove the rest: O(2ⁿ · n log n).',
    optimal: 'Sort by end time and sweep, keeping each interval that starts at or after the last kept end; count the rest as removed. O(n log n).',
    edgeCases: ['A single interval: nothing needs removing, the answer is 0.', 'Intervals that only touch, like 1-2 and 2-3, can both stay.', 'Identical intervals: all but one must be removed.', 'One long interval covering many short ones: the long one is the one to remove.'],
    mistakes: ['Sorting by start time and keeping the first one, which lets a long early interval block many short ones.', 'Using > instead of >= and so treating touching intervals as overlapping.', 'Returning the number kept instead of the number removed.'],
    hints: ['Removing the fewest means keeping the most: which interval would you keep first?', 'Which interval leaves the most room for the rest after you keep it?', 'What single number do you need to remember about the intervals kept so far?'],
    interview: 'Say that this is activity selection in disguise, give the exchange argument for sorting by end, and ask whether touching intervals count as overlapping before writing the comparison.',
  },
  examples: [
    { name: 'One long interval', raw: { intervals: '2-4, 4-6, 6-8, 2-6' }, why: 'The three short ones touch end to end and can all stay; only 2-6 must go.' },
    { name: 'Copies of one interval', raw: { intervals: '3-7, 3-7, 3-7' }, why: 'Identical intervals overlap each other, so two of the three are removed.' },
    { name: 'Already apart', raw: { intervals: '5-9, 0-3' }, why: 'Nothing overlaps, so nothing is removed; the sort still runs first.' },
    { name: 'Two removals', raw: { intervals: '1-3, 1-4, 3-5, 3-4, 4-5' }, why: 'Keeping the earliest ends (1-3, 3-4, 4-5) forces 1-4 and 3-5 out.' },
  ],
  generate(rand) {
    return { intervals: pairsText(randomPairs(rand, randInt(rand, 1, 8), 30, true)) };
  },
};

// ───────────────────────────── 261 · Insert Interval ─────────────────────────────

export interface InsertIn {
  readonly intervals: Pair[];
  readonly newInterval: Pair;
}

const insertBrute: Approach<InsertIn, Pair[]> = {
  key: 'brute',
  name: 'Append, sort, then merge',
  idea: 'Ignore that the list is already sorted: add the new interval at the end, sort everything by start again and merge neighbours that overlap or touch. It is right, but the sort costs n log n when one walk through the sorted list is enough.',
  listing: `function solve({ intervals, newInterval }) {
  const all = [...intervals, newInterval].sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [s, e] of all) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) {
      last[1] = Math.max(last[1], e);
    } else {
      out.push([s, e]);
    }
  }
  return out;
}`,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    fnNote('returns the interval list with one more interval inserted and merged', 'intervals and newInterval'),
    N(2, 'Puts the new interval with the others and sorts them all by start.', 'Once sorted by start, intervals that should merge sit next to each other.', 'The spread copies the list, the new pair is added last, and sort orders by start.', 'This throws away the fact that the list was already sorted; the optimal walk uses it.', 'Normalising a list before a merge sweep.'),
    N(3, 'Starts an empty answer list.', 'Merged intervals are written here one block at a time.', 'An empty array literal that grows with push.', 'Merging in place inside the sorted copy works too but is harder to read.', 'Building a result list during a sweep.'),
    N(4, 'Takes each interval in start order.', 'Every interval either joins the last block in the answer or starts a new one.', 'Destructuring gives the start s and end e by name.', 'An index loop would work the same way.', 'The scan step of a merge sweep.'),
    N(5, 'Looks at the last block written to the answer.', 'Only that block can overlap the current interval, because starts only grow.', 'Reads the final element; it is undefined while the answer is empty.', 'Keeping a separate variable for the open block saves the lookup.', 'Comparing with the most recent output item.'),
    N(6, 'Checks whether the interval starts at or before the last block ends.', 'Sharing even one point means they overlap here, so equal values merge.', 'last must exist first; then s <= last[1] means the two meet.', 'The comparison is <= because touching intervals merge in this problem.', 'Deciding between extending a block and starting a new one.'),
    N(7, 'Stretches the last block to cover this interval too.', 'The two overlap, so they become one block ending at the later end.', 'Math.max keeps the later of the two ends.', 'Setting last[1] = e would be wrong when the interval sits inside the block.', 'Extending a running block in any merge.'),
    N(9, 'Starts a new block with this interval.', 'It starts after the last block ends, so nothing joins them.', 'A fresh pair is pushed so the input pairs are never changed.', 'Pushing the original pair would let a later merge edit the input.', 'Opening a new group in a sweep.'),
    N(12, 'Returns the merged, sorted list.', 'Every interval has been placed into exactly one block.', 'The answer is sorted by start because the sweep went in start order.', 'Returning a new list leaves the input untouched.', 'The end of a merge sweep.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n + 1 intervals costs O(n log n) and the sweep after it is O(n); the sorted copy and the answer hold up to n + 1 pairs.' },
  run({ intervals, newInterval }, t) {
    const list: Pair[] = [...intervals, newInterval];
    const order = list.map((_, i) => i).sort((a, b) => (list[a]?.[0] ?? 0) - (list[b]?.[0] ?? 0));
    const out: Pair[] = [];
    const chosen: number[] = [];
    const pic = (current: number | null): Viz => intervalsPic(list, { order, chosen, current, boundary: out.length > 0 ? (out[out.length - 1]?.[1] ?? null) : null });
    t.emit('sort', 2, `Add the new interval as #${S(list.length - 1)} and sort all by start: ${idList(order)}.`, pic(null), [['order', order]]);
    t.emit('init', 3, 'The answer starts empty; merged blocks will be added to it.', pic(null), [['out', showPairs(out)]]);
    for (const i of order) {
      const [s, e] = list[i] ?? ([0, 0] as Pair);
      t.emit('take', 4, `Next in start order: #${S(i)}, ${S(s)} to ${S(e)}.`, pic(i), [['s', s], ['e', e]]);
      const last = out[out.length - 1];
      t.emit('last', 5, last ? `The last block in the answer is ${S(last[0])} to ${S(last[1])}.` : 'The answer is still empty, so there is no last block.', pic(i), [['out', showPairs(out)]]);
      if (last && s <= last[1]) {
        t.emit('meets', 6, `${S(s)} is at or before ${S(last[1])}: #${S(i)} meets the last block.`, pic(i), [['s', s], ['lastEnd', last[1]]]);
        last[1] = Math.max(last[1], e);
        chosen.push(i);
        t.emit('extend', 7, `The block now runs from ${S(last[0])} to ${S(last[1])}.`, pic(i), [['out', showPairs(out)]]);
      } else {
        t.emit('apart', 6, last ? `${S(s)} is after ${S(last[1])}: #${S(i)} starts a new block.` : 'Nothing to merge with, so this interval starts the first block.', pic(i), [['s', s]]);
        out.push([s, e]);
        chosen.push(i);
        t.emit('push', 9, `Add ${S(s)} to ${S(e)} as a new block. The answer is ${showPairs(out)}.`, pic(i), [['out', showPairs(out)]]);
      }
    }
    t.emit('done', 12, `The merged list is ${showPairs(out)}.`, pic(null), [['out', showPairs(out)]]);
    return out;
  },
};

export const insertInterval: AlgorithmDef<InsertIn, Pair[]> = {
  id: 'insert-interval',
  title: 'Insert Interval',
  source: credit(40, 'Insert Interval', 261, 'insert-interval'),
  family: 'greedy',
  catalogueIds: ['t0040'],
  optimalName: 'One walk: before, merge, after',
  approaches: [insertBrute],
  fields: [
    { name: 'intervals', label: 'Sorted intervals', hint: 'start-end pairs in order, none overlapping or touching, like 1-2, 3-5, 8-10. Up to 8; may be empty.' },
    { name: 'newInterval', label: 'New interval', hint: 'One start-end pair, like 4-8.' },
  ],
  limits: '0–8 intervals, times from 0 to 40, each start before its end (the original allows up to 100,000 intervals).',
  parse(raw) {
    const iv = intervalList(raw['intervals'], 'intervals', { min: 0, max: 8, hi: 40, strict: true });
    if (!iv.ok) return iv;
    for (let k = 1; k < iv.input.length; k++) {
      const prev = iv.input[k - 1] ?? ([0, 0] as Pair);
      const cur = iv.input[k] ?? ([0, 0] as Pair);
      if (cur[0] <= prev[1]) return err('intervals', `${pairsText([cur])} must start after ${pairsText([prev])} ends: the list has to be sorted with gaps between intervals.`);
    }
    const nw = intervalList(raw['newInterval'], 'newInterval', { min: 1, max: 1, hi: 40, strict: true });
    if (!nw.ok) return nw;
    return { ok: true, input: { intervals: iv.input, newInterval: nw.input[0] ?? ([0, 1] as Pair) } };
  },
  run({ intervals, newInterval }, t) {
    const list: Pair[] = [...intervals, newInterval];
    const nid = intervals.length;
    const out: Pair[] = [];
    const chosen: number[] = [];
    const rejected: number[] = [];
    let [s, e] = newInterval;
    let i = 0;
    const pic = (current: number | null, boundary: number | null = null): Viz => intervalsPic(list, { chosen, rejected, current, boundary });
    t.emit('init', 2, 'The answer starts empty; intervals are copied into it in order.', pic(null), [['out', showPairs(out)]]);
    t.emit('new', 3, `The new interval #${S(nid)} is ${S(s)} to ${S(e)}; s and e will widen as it swallows others.`, pic(nid), [['s', s], ['e', e]]);
    t.emit('i', 4, 'i = 0: start at the first existing interval.', pic(null), [['i', i]]);
    const at = () => intervals[i] ?? ([0, 0] as Pair);
    while (i < intervals.length && at()[1] < s) {
      t.emit('before', 5, `#${S(i)} ends at ${S(at()[1])}, before ${S(s)}: it lies wholly before the new interval.`, pic(i, s), [['i', i], ['s', s]]);
      out.push([at()[0], at()[1]]);
      chosen.push(i);
      t.emit('copy', 6, `Copy ${pairsText([at()])} unchanged. The answer is ${showPairs(out)}.`, pic(i, s), [['out', showPairs(out)]]);
      i++;
      t.emit('step', 7, `i = ${S(i)}: move on to the next existing interval.`, pic(null, s), [['i', i]]);
    }
    t.emit('stop1', 5, i < intervals.length ? `#${S(i)} ends at ${S(at()[1])}, not before ${S(s)}: the copying-before phase is over.` : 'No existing intervals are left: the copying-before phase is over.', pic(i < intervals.length ? i : null, s), [['i', i]]);
    while (i < intervals.length && at()[0] <= e) {
      t.emit('meets', 9, `#${S(i)} starts at ${S(at()[0])}, at or before ${S(e)}: it meets the new interval.`, pic(i, e), [['i', i], ['e', e]]);
      s = Math.min(s, at()[0]);
      t.emit('lo', 10, `The merged start is the smaller of the two: s = ${S(s)}.`, pic(i, e), [['s', s]]);
      e = Math.max(e, at()[1]);
      rejected.push(i);
      t.emit('hi', 11, `The merged end is the larger of the two: e = ${S(e)}.`, pic(i, e), [['e', e]]);
      i++;
      t.emit('step', 12, `i = ${S(i)}: #${S(i - 1)} is now part of ${S(s)} to ${S(e)}.`, pic(null, e), [['i', i]]);
    }
    t.emit('stop2', 9, i < intervals.length ? `#${S(i)} starts at ${S(at()[0])}, after ${S(e)}: nothing more to merge.` : 'No existing intervals are left to merge.', pic(i < intervals.length ? i : null, e), [['i', i], ['e', e]]);
    out.push([s, e]);
    chosen.push(nid);
    t.emit('place', 14, `Place the merged interval ${S(s)} to ${S(e)}. The answer is ${showPairs(out)}.`, pic(nid), [['out', showPairs(out)]]);
    while (i < intervals.length) {
      t.emit('after', 15, `#${S(i)} is still left; it lies wholly after the merged interval.`, pic(i), [['i', i]]);
      out.push([at()[0], at()[1]]);
      chosen.push(i);
      t.emit('copy', 16, `Copy ${pairsText([at()])} unchanged. The answer is ${showPairs(out)}.`, pic(i), [['out', showPairs(out)]]);
      i++;
      t.emit('step', 17, `i = ${S(i)}: move on to the next existing interval.`, pic(null), [['i', i]]);
    }
    t.emit('done', 19, `The list with the new interval in place is ${showPairs(out)}.`, pic(null), [['out', showPairs(out)]]);
    return out;
  },
  oracle({ intervals, newInterval }) {
    return coverMerge([...intervals, newInterval]);
  },
  format: showPairs,
  listing: `function solve({ intervals, newInterval }) {
  const out = [];
  let [s, e] = newInterval;
  let i = 0;
  while (i < intervals.length && intervals[i][1] < s) {
    out.push(intervals[i]);
    i++;
  }
  while (i < intervals.length && intervals[i][0] <= e) {
    s = Math.min(s, intervals[i][0]);
    e = Math.max(e, intervals[i][1]);
    i++;
  }
  out.push([s, e]);
  while (i < intervals.length) {
    out.push(intervals[i]);
    i++;
  }
  return out;
}`,
  syntaxLines: [8, 13, 18, 20],
  notes: [
    fnNote('returns the sorted interval list with the new interval inserted and merged', 'intervals and newInterval'),
    N(2, 'Starts an empty answer list.', 'The answer is built left to right in three phases: before, merged, after.', 'An empty array literal that grows with push.', 'Splicing into the input list would shift elements again and again.', 'Building a result while walking a sorted list.'),
    N(3, 'Copies the new interval into s and e, which may widen.', 'Every existing interval it touches will be folded into this one pair.', 'Array destructuring with let so both values can change later.', 'Changing newInterval itself would edit the caller\'s data.', 'Keeping a running block that grows during a merge.'),
    N(4, 'Starts the walk at the first existing interval.', 'All three phases share this one index, so each interval is visited once.', 'i is a plain counter that only moves forward.', 'Three separate loops with their own index would visit items twice.', 'A single pointer shared by consecutive phases.'),
    N(5, 'Keeps going while the current interval ends before the new one starts.', 'Such an interval cannot touch the new one, so it belongs before it unchanged.', 'Strict < because an interval ending exactly at s touches and must merge.', 'Because the list is sorted, the first interval that fails ends this phase for good.', 'Skipping the part of a sorted list that is wholly to the left.'),
    N(6, 'Copies that interval into the answer as it is.', 'It lies wholly before the new interval and keeps its place.', 'push adds it after the ones already copied.', 'Pushing a copy instead of the same pair would protect the input from later edits.', 'Passing through untouched items in a sweep.'),
    N(7, 'Moves to the next existing interval.', 'This one is placed, so the walk goes on.', 'Adds one to i with the ++ operator.', 'A for loop with an early break would also work but hides the phases.', 'Advancing a shared pointer.'),
    N(9, 'Keeps going while the current interval starts at or before the merged end.', 'Starting at or before e means it overlaps or touches the merged interval.', 'The <= makes touching intervals merge; the first one starting after e ends the phase.', 'Earlier intervals already ended before s, so only this start check is needed.', 'Absorbing every item that overlaps a running block.'),
    N(10, 'Lowers the merged start if this interval starts earlier.', 'The merged interval must cover everything it swallowed.', 'Math.min keeps the earlier of the two starts.', 'Only the first swallowed interval can start earlier, but min is simpler than a special case.', 'Widening a block to cover a new member.'),
    N(11, 'Raises the merged end if this interval ends later.', 'The merged interval must reach the end of everything it swallowed.', 'Math.max keeps the later of the two ends.', 'Setting e to the interval\'s end would shrink it when the interval sits inside.', 'Widening a block to cover a new member.'),
    N(12, 'Moves past the interval just swallowed.', 'It is now part of the merged interval and must not be copied again.', 'Adds one to i with the ++ operator.', 'Removing it from the list would cost a shift of every later item.', 'Advancing a shared pointer.'),
    N(14, 'Places the merged interval in the answer.', 'Everything before it has been copied and everything touching it has been folded in.', 'A fresh pair [s, e] is pushed.', 'Placing it here keeps the answer sorted without any extra sort.', 'Closing a merge phase.'),
    N(15, 'Keeps going while existing intervals remain.', 'Every interval left starts after the merged end, so none of them can touch it.', 'The loop stops when i reaches the end of the list.', 'out.push(...intervals.slice(i)) does the same in one line.', 'Copying the tail of a sorted list.'),
    N(16, 'Copies the remaining interval as it is.', 'It lies wholly after the merged interval and keeps its order.', 'push adds it after everything already placed.', 'Copying the pair would keep the answer independent of the input.', 'Passing through untouched items in a sweep.'),
    N(17, 'Moves to the next remaining interval.', 'This one is placed, so the walk goes on.', 'Adds one to i with the ++ operator.', 'A for loop over the tail would do the same.', 'Advancing a shared pointer.'),
    N(19, 'Returns the answer list.', 'It is sorted and has no two intervals overlapping or touching.', 'The same array that was built up step by step.', 'Returning a new list leaves the caller\'s list as it was.', 'The end of a single-pass merge.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The index i only moves forward through the n existing intervals across the three loops, so the work is linear; the answer holds up to n + 1 pairs.' },
  teaching: {
    statement: 'You have a list of intervals sorted by start, with gaps between them so none overlap. Insert one new interval so the list stays sorted, merging the new one with every interval it overlaps or touches (sharing an end point counts). Return the new list.',
    inputFormat: 'A sorted list of start-end pairs (possibly empty) and one more start-end pair to insert.',
    outputFormat: 'The new list of start-end pairs, sorted by start.',
    intuition: 'Because the list is sorted, it splits into three runs: intervals that end before the new one starts, intervals that meet it, and intervals that start after it ends. Copy the first run, fold the middle run into one interval, copy the last run.',
    bruteForce: 'Append the new interval, sort everything by start again and merge neighbours: O(n log n), ignoring the order that was already there.',
    optimal: 'Walk once with one index: copy what ends before the new start, widen the new interval over what starts at or before its end, place it, copy the rest. O(n).',
    edgeCases: ['An empty list: the answer is just the new interval.', 'The new interval lies before every other one, or after every other one.', 'It only touches a neighbour at an end point, which still merges.', 'It covers the whole list, so everything merges into one interval.'],
    mistakes: ['Using <= in the first loop, which copies an interval that touches the new one instead of merging it.', 'Setting the merged end to the swallowed interval\'s end without Math.max, which shrinks it when that interval lies inside.', 'Forgetting to place the merged interval when nothing overlapped it.'],
    hints: ['Since the list is sorted, which intervals can never touch the new one?', 'Once you meet the first interval that overlaps, what happens to the start and end of the new one?', 'After the merging stops, can any later interval still overlap?'],
    interview: 'Mention that the sorted input gives three runs and a linear walk, ask whether touching intervals merge, and handle the empty list and the before-all and after-all cases out loud.',
  },
  examples: [
    { name: 'Swallows three', raw: { intervals: '0-1, 2-4, 5-6, 7-9, 11-13', newInterval: '3-7' }, why: '3-7 overlaps 2-4 and 5-6 and touches 7-9 at 7, so all three merge into 2-9.' },
    { name: 'Empty list', raw: { intervals: '', newInterval: '2-5' }, why: 'With nothing to merge with, the answer is the new interval alone.' },
    { name: 'Fits in a gap', raw: { intervals: '1-2, 9-12', newInterval: '4-6' }, why: 'It touches neither neighbour, so it is placed between them unchanged.' },
    { name: 'Overlaps one', raw: { intervals: '2-4, 7-11', newInterval: '3-6' }, why: 'It merges with 2-4 only, giving 2-6, and 7-11 is copied after it.' },
  ],
  generate(rand) {
    const list: Pair[] = [];
    let p = randInt(rand, -1, 3);
    const n = randInt(rand, 0, 8);
    while (list.length < n) {
      const s = p + randInt(rand, 1, 4);
      const e = s + randInt(rand, 1, 4);
      if (e > 40) break;
      list.push([s, e]);
      p = e;
    }
    const s = randInt(rand, 0, 38);
    const e = Math.min(40, s + randInt(rand, 1, 12));
    return { intervals: pairsText(list), newInterval: `${S(s)}-${S(e)}` };
  },
};

// ───────────────────────────── 262 · Merge Intervals ─────────────────────────────

export interface MergeIn {
  readonly intervals: Pair[];
}

const mergeBrute: Approach<MergeIn, Pair[]> = {
  key: 'brute',
  name: 'Merge any overlapping pair, repeat',
  idea: 'Without sorting, look for any two intervals that overlap or touch, replace them by one interval covering both, and start the search again; stop when a full search finds nothing. Each search compares every pair and may restart up to n times, so it costs up to n³ comparisons.',
  listing: `function solve({ intervals }) {
  const list = intervals.map(([s, e]) => [s, e]);
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < list.length && !merged; i++) {
      for (let j = i + 1; j < list.length && !merged; j++) {
        if (list[i][0] <= list[j][1] && list[j][0] <= list[i][1]) {
          list[i] = [Math.min(list[i][0], list[j][0]), Math.max(list[i][1], list[j][1])];
          list.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  return list.sort((a, b) => a[0] - b[0]);
}`,
  syntaxLines: [12, 13, 14, 15, 17],
  notes: [
    fnNote('returns the intervals with every overlapping group merged into one', 'intervals'),
    N(2, 'Copies every interval into a working list.', 'The list shrinks as pairs merge, and the caller\'s intervals must not change.', 'map builds a fresh [s, e] pair for each interval.', 'intervals.slice() would copy the list but share the pairs.', 'Taking a private copy before editing data in place.'),
    N(3, 'Sets the flag that says another search is needed.', 'The loop below runs at least once, and again after every merge.', 'A boolean that starts true.', 'A do...while loop would avoid starting the flag at true.', 'Repeating a pass until nothing changes.'),
    N(4, 'Repeats the search while the last one merged something.', 'A merge makes a wider interval that may now overlap others, so the search must start over.', 'The loop ends after the first search that finds no pair to merge.', 'Sorting first removes the need to restart (the optimal approach).', 'Fixed-point loops: repeat until stable.'),
    N(5, 'Clears the flag before searching again.', 'If this search finds nothing, the loop must end.', 'Sets merged to false; a merge below sets it back to true.', 'Counting merges per pass would also work but carries more state.', 'Resetting a change flag at the start of a pass.'),
    N(6, 'Picks the first interval of a pair.', 'Every pair of intervals has to be compared to find an overlap.', 'i walks the list and stops early once a merge has happened.', 'Stopping early keeps the indices valid after the list shrinks.', 'The outer loop of an all-pairs check.'),
    N(7, 'Picks the second interval of the pair, after the first.', 'Starting at i + 1 checks each pair once and never an interval with itself.', 'j walks the rest of the list, also stopping after a merge.', 'Starting j at 0 would compare each pair twice.', 'The inner loop of an all-pairs check.'),
    N(8, 'Checks whether the two intervals overlap or touch.', 'Two intervals share a point exactly when each starts at or before the other ends.', 'Both comparisons use <= so touching intervals count as overlapping.', 'Checking only one direction misses the case where j lies before i.', 'The standard two-sided overlap test for closed intervals.'),
    N(9, 'Replaces interval i by one interval covering both.', 'Overlapping intervals must be reported as a single block.', 'The earlier start and the later end, with Math.min and Math.max.', 'Taking j\'s end alone would be wrong when j lies inside i.', 'Combining two overlapping ranges.'),
    N(10, 'Removes interval j from the list.', 'It is now part of interval i and must not appear again.', 'splice(j, 1) deletes one item and shifts the rest left.', 'Marking it as deleted would avoid the shift but needs skips everywhere.', 'Removing an absorbed item from a working list.'),
    N(11, 'Records that a merge happened.', 'The list changed, so the loops stop and a fresh search begins.', 'Sets merged to true, which also ends both for loops.', 'Continuing the search after a splice would need careful index fixes.', 'Signalling a change in a fixed-point loop.'),
    N(16, 'Returns the merged intervals sorted by start.', 'No two of them overlap any more; sorting gives a tidy, predictable order.', 'sort orders the remaining pairs by their start.', 'Any order is acceptable, but sorted output is easy to compare.', 'Normalising the output of a merge.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'A full search compares up to n² pairs, and the search restarts after each of up to n − 1 merges. The working list holds n pairs.' },
  run({ intervals }, t) {
    const list: Pair[] = intervals.map(([s, e]) => [s, e] as Pair);
    let merged = true;
    let round = 0;
    t.emit('copy', 2, `Copy the ${S(list.length)} interval(s) into a working list: ${pairsText(list)}.`, intervalsPic(list), [['list', pairsText(list)]]);
    t.emit('flag', 3, 'merged = true so that the first search runs.', intervalsPic(list), [['merged', merged]]);
    while (merged) {
      round++;
      t.emit('round', 4, `Search number ${S(round)}: the list is ${pairsText(list)}.`, intervalsPic(list), [['round', round]]);
      merged = false;
      t.emit('reset', 5, 'merged = false: this search has not merged anything yet.', intervalsPic(list), [['merged', merged]]);
      for (let i = 0; i < list.length && !merged; i++) {
        t.emit('i', 6, `i = ${S(i)}: compare ${pairsText([list[i] ?? ([0, 0] as Pair)])} with every interval after it.`, intervalsPic(list, { current: i }), [['i', i]]);
        for (let j = i + 1; j < list.length && !merged; j++) {
          const a = list[i] ?? ([0, 0] as Pair);
          const b = list[j] ?? ([0, 0] as Pair);
          t.emit('j', 7, `j = ${S(j)}: the pair is ${pairsText([a])} and ${pairsText([b])}.`, intervalsPic(list, { current: i, chosen: [j] }), [['i', i], ['j', j]]);
          const meets = a[0] <= b[1] && b[0] <= a[1];
          t.emit('test', 8, meets ? `${pairsText([a])} and ${pairsText([b])} share at least one point: they overlap.` : `${pairsText([a])} and ${pairsText([b])} have a gap between them.`, intervalsPic(list, { current: i, chosen: meets ? [j] : [], rejected: meets ? [] : [j] }), [['i', i], ['j', j]]);
          if (meets) {
            list[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
            t.emit('widen', 9, `Interval ${S(i)} becomes ${pairsText([list[i] ?? ([0, 0] as Pair)])}, covering both.`, intervalsPic(list, { current: i, chosen: [j] }), [['list', pairsText(list)]]);
            list.splice(j, 1);
            t.emit('remove', 10, `Remove the absorbed interval. The list is now ${pairsText(list)}.`, intervalsPic(list, { current: i }), [['list', pairsText(list)]]);
            merged = true;
            t.emit('again', 11, 'merged = true: stop this search and start a fresh one.', intervalsPic(list), [['merged', merged]]);
          }
        }
      }
    }
    t.emit('stable', 4, 'The last search merged nothing, so no two intervals overlap any more.', intervalsPic(list), [['merged', merged]]);
    list.sort((x, y) => x[0] - y[0]);
    t.emit('done', 16, `Sorted by start, the answer is ${showPairs(list)}.`, intervalsPic(list), [['answer', showPairs(list)]]);
    return list;
  },
};

export const mergeIntervals: AlgorithmDef<MergeIn, Pair[]> = {
  id: 'merge-intervals',
  title: 'Merge Intervals',
  source: credit(10, 'Merge Intervals', 262, 'merge-intervals'),
  family: 'greedy',
  catalogueIds: ['t0010'],
  optimalName: 'Sort by start, then one merging sweep',
  approaches: [mergeBrute],
  fields: [{ name: 'intervals', label: 'Intervals', hint: 'start-end pairs in any order, like 1-3, 2-6, 8-10. Up to 8.' }],
  limits: '1–8 intervals, times from 0 to 30, each start at or before its end (the original allows up to 10,000).',
  parse(raw) {
    const iv = intervalList(raw['intervals'], 'intervals', { min: 1, max: 8, hi: 30, strict: false });
    return iv.ok ? { ok: true, input: { intervals: iv.input } } : iv;
  },
  run({ intervals }, t) {
    const order = intervals.map((_, i) => i).sort((a, b) => (intervals[a]?.[0] ?? 0) - (intervals[b]?.[0] ?? 0));
    const out: Pair[] = [];
    const chosen: number[] = [];
    const pic = (current: number | null): Viz => intervalsPic(intervals, { order, chosen, current, boundary: out.length > 0 ? (out[out.length - 1]?.[1] ?? null) : null });
    t.emit('sort', 2, `Copy and sort by start: ${order.map((i) => pairsText([intervals[i] ?? ([0, 0] as Pair)])).join(', ')}. Intervals that belong together are now next to each other.`, pic(null), [['order', order]]);
    t.emit('init', 3, 'The answer starts empty; each block is opened or widened in turn.', pic(null), [['out', showPairs(out)]]);
    for (const i of order) {
      const [s, e] = intervals[i] ?? ([0, 0] as Pair);
      t.emit('take', 4, `Next in start order: #${S(i)}, ${S(s)} to ${S(e)}.`, pic(i), [['s', s], ['e', e]]);
      const last = out[out.length - 1];
      t.emit('last', 5, last ? `The open block is ${S(last[0])} to ${S(last[1])}.` : 'No block is open yet: the answer is empty.', pic(i), [['out', showPairs(out)]]);
      if (last && s <= last[1]) {
        t.emit('meets', 6, `${S(s)} is at or before ${S(last[1])}: #${S(i)} belongs to the open block.`, pic(i), [['s', s], ['lastEnd', last[1]]]);
        last[1] = Math.max(last[1], e);
        chosen.push(i);
        t.emit('extend', 7, `The open block now runs from ${S(last[0])} to ${S(last[1])}.`, pic(i), [['out', showPairs(out)]]);
      } else {
        t.emit('apart', 6, last ? `${S(s)} is after ${S(last[1])}: the open block is finished and #${S(i)} starts a new one.` : 'Nothing is open, so this interval opens the first block.', pic(i), [['s', s]]);
        out.push([s, e]);
        chosen.push(i);
        t.emit('push', 9, `Open a new block ${S(s)} to ${S(e)}. The answer is ${showPairs(out)}.`, pic(i), [['out', showPairs(out)]]);
      }
    }
    t.emit('done', 12, `The merged intervals are ${showPairs(out)}.`, pic(null), [['out', showPairs(out)]]);
    return out;
  },
  oracle({ intervals }) {
    return coverMerge(intervals);
  },
  format: showPairs,
  listing: `function solve({ intervals }) {
  const sorted = intervals.map(([s, e]) => [s, e]).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [s, e] of sorted) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) {
      last[1] = Math.max(last[1], e);
    } else {
      out.push([s, e]);
    }
  }
  return out;
}`,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    fnNote('returns the intervals with every overlapping group merged into one', 'intervals'),
    N(2, 'Copies the intervals and sorts the copy by start.', 'After sorting, every group that should merge forms one unbroken run, so one sweep finds them all.', 'map makes fresh pairs so the input is untouched; sort compares start values.', 'Sorting by end instead can split a group whose long member starts first.', 'The first step of almost every interval problem.'),
    N(3, 'Starts an empty answer list.', 'Each entry will be one merged block, written in start order.', 'An empty array literal that grows with push.', 'Merging in place inside sorted saves memory but is harder to follow.', 'Building a result list during a sweep.'),
    N(4, 'Takes each interval in start order.', 'Starts only grow from here, which is what makes one pass enough.', 'Destructuring gives the start s and end e by name.', 'An index loop works the same way.', 'The scan of a sort-then-sweep algorithm.'),
    N(5, 'Looks at the block currently open, the last one in the answer.', 'No earlier block can meet this interval: each one ended before the next block began.', 'Reads the final element; it is undefined while the answer is empty.', 'A separate variable for the open block saves the lookup.', 'Comparing with the most recent output item.'),
    N(6, 'Checks whether the interval starts at or before the open block ends.', 'If so they share a point, and touching counts as overlapping here.', 'last must exist; then s <= last[1] means they meet.', 'The comparison is <= because touching intervals merge in this problem.', 'Deciding between extending a block and starting a new one.'),
    N(7, 'Widens the open block to reach this interval\'s end.', 'This is the safe greedy step: the block keeps everything already in it and only grows.', 'Math.max keeps the later end, so an interval lying inside changes nothing.', 'Writing last[1] = e would shrink the block when the interval is nested.', 'Extending a running block in any merge.'),
    N(9, 'Opens a new block with this interval.', 'It starts after the open block ends, and every later interval starts later still, so that block is final.', 'A fresh pair is pushed onto the answer.', 'Pushing the sorted pair itself also works because sorted is a private copy.', 'Closing one group and starting the next in a sweep.'),
    N(12, 'Returns the merged blocks.', 'Every interval sits in exactly one block and no two blocks touch.', 'The answer is already sorted by start because the sweep went in that order.', 'Returning a new list leaves the caller\'s data unchanged.', 'The end of a merge sweep.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n intervals costs O(n log n) and the sweep after it is O(n); the sorted copy and the answer hold up to n pairs.' },
  teaching: {
    statement: 'Given a list of intervals in any order, each a start and an end with the start no later than the end, merge every group of intervals that overlap into a single interval. Intervals that share even one point, like 1-4 and 4-5, count as overlapping. Return the merged intervals.',
    inputFormat: 'A list of start-end pairs in any order, such as 1-3, 2-6, 8-10.',
    outputFormat: 'The merged start-end pairs; Odyssey lists them sorted by start.',
    intuition: 'Sort by start. Then an interval either reaches back into the block you are building (it starts at or before the block\'s end) or starts after it — and if it starts after, every later interval does too, so that block is finished for good.',
    bruteForce: 'Repeatedly find any two intervals that overlap, replace them by one covering both, and search again until no pair overlaps: up to O(n³).',
    optimal: 'Sort by start, then sweep once, widening the open block or starting a new one. O(n log n), almost all of it the sort.',
    edgeCases: ['A single interval: it is returned as it is.', 'Intervals that only touch at an end point, like 1-4 and 4-5, merge into one.', 'One interval contains another: the outer one survives unchanged.', 'A zero-length interval such as 3-3 still merges with anything that covers 3.'],
    mistakes: ['Merging without sorting first, so overlapping intervals far apart in the list are missed.', 'Setting the block end to the new interval\'s end instead of the larger of the two ends.', 'Using < instead of <=, which leaves touching intervals apart.'],
    hints: ['If the intervals were sorted by start, where could an overlapping interval appear?', 'While sweeping, what decides whether the current interval joins the open block?', 'Once an interval starts after the open block ends, can any later one still join that block?'],
    interview: 'Sort by start and sweep, explain why a finished block can never be reopened, and ask whether touching intervals should merge and whether the output order matters.',
  },
  examples: [
    { name: 'Two overlap, two apart', raw: { intervals: '2-5, 4-7, 9-12, 14-16' }, why: '2-5 and 4-7 overlap and become 2-7; the others stay apart.' },
    { name: 'Touching ends', raw: { intervals: '2-6, 6-8' }, why: 'Sharing the point 6 counts as overlapping, so they merge into 2-8.' },
    { name: 'Out of order, apart', raw: { intervals: '5-6, 1-4' }, why: 'Nothing merges; the sort puts 1-4 first.' },
    { name: 'Nested', raw: { intervals: '2-3, 1-10, 4-5, 3-3' }, why: 'Everything lies inside 1-10, including the zero-length 3-3.' },
  ],
  generate(rand) {
    return { intervals: pairsText(randomPairs(rand, randInt(rand, 1, 8), 30, false)) };
  },
};

// ───────────────────────────── 263 · Minimum number of platforms ─────────────────────────────

export interface PlatformsIn {
  readonly arrival: number[];
  readonly departure: number[];
}

/** A 24-hour clock time written as HHMM, e.g. 905 → "0905". */
const hhmm = (x: number | undefined) => S(x ?? 0).padStart(4, '0');
const hhmmList = (xs: ReadonlyArray<number>) => xs.map(hhmm).join(', ');

const trainsPic = (arrival: ReadonlyArray<number>, departure: ReadonlyArray<number>, current: number | null, chosen: number[], rejected: number[], boundary: number | null): Viz => ({
  kind: 'intervals',
  items: arrival.map((a, id) => ({ id, start: a, end: departure[id] ?? a })),
  order: arrival.map((_, id) => id),
  chosen,
  rejected,
  current,
  boundary,
});

const platformsBrute: Approach<PlatformsIn, number> = {
  key: 'brute',
  name: 'Count the trains present at each arrival',
  idea: 'The station is busiest at the moment some train arrives, so for every train count how many trains are standing in the station at its arrival time and keep the largest count. Each count scans all n trains, so the whole thing costs n² comparisons.',
  listing: `function solve({ arrival, departure }) {
  let most = 0;
  for (let i = 0; i < arrival.length; i++) {
    let here = 0;
    for (let j = 0; j < arrival.length; j++) {
      if (arrival[j] <= arrival[i] && arrival[i] <= departure[j]) here++;
    }
    most = Math.max(most, here);
  }
  return most;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns the fewest platforms the station needs.', 'The playground and the tests call solve with the parsed arrival and departure lists.', 'The input object is destructured so arrival and departure can be used by name.', 'A plain function keeps the counting visible; a class would add nothing here.', 'Any brute-force count used to check a faster sweep.'),
    N(2, 'Starts the largest crowd seen at zero trains.', 'No moment has been checked yet.', 'A plain number that only grows as busier moments are found.', 'Starting at 1 is also right for a non-empty list but hides the logic.', 'Keeping a running maximum over many candidates.'),
    N(3, 'Picks each train\'s arrival as a moment to check.', 'The number of trains present only goes up when one arrives, so the peak is at some arrival.', 'i runs over every train once.', 'Checking every minute of the day also works but tries 1,440 moments.', 'Reducing a search over time to the event points.'),
    N(4, 'Starts the count of trains present at that moment.', 'Each moment gets its own fresh count.', 'here is reset to 0 for every i.', 'Reusing one counter without resetting would mix moments together.', 'A per-candidate counter in a nested loop.'),
    N(5, 'Looks at every train to see if it is in the station then.', 'Any train, before or after in the list, may be standing there.', 'j runs over every train, including train i itself.', 'Skipping j === i would need a +1 for train i afterwards.', 'The inner loop of an all-pairs count.'),
    N(6, 'Counts train j if it has arrived and not yet left at that moment.', 'A train holds its platform from its arrival through its departure minute.', 'Both ends use <=, so a train leaving at the very minute another arrives still counts.', 'Using < would let two trains share a platform at the same minute, which is not allowed.', 'Testing whether a point lies inside a closed interval.'),
    N(8, 'Keeps the largest count seen so far.', 'The station needs as many platforms as its busiest moment.', 'Math.max only raises most, never lowers it.', 'An if statement does the same thing in more words.', 'Recording a maximum in an exhaustive scan.'),
    N(10, 'Returns the largest number of trains present at once.', 'With that many platforms no train ever waits, and with fewer the busiest moment fails.', 'most is between 1 and n for a non-empty list.', 'Returning the busiest time as well would need one more variable.', 'The end of a maximum-overlap count.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n arrivals the inner loop checks all n trains; only two counters are kept.' },
  run({ arrival, departure }, t) {
    const n = arrival.length;
    let most = 0;
    t.emit('init', 2, 'No moment checked yet, so the busiest crowd so far is 0 trains.', trainsPic(arrival, departure, null, [], [], null), [['most', most]]);
    for (let i = 0; i < n; i++) {
      const at = arrival[i] ?? 0;
      t.emit('moment', 3, `Check the moment train ${S(i)} arrives, ${hhmm(at)}.`, trainsPic(arrival, departure, i, [], [], at), [['i', i], ['most', most]]);
      let here = 0;
      const present: number[] = [];
      const away: number[] = [];
      t.emit('reset', 4, `Count afresh how many trains are in the station at ${hhmm(at)}.`, trainsPic(arrival, departure, i, present, away, at), [['here', here]]);
      for (let j = 0; j < n; j++) {
        t.emit('look', 5, `Train ${S(j)} is there from ${hhmm(arrival[j])} to ${hhmm(departure[j])}.`, trainsPic(arrival, departure, i, present, away, at), [['i', i], ['j', j]]);
        if ((arrival[j] ?? 0) <= at && at <= (departure[j] ?? 0)) {
          here++;
          present.push(j);
          t.emit('count', 6, `It is in the station at ${hhmm(at)}: ${S(here)} train(s) so far.`, trainsPic(arrival, departure, i, present, away, at), [['j', j], ['here', here]]);
        } else {
          away.push(j);
          t.emit('skip', 6, (arrival[j] ?? 0) > at ? `It has not arrived yet at ${hhmm(at)}: not counted.` : `It already left before ${hhmm(at)}: not counted.`, trainsPic(arrival, departure, i, present, away, at), [['j', j], ['here', here]]);
        }
      }
      most = Math.max(most, here);
      t.emit('best', 8, `${S(here)} train(s) at ${hhmm(at)}; the busiest so far is ${S(most)}.`, trainsPic(arrival, departure, i, present, away, at), [['here', here], ['most', most]]);
    }
    t.emit('done', 10, `The busiest moment has ${S(most)} train(s), so ${S(most)} platform(s) are needed.`, trainsPic(arrival, departure, null, [], [], null), [['most', most]]);
    return most;
  },
};

export const minPlatforms: AlgorithmDef<PlatformsIn, number> = {
  id: 'min-platforms',
  title: 'Minimum number of platforms required for a railway',
  source: credit(150, 'Minimum number of platforms required for a railway', 263, 'minimum-number-of-platforms-required-for-a-railway'),
  family: 'greedy',
  catalogueIds: ['t0150'],
  optimalName: 'Sort both lists, sweep arrivals against departures',
  approaches: [platformsBrute],
  fields: [
    { name: 'arrival', label: 'Arrival times', hint: '24-hour times as HHMM (900 or 0900 for 9:00), commas between. Up to 10.' },
    { name: 'departure', label: 'Departure times', hint: 'Same order and count as the arrivals; each at or after its arrival.' },
  ],
  limits: '1–10 trains, times from 0000 to 2359 (the original allows up to 100,000 trains).',
  parse(raw) {
    const arr = intList(raw['arrival'], 'arrival', { min: 1, max: 10, lo: 0, hi: 2359 });
    if (!arr.ok) return arr;
    const dep = intList(raw['departure'], 'departure', { min: 1, max: 10, lo: 0, hi: 2359 });
    if (!dep.ok) return dep;
    const badA = arr.input.find((x) => x % 100 > 59);
    if (badA !== undefined) return err('arrival', `${hhmm(badA)} is not a clock time: the minutes must be 00 to 59.`);
    const badD = dep.input.find((x) => x % 100 > 59);
    if (badD !== undefined) return err('departure', `${hhmm(badD)} is not a clock time: the minutes must be 00 to 59.`);
    if (dep.input.length !== arr.input.length) return err('departure', `${S(dep.input.length)} departures for ${S(arr.input.length)} arrivals — they must pair up.`);
    const bad = arr.input.findIndex((a, i) => (dep.input[i] ?? 0) < a);
    if (bad >= 0) return err('departure', `Train ${S(bad)} leaves (${hhmm(dep.input[bad])}) before it arrives (${hhmm(arr.input[bad])}).`);
    return { ok: true, input: { arrival: arr.input, departure: dep.input } };
  },
  run({ arrival, departure }, t) {
    const arr = [...arrival].sort((a, b) => a - b);
    const dep = [...departure].sort((a, b) => a - b);
    const n = arr.length;
    let i = 0;
    let j = 0;
    let onPlatform = 0;
    let most = 0;
    const pic = (cur: readonly [number, number] | null): Viz =>
      gridViz([arr.map(hhmm), dep.map(hhmm)], {
        rowLabels: ['arrive', 'depart'],
        colLabels: arr.map((_, k) => S(k)),
        tones: [arr.map((_, k) => (k < i ? ('done' as const) : ('plain' as const))), dep.map((_, k) => (k < j ? ('muted' as const) : ('plain' as const)))],
        current: cur,
        depsLabel: 'already handled',
      });
    const vars = () => [['i', i], ['j', j], ['onPlatform', onPlatform], ['most', most]] as const;
    t.emit('sortA', 2, `Arrivals in time order: ${hhmmList(arr)}. Which train is which no longer matters, only the moments.`, pic(null), vars());
    t.emit('sortD', 3, `Departures in time order: ${hhmmList(dep)}.`, pic(null), vars());
    t.emit('init', 4, 'Both pointers at the start, no train in the station, busiest so far 0.', pic(null), vars());
    while (i < n) {
      t.emit('loop', 5, `Arrival ${S(i)} of ${S(n)} is still to come, so the sweep goes on.`, pic([0, i]), vars());
      if ((arr[i] ?? 0) <= (dep[j] ?? 0)) {
        t.emit('arrives', 6, `Next event: an arrival at ${hhmm(arr[i])}, no later than the next departure at ${hhmm(dep[j])}.`, pic([0, i]), vars());
        onPlatform++;
        t.emit('in', 7, `A train comes in: ${S(onPlatform)} train(s) in the station.`, pic([0, i]), vars());
        most = Math.max(most, onPlatform);
        t.emit('most', 8, `The busiest so far is ${S(most)} train(s).`, pic([0, i]), vars());
        i++;
        t.emit('nextA', 9, `Move to the next arrival, i = ${S(i)}.`, pic(null), vars());
      } else {
        t.emit('leaves', 6, `Next event: a departure at ${hhmm(dep[j])}, before the next arrival at ${hhmm(arr[i])}.`, pic([1, j]), vars());
        onPlatform--;
        t.emit('out', 11, `A train leaves: ${S(onPlatform)} train(s) left in the station.`, pic([1, j]), vars());
        j++;
        t.emit('nextD', 12, `Move to the next departure, j = ${S(j)}.`, pic(null), vars());
      }
    }
    t.emit('end', 5, 'Every train has arrived; departures cannot raise the count, so the sweep stops.', pic(null), vars());
    t.emit('done', 15, `At most ${S(most)} train(s) were ever in the station together: ${S(most)} platform(s).`, pic(null), vars());
    return most;
  },
  oracle({ arrival, departure }) {
    // Walk the clock minute by minute (as HHMM numbers) and count the trains standing in the station.
    let best = 0;
    for (let x = 0; x <= 2359; x++) {
      const present = arrival.filter((a, k) => a <= x && x <= (departure[k] ?? -1)).length;
      if (present > best) best = present;
    }
    return best;
  },
  format: (o) => S(o),
  listing: `function solve({ arrival, departure }) {
  const arr = arrival.slice().sort((a, b) => a - b);
  const dep = departure.slice().sort((a, b) => a - b);
  let i = 0, j = 0, onPlatform = 0, most = 0;
  while (i < arr.length) {
    if (arr[i] <= dep[j]) {
      onPlatform++;
      most = Math.max(most, onPlatform);
      i++;
    } else {
      onPlatform--;
      j++;
    }
  }
  return most;
}`,
  syntaxLines: [10, 13, 14, 16],
  notes: [
    N(1, 'Declares solve, which returns the fewest platforms the station needs.', 'The playground and the tests call solve with the parsed arrival and departure lists.', 'The input object is destructured so arrival and departure can be used by name.', 'A plain function keeps the sweep visible; a class would add nothing here.', 'Any "most things at once" question over time intervals.'),
    N(2, 'Sorts a copy of the arrival times.', 'Only the moments matter, not which train they belong to, so arrivals can be sorted on their own.', 'slice() copies; the comparator a − b sorts numbers ascending.', 'Sorting train pairs together would keep identities the count never needs.', 'Turning intervals into a stream of start events.'),
    N(3, 'Sorts a copy of the departure times.', 'The sweep needs the departures in time order too, to know which leaves next.', 'Same copy-and-sort as the arrivals, done separately.', 'One merged event list with tags works too but needs a tie rule written down.', 'Turning intervals into a stream of end events.'),
    N(4, 'Sets both pointers, the live count and the best count to zero.', 'i is the next arrival, j the next departure; onPlatform is how many trains are in now.', 'Four plain numbers declared on one line.', 'A sorted event list with +1 and −1 entries needs the same counters.', 'Initialising a two-pointer sweep.'),
    N(5, 'Keeps sweeping while some train has not arrived yet.', 'Once every train has arrived the count can only fall, so the peak is already known.', 'Stops when i reaches the number of trains.', 'Running until both lists are used up also works but does useless steps.', 'Stopping a sweep as soon as the answer cannot change.'),
    N(6, 'Checks whether the next event is an arrival.', 'The earlier of the next arrival and the next departure happens first; on a tie the arrival goes first.', 'Arrival first on equal times because a train leaving at 9:00 still holds its platform at 9:00.', 'Using < would free the platform too early and undercount ties.', 'Merging two sorted streams in time order.'),
    N(7, 'Counts the arriving train into the station.', 'It now needs a platform of its own until it leaves.', 'Adds one to onPlatform.', 'Keeping a list of trains present would show who, but the count is enough.', 'Handling a start event in a sweep.'),
    N(8, 'Records the busiest count seen so far.', 'The station needs as many platforms as its busiest moment, and counts only rise at an arrival.', 'Math.max keeps the larger of the two.', 'Checking only here is enough because a departure can never set a new peak.', 'Tracking a running peak.'),
    N(9, 'Moves to the next arrival.', 'This arrival has been handled.', 'Adds one to i with the ++ operator.', 'An index into the sorted copy avoids removing items from it.', 'Advancing one stream of a two-pointer merge.'),
    N(11, 'Removes a departing train from the station.', 'It left before the next arrival, so its platform is free again.', 'Subtracts one from onPlatform.', 'There is no need to know which platform was freed, only how many are in use.', 'Handling an end event in a sweep.'),
    N(12, 'Moves to the next departure.', 'This departure has been handled.', 'Adds one to j with the ++ operator.', 'j never passes i, so dep[j] is always a real time inside the loop.', 'Advancing the other stream of a two-pointer merge.'),
    N(15, 'Returns the busiest count, the number of platforms needed.', 'That many platforms always suffice, and fewer fail at the busiest moment.', 'most is between 1 and n for a non-empty list.', 'Returning the busiest time too would need one more variable.', 'The end of a maximum-overlap sweep.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the two lists costs O(n log n); the sweep moves i and j forward at most n times each. The sorted copies hold 2n numbers (sorting in place would make it O(1) extra).' },
  teaching: {
    statement: 'A station knows when each of n trains arrives and departs, as 24-hour HHMM times. A train holds one platform from its arrival through its departure, and a platform cannot take a new train in the same minute another one leaves it. Find the fewest platforms the station needs so that no train ever waits.',
    inputFormat: 'A list of arrival times and a list of departure times, paired by position, each written as HHMM.',
    outputFormat: 'One whole number: the fewest platforms needed.',
    intuition: 'The answer is the largest number of trains ever in the station at the same moment. Sort the arrivals and the departures separately and walk through them in time order like a turnstile: +1 for each arrival, −1 for each departure, and remember the highest count.',
    bruteForce: 'For each train, count how many trains are in the station at the moment it arrives, and keep the largest count: O(n²).',
    optimal: 'Sort both lists and merge them with two pointers, letting an arrival go before a departure at the same minute. O(n log n).',
    edgeCases: ['A single train needs exactly one platform.', 'One train arrives in the same minute another departs: they need two platforms.', 'No two trains overlap at all: one platform is enough.', 'A train that arrives and departs in the same minute still needs a platform for that minute.'],
    mistakes: ['Processing a departure before an arrival at the same time, which lets two trains share a platform in that minute.', 'Sorting only the arrivals and keeping departures in train order, which breaks the sweep.', 'Treating HHMM numbers like 960 as valid times instead of rejecting minutes above 59.'],
    hints: ['What does the number of platforms have to do with the number of trains in the station at one moment?', 'Do you need to know which train leaves, or only when some train leaves?', 'If an arrival and a departure share a time, which should be counted first?'],
    interview: 'Reduce it to the maximum number of overlapping intervals, explain why sorting the two lists independently is allowed, and state the tie rule for equal arrival and departure times.',
  },
  examples: [
    { name: 'Busy morning', raw: { arrival: '900, 915, 930, 1000, 1100', departure: '1000, 945, 1010, 1030, 1110' }, why: 'Three trains are in at 9:30, and again at 10:00 when one leaves in the same minute another arrives.' },
    { name: 'Same minute', raw: { arrival: '800, 900', departure: '900, 930' }, why: 'The second train arrives at 9:00 as the first leaves, so they cannot share a platform.' },
    { name: 'Spread out', raw: { arrival: '600, 700, 800', departure: '630, 730, 830' }, why: 'Each train is gone before the next arrives: one platform is enough.' },
    { name: 'One train', raw: { arrival: '1230', departure: '1245' }, why: 'The smallest case: one train needs one platform.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const arrival: number[] = [];
    const departure: number[] = [];
    for (let k = 0; k < n; k++) {
      const start = randInt(rand, 5, 20) * 60 + 10 * randInt(rand, 0, 5);
      const stop = Math.min(23 * 60 + 59, start + 10 * randInt(rand, 0, 12));
      arrival.push(Math.floor(start / 60) * 100 + (start % 60));
      departure.push(Math.floor(stop / 60) * 100 + (stop % 60));
    }
    return { arrival: arrival.join(', '), departure: departure.join(', ') };
  },
};

// ───────────────────────────── 264 · Valid Parenthesis Checker (with *) ─────────────────────────────

export interface StarParenIn {
  readonly s: string;
}

const MAX_STARS = 4;

const starParenBrute: Approach<StarParenIn, boolean> = {
  key: 'brute',
  name: 'Try every meaning of every star',
  idea: 'Give each * one of its three meanings — nothing, ( or ) — in every possible combination, and check each resulting string with an open-bracket counter. It is plainly correct, but k stars give 3ᵏ strings to check, so it only suits a few stars.',
  listing: `function solve({ s }) {
  const stars = [...s].filter((ch) => ch === '*').length;
  for (let code = 0; code < 3 ** stars; code++) {
    let c = code, open = 0;
    for (const ch of s) {
      const x = ch !== '*' ? ch : ['', '(', ')'][c % 3];
      if (ch === '*') c = Math.floor(c / 3);
      if (x === '(') open++;
      if (x === ')') open--;
      if (open < 0) break;
    }
    if (open === 0) return true;
  }
  return false;
}`,
  syntaxLines: [11, 13, 15],
  notes: [
    N(1, 'Declares solve, which says whether the stars can be chosen to balance the brackets.', 'The playground and the tests call solve with the parsed string.', 'The input object is destructured so s can be used by name.', 'A plain function keeps the search visible; a class would add nothing here.', 'Any exhaustive search used to check a faster idea.'),
    N(2, 'Counts how many stars the string has.', 'Each star has three meanings, so there are 3 to the power stars combinations.', 'Spreads the string into characters and keeps the stars.', 'A loop with a counter does the same thing in more lines.', 'Sizing an exhaustive search before it starts.'),
    N(3, 'Walks through every combination of star meanings as a number.', 'Read in base 3, the digits of code give one meaning per star.', 'code runs from 0 up to 3 to the power stars, minus one.', 'Recursion that branches three ways per star visits the same combinations.', 'Enumerating every assignment of a few choices.'),
    N(4, 'Copies the code for reading and resets the open-bracket count.', 'Every combination is checked from scratch.', 'c will lose one base-3 digit per star; open counts unmatched (.', 'Building the replaced string first and then checking it costs an extra pass.', 'Resetting state for each candidate in a search.'),
    N(5, 'Reads the string from left to right.', 'Brackets must be matched in order, so a left-to-right scan with a counter checks them.', 'for...of gives one character at a time.', 'An index loop would also work but adds a variable.', 'The scan of a bracket-balance check.'),
    N(6, 'Decides what this character really is.', 'A bracket stays itself; a star takes the meaning chosen by the next base-3 digit.', 'Digit 0 means nothing, 1 means ( and 2 means ).', 'A lookup array is shorter than three if statements.', 'Decoding a choice from a packed number.'),
    N(7, 'Moves on to the next base-3 digit after using one.', 'The next star must read the next digit, not the same one.', 'Integer division by 3 drops the digit just used.', 'Reading digit k with Math.floor(code / 3 ** k) % 3 also works.', 'Unpacking digits from a number one at a time.'),
    N(8, 'Counts an opening bracket.', 'It is waiting for a ) to close it.', 'Adds one to open.', 'A real stack is not needed when there is only one kind of bracket.', 'Counting unmatched openers.'),
    N(9, 'Closes one opening bracket.', 'A ) cancels the most recent unmatched (.', 'Subtracts one from open.', 'With one bracket kind, the count is all a stack would give.', 'Matching a closer against the count of openers.'),
    N(10, 'Stops this combination as soon as a ) has nothing to close.', 'Once the count goes below zero, no later character can repair it.', 'break leaves the scan with open still negative.', 'Scanning on would waste steps on a string already known to fail.', 'Early exit in a validity check.'),
    N(12, 'Accepts the string if every bracket was matched.', 'A count of exactly zero with no early stop means a balanced string.', 'A negative count from the break, or a positive one, fails here.', 'Returning at the first success avoids trying the remaining combinations.', 'Short-circuiting an existence search.'),
    N(14, 'Reports that no combination worked.', 'Every possible meaning of the stars was tried and none balanced.', 'Reached only when the loop runs out.', 'Counting successes would do needless work after the first one.', 'The "not found" end of an exhaustive search.'),
  ],
  complexity: { time: 'O(3ᵏ · n)', space: 'O(1)', reason: 'There are 3ᵏ combinations for k stars, and each one is checked with a scan of the n characters using two counters.' },
  run({ s }, t) {
    const chars = [...s];
    const stars = chars.filter((ch) => ch === '*').length;
    const pic = (tokens: string[], at: number | null, open: number): Viz => ({ kind: 'stack', tokens, at, stack: Array.from({ length: Math.max(0, open) }, () => '('), output: tokens.map((x) => (x === '' ? 'nothing' : x)) });
    t.emit('stars', 2, `The string has ${S(stars)} star(s), so ${S(3 ** stars)} combination(s) to try.`, pic(chars, null, 0), [['stars', stars]]);
    for (let code = 0; code < 3 ** stars; code++) {
      const resolved: string[] = [];
      let cc = code;
      for (const ch of chars) {
        if (ch === '*') {
          resolved.push(['', '(', ')'][cc % 3] ?? '');
          cc = Math.floor(cc / 3);
        } else resolved.push(ch);
      }
      const shown = resolved.map((x) => (x === '' ? '_' : x)).join('');
      t.emit('combo', 3, `Combination ${S(code)}: the string reads ${shown} (_ marks a star used as nothing).`, pic(resolved, null, 0), [['code', code]]);
      let c = code;
      let open = 0;
      t.emit('reset', 4, 'Start this check with no unmatched ( brackets.', pic(resolved, null, open), [['c', c], ['open', open]]);
      t.emit('scan', 5, 'Read the characters from left to right.', pic(resolved, 0, open), [['open', open]]);
      for (let k = 0; k < chars.length; k++) {
        const ch = chars[k] ?? '';
        const x = ch !== '*' ? ch : (['', '(', ')'][c % 3] ?? '');
        t.emit('read', 6, ch === '*' ? `Position ${S(k)} is a star; here it means ${x === '' ? 'nothing' : x}.` : `Position ${S(k)} is ${ch}.`, pic(resolved, k, open), [['k', k], ['open', open]]);
        if (ch === '*') {
          c = Math.floor(c / 3);
          t.emit('digit', 7, `Drop the digit just used; the next star reads c = ${S(c)}.`, pic(resolved, k, open), [['c', c]]);
        }
        if (x === '(') {
          open++;
          t.emit('open', 8, `One more ( waiting to be closed: open = ${S(open)}.`, pic(resolved, k, open), [['open', open]]);
        }
        if (x === ')') {
          open--;
          t.emit('close', 9, `A ) closes one: open = ${S(open)}.`, pic(resolved, k, open), [['open', open]]);
        }
        if (open < 0) {
          t.emit('broken', 10, 'This ) has nothing to close, so this combination fails here.', pic(resolved, k, 0), [['open', open]]);
          break;
        }
      }
      if (open === 0) {
        t.emit('valid', 12, `${shown} is balanced, so the answer is true.`, pic(resolved, null, open), [['open', open]]);
        return true;
      }
      t.emit('invalid', 12, open > 0 ? `${S(open)} ( bracket(s) are never closed: try the next combination.` : 'The count went below zero: try the next combination.', pic(resolved, null, Math.max(0, open)), [['open', open]]);
    }
    t.emit('none', 14, 'No way of reading the stars balances the brackets: the answer is false.', pic(chars, null, 0), [['answer', false]]);
    return false;
  },
};

export const validParenthesisStar: AlgorithmDef<StarParenIn, boolean> = {
  id: 'valid-parenthesis-star',
  title: 'Valid Parenthesis Checker',
  source: credit(243, 'Valid Parenthesis Checker', 264, 'valid-paranthesis-checker'),
  family: 'greedy',
  catalogueIds: ['t0243'],
  optimalName: 'Track the range of possible open counts',
  approaches: [starParenBrute],
  fields: [{ name: 's', label: 'String', hint: 'Only ( ) and *, like (*)). Up to 10 characters, at most 4 stars.' }],
  limits: '1–10 characters from ( ) *, at most 4 stars (the original allows 10,000 characters; the star cap keeps the try-everything trace short).',
  parse(raw) {
    const w = word(raw['s'], 's', { min: 1, max: 10, alphabet: /^[()*]+$/, describe: 'the characters ( ) and *' });
    if (!w.ok) return w;
    const stars = [...w.input].filter((ch) => ch === '*').length;
    if (stars > MAX_STARS) return err('s', `${S(stars)} stars is over the limit of ${S(MAX_STARS)} — trying every meaning of each star would take too many steps.`);
    return { ok: true, input: { s: w.input } };
  },
  run({ s }, t) {
    const chars = [...s];
    let lo = 0;
    let hi = 0;
    const out = chars.map(() => '');
    const pic = (at: number | null): Viz => ({ kind: 'stack', tokens: chars, at, stack: [], output: out });
    const range = () => `${S(lo)} to ${S(hi)}`;
    t.emit('init', 2, 'Before reading anything, exactly 0 brackets are open: lo = hi = 0.', pic(null), [['lo', lo], ['hi', hi]]);
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k] ?? '';
      t.emit('read', 3, `Position ${S(k)} is ${ch}.`, pic(k), [['k', k], ['lo', lo], ['hi', hi]]);
      if (ch === '(') {
        t.emit('isOpen', 4, 'An opening bracket: every possible count goes up by one.', pic(k), [['lo', lo], ['hi', hi]]);
        lo++;
        t.emit('loUp', 5, `The fewest open is now ${S(lo)}.`, pic(k), [['lo', lo]]);
        hi++;
        t.emit('hiUp', 6, `The most open is now ${S(hi)}.`, pic(k), [['hi', hi]]);
      } else if (ch === ')') {
        t.emit('isClose', 7, 'A closing bracket: every possible count goes down by one.', pic(k), [['lo', lo], ['hi', hi]]);
        lo--;
        t.emit('loDown', 8, `The fewest open is now ${S(lo)}.`, pic(k), [['lo', lo]]);
        hi--;
        t.emit('hiDown', 9, `The most open is now ${S(hi)}.`, pic(k), [['hi', hi]]);
      } else {
        t.emit('isStar', 7, 'A star: it could close one, add one or do nothing, so the range widens both ways.', pic(k), [['lo', lo], ['hi', hi]]);
        lo--;
        t.emit('loStar', 11, `Reading it as ) gives the fewest open: ${S(lo)}.`, pic(k), [['lo', lo]]);
        hi++;
        t.emit('hiStar', 12, `Reading it as ( gives the most open: ${S(hi)}.`, pic(k), [['hi', hi]]);
      }
      if (hi < 0) {
        out[k] = 'fail';
        t.emit('dead', 14, 'Even reading every star as ( leaves a ) with nothing to close: the answer is false.', pic(k), [['hi', hi]]);
        return false;
      }
      t.emit('alive', 14, `The most open is ${S(hi)}, not below zero, so some reading is still alive.`, pic(k), [['hi', hi]]);
      if (lo < 0) {
        lo = 0;
        t.emit('clamp', 15, 'A count below zero is impossible, so the fewest open is raised back to 0.', pic(k), [['lo', lo]]);
      } else {
        t.emit('noClamp', 15, `The fewest open, ${S(lo)}, is not below zero, so it stays.`, pic(k), [['lo', lo]]);
      }
      out[k] = range();
      t.emit('range', 15, `After position ${S(k)} the open count can be anything from ${range()}.`, pic(k), [['lo', lo], ['hi', hi]]);
    }
    const ok = lo === 0;
    t.emit('done', 17, ok ? 'Zero open brackets is within reach at the end: the answer is true.' : `At least ${S(lo)} ( bracket(s) are always left open: the answer is false.`, pic(null), [['lo', lo], ['answer', ok]]);
    return ok;
  },
  oracle({ s }) {
    // Keep the set of every open-bracket count some reading of the stars can reach.
    let reach = new Set<number>([0]);
    for (const ch of s) {
      const next = new Set<number>();
      for (const v of reach) {
        const opts = ch === '(' ? [v + 1] : ch === ')' ? [v - 1] : [v - 1, v, v + 1];
        for (const w of opts) if (w >= 0) next.add(w);
      }
      reach = next;
    }
    return reach.has(0);
  },
  format: (o) => S(o),
  listing: `function solve({ s }) {
  let lo = 0, hi = 0;
  for (const ch of s) {
    if (ch === '(') {
      lo++;
      hi++;
    } else if (ch === ')') {
      lo--;
      hi--;
    } else {
      lo--;
      hi++;
    }
    if (hi < 0) return false;
    if (lo < 0) lo = 0;
  }
  return lo === 0;
}`,
  syntaxLines: [10, 13, 16, 18],
  notes: [
    N(1, 'Declares solve, which says whether the stars can be chosen to balance the brackets.', 'The playground and the tests call solve with the parsed string.', 'The input object is destructured so s can be used by name.', 'A plain function keeps the two counters visible; a class would add nothing here.', 'Any bracket check with a wildcard character.'),
    N(2, 'Sets the fewest and the most brackets that could be open to zero.', 'Instead of tracking every reading of the stars, track only the range of open counts they could give.', 'lo is the smallest possible count, hi the largest; both start at 0.', 'A set of every reachable count works too but can hold n values.', 'Replacing many branches by the bounds of what they can reach.'),
    N(3, 'Reads the string from left to right.', 'Brackets must be matched in order, so one left-to-right scan is enough.', 'for...of gives one character at a time.', 'An index loop would also work but adds a variable.', 'The scan of a bracket-balance check.'),
    N(4, 'Checks for an opening bracket.', 'An opening bracket raises every possible count by one.', 'A plain comparison with the character (.', 'A switch on ch would read just as well.', 'Branching on the kind of token.'),
    N(5, 'Raises the fewest possible open count.', 'Whatever the stars meant, there is now one more ( waiting.', 'Adds one to lo with the ++ operator.', 'There is no choice here, so lo and hi move together.', 'Updating a lower bound for a forced step.'),
    N(6, 'Raises the most possible open count.', 'The same forced step moves the upper bound too.', 'Adds one to hi with the ++ operator.', 'Both bounds must move, or the range would be wrong.', 'Updating an upper bound for a forced step.'),
    N(7, 'Checks for a closing bracket.', 'A closing bracket lowers every possible count by one.', 'Tested only when the character was not (.', 'The final else then catches the star without testing it.', 'Branching on the kind of token.'),
    N(8, 'Lowers the fewest possible open count.', 'This ) closes one bracket in every reading.', 'Subtracts one from lo; it may go negative for a moment.', 'Clamping happens once below, after both cases.', 'Updating a lower bound for a forced step.'),
    N(9, 'Lowers the most possible open count.', 'Even the reading with the most open brackets loses one here.', 'Subtracts one from hi.', 'If hi drops below zero, no reading can survive; that is checked next.', 'Updating an upper bound for a forced step.'),
    N(11, 'Lowers the fewest count, reading the star as ).', 'The greedy choice for lo is to close a bracket whenever possible.', 'Subtracts one from lo; a negative value is fixed below.', 'Reading the star as nothing keeps a count in between, which lies inside the range anyway.', 'Widening a range for a three-way choice.'),
    N(12, 'Raises the most count, reading the star as (.', 'The greedy choice for hi is to open a bracket whenever possible.', 'Adds one to hi with the ++ operator.', 'Every count between lo and hi stays reachable, so two numbers are enough.', 'Widening a range for a three-way choice.'),
    N(14, 'Gives up if even the most open count fell below zero.', 'Then every reading has a ) with nothing to close, and no later character can repair that.', 'Returns false at once.', 'Scanning on would only confirm the failure.', 'Early exit when the best case already fails.'),
    N(15, 'Raises the fewest count back to zero if it went negative.', 'A negative count is a reading that already failed; dropping it leaves the readings that survive.', 'If lo is below 0 it is set to 0; hi is at least 0 here, so the range stays valid.', 'Not clamping would let a dead reading make the final check say true by mistake.', 'Discarding impossible states while keeping the rest.'),
    N(17, 'Answers whether zero open brackets is reachable at the end.', 'Every count from lo to hi can be reached, and lo is never below zero, so lo === 0 means 0 is in range.', 'Compares lo with 0 and returns the result.', 'Checking hi as well is not needed: hi >= lo always holds here.', 'Reading the answer off a range of possibilities.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One scan over the n characters, doing constant work per character; only the two counters lo and hi are kept.' },
  teaching: {
    statement: 'A string holds only (, ) and *. Each * may be read as (, as ), or as nothing. Decide whether the stars can be read so that the whole string becomes a balanced bracket string, where every ( is closed by a later ) and no ) comes before its (.',
    inputFormat: 'One string made of the characters (, ) and *.',
    outputFormat: 'true if some reading of the stars balances the string, otherwise false.',
    intuition: 'You do not need to decide what each star means. Keep the range of open-bracket counts that some reading could give: the lowest (stars closing whenever they can) and the highest (stars opening). Any count in between is reachable too, so the range says everything.',
    bruteForce: 'Try all three meanings of every star — 3ᵏ strings for k stars — and check each with an open-bracket counter: O(3ᵏ · n).',
    optimal: 'One scan with lo and hi: ( raises both, ) lowers both, * lowers lo and raises hi; fail if hi drops below zero, raise lo back to zero when it goes negative, and answer lo === 0. O(n) time, O(1) space.',
    edgeCases: ['A single star is valid on its own: it can mean nothing.', 'A string that starts with ) is invalid, since nothing before it can be opened.', 'A single ( with no star after it can never be closed.', 'Stars before an unmatched ) can rescue it by acting as (.'],
    mistakes: ['Forgetting to raise lo back to zero, which lets a reading that already failed make the end check pass.', 'Checking only that the counts match at the end and not that hi stays at or above zero along the way.', 'Treating a star only as ( or ), and forgetting that it may also mean nothing.'],
    hints: ['Without stars, one counter is enough. What does a star do to that counter?', 'Instead of one count, what if you kept the smallest and the largest count possible?', 'When the smallest count goes below zero, what does that reading mean, and what should happen to it?'],
    interview: 'Start from the single-counter check, then show that a range [lo, hi] replaces exploring every star, and argue why clamping lo at zero and stopping when hi is negative are both safe.',
  },
  examples: [
    { name: 'Star as an opener', raw: { s: '((*)))' }, why: 'Reading the star as ( gives ((())), which is balanced.' },
    { name: 'Too many openers', raw: { s: '((*' }, why: 'One star can close at most one of the two ( brackets, so the answer is false.' },
    { name: 'Starts with a closer', raw: { s: ')(' }, why: 'The first ) has nothing before it to close, so the scan fails at once.' },
    { name: 'Stars in both roles', raw: { s: '(*)*' }, why: 'Both stars can mean nothing, leaving (), which is balanced; the range shows this without trying each reading.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    let stars = 0;
    let s = '';
    for (let k = 0; k < n; k++) {
      const r = rand();
      if (r < 0.3 && stars < MAX_STARS) {
        s += '*';
        stars++;
      } else s += r < 0.65 ? '(' : ')';
    }
    return { s };
  },
};
