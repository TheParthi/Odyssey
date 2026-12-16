import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns how many different values the bitwise OR of a non-empty contiguous subarray can take',
  'arr',
  'A plain function is enough; the array is only read.',
  'Counting the distinct results of a cumulative operation over all windows.',
);

const setOf = (v: unknown): number[] => (v instanceof Set ? [...(v as Set<number>)] : []);

export const countDistinctBitwiseOrValuesOfSubarrays = problem<In, number>({
  id: 'count-distinct-bitwise-or-values-of-subarrays',
  title: 'Count Distinct Bitwise OR Values of Subarrays',
  source: restCredit(1235, 'Count Distinct Bitwise OR Values of Subarrays', [
    tufPage('count-distinct-bitwise-or-values-of-subarrays', 'Count Distinct Bitwise OR Values of Subarrays'),
    page('TakeUForward article: "Count Distinct Bitwise OR Values of Subarrays"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/count-distinct-bitwise-or-values-of-subarrays'),
  ]),
  family: 'bits',
  catalogueIds: ['t1235'],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from 0 to 1000000000, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 numbers, each 0 to 10^9. (The original allows up to 5 · 10^4 numbers; eight keep every subarray visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 8, lo: 0, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const found: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i; j < arr.length; j++) {
        found.push(arr.slice(i, j + 1).reduce((acc, x) => acc | x, 0));
      }
    }
    found.sort((a, b) => a - b);
    return found.filter((x, k) => k === 0 || x !== found[k - 1]).length;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const j = typeof v['j'] === 'number' && v['j'] < input.arr.length ? v['j'] : null;
    const seen = setOf(v['seen']);
    return hashViz(
      input.arr,
      seen.map((x): readonly [string, string] => [S(x), 'seen']),
      j,
      typeof v['cur'] === 'number' ? S(v['cur']) : null,
    );
  },
  brute: {
    name: 'OR every subarray from each start',
    idea: 'Fix a start i and extend the end j one step at a time, OR-ing the new number into a running value. Each running value is the OR of arr[i..j]; put it into a set. n(n + 1)/2 subarrays are visited.',
    watch: ['i', 'j', 'cur', 'seen'],
    listing: `function solve({ arr }) {
  const seen = new Set();
  for (let i = 0; i < arr.length; i++) {
    let cur = 0;
    for (let j = i; j < arr.length; j++) {
      cur = cur | arr[j];
      seen.add(cur);
    }
  }
  return seen.size;
}`,
    notes: [
      header,
      N(2, 'Creates seen, the set of OR values met so far.', 'A set keeps each value once, so its size is the number of distinct values.', 'new Set() starts empty.', 'An array plus a dedupe at the end would also work.', 'Counting distinct results.'),
      N(3, 'Picks the start i of the subarrays.', 'Every subarray starts somewhere; each start is tried.', 'i runs over 0 … n - 1.', 'Fixing the end instead and moving the start left works the same.', 'The outer loop of an all-subarrays scan.'),
      N(4, 'Resets the running OR for this start to 0.', 'OR with 0 changes nothing, so 0 is the empty starting value.', 'A fresh number for each start.', 'Starting at arr[i] would need the inner loop to begin at i + 1.', 'An identity value for a fold.'),
      N(5, 'Extends the subarray to end at j.', 'Each end gives one more subarray starting at i.', 'j runs from i to the last index.', 'Recomputing each subarray from scratch would cost O(n) more per pair.', 'Growing a window one element at a time.'),
      N(6, 'ORs the new number into the running value.', 'OR of arr[i..j] is OR of arr[i..j - 1] with arr[j].', '| sets every bit set in either value.', 'Recomputing with a reduce over the slice repeats work.', 'Extending a cumulative operation.'),
      N(7, 'Adds the OR of arr[i..j] to the set.', 'Every subarray\'s value must be counted, repeats only once.', 'Set.add ignores values already present.', 'Counting in a Map would also remember how often each appears.', 'Collecting distinct values.'),
      N(10, 'Returns how many distinct OR values were found.', 'Every subarray has been visited.', 'seen.size is the number of different values.', 'Returning the set itself would list the values instead.', 'Ending a distinct-count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(D)', reason: 'n(n + 1)/2 subarrays each cost one OR and one set insert; the set holds D distinct values.' },
  },
  optimal: {
    name: 'Keep only the OR values ending at each position',
    idea: 'The ORs of subarrays ending at position k only grow as the start moves left, and each growth adds at least one bit, so there are at most about 31 different ones. Carry that small set forward: the next set is the new number alone plus each old value OR the new number.',
    watch: ['x', 'ending', 'next', 'v', 'all'],
    listing: `function solve({ arr }) {
  const all = new Set();
  let ending = new Set();
  for (const x of arr) {
    const next = new Set([x]);
    for (const v of ending) {
      next.add(v | x);
    }
    for (const v of next) {
      all.add(v);
    }
    ending = next;
  }
  return all.size;
}`,
    notes: [
      header,
      N(2, 'Creates all, every distinct OR value found anywhere.', 'Its size at the end is the answer.', 'new Set() starts empty.', 'A sorted array would need dedupe work at the end.', 'Collecting distinct values.'),
      N(3, 'Creates ending, the OR values of subarrays ending at the previous number.', 'Only these can be extended by the next number.', 'Empty before the first number.', 'Keeping every subarray\'s OR would be the brute force again.', 'Carrying a small frontier from one position to the next.'),
      N(4, 'Takes each number x in order.', 'Each position adds the subarrays that end there.', 'for...of walks the array left to right.', 'An index loop would also work; the index is not needed.', 'A single left-to-right pass.'),
      N(5, 'Starts next with x alone, the subarray of length 1.', 'The shortest subarray ending here is just x.', 'new Set([x]) holds one value.', 'Adding x after the loop gives the same set.', 'Seeding a frontier with the new element.'),
      N(6, 'Visits each OR value that ended at the previous number.', 'Each of those subarrays can be extended by x.', 'for...of over the previous set.', 'Recomputing those values from the array would be slower.', 'Extending every member of a frontier.'),
      N(7, 'Adds that value OR x to next.', 'Extending a subarray by x ORs x into its value.', 'Equal results merge in the set, which keeps it small.', 'An array would keep duplicates and grow without bound.', 'Applying one step of a cumulative operation to a set.'),
      N(9, 'Visits each OR value ending at this number.', 'All of them are values of real subarrays.', 'for...of over next.', 'Merging the sets at the very end would need every frontier stored.', 'Folding a frontier into a global result.'),
      N(10, 'Records the value in all.', 'Each distinct value must be counted once.', 'Set.add ignores repeats.', 'A counter could not tell repeats apart.', 'Collecting distinct values.'),
      N(12, 'Makes next the frontier for the following number.', 'Only subarrays ending here can be extended next.', 'Reassigns ending to the new set; the old one is dropped.', 'Clearing and refilling one set would mix old and new values.', 'Rolling a frontier forward.'),
      N(14, 'Returns how many distinct OR values exist.', 'Every subarray\'s value has entered all through some frontier.', 'all.size counts them.', 'Returning the set would list them instead.', 'Ending a distinct-count.'),
    ],
    complexity: { time: 'O(n · W)', space: 'O(D)', reason: 'Each frontier holds at most W + 1 values (W is the bit width, about 30), because values ending at one position form a chain that gains a bit each time. D distinct values are stored overall.' },
    pic(v, input): Viz {
      const all = setOf(v['all']);
      const ending = new Set(setOf(v['ending']));
      const next = new Set(setOf(v['next']));
      const rows = all.map((x): readonly [string, string] => [S(x), next.has(x) ? 'ends here' : ending.has(x) ? 'ended at previous' : 'seen earlier']);
      const hot = typeof v['v'] === 'number' ? S(v['v']) : typeof v['x'] === 'number' ? S(v['x']) : null;
      if (rows.length === 0) return arrayViz(input.arr);
      return hashViz(input.arr, rows, null, hot);
    },
  },
  teaching: {
    statement: 'Given a list of non-negative whole numbers, take every non-empty run of consecutive numbers and compute the bitwise OR of that run. Return how many different results appear.',
    inputFormat: 'arr: a list of whole numbers from 0 to 10^9.',
    outputFormat: 'One number: the count of distinct OR values over all contiguous subarrays.',
    intuition: 'Adding numbers to an OR can only switch bits on. So the ORs of subarrays ending at one position, from short to long, form a chain where each new value gains at least one bit — at most about 31 different values. Carry just that chain forward.',
    bruteForce: 'For each start, extend the end and OR in one number at a time, storing each value in a set: O(n²) time.',
    optimal: 'Keep the set of ORs ending at the previous position; the new set is x plus each old value OR x. O(n · 31) time, O(D) memory for the distinct answers.',
    edgeCases: ['A single number: one subarray, one value.', 'All zeros: every OR is 0, so the answer is 1.', 'Large values near 10^9 still fit in 31 bits, so | in JavaScript is safe.', 'Repeated equal numbers add no new values.'],
    mistakes: ['Recomputing each subarray\'s OR from scratch, adding an extra factor of n.', 'Counting subarrays instead of distinct values.', 'Keeping the frontier as an array with duplicates, so it grows quadratically.'],
    hints: ['When you extend a subarray, can its OR ever lose a bit?', 'How many different values can the ORs ending at one position take?'],
    interview: 'Give the O(n²) running-OR version first, then argue the "ending here" set is bounded by the bit width because OR is monotone. Mention that the same frontier trick works for AND and for GCD over subarrays.',
  },
  examples: [
    { name: 'Mixed bits', raw: { arr: '4, 1, 2, 4' }, why: 'Different runs reach the same OR (for example 7 several ways), so the set merges them.' },
    { name: 'Single number', raw: { arr: '9' }, why: 'The smallest case: one subarray, one value.' },
    { name: 'All zeros', raw: { arr: '0, 0, 0' }, why: 'Every OR is 0, so only one distinct value appears.' },
    { name: 'Large values', raw: { arr: '1000000000, 536870912, 3' }, why: 'Values near 10^9 still fit in 31 bits, so the bitwise OR stays exact.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.6 ? 5 : 8);
    const hi = rand() < 0.7 ? 15 : rand() < 0.5 ? 255 : 1_000_000_000;
    const arr = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    return { arr: arr.join(', ') };
  },
});
