import type { Parsed, Viz } from '../../../types.js';
import { N, err, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly intervals: number[][];
}

type Out = number[][];

const MAX = 8;
const HI = 30;
const INT = /^\d+$/;

const header = solveNote(
  'returns the intervals after every group of overlapping ones is joined into one, sorted by start',
  'intervals (a list of [start, end] pairs)',
  'A plain function; the answer is a fresh list, so the caller\'s intervals are left alone.',
  'Calendar clean-up: joining bookings, busy times or ranges that touch or overlap.',
);

function parseIntervals(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('intervals', 'Enter at least one interval as "start end", separated by ; or new lines.');
  if (parts.length > MAX) return err('intervals', `${String(parts.length)} intervals is over the limit of ${String(MAX)}.`);
  const intervals: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('intervals', `"${part}" should be two whole numbers: start and end.`);
    const s = Number(t[0]);
    const e = Number(t[1]);
    if (s > HI || e > HI) return err('intervals', `"${part}": start and end must be between 0 and ${String(HI)}.`);
    if (s > e) return err('intervals', `"${part}": the start must not be after the end.`);
    intervals.push([s, e]);
  }
  return { ok: true, input: { intervals } };
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['list'])) {
    const list = v['list'] as number[][];
    const items = list.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
    const i = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
    const j = typeof v['j'] === 'number' && v['j'] < items.length ? v['j'] : null;
    return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: j === null ? [] : [j], rejected: [], current: i, boundary: null };
  }
  const src = Array.isArray(v['a']) ? (v['a'] as number[][]) : input.intervals;
  const items = src.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
  const i = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
  const out = Array.isArray(v['out']) ? (v['out'] as number[][]) : [];
  const lastEnd = out.length > 0 ? (out[out.length - 1]?.[1] ?? null) : null;
  const boundary = typeof v['end'] === 'number' ? v['end'] : lastEnd;
  const chosen = i === null ? [] : items.filter((it) => it.id < i).map((it) => it.id);
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen, rejected: [], current: i, boundary };
}

