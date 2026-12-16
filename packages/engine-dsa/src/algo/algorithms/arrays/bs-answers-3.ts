import { bitGrid, err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet, Binary Search FAQs and 2D arrays, positions 153–158: the k-th smallest of two
 * sorted lists, the smallest possible largest gap after adding gas stations, splitting a list into
 * k parts with the smallest largest sum, the row with the most 1s, and searching two kinds of
 * sorted matrix. Brute versions try every candidate or read every cell; the optimal versions
 * binary search (on an index, a cut or an answer) or walk a staircase.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Cell = readonly [number, number];
type Matrix = number[][];
type Vars = Array<[string, unknown]>;

const at = (xs: ReadonlyArray<number>, i: number): number => xs[i] ?? 0;
const get = (m: ReadonlyArray<ReadonlyArray<number>>, i: number, j: number): number => m[i]?.[j] ?? 0;
/** A real number for explanations: at most four decimals, no trailing zeros. */
const dec = (x: number): string => S(Number(x.toFixed(4)));

/** A non-decreasing list of whole numbers. */
function sortedList(raw: string | undefined, field: string, o: { min: number; max: number; lo: number; hi: number; strict: boolean }): Parsed<number[]> {
  const r = intList(raw, field, o);
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, i) => i > 0 && (o.strict ? v <= at(r.input, i - 1) : v < at(r.input, i - 1)));
  if (bad > 0) {
    const need = o.strict ? 'strictly increasing (no repeats)' : 'sorted (non-decreasing)';
    return err(field, `The list must be ${need}; ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}.`);
  }
  return r;
}

/** Rows on separate lines, numbers in a row separated by spaces or commas. */
function intGrid(raw: string | undefined, field: string, o: { maxR: number; maxC: number; lo: number; hi: number }): Parsed<Matrix> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row: whole numbers separated by spaces or commas, one row per line.');
  if (lines.length > o.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(o.maxR)}.`);
  const rows: Matrix = [];
  for (const [i, line] of lines.entries()) {
    const r = intList(line, field, { min: 1, max: o.maxC, lo: o.lo, hi: o.hi });
    if (!r.ok) return err(field, `Row ${S(i + 1)}: ${r.errors[0]?.message ?? 'not a list of whole numbers.'}`);
    rows.push(r.input);
  }
  const width = rows[0]?.length ?? 0;
  const bad = rows.findIndex((r) => r.length !== width);
  if (bad >= 0) return err(field, `Row ${S(bad + 1)} has ${S(rows[bad]?.length ?? 0)} numbers; row 1 has ${S(width)}. Every row must be the same width.`);
  return { ok: true, input: rows };
}

/** The index of the first row that is not non-decreasing, or -1. */
const unsortedRow = (m: Matrix): number => m.findIndex((r) => r.some((v, j) => j > 0 && v < at(r, j - 1)));

/** A sorted list of `n` whole numbers in [lo, hi] (repeats allowed unless `strict`). */
function genSorted(rand: () => number, n: number, lo: number, hi: number, strict: boolean): number[] {
  const out: number[] = [];
  let v = randInt(rand, lo, Math.min(hi, lo + 10));
  for (let i = 0; i < n; i++) {
    out.push(v);
    v = Math.min(hi, v + randInt(rand, strict ? 1 : 0, Math.max(1, Math.floor((hi - lo) / Math.max(1, n)))));
  }
  if (strict) {
    // Squeeze out any repeat the upper clamp made; values stay inside [lo, hi] because n is small.
    for (let i = n - 1; i > 0; i--) if (at(out, i - 1) >= at(out, i)) out[i - 1] = at(out, i) - 1;
  }
  return out;
}

/** One matrix with a tone per cell, optionally with an extra labelled column on the right. */
function matPic(
  m: ReadonlyArray<ReadonlyArray<number>>,
  o: { cur?: Cell | null; tone?: (i: number, j: number) => Tone; extra?: { label: string; values: string[]; tone?: (i: number) => Tone }; depsLabel?: string } = {},
): Viz {
  const w = (m[0] ?? []).length;
  const ex = o.extra;
  const cells = m.map((r, i) => (ex === undefined ? r.map(S) : [...r.map(S), ex.values[i] ?? '']));
  const tones = m.map((r, i) => {
    const base = r.map((_, j): Tone => o.tone?.(i, j) ?? 'plain');
    return ex === undefined ? base : [...base, ex.tone?.(i) ?? 'muted'];
  });
  const colLabels = [...Array.from({ length: w }, (_, j) => S(j)), ...(ex === undefined ? [] : [ex.label])];
  return gridViz(cells, { colLabels, tones, current: o.cur ?? null, deps: [], depsLabel: o.depsLabel ?? 'cells read so far' });
}

const yesNo = (b: boolean): string => (b ? 'true' : 'false');

// ───────────────────────────── 153 · K-th element of two sorted arrays ─────────────────────────────

interface KthIn {
  readonly a: number[];
  readonly b: number[];
  readonly k: number;
}

/** Two lists as the two rows of a grid; short rows are padded with blank, muted cells. */
function twoRows(a: ReadonlyArray<number>, b: ReadonlyArray<number>, tone: (row: number, j: number) => Tone, cur: Cell | null = null): Viz {
  const w = Math.max(a.length, b.length);
  const lists = [a, b];
  const cells = lists.map((r) => Array.from({ length: w }, (_, j) => (j < r.length ? S(r[j]) : '')));
  const tones = lists.map((r, ri) => Array.from({ length: w }, (_, j): Tone => (j < r.length ? tone(ri, j) : 'muted')));
  return gridViz(cells, { rowLabels: ['a', 'b'], tones, current: cur, depsLabel: 'cells read so far' });
}

const kthBrute: Approach<KthIn, number> = {
  key: 'brute',
  name: 'Join both lists and sort',
  idea: 'Put every number from both lists into one array, sort it, and read position k − 1. It ignores that the lists are already sorted, so it pays for a full sort and a full copy.',
  listing: `function solve({ a, b, k }) {
  const all = a.concat(b);
  all.sort((x, y) => x - y);
  return all[k - 1];
}`,
  syntaxLines: [5],
  notes: [
    N(1, 'Declares solve, which returns the k-th smallest number of two sorted lists together.', 'The playground and the tests call solve with both lists and k.', 'The input object is destructured so a, b and k can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'A first, obviously correct answer to check faster ones against.'),
    N(2, 'Makes one new array holding every number of a followed by every number of b.', 'Once everything is in one list, the k-th smallest is just a position after sorting.', 'concat copies both lists into a fresh array and leaves the inputs untouched.', 'Spreading [...a, ...b] builds the same array; either costs m + n extra memory.', 'Combining two collections before a single global step.'),
    N(3, 'Sorts the joined array from smallest to largest.', 'After sorting, the value at index k − 1 has exactly k − 1 values at or before it.', 'The comparator x − y gives numeric order; without it JavaScript sorts as text.', 'Merging the two sorted lists would be linear; sorting is simpler to write but O((m + n) log(m + n)).', 'Any time order matters and the data is small or unsorted.'),
    N(4, 'Returns the value at index k − 1 of the sorted array.', 'k counts from 1, while array indices count from 0.', 'A direct index read, constant time once the array is sorted.', 'Returning all[k] would give the (k + 1)-th smallest — the classic off-by-one.', 'Converting a 1-based rank into a 0-based index.'),
  ],
  complexity: { time: 'O((m + n) log(m + n))', space: 'O(m + n)', reason: 'The joined array holds all m + n numbers, and sorting it dominates the work.' },
  run({ a, b, k }, t) {
    const all = a.concat(b);
    t.emit('join', 2, `Joined both lists into one array of ${S(all.length)} numbers.`, arrayViz(all), [['all', all]]);
    all.sort((x, y) => x - y);
    t.emit('sort', 3, `Sorted: ${all.join(', ')}.`, arrayViz(all, { highlight: [k - 1] }), [['all', all]]);
    const v = at(all, k - 1);
    t.emit('return', 4, `Index k − 1 = ${S(k - 1)} holds ${S(v)}, the ${S(k)}-th smallest.`, arrayViz(all, { highlight: [k - 1], marks: { 'k-1': k - 1 }, settled: [k - 1] }), [['answer', v]]);
    return v;
  },
};

const kthBetter: Approach<KthIn, number> = {
  key: 'better',
  name: 'Merge with two pointers, stop at k',
  idea: 'Walk both lists from the front like the merge step of merge sort, always taking the smaller front value, and stop after k takes. No copy is needed, but it still takes k steps, which can be all m + n numbers.',
  listing: `function solve({ a, b, k }) {
  let i = 0;
  let j = 0;
  let value = -1;
  for (let count = 0; count < k; count++) {
    if (j >= b.length || (i < a.length && a[i] <= b[j])) {
      value = a[i];
      i++;
    } else {
      value = b[j];
      j++;
    }
  }
  return value;
}`,
  syntaxLines: [9, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which returns the k-th smallest number of two sorted lists together.', 'The playground and the tests call solve with both lists and k.', 'The input object is destructured so a, b and k can be used by name.', 'This version reads up to k numbers; the optimal one reads about log of the shorter length.', 'Merging two sorted streams one item at a time.'),
    N(2, 'Starts pointer i at the front of list a.', 'i marks the smallest number of a that has not been taken yet.', 'Index 0 is the smallest value of a because a is sorted.', 'Removing items from the array instead would cost a shift each time.', 'Two-pointer merges of sorted data.'),
    N(3, 'Starts pointer j at the front of list b.', 'j marks the smallest number of b that has not been taken yet.', 'Index 0 is the smallest value of b because b is sorted.', 'A queue per list would behave the same but needs more code.', 'Two-pointer merges of sorted data.'),
    N(4, 'Starts the last taken value at -1, a placeholder.', 'The loop always runs at least once (k ≥ 1), so the placeholder is always replaced.', 'A plain number variable that each take overwrites.', 'Keeping a whole merged array would also work but costs m + n memory.', 'Remembering only the latest item of a stream.'),
    N(5, 'Repeats the take step exactly k times.', 'After k takes, the last value taken is the k-th smallest.', 'count runs from 0 to k − 1; each pass takes one number.', 'A while loop on i + j < k is the same loop written differently.', 'Stopping a merge early once enough items are produced.'),
    N(6, 'Decides whether the next smallest number comes from a.', 'It comes from a when b is used up, or when a still has numbers and its front is not bigger than b\'s.', 'The check on j first avoids reading past the end of b.', 'Using < instead of <= also works; ties can be taken from either list.', 'Picking the smaller head of two sorted streams.'),
    N(7, 'Takes the front number of a as the latest value.', 'It is the smallest number not taken yet.', 'A plain assignment of a[i].', 'Pushing it to an output array is only needed if every value must be kept.', 'Consuming one item from a stream.'),
    N(8, 'Moves pointer i past the number just taken.', 'That number must never be taken again.', 'i++ advances one place along a.', 'Shifting the array would make the step O(m) instead of O(1).', 'Advancing a read pointer.'),
    N(10, 'Takes the front number of b as the latest value.', 'b\'s front is smaller, or a is already used up.', 'A plain assignment of b[j].', 'Symmetric to the a branch; one helper could serve both at the cost of clarity.', 'Consuming one item from a stream.'),
    N(11, 'Moves pointer j past the number just taken.', 'That number must never be taken again.', 'j++ advances one place along b.', 'Shifting the array would make the step O(n) instead of O(1).', 'Advancing a read pointer.'),
    N(14, 'Returns the value taken on the k-th step.', 'Exactly k − 1 smaller-or-equal values were taken before it.', 'A plain return of the last value taken.', 'The merge could continue, but nothing after step k changes the answer.', 'The end of an early-stopping merge.'),
  ],
  complexity: { time: 'O(k)', space: 'O(1)', reason: 'Each of the k passes takes one number in constant time; only two pointers and one value are stored.' },
  run({ a, b, k }, t) {
    let i = 0;
    let j = 0;
    let value = -1;
    const pic = (cur: Cell | null): Viz => twoRows(a, b, (r, c) => ((r === 0 ? c < i : c < j) ? 'done' : 'plain'), cur);
    const vars = (count: number): Vars => [['count', count], ['i', i], ['j', j], ['value', value]];
    t.emit('i', 2, 'i = 0: nothing has been taken from a yet.', pic(null), [['i', i]]);
    t.emit('j', 3, 'j = 0: nothing has been taken from b yet.', pic(null), [['i', i], ['j', j]]);
    t.emit('value', 4, 'value = -1 until the first number is taken.', pic(null), [['i', i], ['j', j], ['value', value]]);
    for (let count = 0; count < k; count++) {
      t.emit('take', 5, `Take number ${S(count + 1)} of ${S(k)}.`, pic(null), vars(count));
      const fromA = j >= b.length || (i < a.length && at(a, i) <= at(b, j));
      const why = j >= b.length ? 'b is used up, so take from a.' : i >= a.length ? 'a is used up, so take from b.' : fromA ? `a[${S(i)}] = ${S(at(a, i))} ≤ b[${S(j)}] = ${S(at(b, j))}: take from a.` : `a[${S(i)}] = ${S(at(a, i))} > b[${S(j)}] = ${S(at(b, j))}: take from b.`;
      t.emit('choose', 6, why, pic(fromA ? [0, i] : [1, j]), vars(count));
      if (fromA) {
        value = at(a, i);
        t.emit('take-a', 7, `value = ${S(value)} (from a).`, pic([0, i]), vars(count));
        i++;
        t.emit('i++', 8, `i = ${S(i)}: a's front moves one place on.`, pic(null), vars(count));
      } else {
        value = at(b, j);
        t.emit('take-b', 10, `value = ${S(value)} (from b).`, pic([1, j]), vars(count));
        j++;
        t.emit('j++', 11, `j = ${S(j)}: b's front moves one place on.`, pic(null), vars(count));
      }
    }
    t.emit('return', 14, `${S(k)} numbers taken; the last one, ${S(value)}, is the ${S(k)}-th smallest.`, pic(null), [['answer', value]]);
    return value;
  },
};

