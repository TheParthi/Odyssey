import { intList, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The A2Z sheet's sorting step (positions 84–90). Each problem is itself a sorting algorithm, so
 * its brute approach is the plainest correct version and the optimal one removes that version's
 * waste: extra arrays, needless passes, or needless writes.
 */

const S = String;

export interface Nums {
  readonly nums: number[];
}
type Out = number[];

export const sortInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99. (The original allows far more; ten keeps every comparison visible.)',
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
};

export function genSort(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 10);
  const hi = rand() < 0.4 ? 5 : 99;
  const vals = Array.from({ length: n }, () => randInt(rand, -hi, hi));
  const r = rand();
  if (r < 0.15) vals.sort((a, b) => a - b);
  else if (r < 0.3) vals.sort((a, b) => b - a);
  return { nums: vals.join(', ') };
}

export const sortExamples = [
  { name: 'Mixed', raw: { nums: '5, 2, 9, 1, 5, 6' }, why: 'A typical unsorted list with a repeated value.' },
  { name: 'Already sorted', raw: { nums: '1, 2, 3, 4' }, why: 'Shows which versions notice there is nothing to do.' },
  { name: 'Reversed', raw: { nums: '4, 3, 2, 1' }, why: 'The worst case for the simple sorts: every pair is out of order.' },
  { name: 'Single', raw: { nums: '7' }, why: 'One element is already sorted.' },
];

const sortOracle = ({ nums }: Nums): Out => {
  // Counting sort over the allowed range: independent of every listing here.
  const count = new Array<number>(199).fill(0);
  for (const x of nums) count[x + 99] = (count[x + 99] ?? 0) + 1;
  const out: number[] = [];
  count.forEach((c, k) => {
    for (let r = 0; r < c; r++) out.push(k - 99);
  });
  return out;
};

const fnNote: LineNote = N(1, 'Declares solve, which returns the numbers in ascending order.', 'The playground and the tests call solve with the list.', 'The input object is destructured; the caller\'s list is never changed.', 'Sorting the caller\'s array in place is also common; a copy keeps the input readable.', 'Any sorting routine.');
const copyNote = (line: number): LineNote => N(line, 'Makes a working copy of the list.', 'The sort rearranges the copy, so the caller\'s list stays as it was.', 'slice() with no arguments copies the whole array.', 'Sorting in place saves the copy when the caller does not need the original.', 'Defensive copies before mutation.');
const returnNote = (line: number, what: string): LineNote => N(line, what, 'Every element is now in ascending order.', 'A plain return of the sorted array.', 'Nothing else to compute.', 'The end of a sorting routine.');
const swapNote = (line: number, what: string, why: string): LineNote => N(line, what, why, 'Destructuring assignment swaps both slots at once, without a temporary.', 'A temporary variable does the same in three lines.', 'Swapping two entries of an array.');
const recurseNote = (line: number, what: string, why: string): LineNote => N(line, what, why, 'The call returns only when that part is finished.', 'A loop can do the same work without the call stack.', 'Divide-and-conquer and recursive loops.');

const fmt = (o: Out) => o.join(', ');
const all = (n: number) => Array.from({ length: n }, (_, k) => k);

// ───────────────────────────── Selection sort ─────────────────────────────

const selBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Pull the minimum out into a new list',
  idea: 'Repeatedly find the smallest remaining number, append it to a new list and remove it from the old one. Correct, but it builds a second list and every removal shifts the rest.',
  listing: `function solve({ nums }) {
  const rest = nums.slice();
  const out = [];
  while (rest.length > 0) {
    let m = 0;
    for (let k = 1; k < rest.length; k++) {
      if (rest[k] < rest[m]) {
        m = k;
      }
    }
    out.push(rest[m]);
    rest.splice(m, 1);
  }
  return out;
}`,
  syntaxLines: [9, 10, 13, 15],
  notes: [
    fnNote,
    N(2, 'Copies the numbers into rest: the ones not placed yet.', 'Numbers are removed from it one by one.', 'slice() copies the whole array.', 'Swapping within one array avoids the second list (the optimal approach).', 'Working pools of items still to process.'),
    N(3, 'Starts the sorted output list empty.', 'Numbers are appended smallest first.', 'An array literal that grows in the loop.', 'Nothing simpler.', 'Building a result in order.'),
    N(4, 'Repeats while numbers remain.', 'Each round moves one number across.', 'rest.length > 0 means something is left.', 'Nothing simpler.', 'Draining a pool.'),
    N(5, 'Guesses that the minimum is at index 0.', 'The scan below corrects the guess.', 'm holds an index, not a value.', 'Nothing simpler.', 'Running minimum by index.'),
    N(6, 'Scans the rest of the pool.', 'Every remaining number might be the minimum.', 'k runs from 1 to the end.', 'Nothing simpler.', 'Scanning for a minimum.'),
    N(7, 'Checks whether rest[k] is smaller than the best so far.', 'A smaller value is the new minimum.', 'A strict comparison keeps the first of equal values.', 'Nothing simpler.', 'Running minimum.'),
    N(8, 'Records k as the minimum\'s index.', 'It beat the previous best.', 'A plain assignment of the index.', 'Nothing simpler.', 'Running minimum by index.'),
    N(11, 'Appends the minimum to the output.', 'It is the smallest number not yet placed.', 'out.push adds at the end.', 'Nothing simpler.', 'Building a result in order.'),
    N(12, 'Removes the minimum from the pool.', 'It must not be picked again.', 'splice(m, 1) removes one element and shifts the rest left.', 'Swapping it to the front avoids the shifting.', 'Removing from the middle of a list.'),
    returnNote(14, 'Returns the new list, smallest first.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n rounds, each scanning and shifting up to n numbers; the output is a second list of n.' },
  run({ nums }, t) {
    const rest = nums.slice();
    const out: number[] = [];
    const pic = (marks: Record<string, number> = {}, hi: number[] = []) => {
      const off = out.length;
      const shifted = Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, v + off]));
      return arrayViz([...out, ...rest], { marks: shifted, highlight: hi.map((h) => h + off), settled: all(out.length), range: rest.length > 0 ? [off, off + rest.length - 1] : null });
    };
    t.emit('rest', 2, 'rest holds every number; none placed yet.', pic(), [['rest', [...rest]]]);
    t.emit('out', 3, 'out starts empty.', pic(), [['out', []]]);
    for (;;) {
      t.emit('round', 4, rest.length > 0 ? `${S(rest.length)} number(s) left to place.` : 'Nothing left: every number is placed.', pic(), [['left', rest.length]]);
      if (rest.length === 0) break;
      let m = 0;
      t.emit('guess', 5, `Guess the minimum is ${S(rest[0])}.`, pic({ m }), [['m', 0]]);
      for (let k = 1; k < rest.length; k++) {
        t.emit('scan', 6, `Next candidate: ${S(rest[k])}.`, pic({ m, k }, [k]), [['k', k]]);
        const smaller = (rest[k] ?? 0) < (rest[m] ?? 0);
        t.emit('compare', 7, smaller ? `${S(rest[k])} < ${S(rest[m])}: a new minimum.` : `${S(rest[k])} is not below ${S(rest[m])}.`, pic({ m, k }, [k, m]), [['k', k], ['m', m]]);
        if (smaller) {
          m = k;
          t.emit('set', 8, `The minimum is now ${S(rest[m])}.`, pic({ m }), [['m', m]]);
        }
      }
      out.push(rest[m] ?? 0);
      t.emit('push', 11, `Append ${S(rest[m])} to out.`, arrayViz([...out, ...rest.filter((_, k) => k !== m)], { settled: all(out.length) }), [['out', [...out]]]);
      rest.splice(m, 1);
      t.emit('remove', 12, 'Remove it from rest; the numbers after it shift left.', pic(), [['rest', [...rest]]]);
    }
    t.emit('return', 14, `The sorted list is ${fmt(out)}.`, arrayViz(out, { settled: all(out.length) }), [['answer', out]]);
    return out;
  },
};

