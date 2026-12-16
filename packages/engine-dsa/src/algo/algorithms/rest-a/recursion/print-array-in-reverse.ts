import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Print Array in Reverse';
const MAX = 10;
const BIG = 100_000;

const header = solveNote(
  'returns the values of nums from last to first as one line, separated by single spaces, produced by a recursive helper',
  'nums',
  'The recursion lives in a helper so solve stays a plain entry point; the list is only read.',
  'Recursion practice on arrays: visiting a list backwards without writing a loop.',
);

export const printArrayInReverse = problem<In, string>({
  id: 'print-array-in-reverse',
  title: TITLE,
  source: restCredit(1425, TITLE, [tufPage('print-array-in-reverse', TITLE)]),
  family: 'recursion',
  catalogueIds: ['t1425'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from -${S(BIG)} to ${S(BIG)}, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} numbers, each -100,000 to 100,000. (The original allows up to 100 numbers; ten keep every call readable.) The printed line is returned as text so it can be checked.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -BIG, hi: BIG });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input.map((x): number => (x === 0 ? 0 : x)) } };
  },
  oracle({ nums }) {
    const out: string[] = [];
    for (const x of nums) out.unshift(S(x));
    return out.join(' ');
  },
  format: (o) => o,
  pic(v, input) {
    const len = input.nums.length;
    let at: number | null = null;
    if (typeof v['i'] === 'number') at = v['i'];
    else if (Array.isArray(v['list'])) at = (v['list'] as unknown[]).length - 1;
    const done = typeof v['i'] === 'number' && Array.isArray(v['out']) ? (v['out'] as unknown[]).length : 0;
    const from = at === null ? len : typeof v['i'] === 'number' ? len - done : at + 1;
    const live = at !== null && at >= 0 && at < len;
    return arrayViz(input.nums, { marks: live && at !== null ? { [typeof v['i'] === 'number' ? 'i' : 'end']: at } : {}, highlight: live && at !== null ? [at] : [], settled: input.nums.map((_, k): number => k).filter((k) => k >= from) });
  },
  brute: {
    name: 'Recurse on a shorter copy and glue text together',
    idea: 'show(list) returns the reversed line for list: its last value, a space, then show of the list without that last value. A one-value list is the base case. Every call copies the list it passes down, so the copying adds up to about n²/2 element moves.',
    watch: ['list', 'last', 'rest'],
    listing: `function solve({ nums }) {
  function show(list) {
    if (list.length === 1) {
      return String(list[0]);
    }
    const last = list[list.length - 1];
    const rest = show(list.slice(0, list.length - 1));
    return last + ' ' + rest;
  }
  return show(nums);
}`,
    notes: [
      header,
      N(2, 'Enters show(list), which returns the values of list from last to first as text.', 'Each call handles one value and hands a shorter list to the next call.', 'list is a fresh copy in every call except the first, which gets nums itself.', 'Passing an index instead of a copy avoids all the slicing; the optimal version does that.', 'Recursion that builds its answer from a sub-answer.'),
      N(3, 'Checks for the base case: only one value left.', 'One value reversed is just that value, so no further call is needed.', 'The input always has at least one value, so the length never reaches 0 here.', 'Stopping at an empty list would need special care to avoid a trailing space.', 'The stopping point of a list recursion.'),
      N(4, 'Returns the single value as text.', 'That value is the last word of the printed line.', 'String turns the number into its printed form, minus sign included.', 'A template string with the value would give the same text.', 'The base-case value of a recursion.'),
      N(6, 'Takes the last value of list as last.', 'The last value is printed first, so it leads this part of the line.', 'list.length - 1 is the index of the final value.', 'list.at(-1) reads the same value in newer JavaScript.', 'Picking off the end of a list.'),
      N(7, 'Builds the reversed line for everything before last, as rest.', 'The values before last are the same problem, one shorter.', 'slice copies all but the final value: the hidden O(n) cost of every call.', 'An index parameter would point at the shorter list without copying it.', 'The recursive call on a smaller input.'),
      N(8, 'Returns last, a space, then the rest of the line.', 'last comes first in reverse order, and one space separates neighbours.', 'Adding a number and a string gives a string, so the + joins text.', 'A template literal would read the same and make the text type explicit.', 'Combining a sub-answer with the current item.'),
      N(10, 'Starts the recursion on the whole list and returns its line.', 'show(nums) is the whole printed line.', 'The deepest call is the one on the first value alone.', 'A loop from the last index down to 0 needs no recursion, but the task asks for it.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'n calls, and the call on k values copies k - 1 of them; all the copies on the stack together hold about n²/2 values.' },
  },
  optimal: {
    name: 'Print index i, then recurse on i - 1',
    idea: 'back(i) prints the value at index i into a shared output, then calls back(i - 1). Starting at the last index and stopping below 0 prints every value from last to first. Nothing is copied: each call does constant work.',
    watch: ['i', 'out'],
    listing: `function solve({ nums }) {
  const out = [];
  function back(i) {
    if (i < 0) {
      return;
    }
    out.push(nums[i]);
    back(i - 1);
  }
  back(nums.length - 1);
  return out.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates out, the list that stands in for printed output.', 'Every call appends to this one list, so nothing has to be passed back up.', 'An empty array that all calls reach through the closure.', 'Printing straight to the console would leave nothing to check.', 'A shared accumulator for a recursion.'),
      N(3, 'Enters back(i), which prints index i and everything before it.', 'Each call handles one index and delegates the smaller ones.', 'i is this call\'s own index; out and nums are shared.', 'Passing out as a second parameter is the same idea without a closure.', 'Recursion with a side effect per call.'),
      N(4, 'Checks for the base case: i has gone past the first index.', 'Once i is below 0 every value has been printed.', 'The guard runs before any read, so nums[-1] is never touched.', 'Stopping at i === 0 after printing would special-case the first value.', 'The stopping point of an index recursion.'),
      N(5, 'Returns without printing anything.', 'This ends the chain; each waiting call then finishes in turn.', 'A bare return with no value.', 'Wrapping the body in if (i >= 0) instead says the same thing.', 'Leaving a base case.'),
      N(7, 'Prints the value at index i by appending it to out.', 'Printing before the recursive call makes later indices come out first.', 'push adds the value to the end of the shared list.', 'Moving this line after the call would print the list in its original order.', 'Pre-order work: act, then recurse.'),
      N(8, 'Calls back(i - 1) to print the values before index i.', 'The rest of the job is the same problem, one index smaller.', 'This call waits here; when it resumes there is nothing left to do.', 'Because nothing follows it, this tail call could become a loop.', 'The recursive step on a smaller input.'),
      N(10, 'Starts the recursion at the last index.', 'The last value must be printed first.', 'nums.length - 1 is the final index; the deepest call is back(-1).', 'Starting at 0 and printing after the call reverses the order the other way.', 'The entry call of a recursive helper.'),
      N(11, 'Returns the printed values joined by single spaces.', 'join puts exactly one space between neighbours and none at the end.', 'Each number is turned into text as it is joined.', 'Building the text inside the calls risks a stray trailing space.', 'Turning collected output into one line.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n + 1 calls with constant work each; the stack is n + 1 frames deep at its peak and out holds n values.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. Using recursion, print its values from the last one to the first on a single line, with exactly one space between neighbours and nothing after the final value. Here the printed line is returned as text so it can be checked.',
    inputFormat: 'nums: a list of 1 or more whole numbers, possibly negative or repeated.',
    outputFormat: 'One line: the values of nums from last to first, separated by single spaces.',
    intuition: 'Printing indices n − 1 down to 0 is "print index n − 1, then print n − 2 down to 0". The second part is the same task, smaller, so a function can call itself with the index one lower and stop once the index is below 0.',
    bruteForce: 'Return last + " " + (reverse of the list without its last value), slicing a copy for every call: O(n²) time and copying.',
    optimal: 'back(i): stop when i < 0; otherwise print nums[i] and call back(i − 1), starting from the last index. O(n) time, O(n) stack.',
    edgeCases: ['A single value prints just that value.', 'Negative values keep their minus sign.', 'Repeated values all appear, each in its reversed position.', 'Zero prints as 0 like any other value.'],
    mistakes: ['Printing after the recursive call, which gives the original order.', 'Adding a space after every value, which leaves a trailing space.', 'Starting the index at nums.length, which reads past the end of the list.'],
    hints: ['Which value is printed first, and what index does it have?', 'After printing that value, what smaller task is left, and when is nothing left at all?'],
    interview: 'Give the base case (index below 0) and the step (print, then recurse on the index one lower), and point out that the work before the call fixes the order. Mention the O(n) stack depth, and that a loop or a two-pointer reversal does the same without recursion.',
  },
  examples: [
    { name: 'Five values', raw: { nums: '7, -3, 12, 0, 9' }, why: 'A mixed list: every call prints one value, starting from the end.' },
    { name: 'One value', raw: { nums: '-42' }, why: 'The smallest list, holding a negative value: the brute force stops at once.' },
    { name: 'Repeats and extremes', raw: { nums: '100000, 4, 4, -100000' }, why: 'Both ends of the value range and a repeated value keep their places in reverse.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const hi = rand() < 0.8 ? 20 : BIG;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(', ') };
  },
});
