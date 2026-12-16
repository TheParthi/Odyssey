import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the values that appear twice, in the order their second copy shows up',
  'nums',
  'A plain function fits: one list goes in and one list of repeats comes back.',
  'Spotting duplicate ids, double-scanned tickets or repeated readings when values fit a known range.',
);

export const findTheRepeatedNumbers = problem<In, number[]>({
  id: 'find-the-repeated-numbers',
  title: 'Find the Repeated Numbers',
  source: restCredit(1194, 'Find the Repeated Numbers', [tufPage('find-the-repeated-numbers', 'Find the Repeated Numbers')]),
  family: 'hashing',
  catalogueIds: ['t1194'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers, each from 1 to the count of numbers, and no value more than twice.' }],
  limits: '1–10 numbers; each value from 1 to n and present at most twice. (The original allows n up to 100,000; ten keep every mark visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_N });
    if (!a.ok) return a;
    const n = a.input.length;
    const big = a.input.find((x) => x > n);
    if (big !== undefined) return err('nums', `${S(big)} is larger than the count of numbers, ${S(n)}; every value must be from 1 to n.`);
    for (const x of a.input) {
      if (a.input.filter((y) => y === x).length > 2) return err('nums', `${S(x)} appears more than twice; each value may appear once or twice.`);
    }
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const doubled = [...new Set(nums)].filter((x) => nums.indexOf(x) !== nums.lastIndexOf(x));
    return doubled.sort((x, y) => nums.lastIndexOf(x) - nums.lastIndexOf(y));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    if (v['seen'] instanceof Set) {
      const seen = [...(v['seen'] as Set<number>)];
      const at = typeof v['x'] === 'number' ? S(v['x']) : null;
      return {
        kind: 'hash',
        values: input.nums,
        marks: {},
        highlight: [],
        table: seen.map((x) => ({ key: S(x), value: 'seen' })),
        hot: at,
        found: at === null ? null : seen.includes(Number(at)),
      };
    }
    const values = Array.isArray(v['nums']) ? (v['nums'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['i'] < v['j']) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < values.length) marks['j'] = v['j'];
    if (typeof v['v'] === 'number') marks['slot'] = v['v'] - 1;
    return arrayViz(values, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Look back for an earlier copy',
    idea: 'For each position j, scan every earlier position for the same value. Finding one means j holds the second copy, so the value is recorded right then, which also gives the required order. About n²/2 comparisons.',
    watch: ['j', 'i', 'twice'],
    listing: `function solve({ nums }) {
  const twice = [];
  for (let j = 0; j < nums.length; j++) {
    for (let i = 0; i < j; i++) {
      if (nums[i] === nums[j]) {
        twice.push(nums[j]);
      }
    }
  }
  return twice;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of repeated values.', 'Values are added the moment their second copy is reached.', 'An array keeps them in the order they are pushed.', 'A Set would lose nothing here but an array already keeps order.', 'Collecting answers during a scan.'),
      N(3, 'Picks the position j whose value may be a second copy.', 'A value repeats exactly when some later position matches an earlier one.', 'j runs over every index from left to right.', 'Scanning right to left would find first copies and need sorting.', 'The outer loop of an all-pairs search.'),
      N(4, 'Looks at every earlier position i.', 'Only an earlier copy makes position j the second one.', 'i runs from 0 up to j - 1.', 'Scanning after j as well would report each pair twice.', 'Enumerating each unordered pair once.'),
      N(5, 'Checks whether the earlier value equals the value at j.', 'A match means the value has appeared before, so j is its second copy.', 'A strict equality test on two numbers.', 'Sorting first would find equal neighbours but lose the order.', 'Detecting duplicates by direct comparison.'),
      N(6, 'Records the value as a repeat.', 'Its second copy is at j, so it joins the answer in that order.', 'push adds it at the end of twice.', 'Each value appears at most twice, so it can match only once.', 'Appending an answer as soon as it is confirmed.'),
      N(10, 'Returns the repeated values in second-copy order.', 'Every pair of positions has been compared.', 'twice is empty when nothing repeats.', 'Returning a count would answer a different question.', 'The end of an exhaustive pair check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every pair of positions is compared once, n(n - 1)/2 tests; apart from the answer only two indices are kept.' },
  },
  better: {
    name: 'Remember seen values in a set',
    idea: 'Walk the list once with a set of the values met so far. A value already in the set is meeting its second copy, so it is recorded; otherwise it is added. O(n) time, but the set can hold n values.',
    watch: ['x', 'seen', 'twice'],
    listing: `function solve({ nums }) {
  const seen = new Set();
  const twice = [];
  for (const x of nums) {
    if (seen.has(x)) {
      twice.push(x);
    } else {
      seen.add(x);
    }
  }
  return twice;
}`,
    notes: [
      header,
      N(2, 'Makes an empty set of values seen so far.', 'Looking a value up in a set takes about constant time.', 'Values go in on their first copy.', 'A boolean array of size n + 1 would work just as well here.', 'Remembering what has been met during one pass.'),
      N(3, 'Starts an empty list of repeated values.', 'Values are added when their second copy appears.', 'An array keeps them in push order, the order asked for.', 'Collecting into a set would also keep insertion order but reads oddly.', 'Collecting answers during a scan.'),
      N(4, 'Reads each value x from left to right.', 'Left to right is exactly the order second copies must be reported in.', 'for...of gives the values without indices.', 'An index loop also works but the index is not needed.', 'A single pass over a list.'),
      N(5, 'Checks whether x has been seen before.', 'A value already in the set is now on its second copy.', 'Set.has answers in about constant time.', 'Searching the earlier part of the list is the brute force.', 'Duplicate detection with a hash set.'),
      N(6, 'Records x as a repeated value.', 'Its second copy is here, so the order is right.', 'push adds it at the end of twice.', 'Adding it to the set again would change nothing.', 'Appending an answer as soon as it is confirmed.'),
      N(8, 'Remembers x as seen once.', 'A later copy of x must be able to find it.', 'Set.add stores the value.', 'Adding before the check would make every value look repeated.', 'Recording the first sighting of a value.'),
      N(11, 'Returns the repeated values in second-copy order.', 'Every value has been checked against those before it.', 'twice is empty when nothing repeats.', 'Sorting it would break the required order.', 'The end of a one-pass hash scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with constant-time set lookups; the set may hold up to n different values.' },
  },
  optimal: {
    name: 'Mark seen values by flipping signs',
    idea: 'Values run from 1 to n, so value v can use slot v - 1 of the list itself as its "seen" flag: make that slot negative on the first copy. Meeting a slot that is already negative means this is the second copy. O(n) time and no extra memory beyond the answer.',
    watch: ['j', 'v', 'nums', 'twice'],
    listing: `function solve({ nums }) {
  const twice = [];
  for (let j = 0; j < nums.length; j++) {
    const v = Math.abs(nums[j]);
    if (nums[v - 1] < 0) {
      twice.push(v);
    } else {
      nums[v - 1] = -nums[v - 1];
    }
  }
  return twice;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of repeated values.', 'The answer list does not count toward the extra-memory limit.', 'Values are pushed when their second copy is reached.', 'Writing repeats into the list itself would destroy the flags.', 'Collecting answers during a scan.'),
      N(3, 'Visits each position j from left to right.', 'Second copies must be reported in the order they appear.', 'j runs over every index once.', 'A for...of loop would hide the index the picture uses.', 'A single pass over a list.'),
      N(4, 'Reads the value at j, ignoring any minus sign.', 'Earlier steps may have flipped this slot negative as a flag for another value.', 'Math.abs recovers the original value from 1 to n.', 'Reading nums[j] directly would give a negative, invalid slot.', 'Reading data that also carries a flag in its sign.'),
      N(5, 'Checks whether slot v - 1 is already negative.', 'A negative slot means value v has been seen before.', 'Values are at least 1, so a slot is negative only if flipped.', 'Testing <= 0 is the same here because no value is 0.', 'Using the input array as a seen-set.'),
      N(6, 'Records v as a repeated value.', 'This is its second copy, so it is reported now, in order.', 'push adds v at the end of twice.', 'Flipping the slot back would let a third copy count again.', 'Appending an answer as soon as it is confirmed.'),
      N(8, 'Flips slot v - 1 negative to mark v as seen.', 'The next copy of v will find the slot negative.', 'Negating keeps the slot\'s own value readable through Math.abs.', 'Adding n to the slot is another in-place flag that works.', 'Storing one extra bit per value inside the input.'),
      N(11, 'Returns the repeated values in second-copy order.', 'Every position has been read once.', 'The list has been changed; restore signs if the caller needs it.', 'Sorting the answer would break the required order.', 'The end of an in-place marking pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with constant work per position; the seen flags live in the signs of the input itself, so no extra memory besides the answer.' },
  },
  teaching: {
    statement: 'You get a list nums of n whole numbers, each from 1 to n, where every value appears once or twice. Return the values that appear twice, ordered by where their second copy sits in the list. Aim for linear time with only constant extra memory (the answer list does not count).',
    inputFormat: 'nums: n whole numbers, each from 1 to n, none appearing more than twice.',
    outputFormat: 'A list of the repeated values in the order of their second appearance; empty if nothing repeats.',
    intuition: 'Values 1 to n fit exactly the slots 0 to n - 1 of the list. The sign of slot v - 1 can serve as a one-bit "seen v" flag without disturbing the value stored there, because Math.abs still reads it.',
    bruteForce: 'Compare every position with every earlier position: O(n²) time, O(1) memory.',
    optimal: 'A set of seen values gives O(n) time with O(n) memory; flipping the sign of slot v - 1 gives O(n) time with O(1) extra memory.',
    edgeCases: ['n = 1: the list is [1] and nothing repeats, so the answer is empty.', 'No repeats at all: return an empty list.', 'The order is by second copy, not by value: [5, 2] can be the right answer.', 'A slot may already be negative when its own value is read; take its absolute value.'],
    mistakes: ['Reading nums[j] without Math.abs after earlier flips have made it negative.', 'Sorting the answer by value instead of keeping second-copy order.', 'Using slot v instead of v - 1, which runs off the end for v = n.'],
    hints: ['The values are 1 to n and the list has n slots: can each value own a slot?', 'How can a slot remember "seen" without losing the number already in it?'],
    interview: 'Start with the set solution, then point out the range 1..n and use sign flipping for O(1) extra space. Say that it mutates the input and offer to restore the signs.',
  },
  examples: [
    { name: 'Two repeats', raw: { nums: '4, 3, 2, 7, 8, 2, 3, 1' }, why: 'The second 2 comes before the second 3, so the answer is [2, 3].' },
    { name: 'Order by second copy', raw: { nums: '5, 4, 6, 5, 1, 2, 2, 8' }, why: 'The second 5 comes before the second 2, so the answer is [5, 2], not sorted by value.' },
    { name: 'One number', raw: { nums: '1' }, why: 'The smallest list: nothing can repeat, so the answer is empty.' },
    { name: 'One repeat', raw: { nums: '1, 2, 2, 4, 5, 6, 7, 8' }, why: 'Only 2 appears twice: [2].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pool: number[] = [];
    for (let v = 1; v <= n; v++) pool.push(v, v);
    const nums: number[] = [];
    for (let k = 0; k < n; k++) {
      const at = randInt(rand, 0, pool.length - 1);
      nums.push(pool[at] ?? 1);
      pool.splice(at, 1);
    }
    return { nums: nums.join(', ') };
  },
});