export const selectionSort: AlgorithmDef<Nums, Out> = {
  id: 'selection-sort',
  title: 'Selection sort',
  source: credit(1031, 'Selection Sort', 84, 'selection-sort'),
  family: 'search-sort',
  catalogueIds: ['t1031'],
  ...sortInput,
  optimalName: 'Swap each minimum into place',
  approaches: [selBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let i = 0; i < a.length - 1; i++) {
    let m = i;
    for (let k = i + 1; k < a.length; k++) {
      if (a[k] < a[m]) {
        m = k;
      }
    }
    [a[i], a[m]] = [a[m], a[i]];
  }
  return a;
}`,
  syntaxLines: [8, 9, 11, 13],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Fills positions 0 to n − 2 one at a time.', 'Once those hold the right numbers, the last one is right too.', 'i is the next slot to fill.', 'Running i to n − 1 would only swap the last element with itself.', 'Building a sorted prefix.'),
    N(4, 'Guesses that the minimum of the unsorted part is at i.', 'The scan below corrects it.', 'm holds an index.', 'Nothing simpler.', 'Running minimum by index.'),
    N(5, 'Scans the unsorted part after i.', 'Any of those may be smaller.', 'k runs from i + 1 to the end.', 'Nothing simpler.', 'Scanning for a minimum.'),
    N(6, 'Checks whether a[k] is smaller than the best so far.', 'A smaller value is the new minimum.', 'A strict comparison.', 'Nothing simpler.', 'Running minimum.'),
    N(7, 'Records k as the minimum\'s index.', 'It beat the previous best.', 'A plain assignment of the index.', 'Nothing simpler.', 'Running minimum by index.'),
    swapNote(10, 'Swaps the minimum into slot i.', 'Slot i now holds the smallest unsorted number, so it is final.'),
    returnNote(12, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 comparisons but at most n − 1 swaps; everything happens inside the one copy.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    for (let i = 0; ; i++) {
      t.emit('slot', 3, i < a.length - 1 ? `Fill slot ${S(i)} with the smallest of the rest.` : 'Every slot but the last is filled, so the last is right too.', arrayViz(a, { marks: i < a.length ? { i } : {}, settled: all(Math.min(i, a.length)) }), [['i', i]]);
      if (i >= a.length - 1) break;
      let m = i;
      t.emit('guess', 4, `Guess the minimum is ${S(a[i])} at ${S(i)}.`, arrayViz(a, { marks: { i, m }, settled: all(i) }), [['m', m]]);
      for (let k = i + 1; k < a.length; k++) {
        t.emit('scan', 5, `Look at ${S(a[k])} (index ${S(k)}).`, arrayViz(a, { marks: { i, m, k }, highlight: [k], settled: all(i) }), [['k', k]]);
        const smaller = (a[k] ?? 0) < (a[m] ?? 0);
        t.emit('compare', 6, smaller ? `${S(a[k])} < ${S(a[m])}: a new minimum.` : `${S(a[k])} is not below ${S(a[m])}.`, arrayViz(a, { marks: { i, m, k }, highlight: [k, m], settled: all(i) }), [['k', k], ['m', m]]);
        if (smaller) {
          m = k;
          t.emit('set', 7, `The minimum is now ${S(a[m])} at ${S(m)}.`, arrayViz(a, { marks: { i, m }, settled: all(i) }), [['m', m]]);
        }
      }
      const x = a[i] ?? 0;
      a[i] = a[m] ?? 0;
      a[m] = x;
      t.emit('swap', 10, m === i ? `${S(a[i])} is already in slot ${S(i)}.` : `Swap ${S(a[i])} into slot ${S(i)}.`, arrayViz(a, { marks: { i }, highlight: [i, m], settled: all(i + 1) }), [['a', [...a]]]);
    }
    t.emit('return', 12, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order using selection sort: repeatedly select the smallest number that is not yet placed and put it in the next position.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'After round i, the first i + 1 slots hold the i + 1 smallest numbers in order. Each round only needs the minimum of what is left.',
    bruteForce: 'Move each minimum into a new list and delete it from the old one: O(n²) time, O(n) extra memory.',
    optimal: 'Swap each minimum into its slot inside one array: O(n²) comparisons, at most n − 1 swaps, O(1) extra memory.',
    edgeCases: ['Already sorted: still about n² / 2 comparisons, but every swap is with itself.', 'Repeated values: the order between equal values may change (selection sort is not stable).'],
    mistakes: ['Swapping inside the inner loop every time a smaller value is seen, which turns it into a slower bubble-like sort.', 'Starting the inner loop at i instead of i + 1 (harmless but wasted).'],
    hints: ['Which number belongs in slot 0?', 'Once slot 0 is right, what problem is left?'],
    interview: 'Know its strengths: the fewest swaps of the simple sorts; its weakness: always O(n²) comparisons and not stable.',
  },
  examples: sortExamples,
  generate: genSort,
};

// ───────────────────────────── Bubble sort ─────────────────────────────

function bubblePass(a: number[], end: number, t: Tracer, lines: { loop: number; cmp: number; swap: number; flag?: number }, sortedFrom: number): boolean {
  let swapped = false;
  for (let k = 0; k < end; k++) {
    t.emit('pair', lines.loop, `Compare positions ${S(k)} and ${S(k + 1)}.`, arrayViz(a, { marks: { k }, highlight: [k, k + 1], settled: all(a.length).filter((x) => x >= sortedFrom) }), [['k', k]]);
    const out = (a[k] ?? 0) > (a[k + 1] ?? 0);
    t.emit('compare', lines.cmp, out ? `${S(a[k])} > ${S(a[k + 1])}: out of order.` : `${S(a[k])} ≤ ${S(a[k + 1])}: in order.`, arrayViz(a, { marks: { k }, highlight: [k, k + 1], settled: all(a.length).filter((x) => x >= sortedFrom) }), [['k', k]]);
    if (out) {
      const x = a[k] ?? 0;
      a[k] = a[k + 1] ?? 0;
      a[k + 1] = x;
      t.emit('swap', lines.swap, `Swap them: ${S(a[k])}, ${S(a[k + 1])}.`, arrayViz(a, { marks: { k }, highlight: [k, k + 1], settled: all(a.length).filter((y) => y >= sortedFrom) }), [['a', [...a]]]);
      swapped = true;
      if (lines.flag !== undefined) t.emit('flag', lines.flag, 'Note that this pass made a swap.', arrayViz(a, { marks: { k }, settled: all(a.length).filter((y) => y >= sortedFrom) }), [['swapped', true]]);
    }
  }
  return swapped;
}

const bubBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'n − 1 full passes',
  idea: 'Walk the whole list comparing neighbours and swapping any pair that is out of order, and do that n − 1 times. Each pass carries the largest remaining number to the end, so n − 1 passes always finish, even when the list was sorted early.',
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let pass = 0; pass < a.length - 1; pass++) {
    for (let k = 0; k < a.length - 1; k++) {
      if (a[k] > a[k + 1]) {
        [a[k], a[k + 1]] = [a[k + 1], a[k]];
      }
    }
  }
  return a;
}`,
  syntaxLines: [7, 8, 9, 11],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Runs n − 1 passes.', 'Each pass moves at least one more number to its final place at the end.', 'pass counts 0 to n − 2.', 'Stopping when a pass makes no swap is often much sooner (the optimal approach).', 'Repeat-until-settled algorithms.'),
    N(4, 'Walks every neighbouring pair.', 'Any pair may be out of order.', 'k runs to n − 2 so k + 1 stays inside the array.', 'The tail already sorted could be skipped.', 'Neighbour scans.'),
    N(5, 'Checks whether the pair is out of order.', 'Only out-of-order pairs are swapped.', 'Strict > keeps equal values in place (stable).', 'Nothing simpler.', 'Local order checks.'),
    swapNote(6, 'Swaps the two neighbours.', 'The larger number moves one step towards the end.'),
    returnNote(10, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Always (n − 1)² neighbour comparisons, sorted input or not.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    for (let pass = 0; ; pass++) {
      t.emit('pass', 3, pass < a.length - 1 ? `Pass ${S(pass + 1)} of ${S(a.length - 1)}.` : 'All passes done.', arrayViz(a, { settled: all(a.length).filter((x) => x >= a.length - pass) }), [['pass', pass]]);
      if (pass >= a.length - 1) break;
      bubblePass(a, a.length - 1, t, { loop: 4, cmp: 5, swap: 6 }, a.length - pass);
    }
    t.emit('return', 10, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const bubbleSort: AlgorithmDef<Nums, Out> = {
  id: 'bubble-sort',
  title: 'Bubble sort',
  source: credit(467, 'Bubble Sort', 85, 'bubble-sort'),
  family: 'search-sort',
  catalogueIds: ['t0467'],
  ...sortInput,
  optimalName: 'Shrink the range and stop early',
  approaches: [bubBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let k = 0; k < end; k++) {
      if (a[k] > a[k + 1]) {
        [a[k], a[k + 1]] = [a[k + 1], a[k]];
        swapped = true;
      }
    }
    if (!swapped) {
      break;
    }
  }
  return a;
}`,
  syntaxLines: [9, 10, 13, 14, 16],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Shrinks the unsorted range by one each pass.', 'After each pass the largest unsorted number sits at position end, finished.', 'end starts at the last index and counts down.', 'Always scanning to the end repeats work on the sorted tail.', 'Shrinking a working range.'),
    N(4, 'Starts the pass believing nothing will be swapped.', 'A pass with no swap proves the list is sorted.', 'A boolean flag, reset every pass.', 'Nothing simpler.', 'Early-exit flags.'),
    N(5, 'Walks the neighbouring pairs up to end.', 'Positions after end are already final.', 'k runs while k < end.', 'Nothing simpler.', 'Neighbour scans.'),
    N(6, 'Checks whether the pair is out of order.', 'Only out-of-order pairs are swapped.', 'Strict > keeps equal values in order (stable).', 'Nothing simpler.', 'Local order checks.'),
    swapNote(7, 'Swaps the two neighbours.', 'The larger number moves one step towards end.'),
    N(8, 'Records that this pass changed something.', 'The list may not be sorted yet.', 'Sets the flag to true.', 'Counting swaps works too.', 'Early-exit flags.'),
    N(11, 'Checks whether the pass made no swap.', 'Then every neighbour is in order, so the list is sorted.', 'Reads the swapped flag.', 'Nothing simpler.', 'Early-exit flags.'),
    N(12, 'Stops sorting early.', 'More passes would change nothing.', 'break leaves the outer loop.', 'Without it the sorted list is still scanned again and again.', 'Leaving a loop once the work is done.'),
    returnNote(15, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Worst case about n² / 2 comparisons; an already sorted list takes one pass, O(n).' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    for (let end = a.length - 1; ; end--) {
      t.emit('range', 3, end > 0 ? `Pass over positions 0 to ${S(end)}.` : 'The range is down to one element: sorted.', arrayViz(a, { range: end > 0 ? [0, end] : null, settled: all(a.length).filter((x) => x > end) }), [['end', end]]);
      if (end <= 0) break;
      t.emit('flag', 4, 'swapped = false for this pass.', arrayViz(a, { range: [0, end], settled: all(a.length).filter((x) => x > end) }), [['swapped', false]]);
      const swapped = bubblePass(a, end, t, { loop: 5, cmp: 6, swap: 7, flag: 8 }, end + 1);
      t.emit('check', 11, swapped ? 'This pass swapped something: keep going.' : 'No swap in this pass: the list is sorted.', arrayViz(a, { settled: all(a.length).filter((x) => x >= end) }), [['swapped', swapped]]);
      if (!swapped) {
        t.emit('stop', 12, 'Stop early.', arrayViz(a, { settled: all(a.length) }), [['end', end]]);
        break;
      }
    }
    t.emit('return', 15, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order using bubble sort: walk the list swapping neighbours that are out of order, and repeat until no swaps are needed.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'Each pass pushes the largest remaining number to the end like a bubble rising. A pass that swaps nothing proves the list is sorted.',
    bruteForce: 'Always n − 1 full passes over the whole list.',
    optimal: 'Shrink the range by one each pass and stop after a pass with no swaps: O(n) on sorted input, O(n²) worst case.',
    edgeCases: ['Already sorted: the optimal version stops after one pass.', 'Reversed: every comparison swaps; the worst case.'],
    mistakes: ['Comparing a[k] with a[k + 1] for k up to n − 1, which reads past the end.', 'Using >= in the comparison, which swaps equal values and makes the sort unstable.'],
    hints: ['After one full pass, where is the largest number?', 'How can a pass tell you the list is already sorted?'],
    interview: 'Mention stability and the early-exit best case of O(n).',
  },
  examples: sortExamples,
  generate: genSort,
};

// ───────────────────────────── Insertion sort: brute for the existing problem ─────────────────────────────

export const insertionBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Insert by swapping neighbours',
  idea: 'Take each number in turn and swap it leftwards past every larger neighbour until it is in place. Correct and simple, but each step is a full swap (three writes) where a shift needs one.',
  listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0 && a[j - 1] > a[j]; j--) {
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
    }
  }
  return a;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Takes each number from the second one onwards.', 'Everything before i is already sorted; a[i] joins it.', 'i runs from 1 to the end.', 'Nothing simpler.', 'Growing a sorted prefix.'),
    N(4, 'Moves left while the neighbour on the left is bigger.', 'The new number belongs before every larger number in the prefix.', 'j starts at i; the loop stops at the front or at a smaller-or-equal neighbour.', 'Holding the number aside and shifting the others is fewer writes (the optimal approach).', 'Sinking an item into a sorted run.'),
    swapNote(5, 'Swaps the number with its larger left neighbour.', 'It moves one step towards its place.'),
    returnNote(8, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to i swaps for element i, about n² / 2 in the worst case; already sorted input needs none.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy; the first number alone is a sorted prefix.', arrayViz(a, { settled: [0] }), [['a', [...a]]]);
    for (let i = 1; i < a.length; i++) {
      t.emit('next', 3, `Insert ${S(a[i])} (index ${S(i)}) into the sorted prefix 0–${S(i - 1)}.`, arrayViz(a, { marks: { i }, settled: all(i) }), [['i', i]]);
      for (let j = i; ; j--) {
        const go = j > 0 && (a[j - 1] ?? 0) > (a[j] ?? 0);
        t.emit('check', 4, j === 0 ? 'Reached the front.' : go ? `${S(a[j - 1])} > ${S(a[j])}: swap left.` : `${S(a[j - 1])} ≤ ${S(a[j])}: it is in place.`, arrayViz(a, { marks: { j }, highlight: j > 0 ? [j - 1, j] : [j], settled: all(i + 1) }), [['j', j]]);
        if (!go) break;
        const x = a[j] ?? 0;
        a[j] = a[j - 1] ?? 0;
        a[j - 1] = x;
        t.emit('swap', 5, `Swap: ${S(a[j - 1])} moves to ${S(j - 1)}.`, arrayViz(a, { marks: { j: j - 1 }, highlight: [j - 1, j], settled: all(i + 1) }), [['a', [...a]]]);
      }
    }
    t.emit('return', 8, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

// ───────────────────────────── Merge sort ─────────────────────────────

const mergeBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Split into new lists and merge into new lists',
  idea: 'Cut the list in half, sort each half the same way, and merge the two sorted halves into a fresh list. Every level of the recursion allocates new lists, about n log n numbers in total.',
  listing: `function solve({ nums }) {
  if (nums.length <= 1) {
    return nums.slice();
  }
  const mid = Math.floor(nums.length / 2);
  const left = solve({ nums: nums.slice(0, mid) });
  const right = solve({ nums: nums.slice(mid) });
  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  }
  return out.concat(left.slice(i), right.slice(j));
}`,
  syntaxLines: [4, 13, 15],
  notes: [
    fnNote,
    N(2, 'Checks for a list of 0 or 1 numbers.', 'Such a list is already sorted: the recursion stops here.', 'The test is length <= 1.', 'Nothing simpler.', 'Base cases of divide and conquer.'),
    N(3, 'Returns a copy of the tiny list.', 'It is sorted as it is.', 'slice() so the caller never shares the input.', 'Returning nums itself works but shares the array.', 'Base cases of recursion.'),
    N(5, 'Finds the middle index.', 'Splitting in half keeps the recursion log n levels deep.', 'Math.floor of half the length.', 'Splitting off one element gives insertion-like O(n²).', 'Halving a range.'),
    recurseNote(6, 'Sorts the left half, cut out as a new list.', 'Each half is a smaller copy of the same problem.'),
    recurseNote(7, 'Sorts the right half, cut out as a new list.', 'Same reason as the left half.'),
    N(8, 'Starts the merged output list.', 'The two sorted halves are merged into it.', 'An array literal.', 'A shared buffer avoids a new list at every call (the optimal approach).', 'Merging sorted runs.'),
    N(9, 'Points i at the start of the left half.', 'It marks the next left number not yet merged.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(10, 'Points j at the start of the right half.', 'It marks the next right number not yet merged.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(11, 'Merges while both halves have numbers left.', 'The smaller front number is always the next one overall.', 'Both pointers inside their halves.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(12, 'Takes the smaller front number and moves that pointer on.', 'It is the smallest number not yet merged.', '<= takes from the left on ties, which keeps the sort stable.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(14, 'Appends whatever is left of either half.', 'One half is used up; the rest of the other is already sorted and larger.', 'concat with the two leftover slices (one of them is empty).', 'A loop per leftover half does the same.', 'Finishing a merge.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n log n)', reason: 'log n levels, each merging n numbers; every level allocates new lists for its halves and outputs.' },
  run({ nums }, t) {
    const go = (part: number[], depth: number): number[] => {
      t.emit('base?', 2, part.length <= 1 ? `[${fmt(part)}] has at most one number: sorted.` : `Sort [${fmt(part)}] (depth ${S(depth)}).`, arrayViz(part), [['length', part.length]]);
      if (part.length <= 1) {
        t.emit('base', 3, `Return [${fmt(part)}] as it is.`, arrayViz(part, { settled: all(part.length) }), [['returns', [...part]]]);
        return part.slice();
      }
      const mid = Math.floor(part.length / 2);
      t.emit('mid', 5, `Split at ${S(mid)}: [${fmt(part.slice(0, mid))}] and [${fmt(part.slice(mid))}].`, arrayViz(part, { range: [0, mid - 1] }), [['mid', mid]]);
      t.emit('left', 6, `Sort the left half [${fmt(part.slice(0, mid))}].`, arrayViz(part, { range: [0, mid - 1] }), [['depth', depth + 1]]);
      const left = go(part.slice(0, mid), depth + 1);
      t.emit('right', 7, `Sort the right half [${fmt(part.slice(mid))}].`, arrayViz(part, { range: [mid, part.length - 1] }), [['depth', depth + 1]]);
      const right = go(part.slice(mid), depth + 1);
      const out: number[] = [];
      t.emit('out', 8, `Merge [${fmt(left)}] and [${fmt(right)}] into a new list.`, arrayViz([...left, ...right]), [['out', []]]);
      let i = 0;
      t.emit('i', 9, 'i = 0, the front of the left half.', arrayViz([...left, ...right], { marks: { i: 0 } }), [['i', 0]]);
      let j = 0;
      t.emit('j', 10, 'j = 0, the front of the right half.', arrayViz([...left, ...right], { marks: { i: 0, j: left.length } }), [['j', 0]]);
      for (;;) {
        const both = i < left.length && j < right.length;
        t.emit('both?', 11, both ? `Compare ${S(left[i])} and ${S(right[j])}.` : 'One half is used up.', arrayViz([...left, ...right], { marks: both ? { i, j: left.length + j } : {} }), [['i', i], ['j', j]]);
        if (!both) break;
        const fromLeft = (left[i] ?? 0) <= (right[j] ?? 0);
        out.push(fromLeft ? (left[i++] ?? 0) : (right[j++] ?? 0));
        t.emit('take', 12, `Take ${S(out[out.length - 1])}: out is [${fmt(out)}].`, arrayViz(out, { settled: all(out.length) }), [['out', [...out]]]);
      }
      const merged = out.concat(left.slice(i), right.slice(j));
      t.emit('rest', 14, `Append the leftovers: [${fmt(merged)}].`, arrayViz(merged, { settled: all(merged.length) }), [['returns', [...merged]]]);
      return merged;
    };
    return go(nums.slice(), 0);
  },
};

export const mergeSort: AlgorithmDef<Nums, Out> = {
  id: 'merge-sort',
  title: 'Merge sort',
  source: credit(1020, 'Merge Sorting', 87, 'merge-sorting'),
  family: 'search-sort',
  catalogueIds: ['t1020'],
  ...sortInput,
  optimalName: 'Merge sort with one shared buffer',
  approaches: [mergeBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const buf = new Array(a.length);
  const sort = (lo, hi) => {
    if (hi - lo <= 1) {
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid, hi);
    let i = lo;
    let j = mid;
    for (let k = lo; k < hi; k++) {
      buf[k] = j >= hi || (i < mid && a[i] <= a[j]) ? a[i++] : a[j++];
    }
    for (let k = lo; k < hi; k++) {
      a[k] = buf[k];
    }
  };
  sort(0, a.length);
  return a;
}`,
  syntaxLines: [7, 15, 18, 19, 22],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Allocates one buffer the size of the list.', 'Every merge writes into it, so no call needs its own new list.', 'new Array(n), reused by all calls.', 'Allocating per call (the brute force) costs O(n log n) memory.', 'Reusing scratch space.'),
    N(4, 'Defines sort(lo, hi), which sorts a[lo..hi−1] in place.', 'Index ranges replace slices: no copying to recurse.', 'An arrow function that calls itself; hi is exclusive.', 'Passing sub-arrays is simpler to read but copies.', 'Recursion over index ranges.'),
    N(5, 'Checks for a range of 0 or 1 numbers.', 'It is already sorted.', 'hi − lo is the range\'s length.', 'Nothing simpler.', 'Base cases of divide and conquer.'),
    N(6, 'Returns without doing anything.', 'Nothing to sort.', 'A bare return ends this call.', 'Nothing else fits.', 'Base cases of recursion.'),
    N(8, 'Finds the middle of the range.', 'Halves keep the depth at log n.', 'Math.floor of the average of lo and hi.', 'Nothing simpler.', 'Halving a range.'),
    recurseNote(9, 'Sorts the left half a[lo..mid−1] in place.', 'Merging needs both halves sorted.'),
    recurseNote(10, 'Sorts the right half a[mid..hi−1] in place.', 'Same reason as the left half.'),
    N(11, 'Points i at the left half\'s front.', 'The next unmerged left number.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(12, 'Points j at the right half\'s front.', 'The next unmerged right number.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer merge.'),
    N(13, 'Fills buffer slots lo to hi − 1 in order.', 'Each slot gets the next smallest number.', 'k walks the range once.', 'Nothing simpler.', 'Writing a merged run.'),
    N(14, 'Takes from the left if the right is used up or the left front is not bigger; otherwise from the right.', 'That picks the smallest unmerged number, preferring the left on ties (stable).', 'One conditional expression; i++ or j++ moves the pointer used.', 'An if/else with four branches says the same at length.', 'Two-pointer merge.'),
    N(16, 'Walks the range again.', 'The merged run must go back into a.', 'k from lo to hi − 1.', 'Swapping the roles of a and buf saves this copy but complicates the code.', 'Copying back from scratch space.'),
    N(17, 'Copies the merged value back into a.', 'The caller expects a[lo..hi−1] sorted.', 'A plain assignment of the value.', 'Nothing simpler.', 'Copying back from a buffer.'),
    N(20, 'Sorts the whole range 0 to n.', 'That is the full list.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(21, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'log n levels of merging n numbers each; one buffer of n plus a call stack log n deep.' },
  run({ nums }, t) {
    const a = nums.slice();
    const buf: number[] = new Array<number>(a.length).fill(0);
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    t.emit('buf', 3, `One buffer of ${S(a.length)} slots, shared by every merge.`, arrayViz(a), [['buf', a.length]]);
    t.emit('def', 4, 'Define sort(lo, hi) for the range lo to hi − 1.', arrayViz(a), [['n', a.length]]);
    const sort = (lo: number, hi: number): void => {
      t.emit('base?', 5, hi - lo <= 1 ? `Range ${S(lo)}–${S(hi - 1)} has at most one number.` : `Sort the range ${S(lo)}–${S(hi - 1)}.`, arrayViz(a, { range: hi > lo ? [lo, hi - 1] : null }), [['lo', lo], ['hi', hi]]);
      if (hi - lo <= 1) {
        t.emit('base', 6, 'Nothing to do: return.', arrayViz(a, { range: hi > lo ? [lo, hi - 1] : null }), [['lo', lo]]);
        return;
      }
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 8, `The middle is index ${S(mid)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { mid } }), [['mid', mid]]);
      t.emit('left', 9, `Sort the left half ${S(lo)}–${S(mid - 1)}.`, arrayViz(a, { range: [lo, mid - 1] }), [['lo', lo], ['mid', mid]]);
      sort(lo, mid);
      t.emit('right', 10, `Sort the right half ${S(mid)}–${S(hi - 1)}.`, arrayViz(a, { range: [mid, hi - 1] }), [['mid', mid], ['hi', hi]]);
      sort(mid, hi);
      let i = lo;
      t.emit('i', 11, `i = ${S(i)}, front of the left half.`, arrayViz(a, { range: [lo, hi - 1], marks: { i } }), [['i', i]]);
      let j = mid;
      t.emit('j', 12, `j = ${S(j)}, front of the right half.`, arrayViz(a, { range: [lo, hi - 1], marks: { i, j } }), [['j', j]]);
      for (let k = lo; k < hi; k++) {
        t.emit('slot', 13, `Fill buffer slot ${S(k)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { ...(i < mid ? { i } : {}), ...(j < hi ? { j } : {}) } }), [['k', k]]);
        const fromLeft = j >= hi || (i < mid && (a[i] ?? 0) <= (a[j] ?? 0));
        buf[k] = fromLeft ? (a[i++] ?? 0) : (a[j++] ?? 0);
        t.emit('take', 14, `Take ${S(buf[k])} from the ${fromLeft ? 'left' : 'right'} half.`, arrayViz(buf.slice(lo, k + 1), { settled: all(k - lo + 1) }), [['buf', buf.slice(lo, k + 1)]]);
      }
      for (let k = lo; k < hi; k++) {
        t.emit('back', 16, `Copy slot ${S(k)} back.`, arrayViz(a, { range: [lo, hi - 1], marks: { k } }), [['k', k]]);
        a[k] = buf[k] ?? 0;
        t.emit('write', 17, `Write ${S(a[k])} back into a[${S(k)}].`, arrayViz(a, { range: [lo, hi - 1], highlight: [k] }), [['a', [...a]]]);
      }
    };
    t.emit('start', 20, 'Sort the whole list.', arrayViz(a, { range: a.length > 0 ? [0, a.length - 1] : null }), [['n', a.length]]);
    sort(0, a.length);
    t.emit('return', 21, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order using merge sort: split the list in half, sort each half, and merge the two sorted halves.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'Two sorted lists can be merged in one pass by repeatedly taking the smaller front number. Splitting in half until lists have one number, then merging back up, sorts everything in n log n.',
    bruteForce: 'Slice new halves and merge into new lists at every level: O(n log n) memory.',
    optimal: 'Sort index ranges in place and merge through one shared buffer: O(n log n) time, O(n) memory.',
    edgeCases: ['One number: nothing to merge.', 'Odd lengths: the halves differ by one, which is fine.', 'Equal values keep their order (stable), thanks to <=.'],
    mistakes: ['Forgetting to copy the leftovers of one half after the main merge loop.', 'Using < instead of <=, which takes equal values from the right first and breaks stability.'],
    hints: ['How do you merge two sorted lists in one pass?', 'When is a list trivially sorted?'],
    interview: 'Know it is stable and always O(n log n), at the cost of O(n) extra memory.',
  },
  examples: sortExamples,
  generate: genSort,
};

