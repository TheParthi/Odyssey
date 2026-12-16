import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Binary search beyond a plain sorted list (Odyssey Sheet, Binary Search, positions 135–140):
 * searching a sorted list that has been rotated, finding where the rotation happened, the one
 * unpaired value in a sorted list of pairs, and counting copies of a value. Every brute approach
 * is a straight scan; every optimal one keeps a window and throws away half of it per step.
 */

const S = String;

export interface Nums {
  readonly nums: number[];
}
export interface NumsTarget {
  readonly nums: number[];
  readonly target: number;
}

// ───────────────────────────── shared input rules ─────────────────────────────

/**
 * A list that is a sorted list turned around a pivot: it may step down at most once, and when it
 * does, its last value may not be above its first (so the two pieces join into one sorted list).
 */
function rotatedList(raw: string | undefined, field: string, distinct: boolean): Parsed<number[]> {
  const r = intList(raw, field, { min: 1, max: 12, lo: -99, hi: 99 });
  if (!r.ok) return r;
  const a = r.input;
  if (distinct) {
    const dup = a.find((v, k) => a.indexOf(v) !== k);
    if (dup !== undefined) return err(field, `${S(dup)} appears more than once. This version needs distinct values; the duplicates version is a separate problem.`);
  }
  const drops: number[] = [];
  for (let k = 1; k < a.length; k++) if ((a[k] ?? 0) < (a[k - 1] ?? 0)) drops.push(k);
  if (drops.length > 1) {
    return err(field, `This is not a rotated sorted list: it steps down ${S(drops.length)} times (before index ${drops.join(' and ')}). A sorted list turned around a pivot steps down at most once, where its end wraps to its start.`);
  }
  const first = a[0] ?? 0;
  const last = a[a.length - 1] ?? 0;
  if (drops.length === 1 && last > first) {
    return err(field, `This is not a rotated sorted list: it steps down before index ${S(drops[0])}, but its last value ${S(last)} is above its first value ${S(first)}, so the two pieces cannot join back into one sorted list.`);
  }
  return r;
}

function sortedList(raw: string | undefined, field: string, lo: number, hi: number, max: number): Parsed<number[]> {
  const r = intList(raw, field, { min: 1, max, lo, hi });
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, k) => k > 0 && v < (r.input[k - 1] ?? v));
  if (bad > 0) return err(field, `The list must be sorted (non-decreasing); ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}. Binary search depends on that order.`);
  return r;
}

/** Builds a sorted list and turns it a random number of places to the right. */
function genRotated(rand: () => number, distinct: boolean): number[] {
  const n = randInt(rand, 1, 12);
  let vals: number[];
  if (distinct) {
    const set = new Set<number>();
    const span = rand() < 0.5 ? 20 : 90;
    while (set.size < n) set.add(randInt(rand, -span, span));
    vals = [...set];
  } else {
    const span = rand() < 0.6 ? 3 : 40;
    vals = Array.from({ length: n }, () => randInt(rand, -span, span));
  }
  vals.sort((x, y) => x - y);
  const turn = rand() < 0.15 ? 0 : randInt(rand, 0, n - 1);
  return [...vals.slice(n - turn), ...vals.slice(0, n - turn)];
}

/** The array with the search window lo..hi drawn as a range and its pointers labelled. */
function winPic(nums: ReadonlyArray<number>, lo: number, hi: number, mid: number | null, more: { highlight?: number[]; best?: [number, number] | null; hiExclusive?: boolean } = {}): Viz {
  const n = nums.length;
  const marks: Record<string, number> = {};
  if (lo >= 0 && lo < n) marks['lo'] = lo;
  if (hi >= 0 && hi < n) marks['hi'] = hi;
  if (mid !== null && mid >= 0 && mid < n) marks['mid'] = mid;
  const top = more.hiExclusive === true ? hi - 1 : hi;
  return arrayViz(nums, { marks, range: lo <= top && lo < n && top >= 0 ? [lo, top] : null, highlight: more.highlight ?? [], best: more.best ?? null });
}

const scanPic = (nums: ReadonlyArray<number>, i: number | null, hl: number[] = []): Viz =>
  arrayViz(nums, { marks: i !== null && i < nums.length ? { i } : {}, highlight: hl });

const midNote = (line: number): LineNote =>
  N(line, 'Picks the middle index of the current window.', 'Looking at the middle is what lets one comparison throw away half of the window.', 'lo + floor((hi − lo) / 2) rounds down and never leaves the window.', 'Written this way rather than (lo + hi) / 2 because in fixed-width languages the sum can overflow.', 'Every binary search and divide-and-conquer split.');

const loNote = (line: number): LineNote =>
  N(line, 'Sets the left edge of the search window to index 0.', 'The window lo..hi always holds the answer if there is one, and at first that is the whole list.', 'A plain let, because the loop moves it to the right.', 'Two indices are enough; copying halves of the array would cost memory and time.', 'Any bounded search over positions.');

// ───────────────────────────── 135. Search in rotated sorted array I ─────────────────────────────

const rotSearchFields = [
  { name: 'nums', label: 'Rotated sorted list', hint: 'A sorted list turned around a pivot, e.g. 4, 5, 6, 7, 0, 1, 2. Distinct whole numbers from -99 to 99. Up to 12.' },
  { name: 'target', label: 'Find', hint: 'The whole number to look for, from -99 to 99.' },
];

const rotSearchFieldsDup = [
  { name: 'nums', label: 'Rotated sorted list', hint: 'A sorted list turned around a pivot, repeats allowed, e.g. 2, 5, 6, 0, 0, 1, 2. Whole numbers from -99 to 99. Up to 12.' },
  { name: 'target', label: 'Find', hint: 'The whole number to look for, from -99 to 99.' },
];

function parseRotSearch(raw: Readonly<Record<string, string>>, distinct: boolean): Parsed<NumsTarget> {
  const nums = rotatedList(raw['nums'], 'nums', distinct);
  if (!nums.ok) return nums;
  const target = intValue(raw['target'], 'target', -99, 99);
  if (!target.ok) return target;
  return { ok: true, input: { nums: nums.input, target: target.input } };
}

function genRotSearch(rand: () => number, distinct: boolean): Record<string, string> {
  const nums = genRotated(rand, distinct);
  const target = rand() < 0.6 ? (nums[randInt(rand, 0, nums.length - 1)] ?? 0) : randInt(rand, -99, 99);
  return { nums: nums.join(', '), target: S(target) };
}

/** Lines of the "which half is sorted, and is the target inside it?" block, shared by I and II. */
interface HalfLines {
  readonly half: number;
  readonly inLeft: number;
  readonly keepLeft: number;
  readonly dropLeft: number;
  readonly inRight: number;
  readonly keepRight: number;
  readonly dropRight: number;
}

function halfStep(nums: ReadonlyArray<number>, target: number, lo: number, hi: number, mid: number, t: Tracer, L: HalfLines): [number, number] {
  const a = nums[lo] ?? 0;
  const m = nums[mid] ?? 0;
  const z = nums[hi] ?? 0;
  const vars = (l: number, h: number): Array<[string, unknown]> => [['lo', l], ['mid', mid], ['hi', h]];
  const leftSorted = a <= m;
  t.emit(
    'half',
    L.half,
    leftSorted
      ? `nums[lo] = ${S(a)} ≤ nums[mid] = ${S(m)}, so indices ${S(lo)}–${S(mid)} run in sorted order.`
      : `nums[lo] = ${S(a)} > nums[mid] = ${S(m)}: the drop is on the left, so indices ${S(mid)}–${S(hi)} run in sorted order.`,
    winPic(nums, lo, hi, mid, { highlight: [mid], best: leftSorted ? [lo, mid] : [mid, hi] }),
    vars(lo, hi),
  );
  if (leftSorted) {
    const inside = a <= target && target < m;
    t.emit('inside', L.inLeft, inside ? `${S(target)} lies from ${S(a)} up to below ${S(m)}, so if present it is in the sorted left part.` : `${S(target)} is not between ${S(a)} and ${S(m)}, so the sorted left part cannot hold it.`, winPic(nums, lo, hi, mid, { best: [lo, mid] }), vars(lo, hi));
    if (inside) {
      const h = mid - 1;
      t.emit('keep-left', L.keepLeft, `Keep the left part: hi moves to ${S(h)}.`, winPic(nums, lo, h, null), vars(lo, h));
      return [lo, h];
    }
    const l = mid + 1;
    t.emit('drop-left', L.dropLeft, `Throw the left part away: lo moves to ${S(l)}.`, winPic(nums, l, hi, null), vars(l, hi));
    return [l, hi];
  }
  const inside = m < target && target <= z;
  t.emit('inside', L.inRight, inside ? `${S(target)} lies above ${S(m)} and up to ${S(z)}, so if present it is in the sorted right part.` : `${S(target)} is not between ${S(m)} and ${S(z)}, so the sorted right part cannot hold it.`, winPic(nums, lo, hi, mid, { best: [mid, hi] }), vars(lo, hi));
  if (inside) {
    const l = mid + 1;
    t.emit('keep-right', L.keepRight, `Keep the right part: lo moves to ${S(l)}.`, winPic(nums, l, hi, null), vars(l, hi));
    return [l, hi];
  }
  const h = mid - 1;
  t.emit('drop-right', L.dropRight, `Throw the right part away: hi moves to ${S(h)}.`, winPic(nums, lo, h, null), vars(lo, h));
  return [lo, h];
}

