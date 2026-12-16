import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { tufCredit, tufPage } from '../sources.js';
import { xArticle } from '../rest-a/x-articles.js';

/**
 * Odyssey Sheet positions 122, 126 and 128: merging two sorted lists into the first one's spare
 * room, the longest subarray adding up to 0, and counting subarrays whose XOR is k.
 *
 * The last two share their slower approaches with the prefix-sum problems in `../prefix-sum-k.ts`
 * (positions 125 and 127): try every subarray from scratch (three loops), then reuse a running
 * total per start (two loops). The listing and trace builders for those two shapes live here
 * and are exported, so the four problems read the same way and differ only in what they fold
 * (a sum or an XOR) and what they keep (a count or the longest length).
 */

const S = String;
const all = (n: number) => Array.from({ length: n }, (_, k) => k);

// ─────────────────── Shared: every subarray, from scratch or with a running total ───────────────────

export interface RangeSpec {
  /** What each subarray is folded into. */
  readonly op: 'sum' | 'xor';
  /** What the answer keeps: how many subarrays match, or the longest one's length. */
  readonly goal: 'count' | 'longest';
}

const accOf = (s: RangeSpec) => (s.op === 'sum' ? 'sum' : 'xr');
const ansOf = (s: RangeSpec) => (s.goal === 'count' ? 'count' : 'best');
const totalWord = (s: RangeSpec) => (s.op === 'sum' ? 'sum' : 'XOR');
const fold = (s: RangeSpec, a: number, b: number) => (s.op === 'sum' ? a + b : a ^ b);
const foldText = (s: RangeSpec, a: number, b: number) => (s.op === 'sum' ? `${S(a)} + ${S(b)}` : `${S(a)} XOR ${S(b)}`);

function foldLine(s: RangeSpec, idx: string): string {
  return s.op === 'sum' ? `${accOf(s)} += nums[${idx}];` : `${accOf(s)} ^= nums[${idx}];`;
}
function checkLine(s: RangeSpec, tgt: string): string {
  return s.goal === 'count' ? `if (${accOf(s)} === ${tgt}) count++;` : `if (${accOf(s)} === ${tgt}) best = Math.max(best, j - i + 1);`;
}

/** Three loops: start i, end j, and a fresh fold over nums[i..j]. 13 lines; syntax 8, 10, 11, 13. */
export function tripleListing(s: RangeSpec, args: string, tgt: string): string {
  return `function solve({ ${args} }) {
  let ${ansOf(s)} = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i; j < nums.length; j++) {
      let ${accOf(s)} = 0;
      for (let x = i; x <= j; x++) {
        ${foldLine(s, 'x')}
      }
      ${checkLine(s, tgt)}
    }
  }
  return ${ansOf(s)};
}`;
}
export const TRIPLE_SYNTAX = [8, 10, 11, 13] as const;

/** Two loops: start i, then grow j while keeping a running fold. 11 lines; syntax 8, 9, 11. */
export function doubleListing(s: RangeSpec, args: string, tgt: string): string {
  return `function solve({ ${args} }) {
  let ${ansOf(s)} = 0;
  for (let i = 0; i < nums.length; i++) {
    let ${accOf(s)} = 0;
    for (let j = i; j < nums.length; j++) {
      ${foldLine(s, 'j')}
      ${checkLine(s, tgt)}
    }
  }
  return ${ansOf(s)};
}`;
}
export const DOUBLE_SYNTAX = [8, 9, 11] as const;

function ansInitNote(s: RangeSpec): LineNote {
  return s.goal === 'count'
    ? N(2, 'Starts count, the number of matching subarrays, at 0.', 'Nothing has been counted before any subarray is examined.', 'A plain number that only ever goes up by one at a time.', 'Collecting the matching subarrays themselves would cost memory nobody asked for.', 'Counting how many candidates pass a test.')
    : N(2, 'Starts best, the longest matching length so far, at 0.', 'Zero is also the right answer when no subarray matches at all.', 'A plain number that is only ever raised, never lowered.', 'Starting at -1 would need a special case when nothing matches; 0 is what is asked for.', 'Keeping the largest value seen over many candidates.');
}
function checkNote(line: number, s: RangeSpec, tgt: string): LineNote {
  return s.goal === 'count'
    ? N(line, `Counts this subarray when its ${totalWord(s)} equals ${tgt}.`, 'Only subarrays that hit the target change the answer.', 'count++ adds one for each subarray that matches.', 'Strict equality on whole numbers is exact; no tolerance is needed.', 'Testing each candidate against a target value.')
    : N(line, `Keeps this subarray's length when its ${totalWord(s)} equals ${tgt} and it beats best.`, 'Only matching subarrays can be the answer, and only the longest one is wanted.', 'j - i + 1 is how many elements lie from i to j, both ends included.', 'Storing i and j as well would let the subarray itself be returned.', 'Keeping the best of the candidates that pass a test.');
}
function returnNote(line: number, s: RangeSpec): LineNote {
  return N(line, `Returns ${ansOf(s)} once every subarray has been checked.`, 'All n(n + 1)/2 subarrays have been examined, so no match is missed.', s.goal === 'count' ? 'A whole number, 0 when no subarray matches.' : 'A length in elements, 0 when no subarray matches.', 'Stopping early is not possible: a later subarray may still match.', 'The end of an exhaustive search over ranges.');
}
const startNote = N(3, 'Picks i, the first index of the subarray.', 'Every subarray starts somewhere, so trying every start misses none.', 'i runs from 0 up to the last index of the list.', 'Fixing the start and then the end lists every subarray exactly once.', 'Enumerating all contiguous ranges of a list.');
const identity = (s: RangeSpec) => (s.op === 'sum' ? 'Adding 0 changes nothing, so 0 is the right starting total for a sum.' : 'XOR with 0 changes nothing, so 0 is the right starting value.');

export function tripleNotes(s: RangeSpec, tgt: string, fnWhat: string): LineNote[] {
  const acc = accOf(s);
  return [
    N(1, fnWhat, 'The playground and the tests call solve with the parsed input object.', 'The list is only read; every subarray is examined from scratch.', 'Starting with the plainest correct method makes the cost of each later idea visible.', 'A first, obviously correct answer to check faster ones against.'),
    ansInitNote(s),
    startNote,
    N(4, 'Picks j, the last index of the subarray.', 'Together with i it names one subarray, nums[i..j].', 'j starts at i, so one-element subarrays are included too.', 'Starting j at i + 1 would wrongly skip every single-element subarray.', 'Enumerating all contiguous ranges of a list.'),
    N(5, `Resets ${acc} to 0 for this subarray.`, 'This approach recomputes every subarray on its own, from nothing.', identity(s), "Carrying the total over from the previous j is the better approach's saving.", 'Recomputing an aggregate over a range from scratch.'),
    N(6, 'Walks x over every index from i to j.', 'Every element of the subarray must be folded into its total.', 'x runs from i up to and including j.', 'This third nested loop is exactly what makes the method cubic.', 'Aggregating a range element by element.'),
    N(7, s.op === 'sum' ? 'Adds nums[x] to the running sum.' : 'XORs nums[x] into the running value.', `After the loop ${acc} holds the ${totalWord(s)} of nums[i..j].`, s.op === 'sum' ? 'The += operator adds one element per pass.' : 'The ^= operator flips the bits that are set in nums[x].', 'Calling reduce on a slice does the same work and also copies the slice.', 'Folding a list down to a single value.'),
    checkNote(9, s, tgt),
    returnNote(12, s),
  ];
}