// ───────────────────────────── Quick sort ─────────────────────────────

const quickBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Partition into three new lists',
  idea: 'Pick the last number as the pivot, copy the numbers below, equal to and above it into three new lists, sort the outer two the same way and join them. Easy to follow, but every call allocates new lists.',
  listing: `function solve({ nums }) {
  if (nums.length <= 1) {
    return nums.slice();
  }
  const pivot = nums[nums.length - 1];
  const less = nums.filter((x) => x < pivot);
  const same = nums.filter((x) => x === pivot);
  const more = nums.filter((x) => x > pivot);
  return [...solve({ nums: less }), ...same, ...solve({ nums: more })];
}`,
  syntaxLines: [4, 10],
  notes: [
    fnNote,
    N(2, 'Checks for a list of 0 or 1 numbers.', 'It is already sorted: the recursion stops.', 'The test is length <= 1.', 'Nothing simpler.', 'Base cases of divide and conquer.'),
    N(3, 'Returns a copy of the tiny list.', 'It is sorted as it is.', 'slice() copies it.', 'Returning nums itself works but shares the array.', 'Base cases of recursion.'),
    N(5, 'Takes the last number as the pivot.', 'Everything is compared with it.', 'Index length − 1.', 'A random pivot protects against bad inputs.', 'Choosing a pivot.'),
    N(6, 'Copies the numbers smaller than the pivot.', 'They go before it.', 'filter makes a new list.', 'Partitioning in place avoids new lists (the optimal approach).', 'Splitting by a threshold.'),
    N(7, 'Copies the numbers equal to the pivot.', 'They sit in the middle and need no more sorting.', 'filter makes a new list.', 'Nothing simpler.', 'Three-way partitioning.'),
    N(8, 'Copies the numbers larger than the pivot.', 'They go after it.', 'filter makes a new list.', 'Nothing simpler.', 'Splitting by a threshold.'),
    N(9, 'Sorts the smaller and larger parts and joins all three.', 'Sorted smaller numbers, then the pivots, then sorted larger numbers is the whole list in order.', 'Two recursive calls and array spreads.', 'Nothing simpler.', 'Divide and conquer.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n log n)', reason: 'On average log n levels of n comparisons; each level copies its numbers into new lists. A bad pivot every time makes it O(n²).' },
  run({ nums }, t) {
    const go = (part: number[]): number[] => {
      t.emit('base?', 2, part.length <= 1 ? `[${fmt(part)}] has at most one number: sorted.` : `Sort [${fmt(part)}].`, arrayViz(part), [['length', part.length]]);
      if (part.length <= 1) {
        t.emit('base', 3, `Return [${fmt(part)}] as it is.`, arrayViz(part, { settled: all(part.length) }), [['returns', [...part]]]);
        return part.slice();
      }
      const pivot = part[part.length - 1] ?? 0;
      t.emit('pivot', 5, `The pivot is ${S(pivot)}.`, arrayViz(part, { highlight: [part.length - 1] }), [['pivot', pivot]]);
      const less = part.filter((x) => x < pivot);
      t.emit('less', 6, `Smaller than ${S(pivot)}: [${fmt(less)}].`, arrayViz(part, { highlight: part.flatMap((x, k) => (x < pivot ? [k] : [])) }), [['less', less]]);
      const same = part.filter((x) => x === pivot);
      t.emit('same', 7, `Equal to ${S(pivot)}: [${fmt(same)}].`, arrayViz(part, { highlight: part.flatMap((x, k) => (x === pivot ? [k] : [])) }), [['same', same]]);
      const more = part.filter((x) => x > pivot);
      t.emit('more', 8, `Larger than ${S(pivot)}: [${fmt(more)}].`, arrayViz(part, { highlight: part.flatMap((x, k) => (x > pivot ? [k] : [])) }), [['more', more]]);
      const out = [...go(less), ...same, ...go(more)];
      t.emit('join', 9, `Join: [${fmt(out)}].`, arrayViz(out, { settled: all(out.length) }), [['returns', [...out]]]);
      return out;
    };
    return go(nums.slice());
  },
};