/** Notes for the shared half block, at the given lines. */
function halfNotes(L: HalfLines): LineNote[] {
  return [
    N(L.half, 'Asks whether the left part, lo to mid, is in sorted order.', 'In a rotated list at least one of the two parts around mid is sorted, and only a sorted part can be range-checked.', 'If nums[lo] ≤ nums[mid] there is no drop between them, so lo..mid climbs steadily.', 'Searching for the pivot first and then doing a normal binary search also works, but takes two passes.', 'Binary search over data that is sorted only piece by piece.'),
    N(L.inLeft, 'Checks whether the target falls inside the sorted left part.', 'A sorted run holds a value only if the value lies between the run’s two ends.', 'nums[lo] ≤ target < nums[mid]; mid itself was already ruled out above.', 'Checking the unsorted side instead would be guesswork: its ends say nothing.', 'Range checks on a known-sorted run, as in a sorted index page.'),
    N(L.keepLeft, 'Keeps only the left part by moving hi to mid − 1.', 'The target, if present, is in lo..mid − 1, so everything from mid on is discarded.', 'hi = mid − 1 shrinks the window by at least one, which guarantees progress.', 'hi = mid would keep a value already known to be wrong and can loop forever.', 'Discarding the right half of a search window.'),
    N(L.dropLeft, 'Discards the left part by moving lo to mid + 1.', 'The sorted left part cannot hold the target, so it must be on the right if anywhere.', 'lo = mid + 1 skips mid too, since mid was already compared.', 'lo = mid would re-check mid and can stall on a two-element window.', 'Discarding the left half of a search window.'),
    N(L.inRight, 'Checks whether the target falls inside the sorted right part.', 'The left part was not sorted, so the right part mid..hi is, and its ends bound its values.', 'nums[mid] < target ≤ nums[hi]; mid itself was already ruled out.', 'The same range test as for the left part, mirrored to the other side.', 'Range checks on a known-sorted run.'),
    N(L.keepRight, 'Keeps only the right part by moving lo to mid + 1.', 'The target, if present, is in mid + 1..hi, so the left side is discarded.', 'lo = mid + 1 shrinks the window by at least one.', 'Mirrors the left-part update; keeping mid would waste a step.', 'Discarding the left half of a search window.'),
    N(L.dropRight, 'Discards the right part by moving hi to mid − 1.', 'The sorted right part cannot hold the target, so it must be on the left if anywhere.', 'hi = mid − 1 removes mid and everything after it.', 'Mirrors the left-part update; hi = mid could loop forever.', 'Discarding the right half of a search window.'),
  ];
}