export const mergeOverlappingSubintervals = problem<In, Out>({
  id: 'merge-overlapping-subintervals',
  title: 'Merge Overlapping Subintervals',
  source: restCredit(120, 'Merge Overlapping Subintervals', [
    tufPage('merge-overlapping-subintervals', 'Merge Overlapping Subintervals'),
    page('TakeUForward article: "Merge Overlapping Sub-intervals"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/merge-overlapping-intervals'),
    leetcode('merge-intervals', 56, 'Merge Intervals'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0120'],
  fields: [{ name: 'intervals', label: 'Intervals', hint: 'One interval per line (or separated by ;) as "start end", e.g. "2 5". Whole numbers 0 to 30, start ≤ end. 1 to 8 intervals, any order.' }],
  limits: '1–8 intervals; 0 ≤ start ≤ end ≤ 30. (The original allows 100,000 intervals with ends up to 100,000.)',
  parse: (raw) => parseIntervals(raw['intervals']),
  oracle({ intervals }) {
    const cover = new Array<boolean>(2 * HI + 2).fill(false);
    for (const [s, e] of intervals) for (let x = 2 * (s ?? 0); x <= 2 * (e ?? 0); x++) cover[x] = true;
    const res: number[][] = [];
    let x = 0;
    while (x < cover.length) {
      if (!cover[x]) {
        x++;
        continue;
      }
      let y = x;
      while (y + 1 < cover.length && cover[y + 1] === true) y++;
      res.push([x / 2, y / 2]);
      x = y + 1;
    }
    return res;
  },
  format: (o) => o.map((r) => `[${String(r[0])}, ${String(r[1])}]`).join(' '),
  pic: picture,
  brute: {
    name: 'Merge any overlapping pair until none is left',
    idea: 'Without sorting, look for any two intervals that overlap, replace them by one interval covering both, and start the search again. When a full search finds no overlapping pair, the list is the answer. Each search is up to n² pair checks, and there can be n searches.',
    watch: ['list', 'merged', 'i', 'j'],
    listing: `function solve({ intervals }) {
  const list = intervals.map((p) => [p[0], p[1]]);
  let merged = true;
  let i = 0;
  let j = 0;
  while (merged) {
    merged = false;
    for (i = 0; i < list.length && !merged; i++) {
      for (j = i + 1; j < list.length && !merged; j++) {
        if (list[i][0] <= list[j][1] && list[j][0] <= list[i][1]) {
          list[i] = [Math.min(list[i][0], list[j][0]), Math.max(list[i][1], list[j][1])];
          list.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  return list.sort((x, y) => x[0] - y[0]);
}`,
    notes: [
      header,
      N(2, 'Copies every interval into a working list.', 'The search replaces and removes intervals, which must not touch the caller\'s data.', 'map builds a new [start, end] pair for each interval.', 'intervals.slice() would copy the list but share the inner pairs.', 'Working on a private copy before destructive edits.'),
      N(3, 'Sets merged to true so the first search runs.', 'merged records whether the last search joined anything; true forces one search.', 'A boolean flag starting at true.', 'A loop with a break inside would avoid the flag but hide the stopping rule.', 'Repeat-until-stable loops.'),
      N(4, 'Declares i, the first interval of the pair under test.', 'Declared before the loops so the panel can show it at every step.', 'A let set to 0; each for loop resets it.', 'Declaring it in the for header works but hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares j, the second interval of the pair.', 'Each pair is i with some later j, so the pair is tried once.', 'A let set to 0; the inner loop sets it to i + 1.', 'Testing j before i as well would only repeat work.', 'Enumerating unordered pairs.'),
      N(6, 'Searches again while the last search merged something.', 'A merge makes a wider interval that may now overlap others, so the list must be searched again.', 'The condition is the flag set by the previous search.', 'Sorting first removes the need to search again; that is the faster approach.', 'Repeating a step until nothing changes.'),
      N(7, 'Clears the flag before a new search.', 'If this search finds no overlapping pair, the flag stays false and the loop ends.', 'A plain assignment to false.', 'Counting merges instead of a flag works too.', 'Resetting a change flag before each round.'),
      N(8, 'Picks the first interval of a pair, stopping as soon as a merge happened.', 'After a merge the list changed, so the search restarts from the top.', 'i runs over the list while merged is still false.', 'Carrying on after a merge would need care with the shifted indices.', 'Outer loop of an all-pairs search.'),
      N(9, 'Picks a later interval j to pair with i.', 'Every unordered pair is tried once.', 'j runs from i + 1 to the end while merged is still false.', 'Starting j at 0 tests each pair twice and pairs i with itself.', 'Inner loop of an all-pairs search.'),
      N(10, 'Checks whether intervals i and j overlap or touch.', 'Two intervals share a point exactly when each one starts no later than the other ends.', 'Two comparisons joined by &&; equal values count as touching.', 'Using < would keep touching intervals such as 2–4 and 4–7 apart.', 'The overlap test for two unsorted intervals.'),
      N(11, 'Replaces interval i by one interval covering both.', 'The joined interval starts at the earlier start and ends at the later end.', 'Math.min of the starts and Math.max of the ends make a new pair.', 'Editing list[i][0] and list[i][1] one by one works the same.', 'Joining two ranges into their union.'),
      N(12, 'Removes interval j, now part of interval i.', 'Keeping it would leave a duplicate that overlaps forever.', 'splice(j, 1) removes one element at index j.', 'Marking it deleted instead would need checks everywhere.', 'Removing an absorbed item from a list.'),
      N(13, 'Marks that this search changed the list.', 'The loops stop and a fresh search starts from the top.', 'Sets the flag to true; both loop conditions read it.', 'A labelled break would leave both loops directly.', 'Signalling a change to an outer loop.'),
      N(18, 'Returns the remaining intervals sorted by start.', 'No pair overlaps any more, so these are the merged blocks; sorting fixes one output order.', 'sort with x[0] - y[0] orders the pairs by start.', 'Returning them unsorted would also be a correct set, but the order must be fixed.', 'Finishing a repeat-until-stable search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'One search tries up to n² pairs; each merge removes an interval, so there are at most n searches. The working copy takes O(n).' },
  },
  better: {
    name: 'Sort, then scan ahead from each opener',
    idea: 'Sort by start. Take each interval that is not already inside the last answer block, then walk forward over the following intervals, stretching the end while they start at or before it. Covered intervals are skipped later, so each interval is read about twice.',
    watch: ['i', 'j', 'start', 'end', 'out'],
    listing: `function solve({ intervals }) {
  const a = intervals.slice().sort((x, y) => x[0] - y[0]);
  const out = [];
  let i = 0;
  let j = 0;
  let start = 0;
  let end = 0;
  for (i = 0; i < a.length; i++) {
    start = a[i][0];
    end = a[i][1];
    if (out.length > 0 && end <= out[out.length - 1][1]) {
      continue;
    }
    for (j = i + 1; j < a.length; j++) {
      if (a[j][0] <= end) {
        end = Math.max(end, a[j][1]);
      } else {
        break;
      }
    }
    out.push([start, end]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the intervals sorted by start, a.', 'After sorting, intervals that can join sit next to each other.', 'slice copies; the compare function x[0] - y[0] orders pairs by their start.', 'Sorting the input itself would change the caller\'s list.', 'The first step of almost every interval problem.'),
      N(3, 'Starts the answer list out empty.', 'Each finished block of joined intervals is appended here.', 'An empty array literal.', 'Merging in place inside a would save memory but hide the steps.', 'Collecting results one by one.'),
      N(4, 'Declares i, the interval that may open a block.', 'Declared before the loop so the variables panel can show it at every step.', 'A let set to 0; the for loop below resets it.', 'Declaring it in the for header works the same but hides it before the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares j, the interval being tested for joining.', 'The inner scan needs its own index that runs ahead of i.', 'A let set to 0; the inner for loop sets it to i + 1.', 'A while loop with a manual counter would do the same.', 'Nested scans over a sorted list.'),
      N(6, 'Declares start, the left edge of the block being built.', 'The block\'s start never changes once chosen, so it is stored once.', 'A let set to 0; it is overwritten at each new block.', 'Reading a[i][0] at the push would do as well.', 'Holding the edges of a growing range.'),
      N(7, 'Declares end, the right edge of the block being built.', 'end grows as later intervals are found to overlap.', 'A let set to 0; it is overwritten for each new block.', 'Keeping it inside an object {start, end} is equivalent.', 'Holding the edges of a growing range.'),
      N(8, 'Visits each interval in start order as a possible block opener.', 'Every interval either opens a block or already lies inside one.', 'i runs from 0 to the last index of a.', 'Skipping i ahead to j after a block would remove the covered check below.', 'The outer loop of a brute-force grouping.'),
      N(9, 'Takes this interval\'s start as the block\'s start.', 'In sorted order, no later interval starts earlier.', 'Reads a[i][0], the first number of the pair.', 'Taking the minimum of all starts would be needed only without sorting.', 'Opening a new range.'),
      N(10, 'Takes this interval\'s end as the block\'s first end.', 'The block reaches at least as far as its opener.', 'Reads a[i][1], the second number of the pair.', 'Starting from -1 and taking the max later works too.', 'Opening a new range.'),
      N(11, 'Checks whether this interval already lies inside the last block.', 'An interval absorbed by an earlier block must not open a second, duplicate block.', 'Its end is compared with the last block\'s end; its start is already inside because of sorting.', 'Tracking a "used" flag per interval would answer the same question.', 'Skipping work that an earlier pass already covered.'),
      N(12, 'Skips to the next interval.', 'This one was already merged into the last block.', 'continue jumps to the next pass of the outer loop.', 'Wrapping the rest of the body in an else would read the same.', 'Leaving a loop pass early.'),
      N(14, 'Scans the intervals after i, in order.', 'Any of them may start inside the growing block and stretch it.', 'j starts at i + 1 and runs towards the end of a.', 'Starting at 0 would re-test intervals before i for nothing.', 'The inner loop of a quadratic grouping.'),
      N(15, 'Checks whether interval j starts at or before the block\'s end.', 'Starting inside (or exactly at the end of) the block means it overlaps and joins.', 'Compares a[j][0] with end; touching ends count as overlap.', 'Using < would leave touching intervals such as 2–4 and 4–7 apart.', 'The overlap test for sorted intervals.'),
      N(16, 'Stretches the block\'s end if interval j reaches further.', 'A joined interval may end before or after the current end.', 'Math.max keeps the larger end.', 'Assigning a[j][1] directly would shrink the block when j is nested inside it.', 'Growing a merged range.'),
      N(18, 'Stops the scan at the first interval that starts after the block.', 'Sorted by start, every later interval starts even later, so none can join.', 'break leaves the inner loop.', 'Scanning to the end would still be correct but waste time.', 'Cutting a sorted scan short.'),
      N(21, 'Adds the finished block to the answer.', 'Nothing after it can join, so its edges are final.', 'Pushes a new pair [start, end].', 'Pushing a[i] and editing it would change the sorted copy.', 'Emitting a finished group.'),
      N(23, 'Returns the merged blocks.', 'Every interval was either an opener or inside a block.', 'out is already in start order because a was sorted.', 'Sorting out again is unnecessary.', 'The end of the grouping.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n). The inner scans together read each interval once and the covered check reads it once more, about 2n steps. The sorted copy and the answer take O(n).' },
  },
  optimal: {
    name: 'Sort by start, then one merging sweep',
    idea: 'Sort by start. Walk the intervals once: if the next one starts at or before the end of the last answer block, stretch that block\'s end; otherwise it opens a new block. Each interval is looked at exactly once after the sort.',
    watch: ['i', 'last', 'out'],
    listing: `function solve({ intervals }) {
  const a = intervals.slice().sort((x, y) => x[0] - y[0]);
  const out = [];
  let i = 0;
  let last = null;
  for (i = 0; i < a.length; i++) {
    last = out.length > 0 ? out[out.length - 1] : null;
    if (last !== null && a[i][0] <= last[1]) {
      last[1] = Math.max(last[1], a[i][1]);
    } else {
      out.push([a[i][0], a[i][1]]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the intervals sorted by start, a.', 'Sorted by start, an interval can only join the block just before it.', 'slice copies; x[0] - y[0] orders pairs by their start.', 'Sorting in place would change the caller\'s list.', 'The first step of almost every interval problem.'),
      N(3, 'Starts the answer list out empty.', 'Blocks are appended to it as the sweep finds them.', 'An empty array literal.', 'Overwriting a in place would save memory but read less clearly.', 'Collecting results during a sweep.'),
      N(4, 'Declares i, the interval being placed.', 'Declared before the loop so the panel can show it at every step.', 'A let set to 0; the for loop resets it.', 'A for...of loop would hide the index.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares last, the block the current interval may join.', 'Only the most recent block can still grow when intervals come in start order.', 'Starts as null: there is no block yet.', 'Reading out[out.length - 1] each time without a name works too.', 'Tracking the open group in a sweep.'),
      N(6, 'Visits every interval once, in start order.', 'Each interval either joins the open block or starts a new one.', 'i runs from 0 to the last index of a.', 'A while loop with a counter is the same.', 'The single pass of a sort-then-sweep.'),
      N(7, 'Looks up the last block in the answer, or null if there is none.', 'That block is the only one the current interval can overlap.', 'A conditional picks out[out.length - 1] when out is not empty.', 'Keeping a separate start/end pair and pushing at the end is another style.', 'Peeking at the newest result.'),
      N(8, 'Checks whether this interval starts inside (or right at the end of) the last block.', 'Sorted by start, starting at or before the block\'s end means they overlap or touch.', 'Compares a[i][0] with last[1]; the null check handles the first interval.', 'Using < would keep touching intervals like 2–4 and 4–7 apart.', 'The overlap test for sorted intervals.'),
      N(9, 'Stretches the last block\'s end if this interval reaches further.', 'A nested interval ends earlier and must not shrink the block.', 'Math.max keeps the larger of the two ends; last points into out, so out changes too.', 'Assigning a[i][1] directly is wrong for nested intervals.', 'Growing the open group.'),
      N(11, 'Starts a new block with this interval.', 'It starts after the last block ends, so no earlier block can hold it.', 'Pushes a fresh copy [start, end].', 'Pushing a[i] itself would let later edits change the sorted copy.', 'Opening a new group in a sweep.'),
      N(14, 'Returns the merged blocks.', 'Every interval has been placed in exactly one block.', 'out is in start order because the sweep followed the sorted order.', 'No final sort is needed.', 'The end of a sort-then-sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort costs O(n log n) and dominates; the sweep reads each interval once in O(n). The sorted copy and the answer take O(n) memory.' },
  },
  teaching: {
    statement: 'You are given a list of closed time ranges [start, end], in no particular order. Wherever ranges overlap or share an end point, replace them by the single range that covers them all. Return the resulting ranges, none of which overlap, listed by start.',
    inputFormat: 'intervals: up to 8 pairs "start end" of whole numbers from 0 to 30, with start ≤ end, separated by ; or new lines.',
    outputFormat: 'The merged ranges as [start, end] pairs, ordered by start, separated by spaces.',
    intuition: 'Once the ranges are sorted by start, a range can only join the block right before it: everything earlier ended even sooner or is already part of that block. So one left-to-right pass either stretches the open block or opens a new one.',
    bruteForce: 'Repeatedly find any two overlapping ranges and replace them with their union until no pair overlaps: up to n searches of n² pairs, O(n³).',
    optimal: 'Sort by start (O(n log n)), then sweep once, stretching the last block or starting a new one (O(n)).',
    edgeCases: ['A single range is returned unchanged.', 'Ranges that only touch (one ends where the next starts) are merged into one.', 'A range inside another must not shrink it: keep the larger end.', 'A range of length zero, like [3, 3], is still a range.'],
    mistakes: ['Forgetting to sort first, so overlapping ranges far apart in the list stay separate.', 'Setting the end to the new range\'s end instead of the larger of the two ends.', 'Using < instead of ≤, which leaves touching ranges unmerged.'],
    hints: ['If the ranges were sorted by start, which earlier range could the next one possibly join?', 'When a range overlaps the last block, what is the new end of that block?'],
    interview: 'Ask whether touching ranges count as overlapping and whether the input may be modified. Start from the sort insight, then give the one-pass sweep; mention that sorting dominates the cost at O(n log n).',
  },
  examples: [
    { name: 'Chain of overlaps, given out of order', raw: { intervals: '5 9; 1 4; 3 6; 12 14; 13 13' }, why: 'Sorting brings 1–4, 3–6, 5–9 together into 1–9; 13–13 sits inside 12–14.' },
    { name: 'Touching ends merge', raw: { intervals: '2 4; 4 7; 8 8' }, why: '2–4 and 4–7 share the point 4, so they join into 2–7; 8–8 stays apart.' },
    { name: 'Single range', raw: { intervals: '0 0' }, why: 'The smallest input: one zero-length range comes back unchanged.' },
    { name: 'Nested ranges', raw: { intervals: '1 10; 2 3; 4 5' }, why: 'The inner ranges must not shrink the outer one: the answer is 1–10.' },
    { name: 'Nothing overlaps', raw: { intervals: '7 8; 1 2; 4 5' }, why: 'Every range opens its own block; the answer is the input sorted by start.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const parts: string[] = [];
    for (let k = 0; k < n; k++) {
      const s = randInt(rand, 0, HI);
      const e = Math.min(HI, s + randInt(rand, 0, rand() < 0.5 ? 3 : 8));
      parts.push(`${String(s)} ${String(e)}`);
    }
    return { intervals: parts.join('; ') };
  },
});