export function doubleNotes(s: RangeSpec, tgt: string, fnWhat: string): LineNote[] {
  const acc = accOf(s);
  return [
    N(1, fnWhat, 'The playground and the tests call solve with the parsed input object.', 'The list is only read; each start reuses one running total.', 'It keeps the brute force\'s two outer loops but drops the third one.', 'A quadratic answer that is still simple to trust.'),
    ansInitNote(s),
    startNote,
    N(4, `Resets ${acc} to 0 for a new start index.`, 'A total that began at another start does not belong to these subarrays.', identity(s), 'Resetting once per start, not once per subarray, removes a whole loop.', 'Running totals restarted at each anchor point.'),
    N(5, 'Grows the subarray one index at a time, from i to the end.', 'Each new j is the previous subarray plus exactly one more element.', 'j starts at i, so the one-element subarray comes first.', 'Growing the range keeps the total valid without recomputing it.', 'Incremental computation over growing ranges.'),
    N(6, s.op === 'sum' ? 'Adds nums[j] to the running sum.' : 'XORs nums[j] into the running value.', `Now ${acc} is the ${totalWord(s)} of nums[i..j], updated in one step.`, s.op === 'sum' ? 'The += operator adds the newly included element.' : 'The ^= operator folds the newly included element in.', "This one-step update replaces the brute force's whole inner loop.", 'Maintaining an aggregate as a range grows.'),
    checkNote(7, s, tgt),
    returnNote(10, s),
  ];
}

function rangePic(nums: ReadonlyArray<number>, i: number, j: number | null, x: number | null): Viz {
  const marks: Record<string, number> = { i };
  if (j !== null) marks['j'] = j;
  if (x !== null) marks['x'] = x;
  return arrayViz(nums, { marks, highlight: x === null ? (j === null ? [i] : [j]) : [x], range: j === null ? null : [i, j] });
}

/** The traced brute force (three loops), for any RangeSpec. Mirrors `tripleListing` line by line. */
export function runTriple(nums: ReadonlyArray<number>, target: number, s: RangeSpec, t: Tracer): number {
  const an = ansOf(s);
  const cn = accOf(s);
  let ans = 0;
  t.emit('init', 2, s.goal === 'count' ? 'count = 0: no matching subarray counted yet.' : 'best = 0: no matching subarray found yet.', arrayViz(nums), [[an, ans]]);
  for (let i = 0; i < nums.length; i++) {
    t.emit('start', 3, `i = ${S(i)}: try every subarray that starts at index ${S(i)}.`, rangePic(nums, i, null, null), [['i', i], [an, ans]]);
    for (let j = i; j < nums.length; j++) {
      t.emit('end', 4, `j = ${S(j)}: the subarray from index ${S(i)} to ${S(j)}.`, rangePic(nums, i, j, null), [['i', i], ['j', j], [an, ans]]);
      let acc = 0;
      t.emit('reset', 5, `${cn} = 0: the ${totalWord(s)} of indices ${S(i)}…${S(j)} is rebuilt from nothing.`, rangePic(nums, i, j, null), [['i', i], ['j', j], [cn, acc], [an, ans]]);
      for (let x = i; x <= j; x++) {
        const v = nums[x] ?? 0;
        t.emit('visit', 6, `x = ${S(x)}: fold in nums[${S(x)}] = ${S(v)}.`, rangePic(nums, i, j, x), [['i', i], ['j', j], ['x', x], [cn, acc]]);
        const old = acc;
        acc = fold(s, acc, v);
        t.emit('fold', 7, `${cn} = ${foldText(s, old, v)} = ${S(acc)}.`, rangePic(nums, i, j, x), [['i', i], ['j', j], ['x', x], [cn, acc]]);
      }
      const hit = acc === target;
      if (hit) ans = s.goal === 'count' ? ans + 1 : Math.max(ans, j - i + 1);
      t.emit(
        'check',
        9,
        hit
          ? s.goal === 'count'
            ? `${S(acc)} equals ${S(target)}: count = ${S(ans)}.`
            : `${S(acc)} equals ${S(target)}: length ${S(j - i + 1)}, best = ${S(ans)}.`
          : `${S(acc)} is not ${S(target)}: this subarray does not count.`,
        arrayViz(nums, { marks: { i, j }, range: [i, j], best: hit ? [i, j] : null }),
        [['i', i], ['j', j], [cn, acc], [an, ans]],
      );
    }
  }
  t.emit('return', 12, `Every subarray checked: the answer is ${S(ans)}.`, arrayViz(nums, { settled: all(nums.length) }), [[an, ans]]);
  return ans;
}

/** The traced better approach (two loops), for any RangeSpec. Mirrors `doubleListing` line by line. */
export function runDouble(nums: ReadonlyArray<number>, target: number, s: RangeSpec, t: Tracer): number {
  const an = ansOf(s);
  const cn = accOf(s);
  let ans = 0;
  t.emit('init', 2, s.goal === 'count' ? 'count = 0: no matching subarray counted yet.' : 'best = 0: no matching subarray found yet.', arrayViz(nums), [[an, ans]]);
  for (let i = 0; i < nums.length; i++) {
    t.emit('start', 3, `i = ${S(i)}: grow subarrays that start at index ${S(i)}.`, rangePic(nums, i, null, null), [['i', i], [an, ans]]);
    let acc = 0;
    t.emit('reset', 4, `${cn} = 0: a fresh running ${totalWord(s)} for start ${S(i)}.`, rangePic(nums, i, null, null), [['i', i], [cn, acc], [an, ans]]);
    for (let j = i; j < nums.length; j++) {
      t.emit('end', 5, `j = ${S(j)}: extend the subarray to index ${S(j)}.`, rangePic(nums, i, j, null), [['i', i], ['j', j], [cn, acc], [an, ans]]);
      const v = nums[j] ?? 0;
      const old = acc;
      acc = fold(s, acc, v);
      t.emit('fold', 6, `${cn} = ${foldText(s, old, v)} = ${S(acc)}, the ${totalWord(s)} of indices ${S(i)}…${S(j)}.`, rangePic(nums, i, j, null), [['i', i], ['j', j], [cn, acc], [an, ans]]);
      const hit = acc === target;
      if (hit) ans = s.goal === 'count' ? ans + 1 : Math.max(ans, j - i + 1);
      t.emit(
        'check',
        7,
        hit
          ? s.goal === 'count'
            ? `${S(acc)} equals ${S(target)}: count = ${S(ans)}.`
            : `${S(acc)} equals ${S(target)}: length ${S(j - i + 1)}, best = ${S(ans)}.`
          : `${S(acc)} is not ${S(target)}: this subarray does not count.`,
        arrayViz(nums, { marks: { i, j }, range: [i, j], best: hit ? [i, j] : null }),
        [['i', i], ['j', j], [cn, acc], [an, ans]],
      );
    }
  }
  t.emit('return', 10, `Every subarray checked: the answer is ${S(ans)}.`, arrayViz(nums, { settled: all(nums.length) }), [[an, ans]]);
  return ans;
}