const rotIBrute: Approach<NumsTarget, number> = {
  key: 'brute',
  name: 'Check every index from the left',
  idea: 'Look at each position in turn until the target turns up. It is always correct, but it ignores the order the list still has, so it may look at every one of the n values.',
  listing: `function solve({ nums, target }) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      return i;
    }
  }
  return -1;
}`,
  syntaxLines: [5, 6, 8],
  notes: [
    N(1, 'Declares solve, which returns the index of target in nums, or −1.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured so both values are used by name.', 'A plain function keeps the scan visible; nothing more is needed.', 'Any lookup in a small or unordered list.'),
    N(2, 'Walks every index from 0 to the end.', 'Without using the order, any position could hold the target.', 'i counts up while it is still inside the list.', 'Scanning from the right works equally well; the order does not matter here.', 'Linear search, the fallback when nothing is known about the data.'),
    N(3, 'Compares the value at i with the target.', 'A match is the only thing that ends the search early.', 'Strict equality on two numbers.', 'Loose equality (==) would also work for numbers but invites coercion bugs.', 'Exact-match lookups.'),
    N(4, 'Returns the index where the target was found.', 'Values are distinct, so the first match is the only one.', 'return ends the function at once.', 'Recording the index and breaking out would do the same in more lines.', 'Early exit from a search loop.'),
    N(7, 'Returns −1 because no index matched.', 'The loop finished without a match, so the target is absent.', 'A value no real index can have signals "not found".', 'Returning null or throwing also signal absence; −1 is the stated convention.', 'Searches that may fail.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over up to n values with a single index; no extra storage.' },
  run({ nums, target }, t) {
    for (let i = 0; ; i++) {
      t.emit('loop', 2, i < nums.length ? `Look at index ${S(i)}.` : 'Every index has been checked.', scanPic(nums, i < nums.length ? i : null), [['i', i]]);
      if (i >= nums.length) break;
      const hit = nums[i] === target;
      t.emit('compare', 3, hit ? `nums[${S(i)}] = ${S(nums[i])} is the target.` : `nums[${S(i)}] = ${S(nums[i])} is not the target ${S(target)}.`, scanPic(nums, i, [i]), [['i', i]]);
      if (hit) {
        t.emit('found', 4, `Return index ${S(i)}.`, scanPic(nums, i, [i]), [['answer', i]]);
        return i;
      }
    }
    t.emit('absent', 7, `${S(target)} is not in the list, so the answer is -1.`, scanPic(nums, null), [['answer', -1]]);
    return -1;
  },
};

const ROT_I_LINES: HalfLines = { half: 9, inLeft: 10, keepLeft: 11, dropLeft: 13, inRight: 16, keepRight: 17, dropRight: 19 };

export const searchRotatedI: AlgorithmDef<NumsTarget, number> = {
  id: 'search-rotated-i',
  title: 'Search in a rotated sorted array (distinct values)',
  source: credit(46, 'Search in rotated sorted array-I', 135, 'search-in-rotated-sorted-array-i'),
  family: 'search-sort',
  catalogueIds: ['t0046'],
  fields: rotSearchFields,
  limits: '1–12 distinct numbers from -99 to 99 forming a sorted list turned around a pivot; target from -99 to 99. (The original allows up to 10⁴ numbers; twelve keeps every halving visible.)',
  parse: (raw) => parseRotSearch(raw, true),
  optimalName: 'Binary search on the sorted half',
  approaches: [rotIBrute],
  listing: `function solve({ nums, target }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) {
      return mid;
    }
    if (nums[lo] <= nums[mid]) {
      if (nums[lo] <= target && target < nums[mid]) {
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[hi]) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }
  return -1;
}`,
  syntaxLines: [8, 12, 14, 15, 18, 20, 21, 22, 24],
  notes: [
    N(1, 'Declares solve, which returns the index of target in the rotated list, or −1.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured; the list is only read, never changed.', 'A plain function; the two indices below are all the state it needs.', 'Lookups in circular buffers and rotated logs.'),
    loNote(2),
    N(3, 'Sets the right edge of the window to the last index.', 'The window is inclusive: hi is itself a candidate.', 'nums.length − 1 is the last valid index.', 'A half-open window [lo, hi) also works but changes the loop test and updates.', 'Every inclusive binary search.'),
    N(4, 'Keeps searching while the window holds at least one index.', 'When lo passes hi no candidate is left, so the target is absent.', 'lo <= hi: equal still means one index to check.', 'lo < hi would skip the last remaining candidate in this inclusive style.', 'Loops that shrink a window until it is empty.'),
    midNote(5),
    N(6, 'Checks whether the middle value is the target.', 'A direct hit ends the search immediately.', 'Strict equality between two numbers.', 'Checking this first keeps the half logic below free of the equal case.', 'Exact-match binary searches.'),
    N(7, 'Returns the middle index as the answer.', 'Values are distinct, so this is the target’s only position.', 'return ends the function at once.', 'With distinct values there is no need to look for an earlier copy.', 'Lookup by a unique key.'),
    ...halfNotes(ROT_I_LINES),
    N(23, 'Returns −1 because the window emptied without a match.', 'Every index that could hold the target has been ruled out.', 'A value no real index can have signals "not found".', 'Returning lo instead would answer a different question (an insertion point).', 'Searches that may fail.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop pass discards at least half of the window, so at most about log₂ n + 1 passes run; only three indices are kept.' },
  run({ nums, target }, t) {
    let lo = 0;
    t.emit('lo', 2, 'The window starts at index 0.', winPic(nums, lo, nums.length - 1, null), [['lo', lo]]);
    let hi = nums.length - 1;
    t.emit('hi', 3, `The window ends at the last index, ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const open = lo <= hi;
      t.emit('window', 4, open ? `Indices ${S(lo)}–${S(hi)} are still candidates.` : `lo (${S(lo)}) has passed hi (${S(hi)}): no candidates remain.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      if (!open) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid', 5, `The middle is index ${S(mid)}, holding ${S(v)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      const hit = v === target;
      t.emit('check', 6, hit ? `${S(v)} is the target.` : `${S(v)} is not the target ${S(target)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (hit) {
        t.emit('found', 7, `Found ${S(target)} at index ${S(mid)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['answer', mid]]);
        return mid;
      }
      [lo, hi] = halfStep(nums, target, lo, hi, mid, t, ROT_I_LINES);
    }
    t.emit('absent', 23, `${S(target)} is not in the list, so the answer is -1.`, winPic(nums, lo, hi, null), [['answer', -1]]);
    return -1;
  },
  oracle: ({ nums, target }) => nums.indexOf(target),
  format: (o) => (o === -1 ? '-1 (not present)' : S(o)),
  teaching: {
    statement: 'A list of distinct whole numbers was sorted in ascending order and then turned around an unknown pivot, so it may start part-way through the sorted order and wrap around. Report the index (counting from 0) at which a given target sits, or −1 if it is not in the list.',
    inputFormat: 'A rotated sorted list of 1 to 12 distinct whole numbers from -99 to 99, and one whole number target.',
    outputFormat: 'The 0-based index of the target, or −1 when it is absent.',
    intuition: 'Split the window at the middle. The rotation’s single drop can sit in only one of the two parts, so the other part is fully sorted, and a sorted part’s two ends tell you at once whether the target could be inside it.',
    bruteForce: 'Scan every index until the target appears: O(n) time, O(1) memory, and it never uses the order.',
    optimal: 'Binary search: at each middle, find the sorted part, keep it if its range covers the target and discard it otherwise. O(log n) time, O(1) memory.',
    edgeCases: ['A single number: either it is the target or the answer is −1.', 'No rotation at all: the left part is always the sorted one and it becomes a plain binary search.', 'Negative numbers work the same way; only the order matters.', 'A target smaller than every value, or larger than every value, empties the window and returns −1.'],
    mistakes: ['Comparing the target with nums[mid] alone, as in plain binary search; after a rotation that sends the search the wrong way.', 'Using < instead of ≤ in nums[lo] <= nums[mid], which misjudges a window where lo and mid are the same index.', 'Making the range test inclusive at mid, which is harmless but hides that mid was already ruled out.'],
    hints: ['Cut the list at its middle. Can both halves contain the drop where the rotation happened?', 'For a sorted run, how do its first and last values tell you whether the target could be inside?', 'Once you know which half is sorted, what do you do if the target is not in its range?'],
    interview: 'Say the invariant aloud: if the target is present, it is inside lo..hi. Then argue that one half around mid is always sorted, and show each update keeps the invariant. Mention that duplicates break the "which half is sorted" test, which is the follow-up problem.',
  },
  examples: [
    { name: 'Target past the pivot', raw: { nums: '6, 8, 9, 12, 1, 3, 4', target: '1' }, why: 'The left part is sorted twice in a row: first it is thrown away, then kept.' },
    { name: 'Target in the unsorted side', raw: { nums: '5, 6, 0, 1, 2, 3, 4', target: '6' }, why: 'The right part is sorted but does not cover 6, so the search goes left.' },
    { name: 'Target in the sorted right', raw: { nums: '5, 6, 0, 1, 2, 3, 4', target: '3' }, why: 'The right part is sorted and covers 3, so it is kept.' },
    { name: 'Absent', raw: { nums: '6, 8, 9, 12, 1, 3, 4', target: '5' }, why: 'The window empties without a match: the answer is −1.' },
    { name: 'Single value', raw: { nums: '-8', target: '5' }, why: 'The smallest case, with a negative value and a missing target.' },
  ],
  generate: (rand) => genRotSearch(rand, true),
};

// ───────────────────────────── 136. Search in rotated sorted array II ─────────────────────────────

const rotIIBrute: Approach<NumsTarget, boolean> = {
  key: 'brute',
  name: 'Check every value',
  idea: 'Look at each value in turn and stop at the first match. Duplicates do not matter to it, but it ignores the order completely and can look at all n values.',
  listing: `function solve({ nums, target }) {
  for (const x of nums) {
    if (x === target) {
      return true;
    }
  }
  return false;
}`,
  syntaxLines: [5, 6, 8],
  notes: [
    N(1, 'Declares solve, which answers whether target occurs in nums.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured so both values are used by name.', 'A plain function; a yes/no answer needs no extra state.', 'Membership checks in small or unordered lists.'),
    N(2, 'Takes each value of the list in turn.', 'Without using the order, any value might be the target.', 'for...of hands over the values themselves; no index is needed for a yes/no answer.', 'nums.includes(target) does the same scan in one call but hides it.', 'Linear membership tests.'),
    N(3, 'Compares the current value with the target.', 'One match is enough to answer yes.', 'Strict equality on two numbers.', 'Loose equality (==) would also work for numbers but invites coercion bugs.', 'Exact-match lookups.'),
    N(4, 'Answers true as soon as a match is seen.', 'Further copies would not change the answer.', 'return ends the loop and the function together.', 'Counting all matches would do needless work for a yes/no question.', 'Early exit from a search.'),
    N(7, 'Answers false after the loop.', 'Every value was compared and none matched.', 'Reached only when the loop ran to the end.', 'A flag variable set inside the loop would work but adds a line.', 'Searches that may fail.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over up to n values, holding only the current value.' },
  run({ nums, target }, t) {
    for (let i = 0; ; i++) {
      t.emit('loop', 2, i < nums.length ? `Take x = ${S(nums[i])} (index ${S(i)}).` : 'There are no values left to take.', scanPic(nums, i < nums.length ? i : null), i < nums.length ? [['x', nums[i]]] : []);
      if (i >= nums.length) break;
      const hit = nums[i] === target;
      t.emit('compare', 3, hit ? `${S(nums[i])} is the target.` : `${S(nums[i])} is not the target ${S(target)}.`, scanPic(nums, i, [i]), [['x', nums[i]]]);
      if (hit) {
        t.emit('found', 4, `${S(target)} is in the list: answer true.`, scanPic(nums, i, [i]), [['answer', true]]);
        return true;
      }
    }
    t.emit('absent', 7, `${S(target)} never appeared: answer false.`, scanPic(nums, null), [['answer', false]]);
    return false;
  },
};

const ROT_II_LINES: HalfLines = { half: 14, inLeft: 15, keepLeft: 16, dropLeft: 18, inRight: 21, keepRight: 22, dropRight: 24 };

export const searchRotatedII: AlgorithmDef<NumsTarget, boolean> = {
  id: 'search-rotated-ii',
  title: 'Search in a rotated sorted array (duplicates allowed)',
  source: credit(112, 'Search in rotated sorted array-II', 136, 'search-in-rotated-sorted-array-2'),
  family: 'search-sort',
  catalogueIds: ['t0112'],
  fields: rotSearchFieldsDup,
  limits: '1–12 numbers from -99 to 99, repeats allowed, forming a sorted list turned around a pivot; target from -99 to 99. (The original allows up to 10⁴ numbers; twelve keeps every step visible.)',
  parse: (raw) => parseRotSearch(raw, false),
  optimalName: 'Binary search, trimming equal ends',
  approaches: [rotIIBrute],
  listing: `function solve({ nums, target }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) {
      return true;
    }
    if (nums[lo] === nums[mid] && nums[mid] === nums[hi]) {
      lo++;
      hi--;
      continue;
    }
    if (nums[lo] <= nums[mid]) {
      if (nums[lo] <= target && target < nums[mid]) {
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[hi]) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }
  return false;
}`,
  syntaxLines: [8, 13, 17, 19, 20, 23, 25, 26, 27, 29],
  notes: [
    N(1, 'Declares solve, which answers whether target occurs in the rotated list.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured; the list is only read.', 'A plain function; two indices are all the state it needs.', 'Membership checks in rotated logs or circular buffers.'),
    loNote(2),
    N(3, 'Sets the right edge of the window to the last index.', 'The window is inclusive, so hi is itself a candidate.', 'nums.length − 1 is the last valid index.', 'A half-open window [lo, hi) also works but changes every update below.', 'Every inclusive binary search.'),
    N(4, 'Keeps searching while the window holds at least one index.', 'An empty window means every place the target could be has been ruled out.', 'lo <= hi: equal still leaves one index to check.', 'lo < hi would skip the last candidate in this inclusive style.', 'Loops that shrink a window until it is empty.'),
    midNote(5),
    N(6, 'Checks whether the middle value is the target.', 'A direct hit answers the question at once.', 'Strict equality between two numbers.', 'Checking this first keeps the later tests free of the equal case.', 'Exact-match binary searches.'),
    N(7, 'Answers true because the target was found.', 'Only presence is asked for, so the position does not matter.', 'return ends the function at once.', 'Finding the first copy would need more work that this question does not ask for.', 'Membership tests.'),
    N(9, 'Detects the one case the half test cannot decide: both ends equal to the middle.', 'With repeats, nums[lo] = nums[mid] = nums[hi] fits a drop on either side, so neither half is known to be sorted.', 'Two equality comparisons joined with &&.', 'Falling back to a full scan here would also be correct but gives up on the rest of the window.', 'Binary search over data with long runs of equal keys.'),
    N(10, 'Drops the left end by moving lo one step right.', 'nums[lo] equals nums[mid], which is not the target, so index lo cannot be the answer.', 'lo++ shrinks the window by one.', 'Halving is impossible here; trimming one end is the safe slow step.', 'Shrinking a window when no half can be ruled out.'),
    N(11, 'Drops the right end by moving hi one step left.', 'nums[hi] equals nums[mid], which is not the target, so index hi cannot be the answer either.', 'hi-- shrinks the window by one more.', 'Trimming only one end also works but takes longer on equal runs.', 'Shrinking a window from both ends.'),
    N(12, 'Starts the next loop pass with the trimmed window.', 'After trimming, the middle must be recomputed before anything else is tested.', 'continue jumps straight back to the while test on line 4.', 'An else around the rest of the body would do the same with deeper nesting.', 'Restarting a loop pass after an adjustment.'),
    ...halfNotes(ROT_II_LINES),
    N(28, 'Answers false because the window emptied without a match.', 'Every index that could hold the target has been ruled out.', 'Reached only when the while loop ends.', 'A flag variable would work but adds nothing here.', 'Searches that may fail.'),
  ],
  complexity: { time: 'O(log n) usually, O(n) worst case', space: 'O(1)', reason: 'Each pass normally halves the window; when both ends equal the middle it can only trim two indices, so a list of mostly equal values degrades to a linear scan.' },
  run({ nums, target }, t) {
    let lo = 0;
    t.emit('lo', 2, 'The window starts at index 0.', winPic(nums, lo, nums.length - 1, null), [['lo', lo]]);
    let hi = nums.length - 1;
    t.emit('hi', 3, `The window ends at the last index, ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const open = lo <= hi;
      t.emit('window', 4, open ? `Indices ${S(lo)}–${S(hi)} are still candidates.` : `lo (${S(lo)}) has passed hi (${S(hi)}): no candidates remain.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      if (!open) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid', 5, `The middle is index ${S(mid)}, holding ${S(v)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      const hit = v === target;
      t.emit('check', 6, hit ? `${S(v)} is the target.` : `${S(v)} is not the target ${S(target)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (hit) {
        t.emit('found', 7, `Found ${S(target)} at index ${S(mid)}: answer true.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['answer', true]]);
        return true;
      }
      const a = nums[lo] ?? 0;
      const z = nums[hi] ?? 0;
      const flat = a === v && v === z;
      t.emit('flat', 9, flat ? `nums[lo], nums[mid] and nums[hi] are all ${S(v)}: neither half can be shown sorted.` : `nums[lo] = ${S(a)}, nums[mid] = ${S(v)}, nums[hi] = ${S(z)} are not all equal, so one half can be identified as sorted.`, winPic(nums, lo, hi, mid, { highlight: [lo, mid, hi] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (flat) {
        lo++;
        t.emit('trim-lo', 10, `Index ${S(lo - 1)} holds ${S(v)}, not the target: lo moves to ${S(lo)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
        hi--;
        t.emit('trim-hi', 11, `Index ${S(hi + 1)} holds ${S(v)} too: hi moves to ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
        t.emit('continue', 12, 'Go back to the loop test with the trimmed window.', winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
        continue;
      }
      [lo, hi] = halfStep(nums, target, lo, hi, mid, t, ROT_II_LINES);
    }
    t.emit('absent', 28, `${S(target)} is not in the list: answer false.`, winPic(nums, lo, hi, null), [['answer', false]]);
    return false;
  },
  oracle: ({ nums, target }) => nums.some((x) => x === target),
  format: (o) => S(o),
  teaching: {
    statement: 'A list of whole numbers, where values may repeat, was sorted in ascending order and then turned around an unknown pivot. Answer true if a given target occurs anywhere in it, and false otherwise.',
    inputFormat: 'A rotated sorted list of 1 to 12 whole numbers from -99 to 99 (repeats allowed), and one whole number target.',
    outputFormat: 'true if the target is present, false if it is not.',
    intuition: 'The distinct-values search works because one half around the middle is always provably sorted. Repeats add one blind spot: when the left end, the middle and the right end are all equal, nothing proves which half is sorted. In that case none of those three can be the target, so shave the two ends off and look again.',
    bruteForce: 'Scan every value and stop at the first match: O(n) time, O(1) memory.',
    optimal: 'Binary search on the sorted half, plus one extra rule: when nums[lo], nums[mid] and nums[hi] are equal, trim lo and hi by one. O(log n) on most inputs, O(n) in the worst case, O(1) memory.',
    edgeCases: ['Every value the same: each pass can only trim the two ends, which is the linear worst case.', 'A single value: either it is the target or the answer is false.', 'Negative numbers behave like any others; only the order matters.', 'No rotation: the left half is always the sorted one.'],
    mistakes: ['Reusing the distinct-values code unchanged: on a list like 3, 1, 2, 3, 3, 3, 3 its half test picks the wrong side.', 'Trimming the ends without first checking that nums[mid] is not the target, which can throw the answer away.', 'Claiming O(log n) in the worst case; with many repeats it is O(n).'],
    hints: ['Try the distinct-values algorithm on 3, 1, 2, 3, 3, 3, 3 looking for 2. Where does it go wrong?', 'If nums[lo], nums[mid] and nums[hi] are equal and nums[mid] is not the target, can index lo or hi be the answer?', 'What does an all-equal list do to the running time?'],
    interview: 'Present it as the distinct version plus one case, explain exactly why equal ends make the half test undecidable, and state the honest worst case of O(n). Interviewers often ask for that worst-case input: a list of one repeated value with the target missing.',
  },
  examples: [
    { name: 'Equal ends', raw: { nums: '3, 1, 2, 3, 3, 3, 3', target: '2' }, why: 'Both ends equal the middle, so the window is trimmed before the halving can start.' },
    { name: 'Sorted right part', raw: { nums: '6, 6, 0, 1, 2, 3, 4', target: '3' }, why: 'The drop is on the left; the right part is sorted and covers 3.' },
    { name: 'Wrong side', raw: { nums: '6, 6, 0, 1, 2, 3, 4', target: '6' }, why: 'The sorted right part does not cover 6, so it is thrown away.' },
    { name: 'Absent', raw: { nums: '4, 7, 8, 1, 1, 2, 4', target: '6' }, why: 'Ends with a trim and an empty window: the answer is false.' },
    { name: 'Single value', raw: { nums: '-4', target: '-4' }, why: 'The smallest case, with a negative value that is found at once.' },
  ],
  generate: (rand) => genRotSearch(rand, false),
};

// ───────────────────────────── 137. Minimum in a rotated sorted array ─────────────────────────────

const rotOnlyFields = [{ name: 'nums', label: 'Rotated sorted list', hint: 'A sorted list turned around a pivot, e.g. 4, 5, 6, 7, 0, 1, 2. Distinct whole numbers from -99 to 99. Up to 12.' }];
const rotOnlyLimits = '1–12 distinct numbers from -99 to 99 forming a sorted list turned around a pivot. (The original allows up to 10⁴ numbers; twelve keeps every halving visible.)';
function parseRotOnly(raw: Readonly<Record<string, string>>): Parsed<Nums> {
  const nums = rotatedList(raw['nums'], 'nums', true);
  return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
}
const genRotOnly = (rand: () => number): Record<string, string> => ({ nums: genRotated(rand, true).join(', ') });

const minBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Scan for the smallest value',
  idea: 'Keep the smallest value seen so far while walking the whole list. It works on any list at all, which is exactly why it is slow here: it never uses the fact that the list is sorted apart from one drop.',
  listing: `function solve({ nums }) {
  let min = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < min) {
      min = nums[i];
    }
  }
  return min;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which returns the smallest value in the list.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is used by name.', 'A plain function; a running minimum needs one variable.', 'Finding the minimum of any unordered data.'),
    N(2, 'Starts the running minimum at the first value.', 'Something real must be compared against; the list has at least one value.', 'nums[0] is read once before the loop.', 'Starting at Infinity also works but needs one extra comparison.', 'Running minimum or maximum.'),
    N(3, 'Walks the rest of the list from index 1.', 'Any later value might be smaller.', 'i counts up while it is still inside the list.', 'Math.min(...nums) does the same scan in one call but hides it.', 'Linear scans over a list.'),
    N(4, 'Checks whether the value at i beats the minimum so far.', 'Only a smaller value changes the answer.', 'A strict comparison of two numbers.', '≤ would also work here since the values are distinct.', 'Running minimum.'),
    N(5, 'Records the new smallest value.', 'It is smaller than everything seen before it.', 'A plain assignment.', 'Keeping its index instead also works when the position is wanted.', 'Running minimum.'),
    N(8, 'Returns the smallest value found.', 'Every value has been compared, so min is the true minimum.', 'A plain return of the running value.', 'Nothing else is left to compute.', 'The end of a scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over all n values with one running variable.' },
  run({ nums }, t) {
    let min = nums[0] ?? 0;
    t.emit('init', 2, `Start with min = ${S(min)}, the first value.`, scanPic(nums, 0, [0]), [['min', min]]);
    for (let i = 1; ; i++) {
      t.emit('loop', 3, i < nums.length ? `Look at index ${S(i)}.` : 'Every value has been compared.', scanPic(nums, i < nums.length ? i : null), [['i', i], ['min', min]]);
      if (i >= nums.length) break;
      const v = nums[i] ?? 0;
      const smaller = v < min;
      t.emit('compare', 4, smaller ? `${S(v)} < ${S(min)}: a new smallest value.` : `${S(v)} is not below ${S(min)}.`, scanPic(nums, i, [i]), [['i', i], ['min', min]]);
      if (smaller) {
        min = v;
        t.emit('set', 5, `min becomes ${S(min)}.`, scanPic(nums, i, [i]), [['min', min]]);
      }
    }
    t.emit('return', 8, `The smallest value is ${S(min)}.`, scanPic(nums, null, [nums.indexOf(min)]), [['answer', min]]);
    return min;
  },
};

export const minRotated: AlgorithmDef<Nums, number> = {
  id: 'min-rotated',
  title: 'Find the minimum in a rotated sorted array',
  source: credit(62, 'Find minimum in Rotated Sorted Array', 137, 'find-minimum-in-rotated-sorted-array'),
  family: 'search-sort',
  catalogueIds: ['t0062'],
  fields: rotOnlyFields,
  limits: rotOnlyLimits,
  parse: parseRotOnly,
  optimalName: 'Binary search against the right end',
  approaches: [minBrute],
  listing: `function solve({ nums }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] > nums[hi]) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return nums[lo];
}`,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    N(1, 'Declares solve, which returns the smallest value of the rotated list.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the list is only read.', 'A plain function; the two window edges are all the state it needs.', 'Finding the start of a circular buffer.'),
    loNote(2),
    N(3, 'Sets the right edge of the window to the last index.', 'The minimum is somewhere in lo..hi, and at first that is the whole list.', 'nums.length − 1 is the last valid index.', 'Here hi is always a live candidate, which is why line 9 keeps mid rather than mid − 1.', 'Searches that close in on one position.'),
    N(4, 'Narrows the window until one index is left.', 'When lo equals hi the window holds exactly the minimum.', 'lo < hi stops with a single candidate rather than an empty window.', 'lo <= hi would loop forever here because hi = mid can leave the window unchanged.', 'Binary searches that find a position rather than test for a value.'),
    midNote(5),
    N(6, 'Compares the middle value with the value at the right edge.', 'If mid is above the right end, the drop (and so the minimum) lies after mid; otherwise mid..hi is sorted and the minimum is at mid or before.', 'One comparison between nums[mid] and nums[hi].', 'Comparing with nums[lo] instead is trickier, because an unrotated window breaks that test.', 'Finding a turning point in data that rises, drops once, and rises again.'),
    N(7, 'Moves lo past mid.', 'nums[mid] is larger than a later value, so neither mid nor anything before it is the minimum.', 'lo = mid + 1 shrinks the window by at least one.', 'lo = mid would keep a value already known not to be the minimum.', 'Discarding the left half of a window.'),
    N(9, 'Moves hi to mid, keeping mid in the window.', 'mid..hi is sorted, so its smallest value is nums[mid], which might be the overall minimum.', 'hi = mid, not mid − 1, so the possible answer is not thrown away.', 'hi = mid − 1 would lose the minimum whenever it sits exactly at mid.', 'Lower-bound style searches that keep the candidate.'),
    N(12, 'Returns the value at the single index left.', 'The window has closed on the minimum.', 'lo and hi are equal here, so either index works.', 'Returning lo (the index) answers the related rotation-count question instead.', 'The end of a position-finding binary search.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop pass at least halves the window lo..hi, so about log₂ n passes run; only three indices are kept.' },
  run({ nums }, t) {
    let lo = 0;
    t.emit('lo', 2, 'The window starts at index 0.', winPic(nums, lo, nums.length - 1, null), [['lo', lo]]);
    let hi = nums.length - 1;
    t.emit('hi', 3, `The window ends at the last index, ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const open = lo < hi;
      t.emit('window', 4, open ? `Indices ${S(lo)}–${S(hi)} may hold the minimum.` : `Only index ${S(lo)} is left in the window.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      if (!open) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 5, `The middle is index ${S(mid)}, holding ${S(nums[mid])}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      const v = nums[mid] ?? 0;
      const z = nums[hi] ?? 0;
      const above = v > z;
      t.emit('compare', 6, above ? `${S(v)} > ${S(z)}: the drop comes after index ${S(mid)}.` : `${S(v)} ≤ ${S(z)}: indices ${S(mid)}–${S(hi)} are sorted, so the minimum is at ${S(mid)} or before.`, winPic(nums, lo, hi, mid, { highlight: [mid, hi] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (above) {
        lo = mid + 1;
        t.emit('right', 7, `Discard up to index ${S(mid)}: lo moves to ${S(lo)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      } else {
        hi = mid;
        t.emit('left', 9, `Keep index ${S(mid)} but drop what follows: hi moves to ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      }
    }
    const ans = nums[lo] ?? 0;
    t.emit('return', 12, `The minimum is ${S(ans)}, at index ${S(lo)}.`, winPic(nums, lo, hi, null, { highlight: [lo] }), [['answer', ans]]);
    return ans;
  },
  oracle: ({ nums }) => nums.reduce((m, x) => (x < m ? x : m)),
  format: (o) => S(o),
  teaching: {
    statement: 'A list of distinct whole numbers was sorted in ascending order and then turned around an unknown pivot. Report the smallest value in it.',
    inputFormat: 'A rotated sorted list of 1 to 12 distinct whole numbers from -99 to 99.',
    outputFormat: 'The smallest value in the list.',
    intuition: 'A rotated sorted list climbs, drops once, and climbs again; the value right after the drop is the minimum. Comparing the middle with the right end tells you which side of the middle the drop is on.',
    bruteForce: 'Keep a running minimum over the whole list: O(n) time, O(1) memory.',
    optimal: 'Binary search: if nums[mid] > nums[hi] the minimum is after mid, otherwise it is at mid or before. Stop when one index is left. O(log n) time, O(1) memory.',
    edgeCases: ['No rotation: the first value is the minimum, and every comparison moves hi left.', 'A single value is its own minimum.', 'Negative numbers behave like any others.', 'The minimum at the very end, as in 2, 3, 4, 5, 1.'],
    mistakes: ['Writing hi = mid − 1 after the ≤ case, which can skip the minimum when it sits at mid.', 'Using while (lo <= hi) with hi = mid, which never ends once lo equals hi.', 'Comparing with nums[lo] and forgetting that an unrotated window has no drop at all.'],
    hints: ['Sketch the list as a line that rises, falls once, and rises again. Where is the minimum on that sketch?', 'If nums[mid] is bigger than nums[hi], what must lie between them?', 'If nums[mid] is not bigger than nums[hi], could the minimum be at mid itself?'],
    interview: 'State that the minimum is the only index whose value is not above the last value’s side of the drop, then justify both updates. Interviewers often follow up with duplicates (the comparison can tie) or with returning the index, which is the rotation count.',
  },
  examples: [
    { name: 'Rotated', raw: { nums: '6, 8, 9, 12, 1, 3, 4' }, why: 'The window moves right past the drop, then closes from the right.' },
    { name: 'Not rotated', raw: { nums: '1, 2, 3, 4' }, why: 'Every middle is below the right end, so only hi moves.' },
    { name: 'Negatives', raw: { nums: '-3, -8, -5' }, why: 'Negative values; the minimum sits in the middle.' },
    { name: 'Single value', raw: { nums: '9' }, why: 'The smallest case: the loop never runs.' },
  ],
  generate: genRotOnly,
};

// ───────────────────────────── 138. How many times the array is rotated ─────────────────────────────

const countBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Scan for the index of the smallest value',
  idea: 'Turning a sorted list right k times puts its smallest value at index k, so walk the list and remember where the smallest value is. Correct, but it reads all n values.',
  listing: `function solve({ nums }) {
  let at = 0;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < nums[at]) {
      at = i;
    }
  }
  return at;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which returns how many places the sorted list was turned.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is used by name.', 'A plain function; one index is all the state the scan needs.', 'Finding the offset of a circular buffer.'),
    N(2, 'Guesses that the smallest value is at index 0.', 'Something real must be compared against, and index 0 always exists.', 'at holds an index, not a value, because the index is the answer.', 'Keeping the value too would save a lookup but adds a variable.', 'Running minimum by position.'),
    N(3, 'Walks the rest of the list from index 1.', 'Any later index might hold a smaller value.', 'i counts up while it is still inside the list.', 'Stopping at the first drop would be faster but is already half of a smarter idea.', 'Linear scans over a list.'),
    N(4, 'Checks whether the value at i is below the best so far.', 'Only a smaller value moves the answer.', 'Compares two values read through their indices.', '≤ would also work because the values are distinct.', 'Running minimum by position.'),
    N(5, 'Records i as the position of the smallest value so far.', 'It beat every value before it.', 'A plain assignment of the index.', 'Storing the value as well would avoid re-reading nums[at].', 'Running minimum by position.'),
    N(8, 'Returns the position of the smallest value.', 'A sorted list turned right k times has its smallest value at index k.', 'The index itself is the number of turns.', 'Returning n − at would count left turns instead.', 'Recovering a rotation offset.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over all n values with a single index variable.' },
  run({ nums }, t) {
    let at = 0;
    t.emit('init', 2, `Guess that the smallest value, ${S(nums[0])}, is at index 0.`, scanPic(nums, null, [0]), [['at', at]]);
    for (let i = 1; ; i++) {
      t.emit('loop', 3, i < nums.length ? `Look at index ${S(i)}.` : 'Every index has been compared.', scanPic(nums, i < nums.length ? i : null, [at]), [['i', i], ['at', at]]);
      if (i >= nums.length) break;
      const smaller = (nums[i] ?? 0) < (nums[at] ?? 0);
      t.emit('compare', 4, smaller ? `${S(nums[i])} < ${S(nums[at])}: a new smallest value.` : `${S(nums[i])} is not below ${S(nums[at])}.`, scanPic(nums, i, [i, at]), [['i', i], ['at', at]]);
      if (smaller) {
        at = i;
        t.emit('set', 5, `The smallest value so far is at index ${S(at)}.`, scanPic(nums, i, [at]), [['at', at]]);
      }
    }
    t.emit('return', 8, `The smallest value sits at index ${S(at)}, so the list was turned ${S(at)} time(s).`, scanPic(nums, null, [at]), [['answer', at]]);
    return at;
  },
};

export const rotationCount: AlgorithmDef<Nums, number> = {
  id: 'rotation-count',
  title: 'How many times a sorted array was rotated',
  source: credit(765, 'Find out how many times the array is rotated', 138, 'find-out-how-many-times-the-array-is-rotated'),
  family: 'search-sort',
  catalogueIds: ['t0765'],
  fields: rotOnlyFields,
  limits: rotOnlyLimits,
  parse: parseRotOnly,
  optimalName: 'Binary search for the first value not above the last',
  approaches: [countBrute],
  listing: `function solve({ nums }) {
  const last = nums[nums.length - 1];
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] > last) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}`,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    N(1, 'Declares solve, which returns how many places the sorted list was turned right.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the list is only read.', 'A plain function; a fixed reference value and two indices are all it needs.', 'Finding the offset of a circular buffer or a rotated log.'),
    N(2, 'Reads the last value once and keeps it as a fixed yardstick.', 'Every value before the drop is above it and every value from the drop on is at or below it, which splits the list into two clean parts.', 'nums[nums.length − 1] read into a const.', 'Comparing with nums[hi] as hi moves also works; a fixed value makes the yes/no question plainer.', 'Turning a search into "find the first index where a test becomes true".'),
    loNote(3),
    N(4, 'Sets the right edge of the window to the last index.', 'The last index is always a candidate: an unrotated list answers 0, but a list turned n − 1 times has its minimum at the end.', 'nums.length − 1 is the last valid index.', 'Starting at nums.length would also work with a half-open window.', 'Searches that close in on one position.'),
    N(5, 'Narrows the window until one index is left.', 'The single index left is the first one at or below the last value.', 'lo < hi stops with one candidate rather than an empty window.', 'lo <= hi would loop forever because hi = mid can leave the window unchanged.', 'First-true binary searches.'),
    midNote(6),
    N(7, 'Asks whether the middle value is above the last value.', 'Values above it all sit before the drop, so the answer lies after mid; otherwise it is at mid or earlier.', 'One comparison with the fixed value last.', 'Comparing neighbours to spot the drop directly needs extra bounds checks.', 'Searching a yes/no answer that flips exactly once along the list.'),
    N(8, 'Moves lo past mid.', 'mid is still before the drop, so neither it nor anything earlier is the answer.', 'lo = mid + 1 shrinks the window by at least one.', 'lo = mid would keep an index already ruled out.', 'Discarding the left half of a window.'),
    N(10, 'Moves hi to mid, keeping mid in the window.', 'mid is at or after the drop, so the first such index is mid or earlier.', 'hi = mid keeps the possible answer.', 'hi = mid − 1 would lose the answer when it is exactly mid.', 'Lower-bound style searches that keep the candidate.'),
    N(13, 'Returns the index the window closed on.', 'It is the position of the smallest value, which equals the number of right turns.', 'lo and hi are equal here.', 'Returning nums[lo] instead gives the minimum value (the previous problem).', 'Recovering a rotation offset.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each pass at least halves the window lo..hi, so about log₂ n passes run; only the yardstick and three indices are kept.' },
  run({ nums }, t) {
    const last = nums[nums.length - 1] ?? 0;
    t.emit('last', 2, `The last value is ${S(last)}; every value before the drop is above it.`, arrayViz(nums, { highlight: [nums.length - 1] }), [['last', last]]);
    let lo = 0;
    t.emit('lo', 3, 'The window starts at index 0.', winPic(nums, lo, nums.length - 1, null), [['lo', lo]]);
    let hi = nums.length - 1;
    t.emit('hi', 4, `The window ends at the last index, ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const open = lo < hi;
      t.emit('window', 5, open ? `The answer is one of indices ${S(lo)}–${S(hi)}.` : `Only index ${S(lo)} is left in the window.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      if (!open) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 6, `The middle is index ${S(mid)}, holding ${S(nums[mid])}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      const v = nums[mid] ?? 0;
      const above = v > last;
      t.emit('compare', 7, above ? `${S(v)} > ${S(last)}: index ${S(mid)} is before the drop.` : `${S(v)} ≤ ${S(last)}: index ${S(mid)} is at or after the drop.`, winPic(nums, lo, hi, mid, { highlight: [mid, nums.length - 1] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (above) {
        lo = mid + 1;
        t.emit('right', 8, `Discard up to index ${S(mid)}: lo moves to ${S(lo)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      } else {
        hi = mid;
        t.emit('left', 10, `Keep index ${S(mid)} but drop what follows: hi moves to ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('return', 13, `The smallest value is at index ${S(lo)}, so the list was turned ${S(lo)} time(s).`, winPic(nums, lo, hi, null, { highlight: [lo] }), [['answer', lo]]);
    return lo;
  },
  oracle: ({ nums }) => {
    // Undo k right turns for each k and see which gives back a sorted list.
    const n = nums.length;
    for (let k = 0; k < n; k++) {
      const back = [...nums.slice(k), ...nums.slice(0, k)];
      if (back.every((v, j) => j === 0 || (back[j - 1] ?? v) < v)) return k;
    }
    return 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A list of distinct whole numbers was sorted in ascending order and then turned to the right some number of times (each turn moves the last value to the front). Given the result, report how many turns were made, counting from 0 up to n − 1.',
    inputFormat: 'A rotated sorted list of 1 to 12 distinct whole numbers from -99 to 99.',
    outputFormat: 'The number of right turns: a whole number from 0 to n − 1.',
    intuition: 'Each right turn moves the smallest value one place further from the front, so after k turns it sits at index k. The question is really "where is the minimum?", and the minimum is the first value that is not above the last value.',
    bruteForce: 'Scan for the index of the smallest value: O(n) time, O(1) memory.',
    optimal: 'Binary search for the first index whose value is at most the last value. O(log n) time, O(1) memory.',
    edgeCases: ['No rotation: the answer is 0.', 'A single value: the answer is 0.', 'Turned n − 1 times: the smallest value is at the end, as in 2, 3, 4, 1.', 'Negative numbers behave like any others.'],
    mistakes: ['Answering with the minimum value instead of its index.', 'Counting left turns (n − k) when the list was turned right.', 'Writing hi = mid − 1, which can skip the answer.'],
    hints: ['Turn 1, 2, 3, 4, 5 right twice by hand. Where did 1 end up?', 'Which values are above the last value, and which are not?', 'Can you binary search for the first index where "not above the last value" becomes true?'],
    interview: 'Point out that this is the minimum-of-a-rotated-array problem returning an index, and phrase it as a first-true search over a test that flips exactly once. Mention that with repeated values the test can tie and the search degrades.',
  },
  examples: [
    { name: 'Turned four times', raw: { nums: '6, 8, 9, 12, 1, 3, 4, 5' }, why: 'The window moves right past the drop, then closes from the right: 4 turns.' },
    { name: 'Turned three times', raw: { nums: '7, 9, 11, 2, 5' }, why: 'An odd length: 3 turns.' },
    { name: 'Not turned', raw: { nums: '-5, -2, 0, 7' }, why: 'Negative values and no rotation: the answer is 0.' },
    { name: 'Single value', raw: { nums: '6' }, why: 'The smallest case: the loop never runs and the answer is 0.' },
  ],
  generate: genRotOnly,
};

// ───────────────────────────── 139. Single element in a sorted array ─────────────────────────────

function parsePairs(raw: Readonly<Record<string, string>>): Parsed<Nums> {
  const r = sortedList(raw['nums'], 'nums', -99, 99, 11);
  if (!r.ok) return r;
  const a = r.input;
  if (a.length % 2 === 0) return err('nums', `${S(a.length)} numbers is an even count. Every value appears twice except one, so the count must be odd.`);
  const counts = new Map<number, number>();
  for (const v of a) counts.set(v, (counts.get(v) ?? 0) + 1);
  const many = [...counts].find(([, c]) => c > 2);
  if (many !== undefined) return err('nums', `${S(many[0])} appears ${S(many[1])} times. Each value may appear twice, except one value that appears once.`);
  const singles = [...counts].filter(([, c]) => c === 1).map(([v]) => v);
  if (singles.length !== 1) return err('nums', `${singles.join(', ')} each appear only once. Exactly one value may be unpaired; every other value appears twice.`);
  return { ok: true, input: { nums: a } };
}

function genPairs(rand: () => number): Record<string, string> {
  const k = randInt(rand, 0, 5);
  const set = new Set<number>();
  const span = rand() < 0.5 ? 12 : 90;
  while (set.size < k + 1) set.add(randInt(rand, -span, span));
  const vals = [...set].sort((x, y) => x - y);
  const lone = randInt(rand, 0, k);
  const nums = vals.flatMap((v, j) => (j === lone ? [v] : [v, v]));
  return { nums: nums.join(', ') };
}

const singleBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Walk the pairs from the left',
  idea: 'Step through the list two at a time. Every pair before the lone value matches, so the first pair that does not match starts with it; if all pairs match it is the last value. Correct, but it walks up to the whole list.',
  listing: `function solve({ nums }) {
  for (let i = 0; i < nums.length - 1; i += 2) {
    if (nums[i] !== nums[i + 1]) {
      return nums[i];
    }
  }
  return nums[nums.length - 1];
}`,
  syntaxLines: [5, 6, 8],
  notes: [
    N(1, 'Declares solve, which returns the value that appears only once.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list is used by name.', 'A plain function; one index is all the walk needs.', 'Finding the odd one out in paired data.'),
    N(2, 'Steps through the list two indices at a time.', 'Before the lone value, pairs start at even indices, so only those need checking.', 'i starts at 0 and grows by 2 while a partner index i + 1 exists.', 'Checking every index against both neighbours also works but does twice the comparisons.', 'Walking data that comes in fixed-size groups.'),
    N(3, 'Checks whether the pair starting at i is broken.', 'The first broken pair is where the lone value pushed everything one place along.', 'Strict inequality between neighbours.', 'XOR of all values would find the answer without using the order at all.', 'Spotting where a regular pattern first breaks.'),
    N(4, 'Returns the first value of the broken pair.', 'All pairs before it matched, so this value has no partner.', 'return ends the loop and the function together.', 'Returning nums[i + 1] would be wrong: that value starts the next pair.', 'Early exit from a scan.'),
    N(7, 'Returns the last value when every pair matched.', 'If no pair was broken, the lone value is the one left over at the end.', 'nums.length − 1 is the last index, and the count is odd.', 'An extra check inside the loop for i = n − 1 would do the same with more code.', 'Handling the leftover element after grouping.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Up to n / 2 pair checks with one index; no extra storage.' },
  run({ nums }, t) {
    for (let i = 0; ; i += 2) {
      const more = i < nums.length - 1;
      t.emit('loop', 2, more ? `Check the pair at indices ${S(i)} and ${S(i + 1)}.` : 'No full pair is left to check.', scanPic(nums, more ? i : null, more ? [i, i + 1] : []), [['i', i]]);
      if (!more) break;
      const broken = nums[i] !== nums[i + 1];
      t.emit('compare', 3, broken ? `${S(nums[i])} and ${S(nums[i + 1])} differ: this pair is broken.` : `${S(nums[i])} and ${S(nums[i + 1])} match: a proper pair.`, scanPic(nums, i, [i, i + 1]), [['i', i]]);
      if (broken) {
        t.emit('found', 4, `${S(nums[i])} has no partner, so it is the answer.`, scanPic(nums, i, [i]), [['answer', nums[i]]]);
        return nums[i] ?? 0;
      }
    }
    const ans = nums[nums.length - 1] ?? 0;
    t.emit('last', 7, `Every pair matched, so the last value, ${S(ans)}, is the lone one.`, scanPic(nums, null, [nums.length - 1]), [['answer', ans]]);
    return ans;
  },
};

export const singleElementSorted: AlgorithmDef<Nums, number> = {
  id: 'single-element-sorted',
  title: 'The single element in a sorted array of pairs',
  source: credit(224, 'Single element in sorted array', 139, 'single-element-in-sorted-array'),
  family: 'search-sort',
  catalogueIds: ['t0224'],
  fields: [{ name: 'nums', label: 'Sorted pairs', hint: 'A sorted list where every value appears twice except one, e.g. 1, 1, 2, 3, 3. Whole numbers from -99 to 99. Up to 11.' }],
  limits: '1–11 numbers (an odd count) from -99 to 99, sorted, every value twice except exactly one. (The original allows up to 10⁴ numbers; eleven keeps every pair visible.)',
  parse: parsePairs,
  optimalName: 'Binary search on even indices',
  approaches: [singleBrute],
  listing: `function solve({ nums }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    let mid = lo + Math.floor((hi - lo) / 2);
    if (mid % 2 === 1) {
      mid--;
    }
    if (nums[mid] === nums[mid + 1]) {
      lo = mid + 2;
    } else {
      hi = mid;
    }
  }
  return nums[lo];
}`,
  syntaxLines: [8, 11, 13, 14, 16],
  notes: [
    N(1, 'Declares solve, which returns the value that appears only once.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the list is only read.', 'A plain function; the window edges are all the state it needs.', 'Finding the odd one out in paired, sorted data.'),
    loNote(2),
    N(3, 'Sets the right edge of the window to the last index.', 'The count is odd, so the last index is even, and the window always starts and ends on even indices.', 'nums.length − 1 is the last valid index.', 'Keeping both edges even is what makes the pair test below line up.', 'Searches that close in on one position.'),
    N(4, 'Narrows the window until one index is left.', 'The one index left is where the lone value sits.', 'lo < hi stops with a single candidate rather than an empty window.', 'lo <= hi would loop forever because hi = mid can leave the window unchanged.', 'Binary searches that find a position.'),
    N(5, 'Picks the middle index of the window.', 'Testing the pair at the middle tells which side the lone value is on.', 'lo + floor((hi − lo) / 2); it is let because the next line may adjust it.', 'A fixed even midpoint formula is possible but harder to read.', 'Every binary search split.'),
    N(6, 'Checks whether the middle index is odd.', 'Before the lone value, every pair starts at an even index, so the test must look at a pair that starts on an even index.', 'mid % 2 === 1 is true for odd indices.', 'Comparing with mid ^ 1 (the partner index by XOR) is a compact alternative.', 'Aligning a position to the start of its group.'),
    N(7, 'Moves the middle back one place to an even index.', 'Now mid and mid + 1 form the pair that would be there if nothing before it was missing.', 'mid-- keeps mid inside the window because lo is even.', 'Moving forward instead could step past hi.', 'Aligning to a group boundary.'),
    N(9, 'Asks whether the pair starting at mid is intact.', 'An intact pair means nothing before it is unpaired, so the lone value comes later; a broken pair means it is at mid or earlier.', 'Compares nums[mid] with nums[mid + 1]; mid + 1 is inside the window because mid < hi.', 'Comparing with nums[mid − 1] needs a different parity rule and a bounds check.', 'Finding where a regular pattern first breaks.'),
    N(10, 'Moves lo past the intact pair.', 'The pair and everything before it are properly paired, so the answer is after it.', 'lo = mid + 2 skips both members and keeps lo even.', 'lo = mid + 1 would put lo on an odd index and break the pairing rule.', 'Discarding a prefix known to be regular.'),
    N(12, 'Moves hi to mid, keeping mid in the window.', 'The pattern is already broken at mid, so the lone value is at mid or earlier.', 'hi = mid keeps hi even and keeps the possible answer.', 'hi = mid − 1 would land on an odd index and could skip the answer.', 'Lower-bound style searches that keep the candidate.'),
    N(15, 'Returns the value at the single index left.', 'The window has closed on the unpaired value.', 'lo and hi are equal here.', 'Returning lo (the index) would answer where it is, not what it is.', 'The end of a position-finding binary search.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each pass at least halves the window lo..hi, so about log₂ n passes run; only three indices are kept.' },
  run({ nums }, t) {
    let lo = 0;
    t.emit('lo', 2, 'The window starts at index 0.', winPic(nums, lo, nums.length - 1, null), [['lo', lo]]);
    let hi = nums.length - 1;
    t.emit('hi', 3, `The window ends at the last index, ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const open = lo < hi;
      t.emit('window', 4, open ? `The lone value is somewhere in indices ${S(lo)}–${S(hi)}.` : `Only index ${S(lo)} is left in the window.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      if (!open) break;
      let mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 5, `The middle is index ${S(mid)}.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      const odd = mid % 2 === 1;
      t.emit('parity', 6, odd ? `Index ${S(mid)} is odd, so it would be the second of a pair.` : `Index ${S(mid)} is even, so a pair would start here.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (odd) {
        mid--;
        t.emit('align', 7, `Step back to index ${S(mid)}, where that pair would start.`, winPic(nums, lo, hi, mid, { highlight: [mid] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      }
      const intact = nums[mid] === nums[mid + 1];
      t.emit('compare', 9, intact ? `nums[${S(mid)}] and nums[${S(mid + 1)}] are both ${S(nums[mid])}: the pairing is still intact here.` : `nums[${S(mid)}] = ${S(nums[mid])} but nums[${S(mid + 1)}] = ${S(nums[mid + 1])}: the pairing is already broken.`, winPic(nums, lo, hi, mid, { highlight: [mid, mid + 1] }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (intact) {
        lo = mid + 2;
        t.emit('right', 10, `Skip the pair: lo moves to ${S(lo)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      } else {
        hi = mid;
        t.emit('left', 12, `The answer is at ${S(mid)} or before: hi moves to ${S(hi)}.`, winPic(nums, lo, hi, null), [['lo', lo], ['hi', hi]]);
      }
    }
    const ans = nums[lo] ?? 0;
    t.emit('return', 15, `${S(ans)} at index ${S(lo)} has no partner.`, winPic(nums, lo, hi, null, { highlight: [lo] }), [['answer', ans]]);
    return ans;
  },
  oracle: ({ nums }) => {
    const seen = new Map<number, number>();
    for (const v of nums) seen.set(v, (seen.get(v) ?? 0) + 1);
    for (const [v, c] of seen) if (c === 1) return v;
    return 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A sorted list holds every value exactly twice, except for one value that appears only once. Report that lone value.',
    inputFormat: 'A sorted list of 1 to 11 whole numbers from -99 to 99 (an odd count) in which every value appears twice except exactly one.',
    outputFormat: 'The value that appears once.',
    intuition: 'Before the lone value, each pair starts at an even index (0, 2, 4…). The lone value shifts everything after it by one, so after it pairs start at odd indices. Checking the pair at an even middle tells you which side of the shift you are on.',
    bruteForce: 'Walk the list two at a time and stop at the first pair that does not match: O(n) time, O(1) memory. (XOR of all values also works in O(n) and ignores the order entirely.)',
    optimal: 'Binary search over even indices: if nums[mid] equals nums[mid + 1] the lone value is after the pair, otherwise it is at mid or before. O(log n) time, O(1) memory.',
    edgeCases: ['A single value: it is the answer.', 'The lone value first, as in 2, 3, 3: the first pair is already broken.', 'The lone value last, as in 1, 1, 2, 2, 9: every pair matches.', 'Negative values behave like any others.'],
    mistakes: ['Forgetting to move an odd mid back to an even index, which compares two values from different pairs.', 'Writing lo = mid + 1 after an intact pair, which puts lo on an odd index.', 'Assuming the lone value is in the middle; it can be first or last.'],
    hints: ['Write the indices under 1, 1, 2, 2, 3, 4, 4. At which indices do pairs start before 3, and after it?', 'If the pair starting at an even index is intact, what do you know about everything before it?', 'Why must lo and hi stay on even indices?'],
    interview: 'Explain the parity shift first, then the search. Mention the XOR solution as the linear alternative that does not need sorting, and why binary search is only possible because the list is sorted (pairs are adjacent).',
  },
  examples: [
    { name: 'Lone value in the middle', raw: { nums: '1, 1, 2, 2, 3, 4, 4' }, why: 'The first middle is odd and has to step back; the window moves both ways.' },
    { name: 'Nine values', raw: { nums: '1, 1, 2, 3, 3, 4, 4, 8, 8' }, why: 'A broken pair at an even middle sends the search left twice.' },
    { name: 'Lone value last', raw: { nums: '1, 1, 2, 2, 9' }, why: 'Every pair matches, so the brute walk falls through to the last value.' },
    { name: 'Negatives', raw: { nums: '-4, -4, -1, 0, 0' }, why: 'Negative values; the lone value is in the middle.' },
    { name: 'Single value', raw: { nums: '7' }, why: 'The smallest case: the loop never runs.' },
  ],
  generate: genPairs,
};

// ───────────────────────────── 140. Count occurrences in a sorted array ─────────────────────────────

const occBrute: Approach<NumsTarget, number> = {
  key: 'brute',
  name: 'Count every match',
  idea: 'Walk the whole list and add one for each value equal to the target. It always gives the right count but reads every value, even far from where the target could be.',
  listing: `function solve({ nums, target }) {
  let count = 0;
  for (const x of nums) {
    if (x === target) {
      count++;
    }
  }
  return count;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    N(1, 'Declares solve, which returns how many times target appears in nums.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured so both values are used by name.', 'A plain function; one counter is all the scan needs.', 'Counting matches in any list.'),
    N(2, 'Starts the count at zero.', 'No match has been seen yet, and an absent target must give 0.', 'A plain let that the loop increases.', 'nums.filter(...).length builds a whole new array just to count.', 'Counters and tallies.'),
    N(3, 'Takes each value of the list in turn.', 'Without using the order, any value might be a match.', 'for...of hands over the values; their positions are not needed.', 'A classic index loop works equally well.', 'Linear scans over a list.'),
    N(4, 'Checks whether the value equals the target.', 'Only matches are counted.', 'Strict equality between two numbers.', 'Loose equality (==) would also work for numbers but invites coercion bugs.', 'Filtering while counting.'),
    N(5, 'Adds one to the count.', 'This value is another copy of the target.', 'count++ increases it by one.', 'count += 1 is the same thing written longer.', 'Tallies and frequency counts.'),
    N(8, 'Returns the final count.', 'Every value has been looked at once.', 'A plain return of the counter.', 'Nothing else is left to compute.', 'The end of a counting scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over all n values with one counter.' },
  run({ nums, target }, t) {
    let count = 0;
    t.emit('init', 2, `count starts at 0; looking for ${S(target)}.`, scanPic(nums, null), [['count', count]]);
    for (let i = 0; ; i++) {
      t.emit('loop', 3, i < nums.length ? `Take x = ${S(nums[i])} (index ${S(i)}).` : 'There are no values left to take.', scanPic(nums, i < nums.length ? i : null), i < nums.length ? [['x', nums[i]], ['count', count]] : [['count', count]]);
      if (i >= nums.length) break;
      const hit = nums[i] === target;
      t.emit('compare', 4, hit ? `${S(nums[i])} equals the target.` : `${S(nums[i])} is not the target ${S(target)}.`, scanPic(nums, i, [i]), [['x', nums[i]], ['count', count]]);
      if (hit) {
        count++;
        t.emit('count', 5, `count becomes ${S(count)}.`, scanPic(nums, i, [i]), [['count', count]]);
      }
    }
    t.emit('return', 8, `${S(target)} appears ${S(count)} time(s).`, scanPic(nums, null), [['answer', count]]);
    return count;
  },
};

export const countOccurrencesSorted: AlgorithmDef<NumsTarget, number> = {
  id: 'count-occurrences-sorted',
  title: 'Count occurrences in a sorted array',
  source: credit(839, 'Count Occurrences in a Sorted Array', 140, 'count-occurrences-in-a-sorted-array'),
  family: 'search-sort',
  catalogueIds: ['t0839'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Non-decreasing whole numbers from 1 to 99, repeats allowed. Up to 12.' },
    { name: 'target', label: 'Count', hint: 'The whole number to count, from 1 to 99.' },
  ],
  limits: '1–12 numbers from 1 to 99, sorted (non-decreasing); target from 1 to 99. (The original allows up to 10⁶ numbers up to 10⁶; twelve keeps both searches visible.)',
  parse(raw) {
    const nums = sortedList(raw['nums'], 'nums', 1, 99, 12);
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', 1, 99);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  optimalName: 'Two lower-bound binary searches',
  approaches: [occBrute],
  listing: `function solve({ nums, target }) {
  const firstAtLeast = (x) => {
    let lo = 0;
    let hi = nums.length;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (nums[mid] < x) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    return lo;
  };
  const start = firstAtLeast(target);
  const end = firstAtLeast(target + 1);
  return end - start;
}`,
  syntaxLines: [9, 11, 12, 14, 18],
  notes: [
    N(1, 'Declares solve, which returns how many times target appears in the sorted list.', 'The playground and the tests call solve with the parsed list and target.', 'The input object is destructured; the list is only read.', 'A plain function with one small helper inside it.', 'Range counts in sorted data: how many orders on a date, how many scores of 7.'),
    N(2, 'Defines a helper that finds the first index whose value is at least x.', 'All copies of the target sit together, so their count is where the next bigger value starts minus where the target starts.', 'An arrow function that closes over nums.', 'Writing two separate searches (first and last copy) also works but repeats more code.', 'Lower bound: the core of sorted-index range queries.'),
    N(3, 'Sets the left edge of the window to index 0.', 'The answer may be any index from 0 up to the length of the list.', 'A plain let that only moves right.', 'Two indices are enough; slicing would copy the array.', 'Every bounded search.'),
    N(4, 'Sets the right edge to the length of the list, one past the end.', 'If every value is below x the answer is "after the end", so that position must be possible.', 'A half-open window [lo, hi): hi itself is never read.', 'An inclusive hi = length − 1 cannot express "after the end" without extra code.', 'Lower and upper bound searches, insertion points.'),
    N(5, 'Narrows the window until lo meets hi.', 'When they meet, that single position is the first index at least x.', 'lo < hi suits the half-open window.', 'lo <= hi would read past the end with this window.', 'First-true binary searches.'),
    N(6, 'Picks the middle index of the window.', 'Testing the middle lets one comparison discard half of the window.', 'lo + floor((hi − lo) / 2) rounds down, so mid is always below hi and inside the list.', 'Written this way rather than (lo + hi) / 2 because in fixed-width languages the sum can overflow.', 'Every binary search split.'),
    N(7, 'Asks whether the middle value is still below x.', 'Values below x come first in a sorted list, so the answer is after any of them.', 'One comparison with x.', '≤ here would find the first value above x instead (an upper bound).', 'Searching for where a sorted list crosses a threshold.'),
    N(8, 'Moves lo past mid.', 'nums[mid] is below x, so mid and everything before it are too small.', 'lo = mid + 1 shrinks the window by at least one.', 'lo = mid could stall on a one-index window.', 'Discarding the left half of a window.'),
    N(10, 'Moves hi to mid.', 'nums[mid] is at least x, so the first such index is mid or earlier.', 'hi = mid keeps mid as a possible answer.', 'hi = mid − 1 would lose the answer when it is exactly mid.', 'Lower-bound style searches that keep the candidate.'),
    N(13, 'Returns the position the window closed on.', 'It is the first index whose value is at least x, or the length if there is none.', 'lo and hi are equal here.', 'Returning −1 for "none" would make the subtraction below wrong.', 'Insertion points in sorted data.'),
    N(15, 'Finds where the copies of the target begin.', 'The first index at least target is the first copy, if there is one.', 'Calls the helper with x = target.', 'A separate first-occurrence search returning −1 when absent needs a special case.', 'The start of a range query.'),
    N(16, 'Finds where the copies of the target end.', 'The first index at least target + 1 is just past the last copy.', 'Calls the helper with x = target + 1, which works because values are whole numbers.', 'A separate upper-bound helper (first value above target) avoids the + 1 for non-integer data.', 'The end of a range query.'),
    N(17, 'Returns the number of indices between the two positions.', 'Everything from start up to just before end equals the target; when it is absent both are equal and the count is 0.', 'A plain subtraction of two indices.', 'Scanning from start would cost time proportional to the count.', 'Counting a range in a sorted index.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Two binary searches, each halving a window of n + 1 positions, so about 2 log₂ n passes; only a few indices are kept.' },
  run({ nums, target }, t) {
    t.emit('helper', 2, 'Define firstAtLeast(x): the first index whose value is at least x.', arrayViz(nums), [['target', target]]);
    const firstAtLeast = (x: number, label: string): number => {
      let lo = 0;
      const n = nums.length;
      const pic = (h: number, mid: number | null, hl: number[] = []) => winPic(nums, lo, h, mid, { highlight: hl, hiExclusive: true });
      t.emit('lo', 3, `${label}: search for the first value ≥ ${S(x)}; lo starts at 0.`, pic(n, null), [['x', x], ['lo', lo]]);
      let hi = n;
      t.emit('hi', 4, `hi starts at ${S(hi)}, one past the last index.`, pic(hi, null), [['x', x], ['lo', lo], ['hi', hi]]);
      for (;;) {
        const open = lo < hi;
        t.emit('window', 5, open ? `The answer is one of positions ${S(lo)}–${S(hi)}.` : `lo and hi meet at ${S(lo)}.`, pic(hi, null), [['x', x], ['lo', lo], ['hi', hi]]);
        if (!open) break;
        const mid = lo + Math.floor((hi - lo) / 2);
        t.emit('mid', 6, `The middle is index ${S(mid)}, holding ${S(nums[mid])}.`, pic(hi, mid, [mid]), [['x', x], ['lo', lo], ['mid', mid], ['hi', hi]]);
        const below = (nums[mid] ?? 0) < x;
        t.emit('compare', 7, below ? `${S(nums[mid])} < ${S(x)}: the first value ≥ ${S(x)} is after index ${S(mid)}.` : `${S(nums[mid])} ≥ ${S(x)}: the first such value is at ${S(mid)} or before.`, pic(hi, mid, [mid]), [['x', x], ['lo', lo], ['mid', mid], ['hi', hi]]);
        if (below) {
          lo = mid + 1;
          t.emit('right', 8, `lo moves to ${S(lo)}.`, pic(hi, null), [['x', x], ['lo', lo], ['hi', hi]]);
        } else {
          hi = mid;
          t.emit('left', 10, `hi moves to ${S(hi)}.`, pic(hi, null), [['x', x], ['lo', lo], ['hi', hi]]);
        }
      }
      t.emit('result', 13, lo < n ? `The first value ≥ ${S(x)} is at index ${S(lo)}.` : `No value is ≥ ${S(x)}, so the answer is ${S(n)}, the end.`, pic(hi, null, lo < n ? [lo] : []), [['x', x], ['answer', lo]]);
      return lo;
    };
    const start = firstAtLeast(target, 'Start');
    t.emit('start', 15, `start = ${S(start)}: copies of ${S(target)} would begin here.`, arrayViz(nums, { marks: start < nums.length ? { start } : {} }), [['start', start]]);
    const end = firstAtLeast(target + 1, 'End');
    const marks: Record<string, number> = {};
    if (start < nums.length) marks['start'] = start;
    if (end < nums.length) marks['end'] = end;
    t.emit('end', 16, `end = ${S(end)}: the first position past the copies of ${S(target)}.`, arrayViz(nums, { marks, best: end > start ? [start, end - 1] : null }), [['start', start], ['end', end]]);
    const count = end - start;
    t.emit('return', 17, `${S(end)} − ${S(start)} = ${S(count)}: ${S(target)} appears ${S(count)} time(s).`, arrayViz(nums, { marks, best: end > start ? [start, end - 1] : null }), [['answer', count]]);
    return count;
  },
  oracle: ({ nums, target }) => nums.reduce((c, x) => c + (x === target ? 1 : 0), 0),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers sorted in non-decreasing order and a target, report how many times the target appears in the list (0 if it does not appear).',
    inputFormat: 'A sorted list of 1 to 12 whole numbers from 1 to 99 (repeats allowed), and one whole number target from 1 to 99.',
    outputFormat: 'The number of copies of the target: a whole number from 0 to the length of the list.',
    intuition: 'In a sorted list every copy of the target sits in one block. Find where the block starts and where the next bigger value starts; the count is the distance between them.',
    bruteForce: 'Scan every value and count the matches: O(n) time, O(1) memory.',
    optimal: 'Two lower-bound searches: the first index at least target, and the first index at least target + 1. Their difference is the count. O(log n) time, O(1) memory.',
    edgeCases: ['Target absent: both searches return the same position and the count is 0.', 'Every value equals the target: the count is the whole length.', 'Target below every value or above every value: both positions are 0, or both are the length.', 'A single value: the count is 1 or 0.'],
    mistakes: ['Finding one copy by binary search and then walking left and right, which is O(n) when the target fills the list.', 'Returning −1 from a search when the target is absent and then subtracting, which gives a wrong count.', 'Using an inclusive hi = length − 1, which cannot return "after the end" when every value is below x.'],
    hints: ['All copies of the target are next to each other. What two positions describe that block?', 'Where does the block end, in terms of the next value above the target?', 'Can one helper that finds "the first index at least x" give you both positions?'],
    interview: 'Name the two bounds (lower and upper) and show the half-open window handles "not present" and "past the end" without special cases. Note that a find-then-expand approach looks fast but is O(n) in the worst case.',
  },
  examples: [
    { name: 'Several copies', raw: { nums: '1, 1, 2, 2, 2, 2, 3', target: '2' }, why: 'The block of 2s spans indices 2–5; both searches move both ways.' },
    { name: 'Absent', raw: { nums: '2, 4, 6, 8, 10', target: '3' }, why: 'Both searches stop at the same position: the count is 0.' },
    { name: 'All the same', raw: { nums: '5, 5, 5, 5', target: '5' }, why: 'The second search runs off the end: the count is the whole length.' },
    { name: 'Single value', raw: { nums: '7', target: '7' }, why: 'The smallest case.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const top = rand() < 0.7 ? 5 : 99;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top)).sort((x, y) => x - y);
    const target = rand() < 0.6 ? (nums[randInt(rand, 0, n - 1)] ?? 1) : randInt(rand, 1, Math.min(99, top + 1));
    return { nums: nums.join(', '), target: S(target) };
  },
};

/** In sheet order, positions 135–140. */
export const BS_ROTATED = [searchRotatedI, searchRotatedII, minRotated, rotationCount, singleElementSorted, countOccurrencesSorted] as const;