export const kthOfTwoSorted: AlgorithmDef<KthIn, number> = {
  id: 'kth-of-two-sorted',
  title: 'K-th smallest of two sorted arrays',
  source: credit(241, 'Kth element of 2 sorted arrays', 153, 'kth-element-of-2-sorted-arrays'),
  family: 'search-sort',
  catalogueIds: ['t0241'],
  fields: [
    { name: 'a', label: 'Sorted list a', hint: 'Whole numbers 0 to 999 in non-decreasing order, commas or spaces between. 1 to 8 of them.' },
    { name: 'b', label: 'Sorted list b', hint: 'Whole numbers 0 to 999 in non-decreasing order. 1 to 8 of them.' },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to the total count of both lists (1 means the smallest).' },
  ],
  limits: 'Each list has 1–8 numbers from 0 to 999, sorted non-decreasing; k from 1 to the combined length. (The original allows up to 10^4 numbers per list and values below 10^9.)',
  parse(raw) {
    const a = sortedList(raw['a'], 'a', { min: 1, max: 8, lo: 0, hi: 999, strict: false });
    if (!a.ok) return a;
    const b = sortedList(raw['b'], 'b', { min: 1, max: 8, lo: 0, hi: 999, strict: false });
    if (!b.ok) return b;
    const k = intValue(raw['k'], 'k', 1, a.input.length + b.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { a: a.input, b: b.input, k: k.input } };
  },
  optimalName: 'Binary search for the cut',
  approaches: [kthBrute, kthBetter],
  listing: `function solve({ a, b, k }) {
  if (a.length > b.length) return solve({ a: b, b: a, k });
  const m = a.length;
  const n = b.length;
  let lo = Math.max(0, k - n);
  let hi = Math.min(k, m);
  while (true) {
    const cutA = (lo + hi) >> 1;
    const cutB = k - cutA;
    const leftA = cutA > 0 ? a[cutA - 1] : -Infinity;
    const leftB = cutB > 0 ? b[cutB - 1] : -Infinity;
    const rightA = cutA < m ? a[cutA] : Infinity;
    const rightB = cutB < n ? b[cutB] : Infinity;
    if (leftA <= rightB && leftB <= rightA) {
      return Math.max(leftA, leftB);
    }
    if (leftA > rightB) {
      hi = cutA - 1;
    } else {
      lo = cutA + 1;
    }
  }
}`,
  syntaxLines: [16, 19, 21, 22, 23],
  notes: [
    N(1, 'Declares solve, which returns the k-th smallest number of two sorted lists together.', 'The playground and the tests call solve with both lists and k.', 'The input object is destructured so a, b and k can be used by name.', 'Merging reads up to k numbers; this binary search reads about log of the shorter length.', 'Order statistics and medians across two sorted sources.'),
    N(2, 'Makes sure a is the shorter list, swapping the roles by calling itself if not.', 'The search runs over a, so searching the shorter list keeps it to log(min(m, n)) steps and keeps cutB in range.', 'If a is longer, solve is called once more with the lists swapped; that call never swaps again.', 'Writing the whole body twice would also work but duplicates every line.', 'Binary searches that must run over the smaller of two inputs.'),
    N(3, 'Reads the length m of the shorter list a.', 'The cut in a can be anywhere from 0 to m numbers.', 'a.length counts its numbers.', 'Naming it m keeps the bounds below short.', 'Bounds of a search over positions.'),
    N(4, 'Reads the length n of the longer list b.', 'The cut in b is k minus the cut in a and must stay within 0 to n.', 'b.length counts its numbers.', 'Naming it n keeps the bounds below short.', 'Bounds of a search over positions.'),
    N(5, 'Sets the fewest numbers a can give to the k smallest.', 'b can give at most n, so a must give at least k − n (and never fewer than 0).', 'Math.max keeps the bound from going negative when k ≤ n.', 'Starting at 0 always would let cutB exceed n and read outside b.', 'Tightening a search range with simple counting.'),
    N(6, 'Sets the most numbers a can give to the k smallest.', 'a cannot give more than its m numbers, nor more than k.', 'Math.min picks the smaller of the two limits.', 'Using m alone breaks when k < m, because cutB would go negative.', 'Tightening a search range with simple counting.'),
    N(7, 'Repeats until a correct cut is found.', 'A correct cut always exists inside [lo, hi], so the loop always ends at the return.', 'while (true) loops forever on its own; the return on line 15 is the only exit.', 'while (lo <= hi) would need an unreachable return after the loop.', 'Searches whose answer is guaranteed to exist.'),
    N(8, 'Tries the middle cut: cutA numbers from a.', 'Testing the middle halves the range of possible cuts each time.', '>> 1 halves and rounds down, like Math.floor((lo + hi) / 2).', 'Trying every cut from lo to hi would be linear in m.', 'Binary search over positions.'),
    N(9, 'Takes the rest of the k numbers from b: cutB = k − cutA.', 'Together the two left parts must hold exactly k numbers.', 'A subtraction; lines 5 and 6 keep it between 0 and n.', 'Searching cutB separately would ignore that it is fixed by cutA.', 'Two quantities tied by a fixed total.'),
    N(10, 'Reads the last number of a\'s left part, or -Infinity if it is empty.', 'The left parts must hold only numbers no bigger than every right-part number.', 'A conditional expression avoids reading a[-1].', 'Special-casing empty parts with extra ifs works but is longer.', 'Sentinel values at the edges of a partition.'),
    N(11, 'Reads the last number of b\'s left part, or -Infinity if it is empty.', 'It is the other candidate for the largest number on the left.', 'A conditional expression avoids reading b[-1].', 'Special-casing empty parts with extra ifs works but is longer.', 'Sentinel values at the edges of a partition.'),
    N(12, 'Reads the first number of a\'s right part, or Infinity if it is empty.', 'No left-part number may be bigger than it.', 'A conditional expression avoids reading past the end of a.', 'Infinity makes the comparisons below pass automatically for an empty part.', 'Sentinel values at the edges of a partition.'),
    N(13, 'Reads the first number of b\'s right part, or Infinity if it is empty.', 'No left-part number may be bigger than it.', 'A conditional expression avoids reading past the end of b.', 'Infinity makes the comparisons below pass automatically for an empty part.', 'Sentinel values at the edges of a partition.'),
    N(14, 'Checks that both left parts sit entirely below both right parts.', 'Within one list the order is already known, so only the two cross pairs need checking.', 'leftA ≤ rightB and leftB ≤ rightA together mean the cut is correct.', 'Comparing every left number with every right number would be quadratic.', 'Validating a partition of two sorted lists.'),
    N(15, 'Returns the larger of the two left-part ends.', 'The left parts hold exactly the k smallest numbers, so their largest is the k-th smallest.', 'Math.max of the two ends; a -Infinity end simply loses.', 'Returning leftA alone is wrong when b supplied the k-th number.', 'Reading an answer off a correct partition.'),
    N(17, 'Asks whether a gave too many numbers.', 'If a\'s left end is bigger than b\'s right end, some of a\'s left numbers do not belong among the k smallest.', 'A single comparison decides which half of the cut range to drop.', 'If the first check failed and this one did not, the other cross pair failed instead.', 'Steering a binary search by which condition broke.'),
    N(18, 'Moves the upper bound below the current cut.', 'a must give fewer numbers, so cuts from cutA upward are dropped.', 'hi becomes cutA − 1.', 'Setting hi = cutA would retest the same failing cut forever.', 'Shrinking a binary search range from above.'),
    N(20, 'Moves the lower bound above the current cut.', 'b\'s left end is too big, so a must give more numbers.', 'lo becomes cutA + 1.', 'Setting lo = cutA would retest the same failing cut forever.', 'Shrinking a binary search range from below.'),
  ],
  complexity: { time: 'O(log(min(m, n)))', space: 'O(1)', reason: 'Each pass halves the range of possible cuts in the shorter list; only a handful of numbers are stored.' },
  run(input, t) {
    let a = input.a;
    let b = input.b;
    const k = input.k;
    if (a.length > b.length) {
      [a, b] = [b, a];
      t.emit('swap', 2, `The first list was longer (${S(b.length)} > ${S(a.length)}): solve runs again with the lists swapped, so the shorter one is a.`, twoRows(a, b, () => 'plain'), [['k', k]]);
    } else {
      t.emit('short', 2, `a has ${S(a.length)} number(s) and b has ${S(b.length)}: a is not longer, so the search runs over a.`, twoRows(a, b, () => 'plain'), [['k', k]]);
    }
    const m = a.length;
    const n = b.length;
    t.emit('m', 3, `m = ${S(m)}: the shorter list a has ${S(m)} number(s).`, twoRows(a, b, () => 'plain'), [['m', m]]);
    t.emit('n', 4, `n = ${S(n)}: the longer list b has ${S(n)} number(s).`, twoRows(a, b, () => 'plain'), [['m', m], ['n', n]]);
    let lo = Math.max(0, k - n);
    t.emit('lo', 5, `lo = ${S(lo)}: a must give at least ${S(lo)} of the ${S(k)} smallest.`, twoRows(a, b, () => 'plain'), [['m', m], ['n', n], ['lo', lo]]);
    let hi = Math.min(k, m);
    t.emit('hi', 6, `hi = ${S(hi)}: a can give at most ${S(hi)} of the ${S(k)} smallest.`, twoRows(a, b, () => 'plain'), [['lo', lo], ['hi', hi]]);
    for (;;) {
      t.emit('loop', 7, `Possible cuts in a: ${S(lo)} to ${S(hi)}. Try the middle one.`, twoRows(a, b, () => 'plain'), [['lo', lo], ['hi', hi]]);
      const cutA = (lo + hi) >> 1;
      const cutB = k - cutA;
      const pic = (): Viz => twoRows(a, b, (r, c) => ((r === 0 ? c < cutA : c < cutB) ? 'on' : 'plain'));
      t.emit('cutA', 8, `cutA = ${S(cutA)}: the first ${S(cutA)} number(s) of a go on the left.`, pic(), [['lo', lo], ['hi', hi], ['cutA', cutA]]);
      t.emit('cutB', 9, `cutB = ${S(k)} − ${S(cutA)} = ${S(cutB)}: the first ${S(cutB)} number(s) of b go on the left.`, pic(), [['cutA', cutA], ['cutB', cutB]]);
      const leftA = cutA > 0 ? at(a, cutA - 1) : -Infinity;
      t.emit('leftA', 10, cutA > 0 ? `leftA = a[${S(cutA - 1)}] = ${S(leftA)}, the end of a's left part.` : "a's left part is empty: leftA = -Infinity.", pic(), [['cutA', cutA], ['cutB', cutB], ['leftA', leftA]]);
      const leftB = cutB > 0 ? at(b, cutB - 1) : -Infinity;
      t.emit('leftB', 11, cutB > 0 ? `leftB = b[${S(cutB - 1)}] = ${S(leftB)}, the end of b's left part.` : "b's left part is empty: leftB = -Infinity.", pic(), [['leftA', leftA], ['leftB', leftB]]);
      const rightA = cutA < m ? at(a, cutA) : Infinity;
      t.emit('rightA', 12, cutA < m ? `rightA = a[${S(cutA)}] = ${S(rightA)}, the start of a's right part.` : "a's right part is empty: rightA = Infinity.", pic(), [['leftA', leftA], ['leftB', leftB], ['rightA', rightA]]);
      const rightB = cutB < n ? at(b, cutB) : Infinity;
      const vars: Vars = [['leftA', leftA], ['leftB', leftB], ['rightA', rightA], ['rightB', rightB]];
      t.emit('rightB', 13, cutB < n ? `rightB = b[${S(cutB)}] = ${S(rightB)}, the start of b's right part.` : "b's right part is empty: rightB = Infinity.", pic(), vars);
      const ok = leftA <= rightB && leftB <= rightA;
      t.emit('check', 14, ok ? `${S(leftA)} ≤ ${S(rightB)} and ${S(leftB)} ≤ ${S(rightA)}: the left parts hold exactly the ${S(k)} smallest.` : `The cut is wrong: ${leftA > rightB ? `leftA ${S(leftA)} > rightB ${S(rightB)}` : `leftB ${S(leftB)} > rightA ${S(rightA)}`}.`, pic(), vars);
      if (ok) {
        const v = Math.max(leftA, leftB);
        t.emit('return', 15, `The larger left end, ${S(v)}, is the ${S(k)}-th smallest.`, pic(), [['answer', v]]);
        return v;
      }
      const tooMany = leftA > rightB;
      t.emit('which', 17, tooMany ? `leftA ${S(leftA)} > rightB ${S(rightB)}: a gave too many numbers.` : `leftB ${S(leftB)} > rightA ${S(rightA)}: a gave too few numbers.`, pic(), vars);
      if (tooMany) {
        hi = cutA - 1;
        t.emit('hi', 18, `hi = ${S(hi)}: only smaller cuts in a remain.`, pic(), [['lo', lo], ['hi', hi]]);
      } else {
        lo = cutA + 1;
        t.emit('lo', 20, `lo = ${S(lo)}: only larger cuts in a remain.`, pic(), [['lo', lo], ['hi', hi]]);
      }
    }
  },
  oracle({ a, b, k }) {
    // The k-th smallest is the smallest value v with at least k numbers ≤ v.
    const all = [...a, ...b];
    const cands = [...new Set(all)].sort((x, y) => x - y);
    for (const v of cands) if (all.filter((x) => x <= v).length >= k) return v;
    return -1;
  },
  format: S,
  teaching: {
    statement: 'Two lists of whole numbers are each sorted from smallest to largest. Treating them as one combined collection, find the number that would sit at position k (counting from 1) if all the numbers were laid out in order.',
    inputFormat: 'List a and list b, each 1–8 sorted numbers from 0 to 999 (repeats allowed), and k from 1 to the total count.',
    outputFormat: 'One number: the k-th smallest of all the numbers, e.g. 6.',
    intuition: 'The k smallest numbers are some prefix of a plus some prefix of b, with the two prefix lengths adding up to k. Only the split point is unknown, and whether a split is too far left or too far right can be read from the four numbers around it, so the split can be binary searched.',
    bruteForce: 'Join the lists and sort, then read index k − 1: O((m + n) log(m + n)) time and O(m + n) memory. Merging with two pointers and stopping after k takes improves that to O(k) time and O(1) memory.',
    optimal: 'Binary search how many numbers the shorter list contributes. For a guess cutA, b contributes k − cutA; the guess is right when both left ends are at most both right ends. Too big a left end in a means the guess is too high; otherwise it is too low. O(log(min(m, n))) time, O(1) memory.',
    edgeCases: ['k = 1 asks for the smaller of the two first numbers.', 'k equal to the combined length asks for the larger of the two last numbers.', 'One list may contribute nothing to the left part (an empty prefix), handled with -Infinity and Infinity.', 'Repeated values, inside a list or across both, still count separately.'],
    mistakes: ['Treating k as 0-based and returning the (k + 1)-th smallest.', 'Letting the cut in a range from 0 to m without the k − n lower bound, so the cut in b goes past its end.', 'Searching over the longer list, which can push cutB below 0.'],
    hints: ['The k smallest numbers form a prefix of a and a prefix of b. If you knew how many came from a, how many would come from b?', 'Given a guessed split, which two comparisons tell you it is right?', 'If the guess is wrong, which of the two comparisons failed tells you which way to move.'],
    interview: 'Mention the merge version first (O(k)), then the partition binary search on the shorter list with its bounds max(0, k − n) and min(k, m), and the -Infinity / Infinity sentinels for empty sides. It is the same idea as the median of two sorted arrays with k fixed to the middle.',
  },
  examples: [
    { name: 'k in the middle', raw: { a: '1, 5, 8, 12, 20', b: '3, 4, 9, 15', k: '5' }, why: 'The first list is longer, so the roles are swapped; the five smallest are 1, 3, 4, 5, 8 and the answer 8 comes from the first list (b after the swap).' },
    { name: 'k = 1', raw: { a: '7, 9', b: '2, 30, 41', k: '1' }, why: 'The smallest number overall: a gives nothing to the left part, so leftA is -Infinity.' },
    { name: 'k is the total', raw: { a: '10, 20, 30', b: '5, 6, 7, 8', k: '7' }, why: 'The largest number overall: both right parts are empty.' },
    { name: 'repeats across lists', raw: { a: '4, 4, 6', b: '4, 5, 5, 9', k: '4' }, why: 'Equal values in both lists still count separately: the sorted run is 4, 4, 4, 5, …, so the 4th is 5.' },
    { name: 'search must move', raw: { a: '1, 2, 3', b: '10, 11, 12, 13', k: '4' }, why: 'The first guess takes too few from a, so lo moves up before the right cut is found.' },
    { name: 'guess too high', raw: { a: '30, 40, 50', b: '1, 2, 3, 4', k: '3' }, why: 'The first guess takes too many from a, so hi moves down.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 8);
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.4 ? 20 : 999;
    const a = genSorted(rand, m, 0, hi, false);
    const b = genSorted(rand, n, 0, hi, false);
    const k = rand() < 0.15 ? 1 : rand() < 0.15 ? m + n : randInt(rand, 1, m + n);
    return { a: a.join(', '), b: b.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 154 · Minimise the largest gap between gas stations ─────────────────────────────

interface GasIn {
  readonly arr: number[];
  readonly k: number;
}

/** One column per section between neighbouring stations: its length, its pieces, each piece's length. */
function gasPic(arr: ReadonlyArray<number>, parts: ReadonlyArray<number> | null, cur: number | null = null, done = false): Viz {
  const gaps = arr.slice(1).map((v, i) => v - at(arr, i));
  const colLabels = gaps.map((_, i) => `${S(at(arr, i))}–${S(at(arr, i + 1))}`);
  const cells = [
    gaps.map(S),
    gaps.map((_, i) => (parts === null ? '' : S(at(parts, i)))),
    gaps.map((g, i) => (parts === null ? '' : dec(g / at(parts, i)))),
  ];
  const tone = (i: number): Tone => (i === cur ? 'on' : done ? 'done' : 'plain');
  const tones = cells.map((row) => row.map((_, i) => tone(i)));
  return gridViz(cells, { rowLabels: ['gap', 'pieces', 'each'], colLabels, tones, current: cur === null ? null : [2, cur], depsLabel: 'sections compared' });
}

const round6 = (x: number): number => Math.round(x * 1e6) / 1e6;

const gasBrute: Approach<GasIn, number> = {
  key: 'brute',
  name: 'Place stations one by one where it hurts most',
  idea: 'Add the k new stations one at a time, each into the section whose pieces are currently longest, splitting that section into equal pieces. It is correct, but every station rescans every section: O(k · n), which is too slow when k is large.',
  listing: `function solve({ arr, k }) {
  const parts = new Array(arr.length - 1).fill(1);
  for (let s = 0; s < k; s++) {
    let pick = 0;
    for (let i = 1; i < parts.length; i++) {
      const now = (arr[i + 1] - arr[i]) / parts[i];
      if (now > (arr[pick + 1] - arr[pick]) / parts[pick]) {
        pick = i;
      }
    }
    parts[pick]++;
  }
  let best = 0;
  for (let i = 0; i < parts.length; i++) {
    best = Math.max(best, (arr[i + 1] - arr[i]) / parts[i]);
  }
  return Math.round(best * 1e6) / 1e6;
}`,
  syntaxLines: [9, 10, 12, 16, 18],
  notes: [
    N(1, 'Declares solve, which returns the smallest possible largest gap after adding k stations.', 'The playground and the tests call solve with the station positions and k.', 'The input object is destructured so arr and k can be used by name.', 'This version places stations one at a time; the optimal one guesses the answer and checks it.', 'Greedy placement problems with a small number of items.'),
    N(2, 'Gives every section between neighbouring stations one piece to start with.', 'A section split by p − 1 new stations into p equal pieces has pieces of gap / p.', 'An array with one count per section, all set to 1.', 'Storing each station position would also work but only the counts matter.', 'Tracking how a resource is shared among buckets.'),
    N(3, 'Places the k new stations one at a time.', 'Each station goes where it lowers the current worst piece.', 's counts the stations placed so far, from 0 to k − 1.', 'Placing all k at once needs a formula; one at a time is easy to trust.', 'Greedy loops that commit one choice per round.'),
    N(4, 'Starts by assuming section 0 has the longest pieces.', 'The scan below replaces it whenever a longer piece is found.', 'pick holds the index of the worst section seen so far.', 'Starting from -1 would need an extra check for "nothing yet".', 'Finding the position of a maximum.'),
    N(5, 'Walks every other section to compare it with the current pick.', 'The longest pieces can be in any section.', 'i runs from 1 to the last section.', 'A priority queue finds the worst section in O(log n) per station instead of O(n).', 'A linear scan for a maximum.'),
    N(6, 'Computes the piece length in section i.', 'Its gap is shared equally among parts[i] pieces.', 'The gap arr[i + 1] − arr[i] divided by the piece count.', 'Comparing gap × other count across sections avoids division but is harder to read.', 'Turning a total and a count into an average size.'),
    N(7, 'Asks whether section i has longer pieces than the current pick.', 'The new station must go where the pieces are longest to bring the maximum down.', 'The pick\'s piece length is recomputed the same way and compared with >.', 'Using >= would pick a later section on ties; either choice gives the same answer.', 'Keeping the arg-max during a scan.'),
    N(8, 'Makes section i the new pick.', 'Its pieces are the longest seen so far.', 'A plain assignment of the index.', 'Storing the length too would save a recomputation at the cost of a variable.', 'Updating the arg-max.'),
    N(11, 'Adds the station to the picked section: one more piece.', 'One more station splits that section into one more equal piece.', 'The count for that section goes up by one.', 'The station\'s exact position never needs storing; equal pieces are best.', 'Committing a greedy choice.'),
    N(13, 'Starts the answer at 0 before reading the final pieces.', 'The answer is the longest piece once all stations are placed.', 'Every piece length is positive, so 0 is a safe starting value.', '-Infinity also works; 0 reads more naturally for a length.', 'Starting a running maximum.'),
    N(14, 'Walks every section once more.', 'The longest piece can be in any section.', 'i runs over all sections.', 'Tracking the maximum during placement is possible but harder to get right.', 'A final pass to read off a result.'),
    N(15, 'Keeps the longest piece length seen.', 'The largest gap after placement is the longest piece in any section.', 'Math.max of the running answer and this section\'s piece length.', 'Sorting the lengths to take the last is slower for no gain.', 'A running maximum.'),
    N(17, 'Returns the answer rounded to 6 decimal places.', 'The answer is a real number; rounding makes the printed result the same on every run and every method.', 'Multiply by a million, round to a whole number, divide back.', 'toFixed(6) gives text rather than a number; the output here stays numeric.', 'Reporting real-valued answers to a fixed precision.'),
  ],
  complexity: { time: 'O(k · n)', space: 'O(n)', reason: 'Each of the k stations scans all n − 1 sections; one piece count is stored per section.' },
  run({ arr, k }, t) {
    const parts: number[] = arr.slice(1).map(() => 1);
    const gap = (i: number): number => at(arr, i + 1) - at(arr, i);
    t.emit('parts', 2, `${S(parts.length)} section(s) between neighbouring stations, each one piece for now.`, gasPic(arr, parts), [['parts', parts]]);
    for (let s = 0; s < k; s++) {
      let pick = 0;
      t.emit('station', 3, `Station ${S(s + 1)} of ${S(k)}: find the section with the longest pieces.`, gasPic(arr, parts), [['s', s], ['parts', parts]]);
      t.emit('pick', 4, `Start with section 0 (${S(gap(0))} in ${S(at(parts, 0))} piece(s) of ${dec(gap(0) / at(parts, 0))}).`, gasPic(arr, parts, 0), [['s', s], ['pick', pick]]);
      t.emit('scan', 5, parts.length > 1 ? 'Compare every other section against the current pick.' : 'There is only one section, so it is the pick.', gasPic(arr, parts, pick), [['s', s], ['pick', pick]]);
      for (let i = 1; i < parts.length; i++) {
        const now = gap(i) / at(parts, i);
        t.emit('len', 6, `Section ${S(i)}: ${S(gap(i))} in ${S(at(parts, i))} piece(s) gives ${dec(now)} each.`, gasPic(arr, parts, i), [['s', s], ['pick', pick], ['i', i], ['now', now]]);
        const cur = gap(pick) / at(parts, pick);
        const worse = now > cur;
        t.emit('cmp', 7, worse ? `${dec(now)} > ${dec(cur)}: section ${S(i)} has longer pieces.` : `${dec(now)} ≤ ${dec(cur)}: section ${S(pick)} stays the pick.`, gasPic(arr, parts, i), [['s', s], ['pick', pick], ['i', i], ['now', now]]);
        if (worse) {
          pick = i;
          t.emit('repick', 8, `pick = ${S(i)}: the worst section so far.`, gasPic(arr, parts, i), [['s', s], ['pick', pick]]);
        }
      }
      parts[pick] = at(parts, pick) + 1;
      t.emit('place', 11, `Station ${S(s + 1)} goes into section ${S(pick)}: now ${S(at(parts, pick))} pieces of ${dec(gap(pick) / at(parts, pick))}.`, gasPic(arr, parts, pick), [['s', s], ['parts', parts]]);
    }
    let best = 0;
    t.emit('best', 13, 'All stations placed. best = 0 before reading the longest piece.', gasPic(arr, parts), [['parts', parts], ['best', best]]);
    t.emit('final', 14, 'Read the piece length of every section.', gasPic(arr, parts), [['best', best]]);
    for (let i = 0; i < parts.length; i++) {
      best = Math.max(best, gap(i) / at(parts, i));
      t.emit('max', 15, `Section ${S(i)} has pieces of ${dec(gap(i) / at(parts, i))}; best = ${dec(best)}.`, gasPic(arr, parts, i), [['i', i], ['best', best]]);
    }
    const ans = round6(best);
    t.emit('return', 17, `The largest gap is ${ans.toFixed(6)} (rounded to 6 decimals).`, gasPic(arr, parts, null, true), [['answer', ans]]);
    return ans;
  },
};

export const minMaxGasDistance: AlgorithmDef<GasIn, number> = {
  id: 'min-max-gas-distance',
  title: 'Minimise the largest gap between gas stations',
  source: credit(165, 'Minimize Max Distance to Gas Station', 154, 'minimise-max-distance-to-gas-stations'),
  family: 'search-sort',
  catalogueIds: ['t0165'],
  fields: [
    { name: 'arr', label: 'Station positions', hint: 'Whole numbers 0 to 99 in strictly increasing order, commas or spaces between. 2 to 8 of them.' },
    { name: 'k', label: 'k (new stations)', hint: 'How many stations to add: a whole number from 0 to 10.' },
  ],
  limits: '2–8 strictly increasing positions from 0 to 99; k from 0 to 10. The answer is rounded to 6 decimal places (the original accepts any answer within 10^-6, and allows up to 5000 positions up to 10^9 and k up to 10^5).',
  parse(raw) {
    const arr = sortedList(raw['arr'], 'arr', { min: 2, max: 8, lo: 0, hi: 99, strict: true });
    if (!arr.ok) return arr;
    const k = intValue(raw['k'], 'k', 0, 10);
    if (!k.ok) return k;
    return { ok: true, input: { arr: arr.input, k: k.input } };
  },
  optimalName: 'Binary search on the answer, then snap to the exact gap',
  approaches: [gasBrute],
  listing: `function solve({ arr, k }) {
  let lo = 0;
  let hi = 0;
  for (let i = 1; i < arr.length; i++) {
    hi = Math.max(hi, arr[i] - arr[i - 1]);
  }
  while (hi - lo > 1e-6) {
    const mid = (lo + hi) / 2;
    let need = 0;
    for (let i = 1; i < arr.length; i++) {
      need += Math.ceil((arr[i] - arr[i - 1]) / mid) - 1;
    }
    if (need <= k) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  let best = 0;
  for (let i = 1; i < arr.length; i++) {
    const gap = arr[i] - arr[i - 1];
    best = Math.max(best, gap / Math.ceil(gap / hi));
  }
  return Math.round(best * 1e6) / 1e6;
}`,
  syntaxLines: [6, 12, 15, 17, 18, 23, 25],
  notes: [
    N(1, 'Declares solve, which returns the smallest possible largest gap after adding k stations.', 'The playground and the tests call solve with the station positions and k.', 'The input object is destructured so arr and k can be used by name.', 'Placing stations one by one costs O(k · n); guessing the answer costs O(n · log(range / precision)).', 'Minimise-the-maximum problems with a checkable guess.'),
    N(2, 'Starts the low end of the answer range at 0.', 'No gap can be shorter than 0, so the answer is above lo.', 'A plain number; it will always be a length that is too short.', 'Starting at the smallest gap also works but needs another loop.', 'Bounding a binary search on a real-valued answer.'),
    N(3, 'Starts the high end at 0, to be raised to the widest gap.', 'With no new stations the answer is the widest gap, so that length is always reachable.', 'The loop below raises it with Math.max.', '-Infinity would work equally; every gap is at least 1 here.', 'Bounding a binary search on a real-valued answer.'),
    N(4, 'Walks every section between neighbouring stations.', 'The widest one sets the starting upper bound.', 'i runs from 1, comparing each station with the one before it.', 'Reduce over the gaps does the same in one expression.', 'A linear scan for a maximum.'),
    N(5, 'Raises hi to this section\'s gap if it is wider.', 'hi must end as the widest existing gap.', 'Math.max of hi and arr[i] − arr[i − 1].', 'Sorting the gaps to take the last one is slower for no gain.', 'A running maximum.'),
    N(7, 'Keeps halving while the range is wider than one millionth.', 'The true answer lies in (lo, hi]; once the range is tiny, hi is extremely close to it.', 'A real-valued binary search stops on width, not on lo > hi.', 'A fixed number of passes (say 60) also works and is common.', 'Binary search over real numbers.'),
    N(8, 'Guesses the middle length mid.', 'Checking the middle halves the range whichever way the check goes.', 'A plain average; no rounding, because lengths are real numbers.', 'Rounding mid to a whole number would miss fractional answers like 0.5.', 'Binary search over real numbers.'),
    N(9, 'Starts counting the stations needed so that no gap exceeds mid.', 'If that count is at most k, mid is reachable.', 'need starts at 0 and adds each section\'s share.', 'Stopping as soon as need passes k saves time on large inputs.', 'Feasibility checks for a guessed answer.'),
    N(10, 'Walks every section to count the stations it needs.', 'Every section must be split finely enough on its own.', 'i runs from 1 to the last station.', 'There is no shortcut: each section needs its own count.', 'Summing a per-item cost.'),
    N(11, 'Adds the stations this section needs for pieces of at most mid.', 'A gap g needs ceil(g / mid) pieces, which is ceil(g / mid) − 1 new stations.', 'Math.ceil rounds the piece count up; subtracting 1 turns pieces into stations.', 'Using Math.floor(g / mid) is wrong when g divides exactly by mid.', 'Counting how many containers of a fixed size are needed.'),
    N(13, 'Checks whether mid is reachable with k stations.', 'If it is, the answer is mid or smaller; if not, the answer is bigger.', 'A comparison of the count with the budget k.', 'Checking need < k would wrongly reject guesses that use exactly k stations.', 'The decision step of binary search on the answer.'),
    N(14, 'Moves hi down to mid.', 'mid is reachable, so the best answer is at most mid.', 'hi always stays a reachable length.', 'Moving hi to mid − 1 makes no sense for real numbers.', 'Shrinking a search range from above.'),
    N(16, 'Moves lo up to mid.', 'mid is not reachable, so the answer is bigger than mid.', 'lo always stays an unreachable length.', 'Moving lo to mid + 1 would jump past fractional answers.', 'Shrinking a search range from below.'),
    N(19, 'Starts the exact answer at 0 before snapping.', 'hi is within a millionth above the true answer; the true answer is some gap divided by a whole piece count.', 'best will become the largest piece length when each section uses the piece counts hi needs.', 'Returning hi directly gives a value that depends on how the halving went.', 'Turning an approximate search result into an exact one.'),
    N(20, 'Walks every section once more.', 'Each section\'s pieces under hi\'s plan give one candidate length.', 'i runs from 1 to the last station.', 'Keeping the counts from the last check works only if hi was the last mid tested.', 'A final pass to read off a result.'),
    N(21, 'Reads this section\'s gap.', 'It is divided into equal pieces below.', 'The difference of two neighbouring positions.', 'Precomputing all gaps once would save a subtraction per pass.', 'Working with differences of sorted positions.'),
    N(22, 'Keeps the longest piece when this section is split as hi requires.', 'These counts use at most k stations, so their longest piece is reachable and is the exact answer.', 'ceil(gap / hi) pieces, each of length gap divided by that count.', 'The answer is always one gap divided by a whole number, which this reads exactly.', 'Snapping an approximate answer onto its exact form.'),
    N(24, 'Returns the answer rounded to 6 decimal places.', 'Rounding makes the printed result identical across methods and runs.', 'Multiply by a million, round, divide back.', 'toFixed(6) gives text rather than a number; the output here stays numeric.', 'Reporting real-valued answers to a fixed precision.'),
  ],
  complexity: { time: 'O(n · log(G / ε))', space: 'O(1)', reason: 'Each halving step scans the n − 1 sections; the range G (widest gap) halves until it is narrower than ε = 10^-6.' },
  run({ arr, k }, t) {
    let lo = 0;
    t.emit('lo', 2, 'lo = 0: no answer can be shorter than this.', gasPic(arr, null), [['lo', lo]]);
    let hi = 0;
    t.emit('hi', 3, 'hi = 0 for now; it becomes the widest gap.', gasPic(arr, null), [['lo', lo], ['hi', hi]]);
    t.emit('widest', 4, 'Find the widest section between neighbouring stations.', gasPic(arr, null), [['lo', lo], ['hi', hi]]);
    for (let i = 1; i < arr.length; i++) {
      hi = Math.max(hi, at(arr, i) - at(arr, i - 1));
      t.emit('max', 5, `Section ${S(i - 1)} is ${S(at(arr, i) - at(arr, i - 1))} long; hi = ${S(hi)}.`, gasPic(arr, null, i - 1), [['i', i], ['hi', hi]]);
    }
    for (;;) {
      const go = hi - lo > 1e-6;
      t.emit('range', 7, go ? `The answer lies between ${dec(lo)} and ${dec(hi)}: keep halving.` : `lo and hi are within a millionth (hi = ${dec(hi)}): stop halving.`, gasPic(arr, null), [['lo', lo], ['hi', hi]]);
      if (!go) break;
      const mid = (lo + hi) / 2;
      t.emit('mid', 8, `Guess mid = ${dec(mid)}: can every piece be at most this long?`, gasPic(arr, null), [['lo', lo], ['hi', hi], ['mid', mid]]);
      let need = 0;
      t.emit('need', 9, 'need = 0 stations counted so far for this guess.', gasPic(arr, null), [['mid', mid], ['need', need]]);
      const pieces = arr.slice(1).map((v, i) => Math.ceil((v - at(arr, i)) / mid));
      t.emit('count', 10, `Count the stations each section needs for pieces of at most ${dec(mid)}.`, gasPic(arr, pieces), [['mid', mid], ['need', need]]);
      for (let i = 1; i < arr.length; i++) {
        const add = Math.ceil((at(arr, i) - at(arr, i - 1)) / mid) - 1;
        need += add;
        t.emit('add', 11, `Section ${S(i - 1)} (${S(at(arr, i) - at(arr, i - 1))}) needs ${S(add)} station(s); need = ${S(need)}.`, gasPic(arr, pieces, i - 1), [['i', i], ['mid', mid], ['need', need]]);
      }
      const ok = need <= k;
      t.emit('check', 13, ok ? `need ${S(need)} ≤ k ${S(k)}: ${dec(mid)} is reachable.` : `need ${S(need)} > k ${S(k)}: ${dec(mid)} is too short.`, gasPic(arr, pieces), [['mid', mid], ['need', need], ['k', k]]);
      if (ok) {
        hi = mid;
        t.emit('down', 14, `hi = ${dec(hi)}: the answer is at most this.`, gasPic(arr, pieces), [['lo', lo], ['hi', hi]]);
      } else {
        lo = mid;
        t.emit('up', 16, `lo = ${dec(lo)}: the answer is longer than this.`, gasPic(arr, pieces), [['lo', lo], ['hi', hi]]);
      }
    }
    let best = 0;
    const plan = arr.slice(1).map((v, i) => Math.ceil((v - at(arr, i)) / hi));
    t.emit('snap', 19, `best = 0; now split each section into the pieces hi = ${dec(hi)} needs and read the exact longest piece.`, gasPic(arr, plan), [['hi', hi], ['best', best]]);
    t.emit('walk', 20, 'Walk every section once more.', gasPic(arr, plan), [['hi', hi], ['best', best]]);
    for (let i = 1; i < arr.length; i++) {
      const gap = at(arr, i) - at(arr, i - 1);
      t.emit('gap', 21, `Section ${S(i - 1)} is ${S(gap)} long.`, gasPic(arr, plan, i - 1), [['i', i], ['gap', gap], ['best', best]]);
      best = Math.max(best, gap / Math.ceil(gap / hi));
      t.emit('piece', 22, `${S(gap)} in ${S(Math.ceil(gap / hi))} piece(s) gives ${dec(gap / Math.ceil(gap / hi))} each; best = ${dec(best)}.`, gasPic(arr, plan, i - 1), [['i', i], ['gap', gap], ['best', best]]);
    }
    const ans = round6(best);
    t.emit('return', 24, `The smallest possible largest gap is ${ans.toFixed(6)} (rounded to 6 decimals).`, gasPic(arr, plan, null, true), [['answer', ans]]);
    return ans;
  },
  oracle({ arr, k }) {
    // The answer is always some gap g divided by a whole piece count c (1 ≤ c ≤ k + 1). Try each
    // candidate and keep the smallest one whose stations, counted in whole numbers, fit in k.
    const gaps = arr.slice(1).map((v, i) => v - at(arr, i));
    let bg = 0;
    let bc = 1;
    let found = false;
    for (const g of gaps) {
      for (let c = 1; c <= k + 1; c++) {
        // Pieces of length g / c: a gap x needs ceil(x · c / g) pieces.
        const used = gaps.reduce((s, x) => s + Math.floor((x * c + g - 1) / g) - 1, 0);
        if (used <= k && (!found || g * bc < bg * c)) {
          bg = g;
          bc = c;
          found = true;
        }
      }
    }
    return round6(bg / bc);
  },
  format: (x) => x.toFixed(6),
  teaching: {
    statement: 'Gas stations stand at whole-number positions along a road, listed in increasing order. You may build k more stations anywhere, including between whole numbers. Place them so that the longest distance between two neighbouring stations is as small as possible, and report that distance.',
    inputFormat: 'Station positions: 2–8 strictly increasing whole numbers from 0 to 99. k: how many stations to add, 0 to 10.',
    outputFormat: 'The smallest possible largest gap, rounded to 6 decimal places, e.g. 0.500000.',
    intuition: 'For a guessed largest gap D it is easy to count the stations needed: a section of length g needs ceil(g / D) − 1. Bigger guesses never need more stations, so the smallest reachable D can be binary searched. Because the true answer is always a gap divided by a whole number, the final guess can be snapped onto it exactly.',
    bruteForce: 'Add the stations one at a time, each into the section whose equal pieces are currently longest: O(k · n). A priority queue of sections speeds the "find the longest" step to O(log n) per station.',
    optimal: 'Binary search the answer D on real numbers between 0 and the widest gap, counting needed stations for each guess, until the range is under 10^-6. Then split each section into ceil(g / hi) pieces and take the longest piece: that is the exact answer. O(n · log(G / ε)) time, O(1) memory.',
    edgeCases: ['k = 0: nothing is added and the answer is the widest existing gap.', 'Two stations only: one section split into k + 1 equal pieces.', 'Answers are often fractions such as 0.5 or 5.666667, never whole numbers only.', 'Several sections can tie for the longest pieces.'],
    mistakes: ['Binary searching over whole numbers only, which misses fractional answers.', 'Counting stations as ceil(g / D) instead of ceil(g / D) − 1, or as floor(g / D), which is wrong when D divides g exactly.', 'Stopping on lo > hi as for integers, so a real-valued search never ends.'],
    hints: ['If someone gave you a target largest gap D, how many stations would one section of length g need?', 'If D is reachable, is every bigger D reachable too?', 'The answer is always some gap divided into equal pieces. How can that help you report it exactly?'],
    interview: 'Show the greedy one-at-a-time version, mention the heap improvement, then binary search on the answer with the station-count check. Note the precision choice (TUF accepts answers within 10^-6) and that the result can be snapped to an exact gap / pieces value.',
  },
  examples: [
    { name: 'three sections', raw: { arr: '0, 10, 13, 30', k: '3' }, why: 'Stations go to the 17-long section twice and the 10-long one once: the answer is 17 / 3 = 5.666667.' },
    { name: 'evenly spaced', raw: { arr: '1, 2, 3, 4, 5, 6, 7, 8', k: '7' }, why: 'Seven sections of 1 and seven stations: every section is halved, so the answer is 0.5.' },
    { name: 'k = 0', raw: { arr: '3, 7, 20', k: '0' }, why: 'Nothing is added, so the answer is the widest existing gap, 13.' },
    { name: 'two stations', raw: { arr: '5, 6', k: '4' }, why: 'One section split into five equal pieces of 0.2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const hi = rand() < 0.4 ? 30 : 99;
    const arr = genSorted(rand, n, 0, hi, true);
    const k = rand() < 0.15 ? 0 : randInt(rand, 0, 10);
    return { arr: arr.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 155 · Split array, smallest largest sum ─────────────────────────────

interface SplitIn {
  readonly nums: number[];
  readonly k: number;
}

const splitPic = (nums: ReadonlyArray<number>, start: number, i: number | null): Viz =>
  arrayViz(nums, { range: i === null ? null : [start, i], highlight: i === null ? [] : [i], marks: i === null ? {} : { i } });

const splitBrute: Approach<SplitIn, number> = {
  key: 'brute',
  name: 'Try every cap from the largest number up',
  idea: 'The answer lies between the largest number and the total. Try each cap in turn and count how many parts a left-to-right fill needs; the first cap that needs at most k parts is the answer. Every check is O(n), but there can be total − max + 1 checks.',
  listing: `function solve({ nums, k }) {
  const max = Math.max(...nums);
  const total = nums.reduce((s, x) => s + x, 0);
  for (let cap = max; cap <= total; cap++) {
    let parts = 1;
    let sum = 0;
    for (const x of nums) {
      if (sum + x > cap) {
        parts++;
        sum = x;
      } else {
        sum += x;
      }
    }
    if (parts <= k) return cap;
  }
}`,
  syntaxLines: [11, 13, 14, 16, 17],
  notes: [
    N(1, 'Declares solve, which returns the smallest possible largest part sum.', 'The playground and the tests call solve with the numbers and k.', 'The input object is destructured so nums and k can be used by name.', 'This version tries every cap; the optimal one binary searches the cap.', 'Minimise-the-maximum problems with a checkable guess.'),
    N(2, 'Finds the largest number.', 'Every number sits in some part, so no cap below the largest number can work.', 'Math.max with the list spread into arguments.', 'A loop finds the same value; spreading is fine for short lists.', 'Lower bounds for answers on a range.'),
    N(3, 'Adds up all the numbers.', 'With one part holding everything the largest sum is the total, so a cap of total always works.', 'reduce keeps a running sum starting from 0.', 'A for loop does the same with a separate variable.', 'Upper bounds for answers on a range.'),
    N(4, 'Tries every cap from the largest number up to the total.', 'The first cap that works is the smallest one, which is the answer.', 'cap rises by one each pass; the cap equal to the total always works, so the loop always returns.', 'Binary searching the caps instead takes log(total − max) checks.', 'Linear search over a range of candidate answers.'),
    N(5, 'Starts the part count at 1.', 'The first number always opens the first part.', 'A plain counter.', 'Starting at 0 and counting on the first number needs an extra case.', 'Counting groups while filling them greedily.'),
    N(6, 'Starts the current part\'s sum at 0.', 'Numbers are added to the current part until the cap would be passed.', 'A running total kept for the open part.', 'Tracking the start index instead works but needs the sums recomputed.', 'Greedy filling of buckets in order.'),
    N(7, 'Walks the numbers from left to right.', 'Parts must be contiguous, so numbers are placed in order.', 'for...of reads each value once.', 'An index loop works the same and shows positions.', 'Greedy single passes.'),
    N(8, 'Asks whether adding x would push the current part over the cap.', 'Filling each part as far as possible gives the fewest parts for this cap.', 'A comparison of the would-be sum with cap.', 'Using >= would close parts that exactly reach the cap, using too many.', 'Greedy bucket filling with a capacity.'),
    N(9, 'Opens a new part.', 'x does not fit in the current one.', 'The part counter goes up by one.', 'Recording cut positions is only needed to print the split.', 'Counting buckets used.'),
    N(10, 'Starts the new part with x.', 'x is the first number of the new part.', 'The running sum restarts at x, not 0.', 'Restarting at 0 would forget to count x.', 'Resetting an accumulator for a new group.'),
    N(12, 'Adds x to the current part.', 'It fits under the cap.', 'The running sum grows by x.', 'Nothing simpler keeps the part sum.', 'A running total kept for the open part.'),
    N(15, 'Returns cap if the fill needed at most k parts.', 'Fewer than k parts can always be split further without raising the largest sum, so at most k is enough.', 'A one-line check and return inside the cap loop.', 'Requiring exactly k parts would reject caps that are in fact reachable.', 'Returning the first candidate that passes a test.'),
  ],
  complexity: { time: 'O(n · (total − max + 1))', space: 'O(1)', reason: 'Each of up to total − max + 1 caps is checked by one pass over the n numbers; only counters are stored.' },
  run({ nums, k }, t) {
    const max = Math.max(...nums);
    t.emit('max', 2, `max = ${S(max)}: no cap below the largest number can work.`, arrayViz(nums), [['max', max]]);
    const total = nums.reduce((s, x) => s + x, 0);
    t.emit('total', 3, `total = ${S(total)}: one part holding everything always works.`, arrayViz(nums), [['max', max], ['total', total]]);
    for (let cap = max; cap <= total; cap++) {
      t.emit('cap', 4, `Try cap = ${S(cap)}.`, arrayViz(nums), [['cap', cap]]);
      let parts = 1;
      t.emit('parts', 5, 'parts = 1: the first part is open.', arrayViz(nums), [['cap', cap], ['parts', parts]]);
      let sum = 0;
      t.emit('sum', 6, 'sum = 0: the open part is empty.', arrayViz(nums), [['cap', cap], ['parts', parts], ['sum', sum]]);
      t.emit('walk', 7, 'Place the numbers from left to right.', arrayViz(nums), [['cap', cap], ['parts', parts], ['sum', sum]]);
      let start = 0;
      for (let i = 0; i < nums.length; i++) {
        const x = at(nums, i);
        const over = sum + x > cap;
        t.emit('fits?', 8, over ? `${S(sum)} + ${S(x)} = ${S(sum + x)} > ${S(cap)}: x does not fit.` : `${S(sum)} + ${S(x)} = ${S(sum + x)} ≤ ${S(cap)}: x fits.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum], ['x', x]]);
        if (over) {
          parts++;
          start = i;
          t.emit('new', 9, `parts = ${S(parts)}: a new part opens at index ${S(i)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
          sum = x;
          t.emit('reset', 10, `sum = ${S(x)}: the new part starts with ${S(x)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
        } else {
          sum += x;
          t.emit('add', 12, `x fits: sum = ${S(sum)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
        }
      }
      const ok = parts <= k;
      t.emit('check', 15, ok ? `${S(parts)} part(s) ≤ k = ${S(k)}: cap ${S(cap)} works and is the smallest that does.` : `${S(parts)} parts > k = ${S(k)}: cap ${S(cap)} is too small.`, arrayViz(nums), [['cap', cap], ['parts', parts]]);
      if (ok) return cap;
    }
    return total;
  },
};

export const splitArrayLargestSum: AlgorithmDef<SplitIn, number> = {
  id: 'split-array-largest-sum',
  title: 'Split an array into k parts with the smallest largest sum',
  source: credit(309, 'Split array - largest sum', 155, 'split-array---largest-sum'),
  family: 'search-sort',
  catalogueIds: ['t0309'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 12, commas or spaces between. 1 to 8 of them.' },
    { name: 'k', label: 'k (parts)', hint: 'How many contiguous parts: a whole number from 1 to the count of numbers.' },
  ],
  limits: '1–8 numbers from 1 to 12; k from 1 to the count of numbers. (The original allows up to 10^4 numbers up to 10^4; small values keep the try-every-cap version short.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 12 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, nums.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  optimalName: 'Binary search on the cap',
  approaches: [splitBrute],
  listing: `function solve({ nums, k }) {
  let lo = Math.max(...nums);
  let hi = nums.reduce((s, x) => s + x, 0);
  while (lo < hi) {
    const cap = Math.floor((lo + hi) / 2);
    let parts = 1;
    let sum = 0;
    for (const x of nums) {
      if (sum + x > cap) {
        parts++;
        sum = x;
      } else {
        sum += x;
      }
    }
    if (parts <= k) {
      hi = cap;
    } else {
      lo = cap + 1;
    }
  }
  return lo;
}`,
  syntaxLines: [12, 14, 15, 18, 20, 21, 23],
  notes: [
    N(1, 'Declares solve, which returns the smallest possible largest part sum.', 'The playground and the tests call solve with the numbers and k.', 'The input object is destructured so nums and k can be used by name.', 'Trying every cap costs O(n · range); halving the range costs O(n · log range).', 'Minimise-the-maximum problems: book allocation, painters, shipping capacity.'),
    N(2, 'Starts the low end at the largest number.', 'No cap below the largest number can hold it.', 'Math.max with the list spread into arguments.', 'Starting at 1 works but wastes a few halvings.', 'Lower bounds for binary search on the answer.'),
    N(3, 'Starts the high end at the total.', 'A cap equal to the total always works with one part.', 'reduce adds every number starting from 0.', 'Any value at least the total works; the total is the tightest safe one.', 'Upper bounds for binary search on the answer.'),
    N(4, 'Keeps halving while more than one cap is possible.', 'When lo meets hi, that single cap is the answer.', 'hi always works and every cap below lo fails, so lo < hi means work remains.', 'A lo <= hi loop with a saved answer is the other common style.', 'Binary search for the first value that passes a test.'),
    N(5, 'Tries the middle cap.', 'Whichever way the check goes, half the range is dropped.', 'Math.floor keeps cap a whole number and below hi when lo < hi.', 'Rounding up would make hi = cap loop forever when hi = lo + 1.', 'Binary search midpoints.'),
    N(6, 'Starts the part count at 1.', 'The first number always opens the first part.', 'A plain counter.', 'Starting at 0 and counting on the first number needs an extra case.', 'Counting groups while filling them greedily.'),
    N(7, 'Starts the current part\'s sum at 0.', 'Numbers are added to the current part until the cap would be passed.', 'A running total kept for the open part.', 'Tracking the start index instead works but needs the sums recomputed.', 'Greedy filling of buckets in order.'),
    N(8, 'Walks the numbers from left to right.', 'Parts must be contiguous, so numbers are placed in order.', 'for...of reads each value once.', 'An index loop works the same and shows positions.', 'Greedy single passes.'),
    N(9, 'Asks whether adding x would push the current part over the cap.', 'Filling each part as far as possible gives the fewest parts for this cap.', 'A comparison of the would-be sum with cap.', 'Using >= would close parts that exactly reach the cap, using too many.', 'Greedy bucket filling with a capacity.'),
    N(10, 'Opens a new part.', 'x does not fit in the current one.', 'The part counter goes up by one.', 'Stopping early once parts passes k would save time on large inputs.', 'Counting buckets used.'),
    N(11, 'Starts the new part with x.', 'x is the first number of the new part.', 'The running sum restarts at x, not 0.', 'Restarting at 0 would forget to count x.', 'Resetting an accumulator for a new group.'),
    N(13, 'Adds x to the current part.', 'It fits under the cap.', 'The running sum grows by x.', 'Nothing simpler keeps the part sum.', 'A running total kept for the open part.'),
    N(16, 'Checks whether this cap needs at most k parts.', 'Bigger caps never need more parts, so the result tells which half holds the answer.', 'A comparison of the part count with k.', 'Requiring exactly k parts would break the monotone test.', 'The decision step of binary search on the answer.'),
    N(17, 'Moves hi down to cap.', 'cap works, so the answer is cap or smaller.', 'hi = cap, not cap − 1, because cap itself may be the answer.', 'Saving cap in a separate answer variable is the lo <= hi style.', 'Shrinking a search range while keeping a valid answer.'),
    N(19, 'Moves lo above cap.', 'cap needs too many parts, so the answer is bigger.', 'lo = cap + 1 drops cap and everything below.', 'lo = cap could loop forever when lo and hi are neighbours.', 'Shrinking a search range from below.'),
    N(22, 'Returns lo, the smallest cap that works.', 'lo = hi and hi has always been a working cap.', 'A plain return once the range has one value left.', 'Returning hi is the same here because they are equal.', 'The end of a first-true binary search.'),
  ],
  complexity: { time: 'O(n · log(total − max))', space: 'O(1)', reason: 'Each halving step runs one O(n) greedy pass; the range of caps halves about log(total − max) times.' },
  run({ nums, k }, t) {
    let lo = Math.max(...nums);
    t.emit('lo', 2, `lo = ${S(lo)}: no cap below the largest number can work.`, arrayViz(nums), [['lo', lo]]);
    let hi = nums.reduce((s, x) => s + x, 0);
    t.emit('hi', 3, `hi = ${S(hi)}: a cap of the total always works.`, arrayViz(nums), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const go = lo < hi;
      t.emit('range', 4, go ? `Caps ${S(lo)} to ${S(hi)} are still possible.` : `lo = hi = ${S(lo)}: one cap is left.`, arrayViz(nums), [['lo', lo], ['hi', hi]]);
      if (!go) break;
      const cap = Math.floor((lo + hi) / 2);
      t.emit('cap', 5, `Try cap = ${S(cap)}, the middle of the range.`, arrayViz(nums), [['lo', lo], ['hi', hi], ['cap', cap]]);
      let parts = 1;
      t.emit('parts', 6, 'parts = 1: the first part is open.', arrayViz(nums), [['cap', cap], ['parts', parts]]);
      let sum = 0;
      t.emit('sum', 7, 'sum = 0: the open part is empty.', arrayViz(nums), [['cap', cap], ['parts', parts], ['sum', sum]]);
      t.emit('walk', 8, 'Place the numbers from left to right.', arrayViz(nums), [['cap', cap], ['parts', parts], ['sum', sum]]);
      let start = 0;
      for (let i = 0; i < nums.length; i++) {
        const x = at(nums, i);
        const over = sum + x > cap;
        t.emit('fits?', 9, over ? `${S(sum)} + ${S(x)} = ${S(sum + x)} > ${S(cap)}: x does not fit.` : `${S(sum)} + ${S(x)} = ${S(sum + x)} ≤ ${S(cap)}: x fits.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum], ['x', x]]);
        if (over) {
          parts++;
          start = i;
          t.emit('new', 10, `parts = ${S(parts)}: a new part opens at index ${S(i)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
          sum = x;
          t.emit('reset', 11, `sum = ${S(x)}: the new part starts with ${S(x)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
        } else {
          sum += x;
          t.emit('add', 13, `x fits: sum = ${S(sum)}.`, splitPic(nums, start, i), [['cap', cap], ['parts', parts], ['sum', sum]]);
        }
      }
      const ok = parts <= k;
      t.emit('check', 16, ok ? `${S(parts)} part(s) ≤ k = ${S(k)}: cap ${S(cap)} works.` : `${S(parts)} parts > k = ${S(k)}: cap ${S(cap)} is too small.`, arrayViz(nums), [['cap', cap], ['parts', parts]]);
      if (ok) {
        hi = cap;
        t.emit('down', 17, `hi = ${S(hi)}: the answer is at most ${S(cap)}.`, arrayViz(nums), [['lo', lo], ['hi', hi]]);
      } else {
        lo = cap + 1;
        t.emit('up', 19, `lo = ${S(lo)}: the answer is above ${S(cap)}.`, arrayViz(nums), [['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('return', 22, `The smallest possible largest part sum is ${S(lo)}.`, arrayViz(nums, { settled: nums.map((_, i) => i) }), [['answer', lo]]);
    return lo;
  },
  oracle({ nums, k }) {
    // best[j][i]: the smallest largest sum splitting the first i numbers into exactly j parts.
    const n = nums.length;
    const pre = [0];
    for (const x of nums) pre.push(at(pre, pre.length - 1) + x);
    let prev = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 0 : Infinity));
    for (let j = 1; j <= k; j++) {
      const cur = Array.from({ length: n + 1 }, () => Infinity);
      for (let i = j; i <= n; i++) {
        for (let p = j - 1; p < i; p++) {
          cur[i] = Math.min(at(cur, i), Math.max(at(prev, p), at(pre, i) - at(pre, p)));
        }
      }
      prev = cur;
    }
    return at(prev, n);
  },
  format: S,
  teaching: {
    statement: 'Cut a list of positive whole numbers into exactly k non-empty pieces, each a run of neighbouring numbers. Each piece has a sum; make the largest of those sums as small as possible and report it.',
    inputFormat: 'Numbers: 1–8 whole numbers from 1 to 12. k: the number of pieces, from 1 to the count of numbers.',
    outputFormat: 'One number: the smallest possible largest piece sum, e.g. 16.',
    intuition: 'Turn the question around: for a given cap, how few pieces are needed so that no piece passes it? Filling pieces greedily from the left answers that in one pass, and larger caps never need more pieces. So the smallest cap needing at most k pieces can be found by binary search.',
    bruteForce: 'Try every cap from the largest number up to the total, counting pieces with the greedy fill each time, and stop at the first cap needing at most k pieces: O(n · (total − max)).',
    optimal: 'Binary search the cap between the largest number and the total with the same greedy count: O(n · log(total − max)) time and O(1) memory.',
    edgeCases: ['k = 1: one piece, so the answer is the total.', 'k equal to the count: every number alone, so the answer is the largest number.', 'A single number: the answer is that number.', 'Many caps may tie in needing the same number of pieces; the smallest is wanted.'],
    mistakes: ['Starting the search at 0 or 1 instead of the largest number, so a single number can exceed the cap.', 'Restarting a new piece\'s sum at 0 instead of at the number that did not fit.', 'Requiring exactly k pieces in the check, which breaks the monotone test (fewer pieces can always be split further).'],
    hints: ['If someone gave you a cap on piece sums, how would you count the fewest pieces needed?', 'If a cap works, does every larger cap work too?', 'What are the smallest and largest caps that could ever be the answer?'],
    interview: 'Name it as binary search on the answer, the same pattern as allocating books or painting boards. State the range [max, total], the greedy feasibility check and why it is monotone. A DP over split points is the slower alternative.',
  },
  examples: [
    { name: 'two pieces', raw: { nums: '4, 9, 3, 6, 8', k: '2' }, why: 'The best cut is 4 9 3 | 6 8 with sums 16 and 14, so the answer is 16.' },
    { name: 'k = 1', raw: { nums: '2, 3, 4', k: '1' }, why: 'One piece holds everything: the answer is the total, 9.' },
    { name: 'k = n', raw: { nums: '3, 1, 4, 1, 5', k: '5' }, why: 'Every number stands alone: the answer is the largest number, 5.' },
    { name: 'single number', raw: { nums: '7', k: '1' }, why: 'The smallest case: lo and hi start equal and no halving is needed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 6 : 12;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const k = rand() < 0.15 ? 1 : rand() < 0.15 ? n : randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 156 · Row with the most 1s ─────────────────────────────

interface OnesIn {
  readonly mat: Matrix;
}

const onesTone = (m: Matrix) => (i: number, j: number): Tone => (get(m, i, j) === 1 ? 'done' : 'plain');

const onesBrute: Approach<OnesIn, number> = {
  key: 'brute',
  name: 'Count every cell of every row',
  idea: 'Add up each row cell by cell and keep the first row with the largest count. It ignores that each row is sorted, so it reads all n · m cells.',
  listing: `function solve({ mat }) {
  let bestRow = -1;
  let bestCount = 0;
  for (let i = 0; i < mat.length; i++) {
    let count = 0;
    for (let j = 0; j < mat[i].length; j++) {
      count += mat[i][j];
    }
    if (count > bestCount) {
      bestCount = count;
      bestRow = i;
    }
  }
  return bestRow;
}`,
  syntaxLines: [8, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which returns the index of the row with the most 1s.', 'The playground and the tests call solve with the parsed 0/1 matrix.', 'The input object is destructured so the matrix can be used by name.', 'This version reads every cell; the faster ones use the sorted rows.', 'A first, obviously correct answer to check faster ones against.'),
    N(2, 'Starts the answer at -1, meaning "no row has a 1".', 'If no 1 is ever found, -1 is the required answer.', 'Row indices start at 0, so -1 cannot be a real row.', 'null would also mean "none", but the output format asks for -1.', 'Sentinel answers for "not found".'),
    N(3, 'Starts the best count at 0.', 'A row must have more than 0 ones to become the answer.', 'A plain counter compared against each row\'s count.', 'Starting at -1 would make an all-zero first row the answer, which is wrong.', 'Running maximums with a threshold.'),
    N(4, 'Walks every row from top to bottom.', 'Every row has to be counted, and top-to-bottom order makes ties go to the smaller index.', 'i runs from 0 to the last row.', 'Walking bottom-up would need >= to keep the smaller index on ties.', 'Row-by-row scans of a matrix.'),
    N(5, 'Starts this row\'s count at 0.', 'Each row is counted on its own.', 'A fresh counter per row.', 'Summing with reduce does the same in one expression.', 'Per-group counters.'),
    N(6, 'Walks every cell of row i.', 'Every 1 in the row must be counted.', 'j runs over all columns of the row.', 'A binary search for the first 1 would read only log m cells (the better approach).', 'Full scans of a row.'),
    N(7, 'Adds the cell to the count.', 'Cells are 0 or 1, so adding them counts the 1s.', 'count += mat[i][j].', 'An if on the cell value does the same with more code.', 'Counting by summing 0/1 values.'),
    N(9, 'Asks whether this row beats the best so far.', 'Only strictly more 1s replaces the answer, so ties keep the earlier, smaller index.', 'A strict > comparison.', 'Using >= would hand ties to the later row, breaking the tie rule.', 'Keeping the first maximum.'),
    N(10, 'Records the new best count.', 'Later rows must beat this count to replace the answer.', 'A plain assignment.', 'Recomputing the best row\'s count later would cost a second pass.', 'Updating a running maximum.'),
    N(11, 'Records row i as the answer so far.', 'It has the most 1s seen so far.', 'A plain assignment of the index.', 'Storing the row itself is unnecessary; only its index is reported.', 'Keeping the arg-max.'),
    N(14, 'Returns the best row, or -1 if no row had a 1.', 'Every row has been counted.', 'A plain return of the index.', 'Returning the count instead would answer a different question.', 'The end of a full scan.'),
  ],
  complexity: { time: 'O(n · m)', space: 'O(1)', reason: 'Every one of the n · m cells is read once; only two counters and the answer are stored.' },
  run({ mat }, t) {
    let bestRow = -1;
    let bestCount = 0;
    const counts: string[] = mat.map(() => '');
    const pic = (cur: Cell | null, row: number | null = null): Viz =>
      matPic(mat, { cur, tone: (i, j) => (i === row ? 'on' : onesTone(mat)(i, j)), extra: { label: 'ones', values: counts, tone: (i) => (i === bestRow ? 'on' : 'muted') } });
    t.emit('bestRow', 2, 'bestRow = -1: no row with a 1 has been found yet.', pic(null), [['bestRow', bestRow]]);
    t.emit('bestCount', 3, 'bestCount = 0: a row needs more than 0 ones to win.', pic(null), [['bestRow', bestRow], ['bestCount', bestCount]]);
    for (let i = 0; i < mat.length; i++) {
      t.emit('row', 4, `Count row ${S(i)}.`, pic(null, i), [['i', i], ['bestRow', bestRow], ['bestCount', bestCount]]);
      let count = 0;
      t.emit('count', 5, `count = 0 for row ${S(i)}.`, pic(null, i), [['i', i], ['count', count]]);
      t.emit('cells', 6, `Read the ${S((mat[i] ?? []).length)} cell(s) of row ${S(i)}.`, pic(null, i), [['i', i], ['count', count]]);
      for (let j = 0; j < (mat[i] ?? []).length; j++) {
        count += get(mat, i, j);
        t.emit('add', 7, `Cell (${S(i)}, ${S(j)}) is ${S(get(mat, i, j))}; count = ${S(count)}.`, pic([i, j], i), [['i', i], ['j', j], ['count', count]]);
      }
      counts[i] = S(count);
      const better = count > bestCount;
      t.emit('cmp', 9, better ? `${S(count)} > ${S(bestCount)}: row ${S(i)} has the most 1s so far.` : `${S(count)} ≤ ${S(bestCount)}: row ${S(bestRow)} keeps the lead (ties go to the smaller index).`, pic(null, i), [['i', i], ['count', count], ['bestCount', bestCount]]);
      if (better) {
        bestCount = count;
        t.emit('setCount', 10, `bestCount = ${S(count)}.`, pic(null, i), [['bestCount', bestCount]]);
        bestRow = i;
        t.emit('setRow', 11, `bestRow = ${S(i)}.`, pic(null, i), [['bestRow', bestRow], ['bestCount', bestCount]]);
      }
    }
    t.emit('return', 14, bestRow === -1 ? 'No row contains a 1, so the answer is -1.' : `Row ${S(bestRow)} has the most 1s (${S(bestCount)}).`, pic(null), [['answer', bestRow]]);
    return bestRow;
  },
};

const onesBetter: Approach<OnesIn, number> = {
  key: 'better',
  name: 'Binary search each row for its first 1',
  idea: 'Each row is sorted, so its 1s form one block at the right end. Binary search finds where the block starts, and the row has m − start ones. That is O(n log m), but every row is still searched separately.',
  listing: `function solve({ mat }) {
  let bestRow = -1;
  let bestCount = 0;
  for (let i = 0; i < mat.length; i++) {
    const m = mat[i].length;
    let lo = 0;
    let hi = m;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (mat[i][mid] === 1) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    if (m - lo > bestCount) {
      bestCount = m - lo;
      bestRow = i;
    }
  }
  return bestRow;
}`,
  syntaxLines: [12, 14, 15, 19, 20, 22],
  notes: [
    N(1, 'Declares solve, which returns the index of the row with the most 1s.', 'The playground and the tests call solve with the parsed 0/1 matrix.', 'The input object is destructured so the matrix can be used by name.', 'This version binary searches each row; the optimal one walks a staircase once.', 'Counting in sorted rows.'),
    N(2, 'Starts the answer at -1, meaning "no row has a 1".', 'If no 1 is ever found, -1 is the required answer.', 'Row indices start at 0, so -1 cannot be a real row.', 'null would also mean "none", but the output format asks for -1.', 'Sentinel answers for "not found".'),
    N(3, 'Starts the best count at 0.', 'A row must have more than 0 ones to become the answer.', 'A plain counter compared against each row\'s count.', 'Starting at -1 would make an all-zero first row the answer, which is wrong.', 'Running maximums with a threshold.'),
    N(4, 'Walks every row from top to bottom.', 'Every row is searched, and top-to-bottom order makes ties go to the smaller index.', 'i runs from 0 to the last row.', 'Walking bottom-up would need >= to keep the smaller index on ties.', 'Row-by-row work on a matrix.'),
    N(5, 'Reads the row width m.', 'The number of 1s is m minus the position of the first 1.', 'mat[i].length; every row has the same width.', 'Reading it once outside the loop works too since rows are equal.', 'Converting a position into a count.'),
    N(6, 'Starts the search window at column 0.', 'The first 1 could be anywhere, even at the start.', 'lo is the leftmost column still possible.', 'Nothing narrower is known before searching.', 'Lower-bound binary search.'),
    N(7, 'Ends the window at m, one past the last column.', 'm means "no 1 in this row", which gives a count of 0.', 'A half-open window [lo, hi).', 'Using m − 1 would need a separate check for rows with no 1.', 'Lower-bound binary search with a "not found" slot.'),
    N(8, 'Keeps halving while the window holds more than one position.', 'When lo meets hi, it is the first 1 (or m).', 'The half-open window shrinks every pass.', 'A lo <= hi loop with a saved answer works too.', 'Finding the first position that passes a test.'),
    N(9, 'Picks the middle column of the window.', 'Checking the middle halves the window either way.', '>> 1 halves and rounds down.', 'Rounding up would loop forever when hi = mid.', 'Binary search midpoints.'),
    N(10, 'Asks whether the middle cell is 1.', 'If it is, the first 1 is here or to the left; if not, it is to the right.', 'A strict equality test against 1.', 'Testing for 0 is the same question asked the other way.', 'Steering a lower-bound search.'),
    N(11, 'Moves hi to mid.', 'mid is a 1, so the first 1 is at mid or before.', 'hi = mid keeps mid in the window.', 'hi = mid − 1 could skip the very first 1.', 'Shrinking a window while keeping a candidate.'),
    N(13, 'Moves lo past mid.', 'mid is a 0, so the first 1 is after it.', 'lo = mid + 1 drops mid and the left side.', 'lo = mid would loop forever.', 'Shrinking a window from the left.'),
    N(16, 'Asks whether this row has more 1s than the best so far.', 'The row has m − lo ones; only strictly more replaces the answer, so ties keep the smaller index.', 'A strict > comparison.', 'Using >= would hand ties to the later row.', 'Keeping the first maximum.'),
    N(17, 'Records the new best count.', 'Later rows must beat it to replace the answer.', 'bestCount = m − lo.', 'Recomputing it later would cost another search.', 'Updating a running maximum.'),
    N(18, 'Records row i as the answer so far.', 'It has the most 1s seen so far.', 'A plain assignment of the index.', 'Only the index is reported, so the row itself is not stored.', 'Keeping the arg-max.'),
    N(21, 'Returns the best row, or -1 if no row had a 1.', 'Every row has been searched.', 'A plain return of the index.', 'Returning the count instead would answer a different question.', 'The end of a per-row search.'),
  ],
  complexity: { time: 'O(n · log m)', space: 'O(1)', reason: 'Each of the n rows gets one binary search over its m columns; only a few counters are stored.' },
  run({ mat }, t) {
    let bestRow = -1;
    let bestCount = 0;
    const counts: string[] = mat.map(() => '');
    const pic = (row: number | null, lo: number, hi: number, cur: Cell | null): Viz =>
      matPic(mat, {
        cur,
        tone: (i, j) => (i === row ? (j >= lo && j < hi ? 'on' : 'off') : onesTone(mat)(i, j)),
        extra: { label: 'ones', values: counts, tone: (i) => (i === bestRow ? 'on' : 'muted') },
      });
    t.emit('bestRow', 2, 'bestRow = -1: no row with a 1 has been found yet.', pic(null, 0, 0, null), [['bestRow', bestRow]]);
    t.emit('bestCount', 3, 'bestCount = 0: a row needs more than 0 ones to win.', pic(null, 0, 0, null), [['bestRow', bestRow], ['bestCount', bestCount]]);
    for (let i = 0; i < mat.length; i++) {
      t.emit('row', 4, `Search row ${S(i)} for its first 1.`, pic(null, 0, 0, null), [['i', i], ['bestRow', bestRow], ['bestCount', bestCount]]);
      const m = (mat[i] ?? []).length;
      t.emit('m', 5, `m = ${S(m)}: row ${S(i)} has ${S(m)} cell(s).`, pic(i, 0, m, null), [['i', i], ['m', m]]);
      let lo = 0;
      t.emit('lo', 6, 'lo = 0: the first 1 could be at the very start.', pic(i, lo, m, null), [['i', i], ['lo', lo]]);
      let hi = m;
      t.emit('hi', 7, `hi = ${S(m)}: one past the end, meaning "no 1".`, pic(i, lo, hi, null), [['i', i], ['lo', lo], ['hi', hi]]);
      for (;;) {
        const go = lo < hi;
        t.emit('window', 8, go ? `Columns ${S(lo)} to ${S(hi - 1)} could hold the first 1.` : `lo = hi = ${S(lo)}: the first 1 is at column ${S(lo)}${lo === m ? ', past the end (no 1s)' : ''}.`, pic(i, lo, hi, null), [['i', i], ['lo', lo], ['hi', hi]]);
        if (!go) break;
        const mid = (lo + hi) >> 1;
        t.emit('mid', 9, `The middle is mid = ${S(mid)}.`, pic(i, lo, hi, [i, mid]), [['i', i], ['lo', lo], ['hi', hi], ['mid', mid]]);
        const one = get(mat, i, mid) === 1;
        t.emit('test', 10, one ? `Cell (${S(i)}, ${S(mid)}) is 1: the first 1 is here or to the left.` : `Cell (${S(i)}, ${S(mid)}) is 0: the first 1 is to the right.`, pic(i, lo, hi, [i, mid]), [['i', i], ['mid', mid]]);
        if (one) {
          hi = mid;
          t.emit('left', 11, `Window shrinks: hi = ${S(hi)}.`, pic(i, lo, hi, null), [['i', i], ['lo', lo], ['hi', hi]]);
        } else {
          lo = mid + 1;
          t.emit('right', 13, `Window shrinks: lo = ${S(lo)}.`, pic(i, lo, hi, null), [['i', i], ['lo', lo], ['hi', hi]]);
        }
      }
      counts[i] = S(m - lo);
      const better = m - lo > bestCount;
      t.emit('cmp', 16, better ? `Row ${S(i)} has ${S(m - lo)} ones > ${S(bestCount)}: the most so far.` : `Row ${S(i)} has ${S(m - lo)} ones ≤ ${S(bestCount)}: no change (ties go to the smaller index).`, pic(null, 0, 0, null), [['i', i], ['lo', lo], ['bestCount', bestCount]]);
      if (better) {
        bestCount = m - lo;
        t.emit('setCount', 17, `bestCount = ${S(bestCount)}.`, pic(null, 0, 0, null), [['bestCount', bestCount]]);
        bestRow = i;
        t.emit('setRow', 18, `bestRow = ${S(i)}.`, pic(null, 0, 0, null), [['bestRow', bestRow], ['bestCount', bestCount]]);
      }
    }
    t.emit('return', 21, bestRow === -1 ? 'No row contains a 1, so the answer is -1.' : `Row ${S(bestRow)} has the most 1s (${S(bestCount)}).`, pic(null, 0, 0, null), [['answer', bestRow]]);
    return bestRow;
  },
};

export const rowMaxOnes: AlgorithmDef<OnesIn, number> = {
  id: 'row-max-ones',
  title: 'Row with the most 1s in a row-sorted 0/1 matrix',
  source: credit(707, "Find row with maximum 1's", 156, "find-row-with-maximum-1's"),
  family: 'search-sort',
  catalogueIds: ['t0707'],
  fields: [{ name: 'mat', label: 'Matrix of 0s and 1s', hint: 'One row per line, 0s and 1s separated by spaces or commas. Each row sorted (all 0s before all 1s). Up to 5 × 5.', multiline: true }],
  limits: '1 × 1 up to 5 × 5, every cell 0 or 1, each row sorted with its 0s before its 1s. (The original allows up to 100 × 100.)',
  parse(raw) {
    const g = bitGrid(raw['mat'], 'mat', 5, 5);
    if (!g.ok) return g;
    const bad = unsortedRow(g.input);
    if (bad >= 0) return err('mat', `Row ${S(bad + 1)} is not sorted: every 0 must come before every 1.`);
    return { ok: true, input: { mat: g.input } };
  },
  optimalName: 'Staircase walk from the top-right corner',
  approaches: [onesBrute, onesBetter],
  listing: `function solve({ mat }) {
  let bestRow = -1;
  let j = mat[0].length - 1;
  for (let i = 0; i < mat.length; i++) {
    while (j >= 0 && mat[i][j] === 1) {
      j--;
      bestRow = i;
    }
  }
  return bestRow;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns the index of the row with the most 1s.', 'The playground and the tests call solve with the parsed 0/1 matrix.', 'The input object is destructured so the matrix can be used by name.', 'Searching each row costs O(n log m); this walk costs O(n + m) in total.', 'Sorted-row matrices where a boundary moves monotonically.'),
    N(2, 'Starts the answer at -1, meaning "no row has a 1".', 'If the walk never steps left, no row has a 1 and -1 is the answer.', 'Row indices start at 0, so -1 cannot be a real row.', 'null would also mean "none", but the output format asks for -1.', 'Sentinel answers for "not found".'),
    N(3, 'Starts the column pointer at the last column.', 'Every column right of j is known to be 1 in the best row so far; j is the next column to test.', 'The rightmost column is where 1s appear first in a sorted row.', 'Starting at the left would have to walk across every 0 instead.', 'Staircase searches from a corner.'),
    N(4, 'Walks every row from top to bottom.', 'Each row gets a chance to push the 1-boundary further left.', 'i runs from 0 to the last row; j is never reset.', 'Resetting j per row would make this the brute force again.', 'Two pointers moving in one direction each.'),
    N(5, 'Keeps stepping left while the cell at (i, j) is 1.', 'Row i has a 1 further left than any earlier row, so it has strictly more 1s.', 'The j >= 0 check stops at the left edge before reading outside the row.', 'Binary searching the row from j would also work but is no faster overall.', 'Extending a boundary as long as a condition holds.'),
    N(6, 'Moves the pointer one column left.', 'The cell at j was a 1, so the boundary is further left.', 'j-- across the row.', 'j only ever moves left, which is why the whole walk is O(n + m).', 'Monotone pointers.'),
    N(7, 'Makes row i the answer.', 'It now has more 1s than every earlier row.', 'Only rows that move j can become the answer, so ties keep the earlier, smaller index.', 'Recording it once after the while loop would need an extra flag.', 'Keeping the arg-max as a boundary moves.'),
    N(10, 'Returns the row that moved the boundary last, or -1.', 'That row has the leftmost 1 and so the most 1s.', 'A plain return of the index.', 'Returning m − 1 − j instead would give the count, not the row.', 'The end of a staircase walk.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'i moves down n times and j moves left at most m times, each step O(1); only two indices are stored.' },
  run({ mat }, t) {
    let bestRow = -1;
    const w = (mat[0] ?? []).length;
    const pic = (cur: Cell | null, i: number, j: number): Viz =>
      matPic(mat, { cur, tone: (r, c) => (c > j ? (r === bestRow ? 'on' : 'off') : r < i ? 'off' : onesTone(mat)(r, c)), depsLabel: 'cells read so far' });
    t.emit('bestRow', 2, 'bestRow = -1: no row with a 1 has been found yet.', pic(null, 0, w - 1), [['bestRow', bestRow]]);
    let j = w - 1;
    t.emit('j', 3, `j = ${S(j)}: start at the last column, where 1s appear first.`, pic(null, 0, j), [['bestRow', bestRow], ['j', j]]);
    for (let i = 0; i < mat.length; i++) {
      t.emit('row', 4, `Row ${S(i)}: can it push the 1-boundary left of column ${S(j + 1)}?`, pic(null, i, j), [['i', i], ['j', j], ['bestRow', bestRow]]);
      for (;;) {
        const one = j >= 0 && get(mat, i, j) === 1;
        t.emit('test', 5, j < 0 ? 'j = -1: the left edge is reached; no row can do better.' : one ? `Cell (${S(i)}, ${S(j)}) is 1: step left.` : `Cell (${S(i)}, ${S(j)}) is 0: row ${S(i)} has no more 1s than the best.`, pic(j >= 0 ? [i, j] : null, i, j), [['i', i], ['j', j], ['bestRow', bestRow]]);
        if (!one) break;
        j--;
        t.emit('left', 6, `Step left: j = ${S(j)}.`, pic(null, i, j), [['i', i], ['j', j]]);
        bestRow = i;
        t.emit('best', 7, `bestRow = ${S(i)}: it has at least ${S(w - 1 - j)} ones, more than any earlier row.`, pic(null, i, j), [['i', i], ['j', j], ['bestRow', bestRow]]);
      }
    }
    t.emit('return', 10, bestRow === -1 ? 'No row contains a 1, so the answer is -1.' : `Row ${S(bestRow)} has the most 1s (${S(w - 1 - j)}).`, pic(null, mat.length, j), [['answer', bestRow]]);
    return bestRow;
  },
  oracle({ mat }) {
    const counts = mat.map((r) => r.filter((v) => v === 1).length);
    const most = Math.max(...counts);
    return most === 0 ? -1 : counts.indexOf(most);
  },
  format: S,
  teaching: {
    statement: 'A matrix holds only 0s and 1s, and in every row all the 0s come before all the 1s. Report the index (from 0) of the row with the most 1s. If several rows tie, report the smallest index; if there are no 1s at all, report -1.',
    inputFormat: 'A 0/1 matrix, one row per line, from 1 × 1 up to 5 × 5, each row sorted with 0s first.',
    outputFormat: 'One number: the row index (0-based), or -1 when the matrix has no 1s.',
    intuition: 'In a sorted row the 1s are one block at the right end, so more 1s means the block starts further left. Walking from the top-right corner, step left while you see a 1 and down when you see a 0: the leftmost point you ever reach belongs to the answer row.',
    bruteForce: 'Count every cell of every row and keep the first row with the largest count: O(n · m). Binary searching each row for its first 1 improves this to O(n · log m).',
    optimal: 'Start at the top-right cell. In each row, step left while the cell is 1, recording the row; then move down. The column pointer only moves left, so the walk is O(n + m) time and O(1) memory.',
    edgeCases: ['No 1s anywhere: the answer is -1.', 'Rows tied for the most 1s: the smaller index wins.', 'A row of all 1s: the walk reaches the left edge and stops improving.', 'A 1 × 1 matrix holding 1 has answer 0.'],
    mistakes: ['Using >= when comparing counts, which hands ties to the later row.', 'Starting the best count at -1, so an all-zero row is reported instead of -1.', 'Resetting the column pointer for every row, which throws away the O(n + m) bound.'],
    hints: ['Where are the 1s in a sorted row, and what single number describes how many there are?', 'If row 2 has its first 1 at column 3, does row 3 need to look at columns 3 and right at all?', 'Which corner lets you move in only two directions, one for each kind of cell?'],
    interview: 'State the tie rule and the -1 case first. Give the per-row binary search, then the staircase walk from the top-right, arguing that j only moves left so the total work is n + m.',
  },
  examples: [
    { name: 'tie goes to the smaller index', raw: { mat: '0 0 1 1\n0 1 1 1\n0 1 1 1\n0 0 0 1' }, why: 'Rows 1 and 2 both have three 1s; row 1 is reported because its index is smaller.' },
    { name: 'no 1s', raw: { mat: '0 0\n0 0\n0 0' }, why: 'No cell is 1, so the answer is -1.' },
    { name: 'full first row', raw: { mat: '1 1 1\n0 1 1\n1 1 1' }, why: 'Row 0 is all 1s: the walk reaches the left edge in the first row and row 2 only ties.' },
    { name: '1 × 1', raw: { mat: '1' }, why: 'The smallest matrix: one cell holding 1, so the answer is 0.' },
  ],
  generate(rand) {
    const r = randInt(rand, 1, 5);
    const c = randInt(rand, 1, 5);
    const none = rand() < 0.15;
    const rows = Array.from({ length: r }, () => {
      const ones = none ? 0 : randInt(rand, 0, c);
      return Array.from({ length: c }, (_, j) => (j >= c - ones ? 1 : 0)).join(' ');
    });
    return { mat: rows.join('\n') };
  },
};

// ───────────────────────────── 157 · Search a fully sorted matrix ─────────────────────────────

interface Mat2In {
  readonly mat: Matrix;
  readonly target: number;
}

function scanBrute<I extends { readonly target: number }>(field: 'mat' | 'matrix'): Approach<I, boolean> {
  return {
    key: 'brute',
    name: 'Check every cell',
    idea: 'Look at every cell of the matrix and stop at the first one equal to the target. It works for any matrix at all, sorted or not, so it uses none of the order and reads up to n · m cells.',
    listing: `function solve({ ${field}, target }) {
  for (let i = 0; i < ${field}.length; i++) {
    for (let j = 0; j < ${field}[i].length; j++) {
      if (${field}[i][j] === target) return true;
    }
  }
  return false;
}`,
    syntaxLines: [5, 6, 8],
    notes: [
      N(1, 'Declares solve, which says whether the target appears in the matrix.', 'The playground and the tests call solve with the parsed matrix and target.', 'The input object is destructured so the matrix and target can be used by name.', 'This version ignores the sorting; the faster ones use it to skip cells.', 'A first, obviously correct answer to check faster ones against.'),
      N(2, 'Walks every row from top to bottom.', 'The target could be in any row.', 'i runs from 0 to the last row.', 'Any row order works because every cell is checked.', 'Full scans of a matrix.'),
      N(3, 'Walks every cell of row i.', 'With the outer loop this reaches every cell once.', 'j runs over all columns of the row.', 'Binary searching the row would skip most cells (the better approach).', 'Row-major traversal of a two-dimensional array.'),
      N(4, 'Returns true as soon as a cell equals the target.', 'One match is enough; there is no need to read further.', 'A strict equality test, then an early return.', 'Counting matches would read every cell even after a hit.', 'Early exit from a search.'),
      N(7, 'Returns false after every cell has been checked.', 'Reaching this line means no cell matched.', 'A plain return after both loops end.', 'Returning -1 or null would not fit the true/false output.', 'The "not found" end of a linear search.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(1)', reason: 'In the worst case every one of the n · m cells is read once; only two loop indices are stored.' },
    run(input, t) {
      const m = (input as unknown as Record<string, Matrix | undefined>)[field] ?? [];
      const target = input.target;
      for (let i = 0; i < m.length; i++) {
        t.emit('row', 2, `Scan row ${S(i)} from left to right.`, matPic(m, { tone: (r) => (r < i ? 'off' : 'plain') }), [['i', i]]);
        t.emit('cells', 3, `Read the ${S((m[i] ?? []).length)} cell(s) of row ${S(i)}.`, matPic(m, { tone: (r) => (r < i ? 'off' : r === i ? 'on' : 'plain') }), [['i', i]]);
        for (let j = 0; j < (m[i] ?? []).length; j++) {
          const hit = get(m, i, j) === target;
          t.emit('test', 4, hit ? `Cell (${S(i)}, ${S(j)}) is ${S(target)}: found.` : `Cell (${S(i)}, ${S(j)}) is ${S(get(m, i, j))}, not ${S(target)}.`, matPic(m, { cur: [i, j], tone: (r, c) => (r < i || (r === i && c < j) ? 'off' : r === i && c === j && hit ? 'done' : 'plain') }), [['i', i], ['j', j]]);
          if (hit) return true;
        }
      }
      t.emit('return', 7, `Every cell checked; ${S(target)} is not in the matrix.`, matPic(m, { tone: () => 'off' }), [['answer', false]]);
      return false;
    },
  };
}

/** The first row out of order: for the fully sorted kind, also the row whose first value is not above the last row's end. */
function check2dSorted(m: Matrix): string | null {
  const bad = unsortedRow(m);
  if (bad >= 0) return `Row ${S(bad + 1)} is not sorted from smallest to largest.`;
  for (let i = 1; i < m.length; i++) {
    const prevLast = get(m, i - 1, (m[i - 1] ?? []).length - 1);
    if (get(m, i, 0) <= prevLast) return `Row ${S(i + 1)} must start above the end of row ${S(i)} (${S(prevLast)}).`;
  }
  return null;
}

const search2Better: Approach<Mat2In, boolean> = {
  key: 'better',
  name: 'Find the one possible row, then binary search it',
  idea: 'Only a row whose first value is at most the target and whose last value is at least the target can hold it. Skip rows by their two ends, then binary search the one candidate row. That is O(n + log m): the row skipping is still linear.',
  listing: `function solve({ mat, target }) {
  const m = mat[0].length;
  for (let i = 0; i < mat.length; i++) {
    if (target < mat[i][0] || target > mat[i][m - 1]) continue;
    let lo = 0;
    let hi = m - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (mat[i][mid] === target) return true;
      if (mat[i][mid] < target) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return false;
  }
  return false;
}`,
  syntaxLines: [12, 14, 15, 17, 19],
  notes: [
    N(1, 'Declares solve, which says whether the target appears in the sorted matrix.', 'The playground and the tests call solve with the parsed matrix and target.', 'The input object is destructured so the matrix and target can be used by name.', 'This version skips rows one at a time; the optimal one binary searches all cells at once.', 'Searching data that is sorted in blocks.'),
    N(2, 'Reads the row width m.', 'Each row\'s last value sits at column m − 1.', 'mat[0].length; every row has the same width.', 'Reading mat[i].length per row gives the same number.', 'Indexing the ends of rows.'),
    N(3, 'Walks the rows from top to bottom.', 'Exactly one row, at most, can hold the target; it has to be found.', 'i runs from 0 to the last row.', 'Binary searching the rows by their first value would make this step O(log n).', 'Locating a block before searching inside it.'),
    N(4, 'Skips row i if the target is outside its range.', 'A value below the row\'s first or above its last cannot be in that sorted row.', 'continue jumps straight to the next row.', 'Checking only the last value works too, since earlier rows end lower.', 'Pruning blocks by their bounds.'),
    N(5, 'Starts the search window at column 0.', 'The target could be anywhere in this row.', 'lo is the leftmost column still possible.', 'Nothing narrower is known before searching.', 'Standard binary search set-up.'),
    N(6, 'Ends the window at the last column.', 'The window [lo, hi] covers the whole row.', 'hi = m − 1, inclusive.', 'A half-open window [0, m) is the other common style.', 'Standard binary search set-up.'),
    N(7, 'Keeps searching while the window is not empty.', 'When lo passes hi, every column has been ruled out.', 'An inclusive window ends when lo > hi.', 'lo < hi would skip checking the last remaining cell.', 'Inclusive binary search loops.'),
    N(8, 'Picks the middle column.', 'Checking the middle halves the window either way.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same thing written out.', 'Binary search midpoints.'),
    N(9, 'Returns true if the middle cell is the target.', 'A match ends the search.', 'A strict equality test, then an early return.', 'Continuing would waste steps after the answer is known.', 'Early exit on a hit.'),
    N(10, 'Asks whether the middle cell is below the target.', 'Then the target can only be to its right.', 'A single comparison steers the window.', 'Comparing with > and swapping the branches is the same.', 'Steering a binary search.'),
    N(11, 'Moves lo past mid.', 'Everything from lo to mid is too small.', 'lo = mid + 1 drops mid and the left side.', 'lo = mid could loop forever.', 'Shrinking a window from the left.'),
    N(13, 'Moves hi before mid.', 'Everything from mid to hi is too big.', 'hi = mid − 1 drops mid and the right side.', 'hi = mid could loop forever.', 'Shrinking a window from the right.'),
    N(16, 'Returns false: the only possible row did not contain the target.', 'Rows below start above this row\'s end, so they cannot hold the target either.', 'A plain return inside the row loop.', 'Continuing to later rows would only waste range checks.', 'Stopping once the one candidate block is ruled out.'),
    N(18, 'Returns false when no row\'s range contains the target.', 'The target is below the first value or above the last, or between two rows.', 'A plain return after the row loop ends.', 'Checking the overall first and last values up front would catch some of these cases sooner.', 'The "not found" end of a search.'),
  ],
  complexity: { time: 'O(n + log m)', space: 'O(1)', reason: 'Up to n rows are skipped by two comparisons each, then one row gets a binary search of log m steps.' },
  run({ mat, target }, t) {
    const m = (mat[0] ?? []).length;
    t.emit('m', 2, `m = ${S(m)}: each row has ${S(m)} column(s).`, matPic(mat), [['m', m]]);
    for (let i = 0; i < mat.length; i++) {
      t.emit('row', 3, `Row ${S(i)} runs from ${S(get(mat, i, 0))} to ${S(get(mat, i, m - 1))}.`, matPic(mat, { tone: (r) => (r < i ? 'off' : r === i ? 'on' : 'plain') }), [['i', i]]);
      const skip = target < get(mat, i, 0) || target > get(mat, i, m - 1);
      t.emit('range', 4, skip ? `${S(target)} is outside ${S(get(mat, i, 0))}..${S(get(mat, i, m - 1))}: skip row ${S(i)}.` : `${S(target)} is inside ${S(get(mat, i, 0))}..${S(get(mat, i, m - 1))}: it can only be in row ${S(i)}.`, matPic(mat, { tone: (r) => (r < i ? 'off' : r === i ? 'on' : 'plain') }), [['i', i]]);
      if (skip) continue;
      let lo = 0;
      let hi = m - 1;
      const pic = (cur: Cell | null): Viz => matPic(mat, { cur, tone: (r, c) => (r !== i ? 'off' : c >= lo && c <= hi ? 'on' : 'off') });
      t.emit('lo', 5, 'lo = 0: the window starts at the first column.', pic(null), [['i', i], ['lo', lo]]);
      t.emit('hi', 6, `hi = ${S(hi)}: the window ends at the last column.`, pic(null), [['i', i], ['lo', lo], ['hi', hi]]);
      for (;;) {
        const go = lo <= hi;
        t.emit('window', 7, go ? `Columns ${S(lo)} to ${S(hi)} remain.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the window is empty.`, pic(null), [['i', i], ['lo', lo], ['hi', hi]]);
        if (!go) break;
        const mid = (lo + hi) >> 1;
        const v = get(mat, i, mid);
        t.emit('mid', 8, `mid = ${S(mid)}, holding ${S(v)}.`, pic([i, mid]), [['i', i], ['lo', lo], ['hi', hi], ['mid', mid]]);
        t.emit('hit?', 9, v === target ? `${S(v)} is the target: found.` : `${S(v)} is not ${S(target)}.`, pic([i, mid]), [['mid', mid]]);
        if (v === target) return true;
        t.emit('side', 10, v < target ? `${S(v)} < ${S(target)}: look right.` : `${S(v)} > ${S(target)}: look left.`, pic([i, mid]), [['mid', mid]]);
        if (v < target) {
          lo = mid + 1;
          t.emit('right', 11, `Window shrinks: lo = ${S(lo)}.`, pic(null), [['lo', lo], ['hi', hi]]);
        } else {
          hi = mid - 1;
          t.emit('left', 13, `Window shrinks: hi = ${S(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
        }
      }
      t.emit('miss', 16, `Row ${S(i)} was the only row that could hold ${S(target)}, and it does not.`, matPic(mat, { tone: () => 'off' }), [['answer', false]]);
      return false;
    }
    t.emit('none', 18, `No row's range contains ${S(target)}.`, matPic(mat, { tone: () => 'off' }), [['answer', false]]);
    return false;
  },
};

export const search2dMatrix: AlgorithmDef<Mat2In, boolean> = {
  id: 'search-2d-matrix',
  title: 'Search a fully sorted matrix',
  source: credit(77, 'Search in a 2D Matrix', 157, 'search-in-a-2d-matrix'),
  family: 'search-sort',
  catalogueIds: ['t0077'],
  fields: [
    { name: 'mat', label: 'Matrix', hint: 'One row per line, numbers -99 to 99 separated by spaces or commas. Each row sorted, and each row starts above the end of the row before. Up to 5 × 5.', multiline: true },
    { name: 'target', label: 'Target', hint: 'One whole number from -99 to 99.' },
  ],
  limits: '1 × 1 up to 5 × 5, values -99 to 99; rows non-decreasing and every row starting above the end of the row before; target -99 to 99. (The original allows up to 100 × 100 and values to ±10^4.)',
  parse(raw) {
    const g = intGrid(raw['mat'], 'mat', { maxR: 5, maxC: 5, lo: -99, hi: 99 });
    if (!g.ok) return g;
    const problem = check2dSorted(g.input);
    if (problem !== null) return err('mat', problem);
    const target = intValue(raw['target'], 'target', -99, 99);
    if (!target.ok) return target;
    return { ok: true, input: { mat: g.input, target: target.input } };
  },
  optimalName: 'One binary search over all cells',
  approaches: [scanBrute<Mat2In>('mat'), search2Better],
  listing: `function solve({ mat, target }) {
  const n = mat.length;
  const m = mat[0].length;
  let lo = 0;
  let hi = n * m - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const value = mat[Math.floor(mid / m)][mid % m];
    if (value === target) return true;
    if (value < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return false;
}`,
  syntaxLines: [12, 14, 15, 17],
  notes: [
    N(1, 'Declares solve, which says whether the target appears in the sorted matrix.', 'The playground and the tests call solve with the parsed matrix and target.', 'The input object is destructured so the matrix and target can be used by name.', 'Skipping rows one by one is O(n + log m); treating the matrix as one list is O(log(n · m)).', 'Searching data laid out row by row in sorted order.'),
    N(2, 'Reads the number of rows n.', 'The matrix holds n · m cells in total.', 'mat.length counts the rows.', 'Naming it keeps the bounds below short.', 'Sizes for index arithmetic.'),
    N(3, 'Reads the row width m.', 'A flat position p sits in row p / m and column p % m.', 'mat[0].length; every row has the same width.', 'Naming it keeps the index arithmetic readable.', 'Sizes for index arithmetic.'),
    N(4, 'Starts the window at flat position 0, the top-left cell.', 'Read row after row, the matrix is one sorted list; position 0 is its start.', 'lo is the first position still possible.', 'Copying the matrix into a real flat array would cost n · m memory.', 'Binary search on a virtual array.'),
    N(5, 'Ends the window at the last flat position, the bottom-right cell.', 'The window [lo, hi] covers every cell.', 'n · m − 1, inclusive.', 'A half-open window [0, n · m) is the other common style.', 'Binary search on a virtual array.'),
    N(6, 'Keeps searching while the window is not empty.', 'When lo passes hi, every cell has been ruled out.', 'An inclusive window ends when lo > hi.', 'lo < hi would skip checking the last remaining cell.', 'Inclusive binary search loops.'),
    N(7, 'Picks the middle flat position.', 'Checking the middle halves the window either way.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same thing written out.', 'Binary search midpoints.'),
    N(8, 'Reads the cell at that flat position.', 'Row = position divided by width (rounded down), column = the remainder.', 'Math.floor(mid / m) and mid % m turn one index into two.', 'Searching rows first and then columns takes two binary searches instead of one.', 'Mapping a flat index onto a grid.'),
    N(9, 'Returns true if that cell is the target.', 'A match ends the search.', 'A strict equality test, then an early return.', 'Continuing would waste steps after the answer is known.', 'Early exit on a hit.'),
    N(10, 'Asks whether the cell is below the target.', 'Then the target can only be at a later flat position.', 'A single comparison steers the window.', 'Comparing with > and swapping the branches is the same.', 'Steering a binary search.'),
    N(11, 'Moves lo past mid.', 'Every position up to mid holds a value that is too small.', 'lo = mid + 1 drops mid and the left side.', 'lo = mid could loop forever.', 'Shrinking a window from the left.'),
    N(13, 'Moves hi before mid.', 'Every position from mid on holds a value that is too big.', 'hi = mid − 1 drops mid and the right side.', 'hi = mid could loop forever.', 'Shrinking a window from the right.'),
    N(16, 'Returns false: the window emptied without a match.', 'Every cell has been ruled out by the order.', 'A plain return after the loop.', 'Returning -1 or null would not fit the true/false output.', 'The "not found" end of a binary search.'),
  ],
  complexity: { time: 'O(log(n · m))', space: 'O(1)', reason: 'Each pass halves the window of n · m flat positions; only lo, hi and mid are stored.' },
  run({ mat, target }, t) {
    const n = mat.length;
    const m = (mat[0] ?? []).length;
    t.emit('n', 2, `n = ${S(n)} row(s).`, matPic(mat), [['n', n]]);
    t.emit('m', 3, `m = ${S(m)} column(s): ${S(n * m)} cells, read row after row as one sorted list.`, matPic(mat), [['n', n], ['m', m]]);
    let lo = 0;
    let hi = n * m - 1;
    const pic = (cur: Cell | null): Viz => matPic(mat, { cur, tone: (r, c) => (r * m + c >= lo && r * m + c <= hi ? 'on' : 'off') });
    t.emit('lo', 4, 'lo = 0: the top-left cell.', pic(null), [['lo', lo]]);
    t.emit('hi', 5, `hi = ${S(hi)}: the bottom-right cell.`, pic(null), [['lo', lo], ['hi', hi]]);
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 6, go ? `Flat positions ${S(lo)} to ${S(hi)} remain.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the window is empty.`, pic(null), [['lo', lo], ['hi', hi]]);
      if (!go) break;
      const mid = (lo + hi) >> 1;
      t.emit('mid', 7, `The middle is mid = ${S(mid)}.`, pic([Math.floor(mid / m), mid % m]), [['lo', lo], ['hi', hi], ['mid', mid]]);
      const r = Math.floor(mid / m);
      const c = mid % m;
      const value = get(mat, r, c);
      t.emit('cell', 8, `Position ${S(mid)} is row ${S(r)}, column ${S(c)}: value ${S(value)}.`, pic([r, c]), [['mid', mid], ['value', value]]);
      t.emit('hit?', 9, value === target ? `${S(value)} is the target: found.` : `${S(value)} is not ${S(target)}.`, pic([r, c]), [['value', value]]);
      if (value === target) return true;
      t.emit('side', 10, value < target ? `${S(value)} < ${S(target)}: look at later positions.` : `${S(value)} > ${S(target)}: look at earlier positions.`, pic([r, c]), [['value', value]]);
      if (value < target) {
        lo = mid + 1;
        t.emit('right', 11, `Window shrinks: lo = ${S(lo)}.`, pic(null), [['lo', lo], ['hi', hi]]);
      } else {
        hi = mid - 1;
        t.emit('left', 13, `Window shrinks: hi = ${S(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('return', 16, `${S(target)} is not in the matrix.`, pic(null), [['answer', false]]);
    return false;
  },
  oracle({ mat, target }) {
    return mat.some((row) => row.includes(target));
  },
  format: yesNo,
  teaching: {
    statement: 'A matrix of whole numbers is sorted so that reading it row after row, left to right, never goes down: each row is sorted and each row starts above where the previous row ended. Say whether a given target number appears in it.',
    inputFormat: 'A matrix, one row per line, 1 × 1 up to 5 × 5, values -99 to 99, sorted as described; and a target from -99 to 99.',
    outputFormat: 'true if the target is in the matrix, otherwise false.',
    intuition: 'Because each row starts above the previous row\'s end, laying the rows end to end gives one sorted list of n · m numbers. A binary search on that list only needs a way to turn a position into a cell: row = position / m, column = position % m.',
    bruteForce: 'Check every cell: O(n · m). Better: skip rows whose first and last values do not bracket the target, then binary search the one candidate row: O(n + log m).',
    optimal: 'Binary search the flat positions 0 to n · m − 1, reading each middle cell at (mid / m, mid % m): O(log(n · m)) time, O(1) memory.',
    edgeCases: ['Negative values and a negative target work the same way.', 'A target below the first cell or above the last one is not found.', 'A target between the end of one row and the start of the next is not found.', 'A 1 × 1 matrix: one comparison decides.'],
    mistakes: ['Computing the row as mid % m and the column as mid / m (swapped).', 'Dividing by the number of rows n instead of the width m.', 'Using this method on a matrix that is only sorted by rows and by columns, where the flat list is not sorted.'],
    hints: ['If you wrote all the rows one after another in a single line, what would that line look like?', 'Given a position p in that line, which row and column is it?', 'Now it is an ordinary binary search.'],
    interview: 'Confirm the "each row starts above the previous end" property first: it is what makes the flat view sorted. Then give the O(log(n · m)) flat binary search, and contrast it with the row-and-column sorted variant, which needs the staircase walk instead.',
  },
  examples: [
    { name: 'found', raw: { mat: '-8 -3 0 2\n5 9 12 14\n18 21 27 40', target: '12' }, why: 'The target sits in the middle row; the flat search lands on it after a few halvings.' },
    { name: 'inside a row, missing', raw: { mat: '-8 -3 0 2\n5 9 12 14\n18 21 27 40', target: '10' }, why: 'Row 1 brackets 10 but does not contain it, so the window empties.' },
    { name: 'above everything', raw: { mat: '-8 -3 0 2\n5 9 12 14\n18 21 27 40', target: '50' }, why: 'No row\'s range contains 50: the better approach skips every row.' },
    { name: '1 × 1', raw: { mat: '7', target: '7' }, why: 'The smallest matrix: the first middle cell is the target.' },
    { name: 'found on the left', raw: { mat: '1 3 5\n7 9 11', target: '1' }, why: 'The search must move left (hi drops) before finding the first cell.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const m = randInt(rand, 1, 5);
    let v = randInt(rand, -99, -60);
    const rows: number[][] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < m; j++) {
        if (i > 0 || j > 0) v += randInt(rand, j === 0 ? 1 : 0, 6);
        row.push(v);
      }
      rows.push(row);
    }
    const all = rows.flat();
    const target = rand() < 0.5 ? at(all, randInt(rand, 0, all.length - 1)) : Math.max(-99, Math.min(99, randInt(rand, at(all, 0) - 5, at(all, all.length - 1) + 5)));
    return { mat: rows.map((r) => r.join(' ')).join('\n'), target: S(target) };
  },
};

// ───────────────────────────── 158 · Search a row- and column-sorted matrix ─────────────────────────────

interface Mat3In {
  readonly matrix: Matrix;
  readonly target: number;
}

const search3Better: Approach<Mat3In, boolean> = {
  key: 'better',
  name: 'Binary search every row',
  idea: 'Every row is sorted, so each one can be binary searched on its own. That is O(n log m): better than reading every cell, but it never uses the column order, so every row still costs a search.',
  listing: `function solve({ matrix, target }) {
  for (const row of matrix) {
    let lo = 0;
    let hi = row.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (row[mid] === target) return true;
      if (row[mid] < target) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }
  return false;
}`,
  syntaxLines: [10, 12, 13, 14, 16],
  notes: [
    N(1, 'Declares solve, which says whether the target appears in the matrix.', 'The playground and the tests call solve with the parsed matrix and target.', 'The input object is destructured so the matrix and target can be used by name.', 'This version uses only the row order; the optimal one uses rows and columns together.', 'Searching many sorted lists.'),
    N(2, 'Walks every row from top to bottom.', 'Rows overlap in value, so any row could hold the target.', 'for...of gives each row array in turn.', 'Skipping rows whose range misses the target helps, but not in the worst case.', 'Repeating a search over many lists.'),
    N(3, 'Starts the window at column 0.', 'The target could be anywhere in this row.', 'lo is the leftmost column still possible.', 'Nothing narrower is known before searching.', 'Standard binary search set-up.'),
    N(4, 'Ends the window at the last column.', 'The window [lo, hi] covers the whole row.', 'hi = row.length − 1, inclusive.', 'A half-open window [0, length) is the other common style.', 'Standard binary search set-up.'),
    N(5, 'Keeps searching while the window is not empty.', 'When lo passes hi, this row does not hold the target.', 'An inclusive window ends when lo > hi.', 'lo < hi would skip checking the last remaining cell.', 'Inclusive binary search loops.'),
    N(6, 'Picks the middle column.', 'Checking the middle halves the window either way.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same thing written out.', 'Binary search midpoints.'),
    N(7, 'Returns true if the middle cell is the target.', 'A match ends the whole search.', 'A strict equality test, then an early return.', 'Continuing would waste steps after the answer is known.', 'Early exit on a hit.'),
    N(8, 'Asks whether the middle cell is below the target.', 'Then the target can only be to its right in this row.', 'A single comparison steers the window.', 'Comparing with > and swapping the branches is the same.', 'Steering a binary search.'),
    N(9, 'Moves lo past mid.', 'Everything from lo to mid is too small.', 'lo = mid + 1 drops mid and the left side.', 'lo = mid could loop forever.', 'Shrinking a window from the left.'),
    N(11, 'Moves hi before mid.', 'Everything from mid to hi is too big.', 'hi = mid − 1 drops mid and the right side.', 'hi = mid could loop forever.', 'Shrinking a window from the right.'),
    N(15, 'Returns false after every row has been searched.', 'No row contained the target.', 'A plain return after the row loop.', 'Returning -1 or null would not fit the true/false output.', 'The "not found" end of a search.'),
  ],
  complexity: { time: 'O(n · log m)', space: 'O(1)', reason: 'Each of the n rows gets one binary search of about log m steps; only lo, hi and mid are stored.' },
  run({ matrix, target }, t) {
    for (let i = 0; i < matrix.length; i++) {
      const row = matrix[i] ?? [];
      let lo = 0;
      let hi = row.length - 1;
      const pic = (cur: Cell | null): Viz => matPic(matrix, { cur, tone: (r, c) => (r < i ? 'off' : r === i ? (c >= lo && c <= hi ? 'on' : 'off') : 'plain') });
      t.emit('row', 2, `Search row ${S(i)}: ${row.join(', ')}.`, pic(null), [['i', i]]);
      t.emit('lo', 3, 'lo = 0: the window starts at the first column.', pic(null), [['i', i], ['lo', lo]]);
      t.emit('hi', 4, `hi = ${S(hi)}: the window ends at the last column.`, pic(null), [['i', i], ['lo', lo], ['hi', hi]]);
      for (;;) {
        const go = lo <= hi;
        t.emit('window', 5, go ? `Columns ${S(lo)} to ${S(hi)} remain in row ${S(i)}.` : `lo (${S(lo)}) has passed hi (${S(hi)}): not in row ${S(i)}.`, pic(null), [['i', i], ['lo', lo], ['hi', hi]]);
        if (!go) break;
        const mid = (lo + hi) >> 1;
        const v = at(row, mid);
        t.emit('mid', 6, `mid = ${S(mid)}, holding ${S(v)}.`, pic([i, mid]), [['i', i], ['lo', lo], ['hi', hi], ['mid', mid]]);
        t.emit('hit?', 7, v === target ? `${S(v)} is the target: found.` : `${S(v)} is not ${S(target)}.`, pic([i, mid]), [['mid', mid]]);
        if (v === target) return true;
        t.emit('side', 8, v < target ? `${S(v)} < ${S(target)}: look right.` : `${S(v)} > ${S(target)}: look left.`, pic([i, mid]), [['mid', mid]]);
        if (v < target) {
          lo = mid + 1;
          t.emit('right', 9, `Window shrinks: lo = ${S(lo)}.`, pic(null), [['lo', lo], ['hi', hi]]);
        } else {
          hi = mid - 1;
          t.emit('left', 11, `Window shrinks: hi = ${S(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
        }
      }
    }
    t.emit('return', 15, `No row contains ${S(target)}.`, matPic(matrix, { tone: () => 'off' }), [['answer', false]]);
    return false;
  },
};

export const search2dMatrixII: AlgorithmDef<Mat3In, boolean> = {
  id: 'search-2d-matrix-ii',
  title: 'Search a row- and column-sorted matrix',
  source: credit(325, 'Search in 2D matrix - II', 158, 'search-in-2d-matrix-ii'),
  family: 'search-sort',
  catalogueIds: ['t0325'],
  fields: [
    { name: 'matrix', label: 'Matrix', hint: 'One row per line, numbers -99 to 99 separated by spaces or commas. Every row and every column sorted from smallest to largest. Up to 5 × 5.', multiline: true },
    { name: 'target', label: 'Target', hint: 'One whole number from -99 to 99.' },
  ],
  limits: '1 × 1 up to 5 × 5, values -99 to 99, every row and every column non-decreasing; target -99 to 99. (The original allows up to 300 × 300 and values to ±10^9.)',
  parse(raw) {
    const g = intGrid(raw['matrix'], 'matrix', { maxR: 5, maxC: 5, lo: -99, hi: 99 });
    if (!g.ok) return g;
    const m = g.input;
    const badRow = unsortedRow(m);
    if (badRow >= 0) return err('matrix', `Row ${S(badRow + 1)} is not sorted from smallest to largest.`);
    const w = (m[0] ?? []).length;
    for (let j = 0; j < w; j++) {
      for (let i = 1; i < m.length; i++) {
        if (get(m, i, j) < get(m, i - 1, j)) return err('matrix', `Column ${S(j + 1)} is not sorted from top to bottom: ${S(get(m, i - 1, j))} is above ${S(get(m, i, j))}.`);
      }
    }
    const target = intValue(raw['target'], 'target', -99, 99);
    if (!target.ok) return target;
    return { ok: true, input: { matrix: m, target: target.input } };
  },
  optimalName: 'Staircase walk from the top-right corner',
  approaches: [scanBrute<Mat3In>('matrix'), search3Better],
  listing: `function solve({ matrix, target }) {
  let i = 0;
  let j = matrix[0].length - 1;
  while (i < matrix.length && j >= 0) {
    const value = matrix[i][j];
    if (value === target) return true;
    if (value > target) {
      j--;
    } else {
      i++;
    }
  }
  return false;
}`,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    N(1, 'Declares solve, which says whether the target appears in the matrix.', 'The playground and the tests call solve with the parsed matrix and target.', 'The input object is destructured so the matrix and target can be used by name.', 'Binary searching each row is O(n log m); this walk is O(n + m).', 'Searching grids sorted along both axes.'),
    N(2, 'Starts at the top row.', 'The top-right corner is the start of the walk.', 'i is the current row.', 'The bottom-left corner works too, with the moves mirrored.', 'Staircase searches from a corner.'),
    N(3, 'Starts at the last column.', 'At the top-right, moving left gives smaller values and moving down gives larger ones.', 'j is the current column.', 'The top-left corner does not work: both moves give larger values.', 'Choosing a corner where the two moves disagree.'),
    N(4, 'Keeps walking while the position is inside the matrix.', 'Leaving the matrix means every cell has been ruled out.', 'i stays below the row count and j stays at or above 0.', 'There is no need to check the other two edges: i only grows and j only shrinks.', 'Two monotone pointers.'),
    N(5, 'Reads the current cell.', 'It decides which whole row or column can be dropped.', 'A plain read of matrix[i][j].', 'Reading it twice in the comparisons works but is less clear.', 'Caching a value used more than once.'),
    N(6, 'Returns true if the cell is the target.', 'A match ends the search.', 'A strict equality test, then an early return.', 'Continuing would waste steps after the answer is known.', 'Early exit on a hit.'),
    N(7, 'Asks whether the cell is bigger than the target.', 'Then everything below it in column j is bigger still, so the whole column can be dropped.', 'A single comparison picks the move.', 'Comparing with < and swapping the moves is the same.', 'Pruning a row or column per comparison.'),
    N(8, 'Drops column j by moving left.', 'The cell and everything below it in this column are too big.', 'j-- moves one column left.', 'Binary searching for the new column is possible but no faster overall.', 'Shrinking the search area from the right.'),
    N(10, 'Drops row i by moving down.', 'The cell is too small, and everything left of it in this row is smaller still.', 'i++ moves one row down.', 'Binary searching for the new row is possible but no faster overall.', 'Shrinking the search area from the top.'),
    N(13, 'Returns false: the walk left the matrix without a match.', 'Every row or column it dropped could not contain the target.', 'A plain return after the loop.', 'Returning -1 or null would not fit the true/false output.', 'The "not found" end of a staircase walk.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Every step drops a row or a column, so there are at most n + m steps; only two indices are stored.' },
  run({ matrix, target }, t) {
    let i = 0;
    let j = (matrix[0] ?? []).length - 1;
    const pic = (cur: Cell | null): Viz => matPic(matrix, { cur, tone: (r, c) => (r < i || c > j ? 'off' : 'plain') });
    t.emit('i', 2, 'i = 0: start in the top row.', pic(null), [['i', i]]);
    t.emit('j', 3, `j = ${S(j)}: start in the last column, the top-right corner.`, pic([i, j]), [['i', i], ['j', j]]);
    for (;;) {
      const go = i < matrix.length && j >= 0;
      t.emit('inside', 4, go ? `(${S(i)}, ${S(j)}) is inside the matrix.` : 'The walk has left the matrix: every row or column has been ruled out.', pic(go ? [i, j] : null), [['i', i], ['j', j]]);
      if (!go) break;
      const value = get(matrix, i, j);
      t.emit('value', 5, `value = ${S(value)} at (${S(i)}, ${S(j)}).`, pic([i, j]), [['i', i], ['j', j], ['value', value]]);
      t.emit('hit?', 6, value === target ? `${S(value)} is the target: found.` : `${S(value)} is not ${S(target)}.`, pic([i, j]), [['value', value]]);
      if (value === target) return true;
      const big = value > target;
      t.emit('side', 7, big ? `${S(value)} > ${S(target)}: everything below it in column ${S(j)} is too big.` : `${S(value)} < ${S(target)}: everything left of it in row ${S(i)} is too small.`, pic([i, j]), [['value', value]]);
      if (big) {
        j--;
        t.emit('left', 8, `j = ${S(j)}: column ${S(j + 1)} is dropped.`, pic(j >= 0 ? [i, j] : null), [['i', i], ['j', j]]);
      } else {
        i++;
        t.emit('down', 10, `i = ${S(i)}: row ${S(i - 1)} is dropped.`, pic(i < matrix.length ? [i, j] : null), [['i', i], ['j', j]]);
      }
    }
    t.emit('return', 13, `${S(target)} is not in the matrix.`, pic(null), [['answer', false]]);
    return false;
  },
  oracle({ matrix, target }) {
    return matrix.flat().indexOf(target) !== -1;
  },
  format: yesNo,
  teaching: {
    statement: 'Every row of a matrix of whole numbers is sorted from left to right, and every column is sorted from top to bottom (but a row may start below where the previous one ended). Say whether a given target number appears in it.',
    inputFormat: 'A matrix, one row per line, 1 × 1 up to 5 × 5, values -99 to 99, every row and column non-decreasing; and a target from -99 to 99.',
    outputFormat: 'true if the target is in the matrix, otherwise false.',
    intuition: 'Stand at the top-right cell. Everything to its left is smaller and everything below it is larger. If it is too big, its whole column is too big below it, so step left; if it is too small, its whole row is too small to its left, so step down. Each step throws away a row or a column.',
    bruteForce: 'Check every cell: O(n · m). Better: binary search every row on its own: O(n · log m), which still ignores the column order.',
    optimal: 'Walk from the top-right corner: left when the cell is too big, down when it is too small, stop on a match or when the walk leaves the matrix. At most n + m steps, O(1) memory.',
    edgeCases: ['A target smaller than the top-left cell walks left off the matrix.', 'A target larger than the bottom-right cell walks down off the matrix.', 'Negative values and a negative target work the same way.', 'Repeated values across rows and columns are allowed.', 'A 1 × 1 matrix: one comparison decides.'],
    mistakes: ['Starting at the top-left or bottom-right corner, where both moves change the value the same way.', 'Treating the matrix as one sorted list as in the fully sorted version, which is wrong here.', 'Checking only one edge in the loop condition and reading outside the matrix.'],
    hints: ['From which corner does moving one way make values smaller and the other way make them bigger?', 'If that corner cell is bigger than the target, which cells can you rule out at once?', 'How many steps can the walk take at most?'],
    interview: 'Contrast it with the fully sorted matrix first (flat binary search does not apply here). Give the per-row binary search, then the staircase walk with its n + m bound, and mention that the bottom-left corner works symmetrically.',
  },
  examples: [
    { name: 'found', raw: { matrix: '-5 0 6 13\n-2 3 9 15\n4 8 11 20\n7 12 18 25', target: '9' }, why: 'The walk moves left past 13, down past 6, and lands on 9.' },
    { name: 'not found', raw: { matrix: '-5 0 6 13\n-2 3 9 15\n4 8 11 20\n7 12 18 25', target: '10' }, why: 'The walk zig-zags left and down until it leaves the matrix at the bottom.' },
    { name: 'below everything', raw: { matrix: '-5 0 6 13\n-2 3 9 15\n4 8 11 20\n7 12 18 25', target: '-9' }, why: 'Every cell in the top row is too big, so the walk leaves the matrix to the left.' },
    { name: '1 × 1', raw: { matrix: '5', target: '5' }, why: 'The smallest matrix: the corner cell is the target.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const m = randInt(rand, 1, 5);
    const base = randInt(rand, -99, -60);
    const rows: number[][] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < m; j++) {
        const up = i > 0 ? get(rows, i - 1, j) : base;
        const left = j > 0 ? at(row, j - 1) : base;
        row.push(i === 0 && j === 0 ? base : Math.max(up, left) + randInt(rand, 0, 6));
      }
      rows.push(row);
    }
    const all = rows.flat();
    const target = rand() < 0.5 ? at(all, randInt(rand, 0, all.length - 1)) : Math.max(-99, Math.min(99, randInt(rand, base - 5, at(all, all.length - 1) + 5)));
    return { matrix: rows.map((r) => r.join(' ')).join('\n'), target: S(target) };
  },
};