/** A brute or better approach built from the shared shapes. */
export function rangeApproach<I>(
  key: 'brute' | 'better',
  shape: 'triple' | 'double',
  s: RangeSpec,
  o: { args: string; tgt: string; fnWhat: string; name: string; idea: string; reason: string; read: (input: I) => { nums: ReadonlyArray<number>; target: number } },
): Approach<I, number> {
  const triple = shape === 'triple';
  return {
    key,
    name: o.name,
    idea: o.idea,
    listing: triple ? tripleListing(s, o.args, o.tgt) : doubleListing(s, o.args, o.tgt),
    syntaxLines: triple ? [...TRIPLE_SYNTAX] : [...DOUBLE_SYNTAX],
    notes: triple ? tripleNotes(s, o.tgt, o.fnWhat) : doubleNotes(s, o.tgt, o.fnWhat),
    complexity: triple ? { time: 'O(n³)', space: 'O(1)', reason: o.reason } : { time: 'O(n²)', space: 'O(1)', reason: o.reason },
    run(input, t) {
      const { nums, target } = o.read(input);
      return triple ? runTriple(nums, target, s, t) : runDouble(nums, target, s, t);
    },
  };
}

// ───────────────────────────── 122. Merge two sorted arrays without extra space ─────────────────────────────

export interface MergeIn {
  /** Length m + n: the m sorted values, then n spare slots holding 0. */
  readonly nums1: number[];
  readonly m: number;
  readonly nums2: number[];
  readonly n: number;
}

function sortedField(raw: string | undefined, field: string, which: string): Parsed<number[]> {
  const r = intList(raw, field, { min: 0, max: 7, lo: -99, hi: 99 });
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, k) => k > 0 && v < (r.input[k - 1] ?? v));
  if (bad > 0) {
    return err(field, `The ${which} list must be sorted (non-decreasing); ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}. The merge relies on that order.`);
  }
  return r;
}

/** nums1 (all m + n slots) then nums2, side by side: nums1 is `range`, nums2 is `best`. */
function mergePic(a: ReadonlyArray<number>, b: ReadonlyArray<number>, p: { i?: number; j?: number; w?: number; hi?: number[]; settled?: number[] }): Viz {
  const len = a.length;
  const marks: Record<string, number> = {};
  if (p.i !== undefined && p.i >= 0) marks['i'] = p.i;
  if (p.w !== undefined && p.w >= 0) marks['w'] = p.w;
  if (p.j !== undefined && p.j >= 0) marks['j'] = len + p.j;
  return arrayViz([...a, ...b], { marks, highlight: p.hi ?? [], range: [0, len - 1], best: b.length > 0 ? [len, len + b.length - 1] : null, settled: p.settled ?? [] });
}

const mergeListing = `function solve({ nums1, m, nums2, n }) {
  let i = m - 1;
  let j = n - 1;
  let w = m + n - 1;
  while (j >= 0) {
    if (i >= 0 && nums1[i] > nums2[j]) {
      nums1[w] = nums1[i];
      i--;
    } else {
      nums1[w] = nums2[j];
      j--;
    }
    w--;
  }
  return nums1;
}`;

const mergeFn = N(1, 'Declares solve, which merges nums2 into the spare slots at the end of nums1, keeping everything sorted.', 'The playground and the tests call solve with both lists and their real lengths m and n.', 'nums1 is changed in place and also returned so the result can be printed.', 'Returning a brand-new merged list is easier but breaks the "no extra space" rule.', 'Merging into a buffer that already has room, as in the last step of merge sort.');

