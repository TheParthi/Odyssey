import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Print Array - II';
const MAX = 100;
const BIG = 100_000;

const header = solveNote(
  'returns the values of nums as one line, in their stored order, separated by single spaces, produced by a recursive helper',
  'nums',
  'The task asks for recursion, so a helper that calls itself on the next index replaces the usual loop.',
  'Recursion practice on arrays: the same walk a loop does, written as "handle one item, then the rest".',
);

/** The array with the index the current call is on, and the values already written settled. */
function picture(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const live = i !== null && i < input.nums.length;
  const done = i === null ? (Array.isArray(v['parts']) ? (v['parts'] as unknown[]).length : 0) : i;
  return arrayViz(input.nums, {
    marks: live && i !== null ? { i } : {},
    highlight: live && i !== null ? [i] : [],
    settled: input.nums.map((_, k): number => k).filter((k) => k < done),
  });
}

export const printArrayRecursive = problem<In, string>({
  id: 'print-array-recursive',
  title: TITLE,
  source: restCredit(1424, TITLE, [tufPage('print-array-ii', TITLE)]),
  family: 'recursion',
  catalogueIds: ['t1424'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -${S(BIG)} to ${S(BIG)}, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: '1–100 numbers, each -100,000 to 100,000, the same limits as the original. The printed line is returned as text (values separated by single spaces, as in Print Array) so it can be checked.',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -BIG, hi: BIG });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input.map((x): number => (x === 0 ? 0 : x)) } };
  },
  oracle({ nums }) {
    let line = '';
    nums.forEach((x, k) => {
      line += k === 0 ? S(x) : ` ${S(x)}`;
    });
    return line;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Recurse on the index, carrying the line built so far',
    idea: 'grow(i, text) receives the line for the values before index i. It adds the value at i (with a space in front unless it is the first) and calls itself on i + 1 with the longer line. When i reaches the end, the line is complete and is passed back up unchanged. Every call makes a new, longer string, so with fixed strings the copying adds up to O(L²) characters for an L-character line.',
    watch: ['i', 'text'],
    listing: `function solve({ nums }) {
  function grow(i, text) {
    if (i === nums.length) {
      return text;
    }
    const next = i === 0 ? String(nums[0]) : text + ' ' + nums[i];
    return grow(i + 1, next);
  }
  return grow(0, '');
}`,
    notes: [
      header,
      N(2, 'Enters grow(i, text): text is the line for the values before index i.', 'Each call writes one value and leaves the rest to the next call.', 'i and text are this frame\'s own copies; the deepest frame holds the full line.', 'A shared output list avoids passing ever longer strings down; the optimal version does that.', 'Recursion with an accumulator parameter.'),
      N(3, 'Checks for the base case: i has passed the last index.', 'With no values left, the line is finished.', 'i runs from 0 to nums.length, so there are n + 1 calls in all.', 'Stopping at the last index would need the last value written inside the base case.', 'The stopping point of an index recursion.'),
      N(4, 'Returns the finished line.', 'Every value has been written in order with single spaces between them.', 'Each waiting call passes this same string straight back up.', 'Printing here instead is what a console version would do.', 'Leaving a recursion with the accumulated answer.'),
      N(6, 'Builds the line that includes the value at index i.', 'The first value has no space in front of it; every later one gets exactly one.', 'For i = 0 the line is just that value; otherwise text, a space and nums[i] are joined into a new string.', 'Always adding a space and trimming at the end would also work.', 'Placing separators between items, not around them.'),
      N(7, 'Calls grow on the next index with the longer line and returns its answer.', 'The values after index i are the same task, one value smaller.', 'This is a tail call: nothing happens after it returns.', 'A loop from 0 to n − 1 does the same without the call stack, but the task asks for recursion.', 'The recursive step on a smaller input.'),
      N(9, 'Starts the recursion at index 0 with an empty line.', 'Nothing has been written before the first value.', 'The recursion goes n + 1 calls deep, one per value plus the base case.', 'Passing the first value already written would special-case it outside the helper.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n + L²)', space: 'O(n + L²)', reason: 'n + 1 calls; with fixed strings each call copies the line so far, about L²/2 characters in all for an L-character line, and the frames keep those copies alive.' },
  },
  optimal: {
    name: 'Recurse on the index, collect pieces, join once',
    idea: 'visit(i) adds the text of the value at index i to one shared list of pieces and calls visit(i + 1); it stops when i reaches the end. After the recursion, the pieces are joined with single spaces in one go, so the line is built once and the separators are placed by join. Recursion here is a teaching device: a loop is simpler, but this is the smallest example of "do one item, then recurse on the rest", and its depth is n calls.',
    watch: ['i', 'parts'],
    listing: `function solve({ nums }) {
  const parts = [];
  function visit(i) {
    if (i === nums.length) {
      return;
    }
    parts.push(String(nums[i]));
    visit(i + 1);
  }
  visit(0);
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates parts, the shared list of text pieces.', 'Each call adds one piece, so nothing long has to be passed up or down.', 'An empty array that every call reaches through the closure.', 'Passing the list as a second parameter is the same idea without a closure.', 'A shared accumulator for a recursion.'),
      N(3, 'Enters visit(i), which writes index i and everything after it.', 'Each call handles one index and delegates the larger ones.', 'i is this frame\'s own index; parts and nums are shared.', 'Recursing on a sliced copy of the array would cost O(n) per call.', 'Recursion with a side effect per call.'),
      N(4, 'Checks for the base case: i has passed the last index.', 'Once i equals the length, every value has been written.', 'The guard runs before any read, so nums[n] is never touched.', 'Checking i > nums.length - 1 says the same thing less directly.', 'The stopping point of an index recursion.'),
      N(5, 'Returns without writing anything.', 'This ends the chain; each waiting call then finishes in turn.', 'A bare return with no value.', 'Wrapping the body in if (i < nums.length) instead says the same thing.', 'Leaving a base case.'),
      N(7, 'Adds the text of the value at index i to parts.', 'Writing before the recursive call keeps the stored order.', 'String(nums[i]) is its usual decimal text, minus sign included.', 'Moving this line after the call would write the values in reverse.', 'Pre-order work: act, then recurse.'),
      N(8, 'Calls visit on the next index.', 'The values after index i are the same task, one value smaller.', 'This frame waits here; when it resumes there is nothing left to do.', 'Because nothing follows it, this tail call could become a loop.', 'The recursive step on a smaller input.'),
      N(10, 'Starts the recursion at index 0.', 'The first value must be written first.', 'The calls go n + 1 deep: one per value plus the base case.', 'Starting at the last index and writing after the call also gives stored order.', 'The entry call of a recursive helper.'),
      N(11, 'Joins the pieces with single spaces and returns the line.', 'join puts exactly one space between neighbours and none at the ends.', 'The final string is built once, from n pieces.', 'Building the line inside the calls needs a first-value check instead.', 'Producing delimited output from a list.'),
    ],
    complexity: { time: 'O(n + L)', space: 'O(n + L)', reason: 'n + 1 calls with constant work each, the call stack n + 1 frames deep, and one join that builds the L-character line once.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. Using recursion instead of a loop, print its values in the order they are stored, on one line, with exactly one space between neighbouring values and none at the start or end. Here the printed line is returned as text so it can be checked.',
    inputFormat: 'nums: a list of 1 to 100 whole numbers, each from -100,000 to 100,000.',
    outputFormat: 'One line: the values of nums in order, separated by single spaces, for example "4 -2 0 7".',
    intuition: 'Printing indices 0 to n − 1 is "print index 0, then print indices 1 to n − 1". The second part is the same task, smaller, so a function can call itself with the next index and stop when the index reaches the length.',
    bruteForce: 'Pass the line built so far down the recursion and add one value per call: O(n) calls, but up to O(L²) characters copied with fixed strings.',
    optimal: 'visit(i): stop at i = n; otherwise add nums[i] to a shared list and call visit(i + 1). Join once at the end. O(n) time, O(n) stack.',
    edgeCases: ['A single value prints just that value, with no spaces.', 'Negative values keep their minus sign.', 'With 100 values the recursion is 101 calls deep, still far from any stack limit.', 'Repeated values are printed every time they occur.'],
    mistakes: ['Writing the value after the recursive call, which prints the list backwards.', 'Adding a space after every value, which leaves a trailing space.', 'Forgetting the base case, so the calls read past the end and never stop.', 'Recursing on nums.slice(1), which copies the array in every call.'],
    hints: ['What is the smallest piece of work one call can do?', 'Which index means "nothing left to print"?', 'Does the order of "write" and "recurse" in the function change the output?'],
    interview: 'Give the base case and the step, point out that work before the call keeps the order, and state the O(n) stack depth. Say plainly that a loop is the better tool here and the recursion is practice for problems where it is not.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '4, -2, 0, 7' }, why: 'Four calls write one value each, in order; minus signs are kept.' },
    { name: 'One value', raw: { nums: '-100000' }, why: 'The smallest list: one write, then the base case.' },
    { name: 'Repeats kept', raw: { nums: '3, 3, 1, 3, 100000' }, why: 'Values are not sorted or de-duplicated; the largest value prints like any other.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.08 ? MAX : r < 0.4 ? randInt(rand, 1, 4) : randInt(rand, 1, rand() < 0.8 ? 12 : MAX);
    const hi = rand() < 0.7 ? 50 : BIG;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(', ') };
  },
});