export const quickSort: AlgorithmDef<Nums, Out> = {
  id: 'quick-sort',
  title: 'Quick sort',
  source: credit(1024, 'Quick Sorting', 88, 'quick-sorting'),
  family: 'search-sort',
  catalogueIds: ['t1024'],
  ...sortInput,
  optimalName: 'In-place partition (Lomuto)',
  approaches: [quickBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const sort = (lo, hi) => {
    if (lo >= hi) {
      return;
    }
    const pivot = a[hi];
    let p = lo;
    for (let k = lo; k < hi; k++) {
      if (a[k] < pivot) {
        [a[k], a[p]] = [a[p], a[k]];
        p++;
      }
    }
    [a[p], a[hi]] = [a[hi], a[p]];
    sort(lo, p - 1);
    sort(p + 1, hi);
  };
  sort(0, a.length - 1);
  return a;
}`,
  syntaxLines: [6, 13, 14, 18, 21],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Defines sort(lo, hi), which sorts a[lo..hi] in place.', 'Index ranges let the recursion work without new lists.', 'An arrow function that calls itself; both ends inclusive.', 'Passing sub-lists is simpler to read but copies.', 'Recursion over index ranges.'),
    N(4, 'Checks for a range of 0 or 1 numbers.', 'It is already sorted.', 'lo >= hi means at most one element.', 'Nothing simpler.', 'Base cases of divide and conquer.'),
    N(5, 'Returns without doing anything.', 'Nothing to sort.', 'A bare return ends this call.', 'Nothing else fits.', 'Base cases of recursion.'),
    N(7, 'Takes the range\'s last number as the pivot.', 'Every other number in the range is compared with it.', 'Reads a[hi], the last slot.', 'A random or median-of-three pivot avoids the O(n²) worst case.', 'Choosing a pivot.'),
    N(8, 'Starts the boundary p at lo.', 'Positions lo to p − 1 will hold the numbers smaller than the pivot.', 'A let that moves right.', 'Hoare\'s scheme uses two pointers instead.', 'Partition boundaries.'),
    N(9, 'Walks the range except the pivot.', 'Each number goes to the smaller side or stays on the other.', 'k from lo to hi − 1.', 'Nothing simpler.', 'Partition scans.'),
    N(10, 'Checks whether a[k] is smaller than the pivot.', 'Smaller numbers belong left of the boundary.', 'A strict comparison; equal numbers stay right.', 'Nothing simpler.', 'Partition tests.'),
    swapNote(11, 'Swaps a[k] to the boundary p.', 'It joins the smaller side.'),
    N(12, 'Moves the boundary right.', 'The smaller side grew by one.', 'p++ moves one step right.', 'Nothing simpler.', 'Partition boundaries.'),
    swapNote(15, 'Swaps the pivot onto the boundary.', 'Everything left of p is smaller, everything right is not, so the pivot is in its final place.'),
    recurseNote(16, 'Sorts the smaller side lo..p − 1.', 'It is a smaller copy of the problem.'),
    recurseNote(17, 'Sorts the other side p + 1..hi.', 'Same reason; the pivot itself is done.'),
    N(19, 'Sorts the whole range 0 to n − 1.', 'That is the full list.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(20, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(log n)', reason: 'On average log n levels of n comparisons, with no new lists; the call stack is about log n deep. Sorted or reversed input with the last-element pivot gives the O(n²) worst case.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    t.emit('def', 3, 'Define sort(lo, hi) for the range lo to hi.', arrayViz(a), [['n', a.length]]);
    const done = new Set<number>();
    const pic = (more: Parameters<typeof arrayViz>[1] = {}) => arrayViz(a, { settled: [...done], ...more });
    const sort = (lo: number, hi: number): void => {
      t.emit('base?', 4, lo >= hi ? `Range ${S(lo)}–${S(hi)} has at most one number.` : `Partition the range ${S(lo)}–${S(hi)}.`, pic({ range: lo <= hi ? [lo, hi] : null }), [['lo', lo], ['hi', hi]]);
      if (lo >= hi) {
        if (lo === hi) done.add(lo);
        t.emit('base', 5, 'Nothing to do: return.', pic(), [['lo', lo], ['hi', hi]]);
        return;
      }
      const pivot = a[hi] ?? 0;
      t.emit('pivot', 7, `Pivot = ${S(pivot)} (index ${S(hi)}).`, pic({ range: [lo, hi], highlight: [hi] }), [['pivot', pivot]]);
      let p = lo;
      t.emit('p', 8, `Boundary p = ${S(p)}.`, pic({ range: [lo, hi], marks: { p } }), [['p', p]]);
      for (let k = lo; k < hi; k++) {
        t.emit('scan', 9, `Look at ${S(a[k])} (index ${S(k)}).`, pic({ range: [lo, hi], marks: { p, k }, highlight: [k] }), [['k', k]]);
        const small = (a[k] ?? 0) < pivot;
        t.emit('compare', 10, small ? `${S(a[k])} < ${S(pivot)}: move it to the smaller side.` : `${S(a[k])} ≥ ${S(pivot)}: leave it.`, pic({ range: [lo, hi], marks: { p, k }, highlight: [k] }), [['k', k]]);
        if (small) {
          const x = a[k] ?? 0;
          a[k] = a[p] ?? 0;
          a[p] = x;
          t.emit('swap', 11, `Swap positions ${S(k)} and ${S(p)}.`, pic({ range: [lo, hi], marks: { p, k }, highlight: [k, p] }), [['a', [...a]]]);
          p++;
          t.emit('p++', 12, `Boundary moves to ${S(p)}.`, pic({ range: [lo, hi], marks: { p } }), [['p', p]]);
        }
      }
      const y = a[p] ?? 0;
      a[p] = a[hi] ?? 0;
      a[hi] = y;
      done.add(p);
      t.emit('place', 15, `Put the pivot ${S(a[p])} at ${S(p)}: its final place.`, pic({ range: [lo, hi], highlight: [p] }), [['a', [...a]]]);
      t.emit('left', 16, `Sort the smaller side ${S(lo)}–${S(p - 1)}.`, pic({ range: lo <= p - 1 ? [lo, p - 1] : null }), [['lo', lo], ['hi', p - 1]]);
      sort(lo, p - 1);
      t.emit('right', 17, `Sort the other side ${S(p + 1)}–${S(hi)}.`, pic({ range: p + 1 <= hi ? [p + 1, hi] : null }), [['lo', p + 1], ['hi', hi]]);
      sort(p + 1, hi);
    };
    t.emit('start', 19, 'Sort the whole list.', pic(), [['n', a.length]]);
    sort(0, a.length - 1);
    t.emit('return', 20, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order using quick sort: choose a pivot, move smaller numbers before it and the rest after it, then sort the two sides the same way.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'After partitioning, the pivot is in its final place and the two sides never need to mix again, so each side can be sorted on its own.',
    bruteForce: 'Copy the smaller, equal and larger numbers into new lists at every call.',
    optimal: 'Partition in place around the last element (Lomuto) and recurse on index ranges: O(n log n) average, O(log n) stack.',
    edgeCases: ['Already sorted input with a last-element pivot: every partition is lopsided, the O(n²) worst case.', 'Many equal values: Lomuto puts them all on one side; three-way partitioning handles them better.'],
    mistakes: ['Recursing on lo..p and p..hi, which includes the pivot again and can loop forever.', 'Forgetting the final swap that puts the pivot at p.'],
    hints: ['After one partition, which number is guaranteed to be in its final place?', 'What do the two sides have to do with each other afterwards?'],
    interview: 'Know the average and worst cases, that it is not stable, and how a random pivot avoids adversarial inputs.',
  },
  examples: sortExamples,
  generate: genSort,
};

// ───────────────────────────── Recursive bubble sort ─────────────────────────────

const recBubbleBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Recursive bubble sort, always n − 1 passes',
  idea: 'One pass bubbles the largest number of a[0..end] to position end; then the same function sorts a[0..end − 1]. It recurses all the way down even if the list became sorted early.',
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const pass = (end) => {
    if (end <= 0) {
      return;
    }
    for (let k = 0; k < end; k++) {
      if (a[k] > a[k + 1]) {
        [a[k], a[k + 1]] = [a[k + 1], a[k]];
      }
    }
    pass(end - 1);
  };
  pass(a.length - 1);
  return a;
}`,
  syntaxLines: [6, 10, 11, 13, 16],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Defines pass(end): bubble a[0..end], then sort what is left.', 'Each call fixes one more number at the end.', 'An arrow function that calls itself.', 'A loop over end is the iterative bubble sort.', 'Turning a loop into recursion.'),
    N(4, 'Checks whether the range is down to one number.', 'Then everything is sorted: the recursion stops.', 'The test is end <= 0.', 'Nothing simpler.', 'Base cases of recursion.'),
    N(5, 'Returns without doing anything.', 'Nothing left to sort.', 'A bare return ends this call.', 'Nothing else fits.', 'Base cases of recursion.'),
    N(7, 'Walks the neighbouring pairs up to end.', 'This pass carries the largest of a[0..end] to end.', 'k from 0 to end − 1.', 'Nothing simpler.', 'Neighbour scans.'),
    N(8, 'Checks whether the pair is out of order.', 'Only out-of-order pairs are swapped.', 'Strict > keeps equal values in order.', 'Nothing simpler.', 'Local order checks.'),
    swapNote(9, 'Swaps the two neighbours.', 'The larger number moves towards end.'),
    recurseNote(12, 'Sorts the remaining range a[0..end − 1].', 'Position end is final after this pass.'),
    N(14, 'Starts with the whole list.', 'The first pass covers every number.', 'One call with the last index.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(15, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n − 1 passes of up to n comparisons; the recursion is n − 1 calls deep.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    t.emit('def', 3, 'Define pass(end), which bubbles a[0..end] and recurses.', arrayViz(a), [['n', a.length]]);
    const pass = (end: number): void => {
      t.emit('base?', 4, end <= 0 ? 'The range is one number: sorted.' : `pass(${S(end)}): bubble over 0–${S(end)}.`, arrayViz(a, { range: end > 0 ? [0, end] : null, settled: all(a.length).filter((x) => x > end) }), [['end', end]]);
      if (end <= 0) {
        t.emit('base', 5, 'Return: nothing left to sort.', arrayViz(a, { settled: all(a.length) }), [['end', end]]);
        return;
      }
      bubblePass(a, end, t, { loop: 7, cmp: 8, swap: 9 }, end + 1);
      t.emit('recurse', 12, `${S(a[end])} is final at ${S(end)}; recurse on 0–${S(end - 1)}.`, arrayViz(a, { settled: all(a.length).filter((x) => x >= end) }), [['end', end - 1]]);
      pass(end - 1);
    };
    t.emit('start', 14, 'Start with the whole list.', arrayViz(a), [['end', a.length - 1]]);
    pass(a.length - 1);
    t.emit('return', 15, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const recursiveBubbleSort: AlgorithmDef<Nums, Out> = {
  id: 'recursive-bubble-sort',
  title: 'Recursive bubble sort',
  source: credit(936, 'Recursive Bubble Sort', 89, 'recursive-bubble-sort'),
  family: 'recursion',
  catalogueIds: ['t0936'],
  ...sortInput,
  optimalName: 'Recurse only while a pass still swaps',
  approaches: [recBubbleBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const pass = (end) => {
    let swapped = false;
    for (let k = 0; k < end; k++) {
      if (a[k] > a[k + 1]) {
        [a[k], a[k + 1]] = [a[k + 1], a[k]];
        swapped = true;
      }
    }
    if (swapped && end > 1) {
      pass(end - 1);
    }
  };
  pass(a.length - 1);
  return a;
}`,
  syntaxLines: [9, 10, 13, 14, 17],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Defines pass(end): bubble a[0..end], then sort what is left if needed.', 'Each call fixes one more number at the end.', 'An arrow function that calls itself.', 'A loop over end is the iterative version.', 'Turning a loop into recursion.'),
    N(4, 'Starts this pass believing nothing will be swapped.', 'A pass without swaps proves the range is sorted.', 'A boolean flag, fresh per call.', 'Nothing simpler.', 'Early-exit flags.'),
    N(5, 'Walks the neighbouring pairs up to end.', 'This pass carries the largest of a[0..end] to end.', 'k from 0 to end − 1; for end = 0 it does not run.', 'Nothing simpler.', 'Neighbour scans.'),
    N(6, 'Checks whether the pair is out of order.', 'Only out-of-order pairs are swapped.', 'Strict > keeps equal values in order.', 'Nothing simpler.', 'Local order checks.'),
    swapNote(7, 'Swaps the two neighbours.', 'The larger number moves towards end.'),
    N(8, 'Records that this pass changed something.', 'The rest may still be unsorted.', 'Sets the flag to true.', 'Nothing simpler.', 'Early-exit flags.'),
    N(11, 'Recurses only if this pass swapped and more than one pair remains.', 'No swap means a[0..end] is sorted; end = 1 leaves a single number.', 'Both conditions joined by &&.', 'Always recursing (the brute force) wastes passes on sorted input.', 'Stopping recursion early.'),
    recurseNote(12, 'Sorts the remaining range a[0..end − 1].', 'Position end is final after this pass.'),
    N(15, 'Starts with the whole list.', 'The first pass covers every number.', 'One call with the last index.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(16, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Worst case n − 1 passes and n − 1 nested calls; a sorted list takes one pass and one call.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a), [['a', [...a]]]);
    t.emit('def', 3, 'Define pass(end), which bubbles a[0..end] and recurses only if needed.', arrayViz(a), [['n', a.length]]);
    const pass = (end: number): void => {
      t.emit('flag', 4, `pass(${S(end)}): swapped = false.`, arrayViz(a, { range: end > 0 ? [0, end] : null, settled: all(a.length).filter((x) => x > end) }), [['end', end], ['swapped', false]]);
      const swapped = bubblePass(a, end, t, { loop: 5, cmp: 6, swap: 7, flag: 8 }, end + 1);
      const more = swapped && end > 1;
      t.emit('check', 11, more ? `This pass swapped: recurse on 0–${S(end - 1)}.` : swapped ? 'Only one number is left below: done.' : 'No swap in this pass: the list is sorted.', arrayViz(a, { settled: more ? all(a.length).filter((x) => x >= end) : all(a.length) }), [['swapped', swapped], ['end', end]]);
      if (more) {
        t.emit('recurse', 12, `Call pass(${S(end - 1)}).`, arrayViz(a, { settled: all(a.length).filter((x) => x >= end) }), [['end', end - 1]]);
        pass(end - 1);
      }
    };
    t.emit('start', 15, 'Start with the whole list.', arrayViz(a), [['end', a.length - 1]]);
    pass(a.length - 1);
    t.emit('return', 16, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order with bubble sort written recursively: one pass moves the largest number to the end, and a recursive call sorts the rest.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'Bubble sort\'s outer loop becomes the recursion: after one pass the last slot is final, and what remains is the same problem, one smaller.',
    bruteForce: 'Recurse all the way down to a range of one, even after the list is sorted.',
    optimal: 'Recurse only while a pass made a swap: O(n) on sorted input, O(n²) worst case.',
    edgeCases: ['One number: pass(0) does nothing.', 'Already sorted: one pass, no recursion.'],
    mistakes: ['No base case, so the recursion never stops.', 'Recursing with the same end, which loops forever.'],
    hints: ['After one pass, which position is final?', 'What smaller problem is left?'],
    interview: 'Show you can turn a loop into recursion and back; mention the O(n) stack cost.',
  },
  examples: sortExamples,
  generate: genSort,
};

// ───────────────────────────── Recursive insertion sort ─────────────────────────────

const recInsBrute: Approach<Nums, Out> = {
  key: 'brute',
  name: 'Recursive insertion by swapping',
  idea: 'insert(i) swaps a[i] leftwards into the sorted prefix, then calls insert(i + 1). Correct, but each step of a move is a full swap.',
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const insert = (i) => {
    if (i >= a.length) {
      return;
    }
    for (let j = i; j > 0 && a[j - 1] > a[j]; j--) {
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
    }
    insert(i + 1);
  };
  insert(1);
  return a;
}`,
  syntaxLines: [6, 9, 11, 14],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Defines insert(i): place a[i] into the sorted prefix, then continue with i + 1.', 'The outer loop of insertion sort becomes the recursion.', 'An arrow function that calls itself.', 'A for loop over i is the iterative version.', 'Turning a loop into recursion.'),
    N(4, 'Checks whether i is past the end.', 'Then every number has been inserted.', 'The test is i >= a.length.', 'Nothing simpler.', 'Base cases of recursion.'),
    N(5, 'Returns without doing anything.', 'The list is sorted.', 'A bare return ends this call.', 'Nothing else fits.', 'Base cases of recursion.'),
    N(7, 'Moves left while the neighbour is bigger.', 'a[i] belongs before every larger number in the prefix.', 'j starts at i and stops at the front or a smaller-or-equal neighbour.', 'Shifting with the number held aside is fewer writes (the optimal approach).', 'Sinking an item into a sorted run.'),
    swapNote(8, 'Swaps with the larger left neighbour.', 'The number moves one step towards its place.'),
    recurseNote(10, 'Inserts the next number.', 'The prefix 0..i is sorted now.'),
    N(12, 'Starts with the second number.', 'The first number alone is already sorted.', 'One call with i = 1.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(13, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to i swaps for number i, and n nested calls on the stack.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a, { settled: [0] }), [['a', [...a]]]);
    t.emit('def', 3, 'Define insert(i), which places a[i] and recurses.', arrayViz(a), [['n', a.length]]);
    const insert = (i: number): void => {
      t.emit('base?', 4, i >= a.length ? `i = ${S(i)} is past the end: everything is inserted.` : `insert(${S(i)}): place ${S(a[i])}.`, arrayViz(a, { marks: i < a.length ? { i } : {}, settled: all(Math.min(i, a.length)) }), [['i', i]]);
      if (i >= a.length) {
        t.emit('base', 5, 'Return: the list is sorted.', arrayViz(a, { settled: all(a.length) }), [['i', i]]);
        return;
      }
      for (let j = i; ; j--) {
        const go = j > 0 && (a[j - 1] ?? 0) > (a[j] ?? 0);
        t.emit('check', 7, j === 0 ? 'Reached the front.' : go ? `${S(a[j - 1])} > ${S(a[j])}: swap left.` : `${S(a[j - 1])} ≤ ${S(a[j])}: in place.`, arrayViz(a, { marks: { j }, highlight: j > 0 ? [j - 1, j] : [j], settled: all(i + 1) }), [['j', j]]);
        if (!go) break;
        const x = a[j] ?? 0;
        a[j] = a[j - 1] ?? 0;
        a[j - 1] = x;
        t.emit('swap', 8, `Swap: ${S(a[j - 1])} moves to ${S(j - 1)}.`, arrayViz(a, { marks: { j: j - 1 }, highlight: [j - 1, j], settled: all(i + 1) }), [['a', [...a]]]);
      }
      t.emit('recurse', 10, `Prefix 0–${S(i)} is sorted; call insert(${S(i + 1)}).`, arrayViz(a, { settled: all(i + 1) }), [['i', i + 1]]);
      insert(i + 1);
    };
    t.emit('start', 12, 'Start with i = 1.', arrayViz(a, { settled: [0] }), [['i', 1]]);
    insert(1);
    t.emit('return', 13, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const recursiveInsertionSort: AlgorithmDef<Nums, Out> = {
  id: 'recursive-insertion-sort',
  title: 'Recursive insertion sort',
  source: credit(793, 'Recursive Insertion Sort', 90, 'recursive-insertion-sort'),
  family: 'recursion',
  catalogueIds: ['t0793'],
  ...sortInput,
  optimalName: 'Recursive insertion by shifting',
  approaches: [recInsBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const insert = (i) => {
    if (i >= a.length) {
      return;
    }
    const key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
    insert(i + 1);
  };
  insert(1);
  return a;
}`,
  syntaxLines: [6, 12, 15, 18],
  notes: [
    fnNote,
    copyNote(2),
    N(3, 'Defines insert(i): place a[i] into the sorted prefix, then continue with i + 1.', 'The outer loop of insertion sort becomes the recursion.', 'An arrow function that calls itself.', 'A for loop over i is the iterative version.', 'Turning a loop into recursion.'),
    N(4, 'Checks whether i is past the end.', 'Then every number has been inserted.', 'The test is i >= a.length.', 'Nothing simpler.', 'Base cases of recursion.'),
    N(5, 'Returns without doing anything.', 'The list is sorted.', 'A bare return ends this call.', 'Nothing else fits.', 'Base cases of recursion.'),
    N(7, 'Holds the number to insert aside.', 'Its slot will be overwritten while larger numbers shift right.', 'A const copy of a[i].', 'Swapping (the brute force) needs no key but writes three times per step.', 'Insertion by shifting.'),
    N(8, 'Starts j at the last number of the sorted prefix.', 'The scan moves left from there.', 'It sets j to i − 1.', 'Nothing simpler.', 'Scanning a sorted run backwards.'),
    N(9, 'Keeps going while the prefix number is bigger than key.', 'Those numbers must end up after key.', 'j >= 0 guards the front.', 'Binary search finds the spot faster, but the shifting stays O(i).', 'Sinking an item into a sorted run.'),
    N(10, 'Shifts the bigger number one slot right.', 'That opens a gap for key further left.', 'One write per step.', 'Nothing simpler.', 'Shifting elements.'),
    N(11, 'Moves j one step left.', 'The next number to compare.', 'j-- moves one step left.', 'Nothing simpler.', 'Scanning backwards.'),
    N(13, 'Drops key into the gap.', 'Everything left of it is smaller or equal, everything right of it larger.', 'a[j + 1] is the gap left by the last shift.', 'Nothing simpler.', 'Insertion by shifting.'),
    recurseNote(14, 'Inserts the next number.', 'The prefix 0..i is sorted now.'),
    N(16, 'Starts with the second number.', 'The first number alone is already sorted.', 'One call with i = 1.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
    returnNote(17, 'Returns the sorted copy.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to i shifts for number i (one write each), and n nested calls on the stack.' },
  run({ nums }, t) {
    const a = nums.slice();
    t.emit('copy', 2, 'Work on a copy of the numbers.', arrayViz(a, { settled: [0] }), [['a', [...a]]]);
    t.emit('def', 3, 'Define insert(i), which places a[i] and recurses.', arrayViz(a), [['n', a.length]]);
    const insert = (i: number): void => {
      t.emit('base?', 4, i >= a.length ? `i = ${S(i)} is past the end: everything is inserted.` : `insert(${S(i)}): place ${S(a[i])}.`, arrayViz(a, { marks: i < a.length ? { i } : {}, settled: all(Math.min(i, a.length)) }), [['i', i]]);
      if (i >= a.length) {
        t.emit('base', 5, 'Return: the list is sorted.', arrayViz(a, { settled: all(a.length) }), [['i', i]]);
        return;
      }
      const key = a[i] ?? 0;
      t.emit('key', 7, `Hold key = ${S(key)} aside.`, arrayViz(a, { marks: { i }, highlight: [i], settled: all(i) }), [['key', key]]);
      let j = i - 1;
      t.emit('j', 8, `j = ${S(j)}, the end of the sorted prefix.`, arrayViz(a, { marks: { j }, settled: all(i) }), [['j', j]]);
      for (;;) {
        const go = j >= 0 && (a[j] ?? 0) > key;
        t.emit('check', 9, j < 0 ? 'Reached the front.' : go ? `${S(a[j])} > ${S(key)}: shift it right.` : `${S(a[j])} ≤ ${S(key)}: stop.`, arrayViz(a, { marks: j >= 0 ? { j } : {}, highlight: j >= 0 ? [j] : [], settled: all(i) }), [['j', j], ['key', key]]);
        if (!go) break;
        a[j + 1] = a[j] ?? 0;
        t.emit('shift', 10, `Shift ${S(a[j])} to index ${S(j + 1)}.`, arrayViz(a, { marks: { j }, highlight: [j + 1], settled: all(i) }), [['a', [...a]]]);
        j--;
        t.emit('j--', 11, `j moves to ${S(j)}.`, arrayViz(a, { marks: j >= 0 ? { j } : {}, settled: all(i) }), [['j', j]]);
      }
      a[j + 1] = key;
      t.emit('drop', 13, `Put ${S(key)} at index ${S(j + 1)}.`, arrayViz(a, { highlight: [j + 1], settled: all(i + 1) }), [['a', [...a]]]);
      t.emit('recurse', 14, `Prefix 0–${S(i)} is sorted; call insert(${S(i + 1)}).`, arrayViz(a, { settled: all(i + 1) }), [['i', i + 1]]);
      insert(i + 1);
    };
    t.emit('start', 16, 'Start with i = 1.', arrayViz(a, { settled: [0] }), [['i', 1]]);
    insert(1);
    t.emit('return', 17, `The sorted list is ${fmt(a)}.`, arrayViz(a, { settled: all(a.length) }), [['answer', [...a]]]);
    return a;
  },
  oracle: sortOracle,
  format: fmt,
  teaching: {
    statement: 'Sort a list of whole numbers into ascending order with insertion sort written recursively: insert the number at position i into the sorted prefix before it, then recurse on i + 1.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'The same numbers in ascending order.',
    intuition: 'The prefix before i is always sorted. Placing a[i] keeps it sorted one position longer, and the recursion does that for every i.',
    bruteForce: 'Insert by repeated swaps: three writes per step.',
    optimal: 'Hold the number aside and shift larger numbers right: one write per step, the same O(n²) worst case.',
    edgeCases: ['Already sorted: every insert stops at once, O(n) total.', 'Reversed: every number travels to the front, the worst case.'],
    mistakes: ['Forgetting to save a[i] before shifting, which overwrites it.', 'Starting at i = 0, which compares with a[−1].'],
    hints: ['What is true about a[0..i − 1] when insert(i) is called?', 'Where does the gap end up after shifting?'],
    interview: 'Insertion sort is fast on nearly-sorted data and stable; mention its use for small runs inside hybrid sorts.',
  },
  examples: sortExamples,
  generate: genSort,
};