const mergeBrute: Approach<MergeIn, number[]> = {
  key: 'brute',
  name: 'Copy nums2 into the spare slots, then sort',
  idea: 'Write nums2 into the n empty slots at the end of nums1 and sort the whole of nums1. Short and correct, but the sort throws away the order both lists already had and costs O((m + n) log(m + n)).',
  listing: `function solve({ nums1, m, nums2, n }) {
  for (let j = 0; j < n; j++) {
    nums1[m + j] = nums2[j];
  }
  nums1.sort((a, b) => a - b);
  return nums1;
}`,
  syntaxLines: [4, 7],
  notes: [
    mergeFn,
    N(2, 'Reads every value of nums2, from left to right.', 'Each one needs a slot in nums1 before the sort can place it.', 'j runs from 0 up to n - 1; with n = 0 the loop never runs.', 'nums1.splice(m, n, ...nums2) does the copy in one call.', 'Copying one array into part of another.'),
    N(3, 'Copies nums2[j] into slot m + j of nums1.', 'Slots m to m + n - 1 are the spare room reserved for nums2.', 'The offset m skips past the real values already in nums1.', 'Copying straight into the right sorted place is what the optimal merge does.', 'Filling a reserved tail of a buffer.'),
    N(5, 'Sorts all m + n values of nums1 in ascending order.', 'After the copy the two sorted halves are jumbled together.', 'The comparator a - b sorts numbers by value, not as text.', 'A merge would use the existing order; sorting ignores it and pays log time for it.', 'Restoring order after joining two collections.'),
    N(6, 'Returns nums1, now holding every value in ascending order.', 'The merged result lives in nums1, as the task asks.', 'The same array object that came in is returned.', 'The original contract returns nothing; returning it here lets the result be shown.', 'The end of an in-place rearrangement.'),
  ],
  complexity: { time: 'O((m + n) log(m + n))', space: 'O(1)', reason: 'The copy is O(n) and the sort of m + n values is O((m + n) log(m + n)); no second array is created by this code (the built-in sort may use its own working memory).' },
  run({ nums1, m, nums2, n }, t) {
    const a = [...nums1];
    for (let j = 0; j < n; j++) {
      t.emit('visit', 2, `j = ${S(j)}: nums2[${S(j)}] = ${S(nums2[j])} needs a slot.`, mergePic(a, nums2, { j, hi: [a.length + j] }), [['j', j]]);
      a[m + j] = nums2[j] ?? 0;
      t.emit('copy', 3, `Copy ${S(nums2[j])} into slot ${S(m + j)} of nums1.`, mergePic(a, nums2, { j, w: m + j, hi: [m + j] }), [['j', j], ['nums1', [...a]]]);
    }
    a.sort((x, y) => x - y);
    t.emit('sort', 5, `Sort nums1: [${a.join(', ')}].`, mergePic(a, nums2, { settled: all(a.length) }), [['nums1', [...a]]]);
    t.emit('return', 6, `The merged list is [${a.join(', ')}].`, mergePic(a, nums2, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const mergeSortedNoExtra: AlgorithmDef<MergeIn, number[]> = {
  id: 'merge-sorted-no-extra',
  title: 'Merge two sorted arrays without extra space',
  source: tufCredit(146, 'Merge two sorted arrays without extra space', 122, [tufPage('merge-two-sorted-arrays-without-extra-space', 'Merge two sorted arrays without extra space'), xArticle('x012')]),
  family: 'two-pointer',
  catalogueIds: ['t0146', 'x012'],
  optimalName: 'Fill from the back with three pointers',
  approaches: [mergeBrute],
  fields: [
    { name: 'nums1', label: 'nums1 (its m real values)', hint: 'Sorted whole numbers from -99 to 99, up to 7. Leave empty for m = 0. The n spare slots are added for you.' },
    { name: 'nums2', label: 'nums2', hint: 'Sorted whole numbers from -99 to 99, up to 7. Leave empty for n = 0.' },
  ],
  limits: '0–7 values in each list (at least one value in total), each from -99 to 99, each list sorted (non-decreasing). nums1 gets n spare slots set to 0. (The original allows up to 1000 per list; seven keeps all three pointers readable.)',
  parse(raw) {
    const a = sortedField(raw['nums1'], 'nums1', 'first');
    if (!a.ok) return a;
    const b = sortedField(raw['nums2'], 'nums2', 'second');
    if (!b.ok) return b;
    if (a.input.length + b.input.length === 0) return err('nums1', 'Enter at least one number in nums1 or nums2; there is nothing to merge.');
    const m = a.input.length;
    const n = b.input.length;
    return { ok: true, input: { nums1: [...a.input, ...new Array<number>(n).fill(0)], m, nums2: b.input, n } };
  },
  run({ nums1, m, nums2, n }, t) {
    const a = [...nums1];
    let i = m - 1;
    let j = n - 1;
    let w = m + n - 1;
    const done = () => all(m + n - 1 - w).map((k) => m + n - 1 - k);
    t.emit('i', 2, `i = ${S(i)}: the last real value of nums1${i >= 0 ? ` (${S(a[i])})` : ' — there is none, m is 0'}.`, mergePic(a, nums2, { i }), [['i', i]]);
    t.emit('j', 3, `j = ${S(j)}: the last value of nums2${j >= 0 ? ` (${S(nums2[j])})` : ' — there is none, n is 0'}.`, mergePic(a, nums2, { i, j }), [['i', i], ['j', j]]);
    t.emit('w', 4, `w = ${S(w)}: the last slot of nums1, where the largest value of all belongs.`, mergePic(a, nums2, { i, j, w }), [['i', i], ['j', j], ['w', w]]);
    for (;;) {
      const go = j >= 0;
      t.emit('loop', 5, go ? `j = ${S(j)}: nums2 still has values to place.` : 'j < 0: every value of nums2 is placed; what is left of nums1 is already where it belongs.', mergePic(a, nums2, { i, j, w, settled: done() }), [['i', i], ['j', j], ['w', w]]);
      if (!go) break;
      const fromA = i >= 0 && (a[i] ?? 0) > (nums2[j] ?? 0);
      const both = i >= 0 ? `nums1[${S(i)}] = ${S(a[i])} vs nums2[${S(j)}] = ${S(nums2[j])}` : 'nums1 has no real values left';
      t.emit('compare', 6, fromA ? `${both}: the nums1 value is larger, so it goes in slot ${S(w)}.` : `${both}: take the nums2 value for slot ${S(w)}${i >= 0 ? ' (ties take nums2, which is still sorted)' : ''}.`, mergePic(a, nums2, { i, j, w, hi: i >= 0 ? [i, a.length + j] : [a.length + j], settled: done() }), [['i', i], ['j', j], ['w', w]]);
      if (fromA) {
        a[w] = a[i] ?? 0;
        t.emit('write', 7, `nums1[${S(w)}] = ${S(a[w])}, moved back from slot ${S(i)}.`, mergePic(a, nums2, { i, j, w, hi: [w], settled: done() }), [['i', i], ['j', j], ['w', w]]);
        i--;
        t.emit('i--', 8, `i = ${S(i)}: ${i >= 0 ? `the next nums1 value to compare is ${S(a[i])}` : 'every real nums1 value has been compared'}.`, mergePic(a, nums2, { i, j, w, settled: done() }), [['i', i], ['j', j], ['w', w]]);
      } else {
        a[w] = nums2[j] ?? 0;
        t.emit('write', 10, `nums1[${S(w)}] = ${S(a[w])}, taken from nums2[${S(j)}].`, mergePic(a, nums2, { i, j, w, hi: [w], settled: done() }), [['i', i], ['j', j], ['w', w]]);
        j--;
        t.emit('j--', 11, `j = ${S(j)}: ${j >= 0 ? `the next nums2 value to place is ${S(nums2[j])}` : 'nums2 is used up'}.`, mergePic(a, nums2, { i, j, w, settled: done() }), [['i', i], ['j', j], ['w', w]]);
      }
      w--;
      t.emit('w--', 13, `w = ${S(w)}: slots after it are final.`, mergePic(a, nums2, { i, j, w, settled: done() }), [['i', i], ['j', j], ['w', w]]);
    }
    t.emit('return', 15, `The merged list is [${a.join(', ')}].`, mergePic(a, nums2, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums1, m, nums2 }) {
    // Independent: a plain merge into a new list.
    const out: number[] = [];
    let p = 0;
    let q = 0;
    while (p < m || q < nums2.length) {
      if (q >= nums2.length || (p < m && (nums1[p] ?? 0) <= (nums2[q] ?? 0))) out.push(nums1[p++] ?? 0);
      else out.push(nums2[q++] ?? 0);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing: mergeListing,
  syntaxLines: [9, 12, 14, 16],
  notes: [
    mergeFn,
    N(2, 'Starts i at the last real value of nums1.', 'The largest values are at the ends, so the merge works from the back.', 'm - 1 is the last of the m real values; it is -1 when m is 0.', 'Starting from the front would overwrite nums1 values not yet read.', 'Merging into the tail of an array that has spare room.'),
    N(3, 'Starts j at the last value of nums2.', 'nums2 is read from its largest value down, like nums1.', 'n - 1 is the last index; it is -1 when nums2 is empty.', 'Reading nums2 from the front would need the smallest slot first, which is still occupied.', 'Two read pointers walking backwards.'),
    N(4, 'Starts w at the very last slot of nums1.', 'The largest of all m + n values belongs there.', 'm + n - 1 is the last index of the full nums1 array.', 'Writing from the back only ever lands on spare or already-read slots.', 'A write pointer that runs ahead of the read pointers.'),
    N(5, 'Keeps going while nums2 still has values to place.', 'Once nums2 is used up, the remaining nums1 values are already in place.', 'j >= 0 is checked before every pass; n = 0 skips the loop.', 'Looping while i >= 0 too would just copy nums1 values onto themselves.', 'Stopping a merge as soon as one source is exhausted.'),
    N(6, 'Checks whether the current nums1 value is the larger one.', 'The larger of the two candidates is the largest value left, so it goes in slot w.', 'i >= 0 guards against reading before the start of nums1.', 'Using >= would also be correct; > sends ties to nums2.', 'Picking the next item in a merge.'),
    N(7, 'Moves nums1[i] back into slot w.', 'It is the largest value not yet placed, so slot w is its final home.', 'A single assignment; slot i will be overwritten later or is already copied.', 'Swapping instead of copying is unnecessary: slot i is free to reuse.', 'Shifting values towards the back of a buffer.'),
    N(8, 'Moves i one step left in nums1.', 'nums1[i] has been placed; the next candidate is just before it.', 'i-- decreases the index by one; -1 means nums1 is exhausted.', 'Tracking a count of placed values instead works but reads less directly.', 'Advancing a read pointer after consuming a value.'),
    N(10, 'Copies nums2[j] into slot w.', 'It is at least as large as every remaining nums1 value, or nums1 has none left.', 'A single assignment from nums2 into nums1.', 'This branch also handles i < 0, so no separate tail-copy loop is needed.', 'Taking the next item from the second source of a merge.'),
    N(11, 'Moves j one step left in nums2.', 'nums2[j] has been placed; the next candidate is just before it.', 'j-- decreases the index by one; -1 ends the loop.', 'Removing items from nums2 with pop would change the caller\'s array.', 'Advancing a read pointer after consuming a value.'),
    N(13, 'Moves w one slot left.', 'Slot w is now final; the next largest value goes just before it.', 'w-- decreases the write index by one after every placement.', 'w always equals i + j + 1, so it could be computed, but a variable is clearer.', 'A write pointer in a backwards merge.'),
    N(15, 'Returns nums1, which now holds all m + n values sorted.', 'Every nums2 value has been placed and the nums1 values left over were already in position.', 'The same array object that came in is returned.', 'The original contract returns nothing; returning it here lets the result be shown.', 'The end of an in-place merge.'),
  ],
  complexity: { time: 'O(m + n)', space: 'O(1)', reason: 'Every pass of the loop places one value in its final slot, so there are at most m + n passes, and only three index variables are used.' },
  teaching: {
    statement: 'You get two lists sorted in non-decreasing order. nums1 has room for m + n values: its first m slots hold real values and the last n slots are spare (filled with 0). nums2 holds n values. Merge nums2 into nums1 so that nums1 holds all m + n values in sorted order, without using a second array.',
    inputFormat: 'nums1 with length m + n (here you type only its m real values), m, nums2 with length n, and n. Both lists sorted, either may be empty.',
    outputFormat: 'Nothing is returned in the original; nums1 is changed in place. Odyssey shows nums1 after the merge.',
    intuition: 'The spare room is at the back of nums1, and the largest values belong at the back. Compare the largest unplaced value of each list and drop the larger one into the last free slot; nothing unread is ever overwritten.',
    bruteForce: 'Copy nums2 into the spare slots and sort the whole of nums1: O((m + n) log(m + n)) time.',
    optimal: 'Three pointers from the back: i in nums1, j in nums2, w for the slot being filled. O(m + n) time, O(1) extra space.',
    edgeCases: ['m = 0: nums1 is only spare room and ends up a copy of nums2.', 'n = 0: nothing to merge; nums1 is unchanged.', 'Negative numbers and repeated values across both lists.', 'Every nums2 value smaller than every nums1 value: all of nums1 shifts back.'],
    mistakes: ['Merging from the front, which overwrites nums1 values before they are read.', 'Stopping when i runs out and forgetting the rest of nums2.', 'Treating the 0s in the spare slots as real values.'],
    hints: ['Where is the free space in nums1, and which values belong there?', 'When nums2 runs out, do the remaining nums1 values need to move?'],
    interview: 'Start with copy-and-sort, then point out that writing from the back never overwrites an unread value, which gives a one-pass merge with constant extra space.',
  },
  examples: [
    { name: 'Interleaved', raw: { nums1: '1, 4, 9', nums2: '2, 3, 10' }, why: 'Both branches run: 10 comes from nums2, then 9 and 4 move back from nums1, then 3 and 2 come from nums2.' },
    { name: 'm = 0', raw: { nums1: '', nums2: '-3, 5' }, why: 'nums1 has no real values; every slot is filled from nums2.' },
    { name: 'n = 0', raw: { nums1: '2, 6', nums2: '' }, why: 'Nothing to merge: the loop never runs and nums1 is returned unchanged.' },
    { name: 'Ties and a full shift', raw: { nums1: '5, 5, 8', nums2: '-1, 5' }, why: 'A tie at 5 goes to nums2, and every nums1 value moves back past -1.' },
  ],
  generate(rand) {
    const hi = rand() < 0.6 ? 6 : 99;
    const list = (len: number) => Array.from({ length: len }, () => randInt(rand, -hi, hi)).sort((x, y) => x - y);
    let m = randInt(rand, 0, 7);
    const n = randInt(rand, 0, 7);
    if (m + n === 0) m = 1;
    return { nums1: list(m).join(', '), nums2: list(n).join(', ') };
  },
};

// ───────────────────────────── 126. Largest subarray with sum 0 ─────────────────────────────

interface ZeroIn {
  readonly nums: number[];
}

const zeroSpec: RangeSpec = { op: 'sum', goal: 'longest' };

const zeroListing = `function solve({ nums }) {
  const first = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    sum += nums[i];
    if (first.has(sum)) {
      best = Math.max(best, i - first.get(sum));
    } else {
      first.set(sum, i);
    }
  }
  return best;
}`;

export const largestSubarraySum0: AlgorithmDef<ZeroIn, number> = {
  id: 'largest-subarray-sum-0',
  title: 'Largest subarray with sum 0',
  source: credit(766, 'Largest Subarray with Sum 0', 126, 'largest-subarray-with-sum-0'),
  family: 'hashing',
  catalogueIds: ['t0766'],
  optimalName: 'Prefix sums with a first-seen map',
  approaches: [
    rangeApproach<ZeroIn>('brute', 'double', zeroSpec, {
      args: 'nums',
      tgt: '0',
      fnWhat: 'Declares solve, which finds the longest run of consecutive values adding up to 0.',
      name: 'Running sum from every start',
      idea: 'Fix a start, then grow the end one step at a time while keeping a running sum, and keep the longest stretch whose sum is 0. Every subarray is checked, so it is O(n²).',
      reason: 'Two nested loops visit all n(n + 1)/2 subarrays, with O(1) work for each because the sum is carried forward.',
      read: (x) => ({ nums: x.nums, target: 0 }),
    }),
  ],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, negatives and zeros welcome. Up to 14.' }],
  limits: '1–14 numbers, each from -20 to 20. (The original allows up to 10^6 values from -1000 to 1000; fourteen keeps the map readable.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 14, lo: -20, hi: 20 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const first = new Map<number, number>([[0, -1]]);
    let sum = 0;
    let best = 0;
    let span: [number, number] | null = null;
    const pic = (i: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: i === null ? {} : { i },
      highlight: span === null ? (i === null ? [] : [i]) : all(span[1] - span[0] + 1).map((x) => (span?.[0] ?? 0) + x),
      table: [...first].map(([key, v]) => ({ key: `sum ${S(key)}`, value: `first at ${S(v)}` })),
      hot: hot === null ? null : `sum ${S(hot)}`,
      found,
    });
    t.emit('first', 2, 'The map remembers where each prefix sum first occurred. Sum 0 occurs "before index 0", at -1.', pic(null, null, null), []);
    t.emit('sum', 3, 'sum = 0: the running prefix sum.', pic(null, null, null), [['sum', sum]]);
    t.emit('best', 4, 'best = 0: no zero-sum subarray found yet.', pic(null, null, null), [['sum', sum], ['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 5, `i = ${S(i)}: find the longest zero-sum subarray ending here.`, pic(i, null, null), [['i', i], ['sum', sum], ['best', best]]);
      sum += nums[i] ?? 0;
      t.emit('add', 6, `sum = ${S(sum)} (prefix through index ${S(i)}).`, pic(i, null, null), [['i', i], ['sum', sum], ['best', best]]);
      const j = first.get(sum);
      t.emit('look', 7, j === undefined ? `Sum ${S(sum)} has not occurred before: no zero-sum subarray ends here.` : `Sum ${S(sum)} first occurred at index ${S(j)}, so indices ${S(j + 1)}…${S(i)} add up to 0.`, pic(i, sum, j !== undefined), [['i', i], ['sum', sum], ['best', best]]);
      if (j !== undefined) {
        if (i - j > best) {
          best = i - j;
          span = [j + 1, i];
        }
        t.emit('measure', 8, `That subarray has length ${S(i)} - ${S(j)} = ${S(i - j)}; best = ${S(best)}.`, pic(i, sum, true), [['i', i], ['sum', sum], ['best', best]]);
      } else {
        first.set(sum, i);
        t.emit('record', 10, `Record sum ${S(sum)} as first seen at index ${S(i)}.`, pic(i, sum, true), [['i', i], ['sum', sum], ['best', best]]);
      }
    }
    t.emit('done', 13, best === 0 ? 'No subarray adds up to 0: the answer is 0.' : `The longest subarray adding up to 0 has length ${S(best)}.`, pic(null, null, null), [['best', best]]);
    return best;
  },
  oracle({ nums }) {
    // Independent: every (start, end) pair, summed with slice and reduce.
    let best = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a; b < nums.length; b++) {
        if (nums.slice(a, b + 1).reduce((p, q) => p + q, 0) === 0) best = Math.max(best, b - a + 1);
      }
    }
    return best;
  },
  format: (o) => S(o),
  listing: zeroListing,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    N(1, 'Declares solve, which finds the longest run of consecutive values adding up to 0.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; the answer is a length.', 'Returning the subarray itself would need its start and end kept as well.', 'Finding balanced stretches: equal gains and losses, equal counts of two kinds.'),
    N(2, 'Creates a map from each prefix sum to the first index where it occurred, with sum 0 at -1.', 'Two equal prefix sums mean the values between them add up to 0.', 'The entry 0 → -1 stands for the empty prefix before index 0.', 'Without that entry, a zero-sum subarray starting at index 0 would be missed.', 'Every prefix-sum plus hash map problem.'),
    N(3, 'Starts the running prefix sum at 0.', 'The prefix sum through i, minus an earlier one, is the sum of the values between.', 'It grows by one element on every pass of the loop.', 'One running number replaces a whole array of prefix sums.', 'Turning range sums into differences.'),
    N(4, 'Starts best, the longest length found, at 0.', '0 is the answer when no subarray adds up to 0.', 'A plain number that is only ever raised.', 'Returning -1 for none would be another valid contract; this problem asks for 0.', 'A maximum where "none found" is possible.'),
    N(5, 'Makes each index the end of the subarrays being considered.', 'Every subarray has exactly one end index.', 'n passes with constant work each, on average.', 'Fixing the end and looking up the best start replaces the inner loop of the brute force.', 'One-pass scans with a lookup table.'),
    N(6, 'Adds nums[i] to the running prefix sum.', 'sum is now the total of nums[0..i].', 'One addition per element.', 'Updating before the lookup makes sure the current element is included.', 'Maintaining a running total.'),
    N(7, 'Checks whether this prefix sum has occurred before.', 'If it has, the values after that earlier index, through i, add up to 0.', 'One map lookup on the current sum.', 'For sum k in general the lookup is sum - k; here k is 0, so it is sum itself.', 'Detecting a repeat with a hash map.'),
    N(8, 'Measures that zero-sum subarray and keeps the longest.', 'Its length is i minus the first index where this sum appeared.', 'first.get(sum) is the earliest such index, which gives the longest stretch.', 'Using the latest index instead would find shorter stretches.', 'Updating a best length from a stored position.'),
    N(10, 'Records the first index where this prefix sum appeared.', 'Later ends may start their zero-sum subarray right after it.', 'Only reached when the sum is new, so the earliest index is never overwritten.', 'Overwriting on every pass is the classic bug that shortens answers.', 'Keep-the-earliest maps for longest-range questions.'),
    N(13, 'Returns the longest zero-sum length.', 'Every end index has been paired with its earliest matching start.', 'A length in elements, 0 when there is none.', 'Keep the start index too if the subarray itself is wanted.', 'The end of a one-pass prefix-sum scan.'),
  ],
  complexity: { time: 'O(n) on average', space: 'O(n)', reason: 'One pass with one map lookup and at most one insert per element; the map can hold up to n + 1 distinct prefix sums.' },
  teaching: {
    statement: 'Given a list of whole numbers (negatives and zeros allowed), return the length of the longest stretch of consecutive values whose total is exactly 0. Return 0 if no such stretch exists.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'One number: the length of the longest zero-sum subarray, or 0.',
    intuition: 'If the running total is the same at two points, everything in between added up to 0. So remember where each running total first appeared, and the farthest-back repeat gives the longest stretch.',
    bruteForce: 'From every start, grow the end with a running sum and keep the longest stretch that reaches 0: O(n²) time, O(1) space.',
    optimal: 'Running prefix sum plus a map from each sum to its first index (with 0 at -1): O(n) average time, O(n) space.',
    edgeCases: ['No zero-sum stretch at all: the answer is 0.', 'A single 0 is a stretch of length 1.', 'The whole list adds up to 0, which needs the 0 → -1 entry.', 'Repeated running totals, where only the first index should be kept.'],
    mistakes: ['Forgetting the 0 → -1 entry, which misses stretches that start at index 0.', 'Overwriting a sum\'s index with a later one, which shortens the answer.', 'Trying a sliding window, which fails because values can be negative.'],
    hints: ['When do two running totals tell you the values between them add up to 0?', 'For the longest stretch, which occurrence of a repeated total do you want: the first or the last?'],
    interview: 'Present it as the k = 0 case of the longest-subarray-with-sum-k problem, and explain why the map stores the first index rather than a count.',
  },
  examples: [
    { name: 'Balanced middle', raw: { nums: '6, -2, 2, -5, 5, 3' }, why: 'The running total returns to 6 after index 4, so indices 1…4 add up to 0: length 4.' },
    { name: 'None', raw: { nums: '1, 2, 3' }, why: 'Every running total is new, so the answer is 0.' },
    { name: 'Single zero', raw: { nums: '0' }, why: 'One 0 is a stretch of length 1, found through the 0 → -1 entry.' },
    { name: 'Whole list', raw: { nums: '4, -4, 4, -4' }, why: 'Running totals repeat often; keeping the first index makes the whole list (length 4) the answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    const hi = rand() < 0.7 ? 4 : 20;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
};

// ───────────────────────────── 128. Count subarrays with given XOR k ─────────────────────────────

interface XorIn {
  readonly nums: number[];
  readonly k: number;
}

const xorSpec: RangeSpec = { op: 'xor', goal: 'count' };
const xorFn = 'Declares solve, which counts the subarrays whose XOR of all values equals k.';

const xorListing = `function solve({ nums, k }) {
  const seen = new Map([[0, 1]]);
  let xr = 0;
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    xr ^= nums[i];
    count += seen.get(xr ^ k) ?? 0;
    seen.set(xr, (seen.get(xr) ?? 0) + 1);
  }
  return count;
}`;

export const countSubarraysXorK: AlgorithmDef<XorIn, number> = {
  id: 'count-subarrays-xor-k',
  title: 'Count subarrays with XOR k',
  source: credit(163, 'Count subarrays with given xor K', 128, 'count-subarrays-with-given-xor-k'),
  family: 'hashing',
  catalogueIds: ['t0163'],
  optimalName: 'Prefix XOR with a count map',
  approaches: [
    rangeApproach<XorIn>('brute', 'triple', xorSpec, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: xorFn,
      name: 'XOR every subarray from scratch',
      idea: 'Try every start and every end, and XOR the values in between from scratch each time. Obviously correct, but recomputing each subarray makes it O(n³).',
      reason: 'Three nested loops: n(n + 1)/2 subarrays, each XORed element by element, which is about n³/6 steps; only a few numbers are stored.',
      read: (x) => ({ nums: x.nums, target: x.k }),
    }),
    rangeApproach<XorIn>('better', 'double', xorSpec, {
      args: 'nums, k',
      tgt: 'k',
      fnWhat: xorFn,
      name: 'Running XOR from every start',
      idea: 'Fix a start and grow the end one step at a time, folding each new value into a running XOR. It drops the innermost loop, but still checks all n(n + 1)/2 subarrays: O(n²).',
      reason: 'Two nested loops visit every subarray once, and the running XOR makes each visit O(1).',
      read: (x) => ({ nums: x.nums, target: x.k }),
    }),
  ],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 15, commas between. Up to 12.' },
    { name: 'k', label: 'k', hint: 'The target XOR, 1 to 15.' },
  ],
  limits: '1–12 numbers, each from 1 to 15; k from 1 to 15. (The original allows up to 10^5 values up to 10^9; four-bit values keep every XOR easy to check by hand.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 1, hi: 15 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, 15);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  run({ nums, k }, t) {
    const seen = new Map<number, number>([[0, 1]]);
    let xr = 0;
    let count = 0;
    const pic = (i: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: i === null ? {} : { i },
      highlight: i === null ? [] : [i],
      table: [...seen].map(([key, v]) => ({ key: `xor ${S(key)}`, value: `${S(v)}×` })),
      hot: hot === null ? null : `xor ${S(hot)}`,
      found,
    });
    t.emit('seen', 2, 'The map counts how often each prefix XOR has occurred. The empty prefix has XOR 0, once.', pic(null, null, null), [['k', k]]);
    t.emit('xr', 3, 'xr = 0: the running prefix XOR.', pic(null, null, null), [['k', k], ['xr', xr]]);
    t.emit('count', 4, 'count = 0: subarrays found so far.', pic(null, null, null), [['k', k], ['xr', xr], ['count', count]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 5, `i = ${S(i)}: count every subarray that ends here.`, pic(i, null, null), [['i', i], ['xr', xr], ['count', count]]);
      const old = xr;
      xr ^= nums[i] ?? 0;
      t.emit('fold', 6, `xr = ${S(old)} XOR ${S(nums[i])} = ${S(xr)} (prefix XOR through index ${S(i)}).`, pic(i, null, null), [['i', i], ['xr', xr], ['count', count]]);
      const want = xr ^ k;
      const hits = seen.get(want) ?? 0;
      count += hits;
      t.emit('look', 7, hits > 0 ? `A subarray ending here has XOR ${S(k)} whenever an earlier prefix had XOR ${S(xr)} XOR ${S(k)} = ${S(want)}. There were ${S(hits)}: count = ${S(count)}.` : `No earlier prefix had XOR ${S(xr)} XOR ${S(k)} = ${S(want)}, so no subarray ending here has XOR ${S(k)}.`, pic(i, want, hits > 0), [['i', i], ['xr', xr], ['count', count]]);
      seen.set(xr, (seen.get(xr) ?? 0) + 1);
      t.emit('record', 8, `Record this prefix: XOR ${S(xr)} has now occurred ${S(seen.get(xr))} time(s).`, pic(i, xr, true), [['i', i], ['xr', xr], ['count', count]]);
    }
    t.emit('done', 10, `${S(count)} subarray(s) have XOR ${S(k)}.`, pic(null, null, null), [['count', count]]);
    return count;
  },
  oracle({ nums, k }) {
    // Independent: every (start, end) pair, XORed with slice and reduce.
    let c = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a; b < nums.length; b++) {
        if (nums.slice(a, b + 1).reduce((p, q) => p ^ q, 0) === k) c++;
      }
    }
    return c;
  },
  format: (o) => S(o),
  listing: xorListing,
  syntaxLines: [9, 11],
  notes: [
    N(1, xorFn, 'The playground and the tests call solve with the list and the target k.', 'The list is only read; the answer is a count.', 'A sliding window cannot work here: XOR does not grow or shrink steadily.', 'Counting ranges with a target value under any self-inverse operation.'),
    N(2, 'Creates the map of prefix-XOR counts, with XOR 0 seen once.', 'The empty prefix lets subarrays that start at index 0 be counted.', 'Map from a prefix XOR to how many prefixes produced it.', 'Forgetting the [0, 1] entry misses every subarray starting at index 0.', 'Every prefix-XOR plus hash map problem.'),
    N(3, 'Starts the running prefix XOR at 0.', 'The XOR of nums[j+1..i] is prefix(i) XOR prefix(j), because equal parts cancel.', 'XOR with 0 changes nothing, so 0 is the right start.', 'One running number replaces a whole array of prefix XORs.', 'Range XORs from two prefixes.'),
    N(4, 'Starts the answer count at 0.', 'Nothing has been counted before the scan begins.', 'It can grow by more than one per pass: many earlier prefixes can match.', 'Storing the matching subarrays would cost memory nobody asked for.', 'Counting matches during a scan.'),
    N(5, 'Makes each index the end of the subarrays being counted.', 'Every subarray has exactly one end index.', 'n passes with constant work each, on average.', 'Fixing the end and looking up starts in the map replaces both inner loops of the brute force.', 'Two-sum style lookups over prefixes.'),
    N(6, 'Folds nums[i] into the running prefix XOR.', 'xr is now the XOR of nums[0..i].', 'The ^= operator flips the bits that are set in nums[i].', 'Updating before the lookup makes sure the current element is included.', 'Maintaining a running XOR.'),
    N(7, 'Adds how many earlier prefixes had XOR equal to xr XOR k.', 'If prefix(j) = xr XOR k, then prefix(j) XOR xr = k, so nums[j+1..i] has XOR k.', 'The ?? 0 treats a value never seen as zero matches.', 'This is two-sum with XOR in place of subtraction: XOR is its own inverse.', 'Complement lookups under XOR.'),
    N(8, 'Records the current prefix XOR in the map.', 'Later end indices may need it as a starting point.', 'Its count goes up by one, starting from 0 if it is new.', 'Recording after the lookup stops a prefix from pairing with itself.', 'Insert after query, so nothing matches itself.'),
    N(10, 'Returns the number of subarrays with XOR k.', 'Every end index has been paired with every matching start.', 'A whole number, 0 when no subarray matches.', 'O(n) here instead of O(n²) or O(n³) for the slower approaches.', 'The end of a prefix-XOR scan.'),
  ],
  complexity: { time: 'O(n) on average', space: 'O(n)', reason: 'One pass with one map lookup and one map update per element; the map can hold up to n + 1 distinct prefix XORs.' },
  teaching: {
    statement: 'Given a list of positive whole numbers and a target k, count how many contiguous non-empty subarrays have an XOR (of all their values) equal to k.',
    inputFormat: 'A non-empty list of positive whole numbers and a positive whole number k.',
    outputFormat: 'One number: how many subarrays have XOR k.',
    intuition: 'XOR cancels itself: the XOR of a subarray is the XOR of two prefix XORs. At each index, the subarrays ending there with XOR k start right after earlier prefixes whose XOR is (current XOR k), so count those with a map.',
    bruteForce: 'XOR every subarray from scratch: O(n³). Keeping a running XOR per start gives O(n²).',
    optimal: 'Running prefix XOR plus a map counting how often each prefix XOR occurred: O(n) average time, O(n) space.',
    edgeCases: ['One element equal to k: the answer is 1.', 'No subarray reaches k: the answer is 0.', 'Repeated values, where many prefixes share the same XOR and one lookup adds several.'],
    mistakes: ['Forgetting the initial entry {0: 1}.', 'Looking up xr - k instead of xr XOR k, as if XOR were a sum.', 'Recording the prefix before looking it up.'],
    hints: ['What is a XOR a? Use it to write the XOR of nums[j+1..i] with two prefixes.', 'At index i, which earlier prefix XOR are you looking for?'],
    interview: 'Present it as the XOR twin of counting subarrays with sum k: the same prefix map, with XOR as the inverse of itself in place of subtraction.',
  },
  examples: [
    { name: 'Several matches', raw: { nums: '5, 3, 6, 1, 7', k: '6' }, why: 'Prefix XORs 5, 6, 0, 1, 6 repeat and pair up: 4 subarrays have XOR 6.' },
    { name: 'Single value', raw: { nums: '7', k: '7' }, why: 'The one-element list is itself the match: 1.' },
    { name: 'No match', raw: { nums: '1, 2, 4', k: '8' }, why: 'Every subarray XOR stays below 8, so the answer is 0.' },
    { name: 'Repeats', raw: { nums: '3, 3, 3, 3', k: '3' }, why: 'Every odd-length stretch has XOR 3: 6 subarrays, with lookups adding 2 at a time.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const hi = rand() < 0.7 ? 7 : 15;
    const vals = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const a = randInt(rand, 0, n - 1);
    const b = randInt(rand, a, n - 1);
    let k = vals.slice(a, b + 1).reduce((p, q) => p ^ q, 0);
    if (k === 0 || rand() < 0.25) k = randInt(rand, 1, 15);
    return { nums: vals.join(', '), k: S(k) };
  },
};
