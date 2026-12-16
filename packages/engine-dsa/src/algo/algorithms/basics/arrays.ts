import { intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { credit } from '../maths/kit.js';
import { N } from './kit.js';

/** Basic Arrays of the A2Z sheet: positions 57–58. */

const S = String;

interface In {
  readonly nums: number[];
}

const numsInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 9,999, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from 1 to 9,999.',
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: 1, hi: 9999 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
};

function genNums(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 16);
  const hi = rand() < 0.5 ? 20 : 9999;
  return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
}

const listFn = (does: string) =>
  N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small computation over a list.');

// ───────────────────────────── Sum of array elements ─────────────────────────────

const sumBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Recursion: first element plus the sum of the rest',
  idea: 'The sum of a list is its first element plus the sum of everything after it, and an empty tail sums to 0. Written as a function that calls itself, it is correct, but every call waits on the call stack, so memory grows with n.',
  listing: `function solve({ nums }) {
  const sumFrom = (i) => {
    if (i === nums.length) {
      return 0;
    }
    return nums[i] + sumFrom(i + 1);
  };
  return sumFrom(0);
}`,
  syntaxLines: [5, 7, 9],
  notes: [
    listFn('adds up every number in the list'),
    N(2, 'Defines a helper: the sum of the list from index i to the end.', 'The problem shrinks by one element each call, which is what recursion needs.', 'An arrow function that can call itself by name.', 'A loop does the same job without the call stack (the optimal approach).', 'Recursive definitions over a list.'),
    N(3, 'Checks whether i has run past the last element.', 'An empty tail is the base case that stops the recursion.', 'i === nums.length means no elements are left.', 'Stopping at the last element instead would need a separate empty-list case.', 'Base cases of list recursion.'),
    N(4, 'Returns 0 for the empty tail.', 'Adding nothing gives 0, which leaves the other sums unchanged.', 'An early return ends this call.', 'Nothing else fits.', 'Base cases of sums.'),
    N(6, 'Adds the element at i to the sum of the rest.', 'sum(i) = nums[i] + sum(i + 1) is the whole definition.', 'The call to sumFrom(i + 1) finishes first; then the addition happens.', 'Accumulating in a loop avoids the waiting calls.', 'Recursive sums, counts and products.'),
    N(8, 'Starts the recursion at index 0 and returns its result.', 'The sum from index 0 is the sum of the whole list.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One call per element, and all n calls wait on the call stack before the additions finish.' },
  run({ nums }, t) {
    t.emit('helper', 2, 'Define sumFrom(i): the sum of the elements from index i to the end.', arrayViz(nums), [['n', nums.length]]);
    const go = (i: number): number => {
      t.emit('base?', 3, i === nums.length ? `i = ${S(i)}: past the end, nothing left to add.` : `i = ${S(i)}: element ${S(nums[i])} still to add.`, arrayViz(nums, { marks: i < nums.length ? { i } : {}, range: i < nums.length ? [i, nums.length - 1] : null }), [['i', i]]);
      if (i === nums.length) {
        t.emit('zero', 4, 'Return 0 for the empty tail.', arrayViz(nums), [['returns', 0]]);
        return 0;
      }
      const rest = go(i + 1);
      const out = (nums[i] ?? 0) + rest;
      t.emit('add', 6, `Back at i = ${S(i)}: ${S(nums[i])} + ${S(rest)} = ${S(out)}.`, arrayViz(nums, { marks: { i }, range: [i, nums.length - 1], highlight: [i] }), [['i', i], ['returns', out]]);
      return out;
    };
    const total = go(0);
    t.emit('return', 8, `The sum from index 0 is ${S(total)}.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', total]]);
    return total;
  },
};

export const sumArray: AlgorithmDef<In, number> = {
  id: 'sum-array',
  title: 'Sum of the elements of an array',
  source: credit(886, 'Sum of Array Elements', 57, 'sum-of-array-elements'),
  family: 'array',
  catalogueIds: ['t0886'],
  ...numsInput,
  optimalName: 'One loop with a running total',
  approaches: [sumBrute],
  listing: `function solve({ nums }) {
  let sum = 0;
  for (const x of nums) {
    sum += x;
  }
  return sum;
}`,
  syntaxLines: [5, 7],
  notes: [
    listFn('adds up every number in the list'),
    N(2, 'Starts the running total at 0.', 'Nothing has been added yet, and 0 does not change a sum.', 'A let, because it grows in the loop.', 'nums.reduce((a, b) => a + b, 0) does the same in one expression.', 'Any accumulation over a list.'),
    N(3, 'Visits every element once, in order.', 'Every element must be counted in the sum.', 'for…of hands over each value directly.', 'An index loop works the same when the index is needed.', 'Scanning a whole list.'),
    N(4, 'Adds the element to the running total.', 'After the pass for x, sum covers every element up to x.', 'sum += x adds in place.', 'Nothing simpler.', 'Running totals over any sequence.'),
    N(6, 'Returns the total.', 'Every element has been added.', 'A plain return of the finished total.', 'Nothing else to compute.', 'The end of an accumulation.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One addition per element and a single running total.' },
  run({ nums }, t) {
    let sum = 0;
    t.emit('init', 2, 'sum = 0: nothing added yet.', arrayViz(nums), [['sum', 0]]);
    nums.forEach((x, i) => {
      t.emit('visit', 3, `Next element: ${S(x)} at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, k) => k) }), [['x', x], ['sum', sum]]);
      sum += x;
      t.emit('add', 4, `sum = ${S(sum - x)} + ${S(x)} = ${S(sum)}.`, arrayViz(nums, { marks: { i }, settled: Array.from({ length: i + 1 }, (_, k) => k) }), [['sum', sum]]);
    });
    t.emit('return', 6, `Return the total, ${S(sum)}.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', sum]]);
    return sum;
  },
  oracle: ({ nums }) => nums.reduceRight((a, b) => a + b, 0),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, return the sum of all of them.',
    inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 9,999.',
    outputFormat: 'The sum of the numbers, as one whole number.',
    intuition: 'Keep one running total and add each number to it as you pass.',
    bruteForce: 'Recursion: the first element plus the sum of the rest, which costs O(n) stack.',
    optimal: 'A single loop adding into a running total: O(n) time, O(1) memory.',
    edgeCases: ['A single number: the sum is that number.', 'Large values (up to 16 × 9,999): still small enough for exact JavaScript numbers.'],
    mistakes: ['Starting the total at the first element and then adding it again in the loop.', 'Forgetting the base case in a recursive version, which recurses past the end.'],
    hints: ['What should the total be before anything is added?', 'What do you do with each element as you meet it?'],
    interview: 'Trivial on its own; mention integer overflow in fixed-size languages for long lists of big numbers.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Five additions: 15.' },
    { name: 'Single', raw: { nums: '42' }, why: 'One element: the sum is itself.' },
    { name: 'Large values', raw: { nums: '9999, 9999, 1' }, why: 'Big numbers still add exactly.' },
  ],
  generate: genNums,
};

// ───────────────────────────── Count odd numbers ─────────────────────────────

const oddBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Filter the odd numbers into a new list',
  idea: 'Build a second list holding only the odd numbers and return its length. Short to write, but it stores a copy of up to n numbers just to count them.',
  listing: `function solve({ nums }) {
  const odds = nums.filter((x) => x % 2 === 1);
  return odds.length;
}`,
  syntaxLines: [4],
  notes: [
    listFn('counts how many numbers in the list are odd'),
    N(2, 'Builds a new list of just the odd numbers.', 'The answer is the size of that list.', 'filter keeps every x for which x % 2 === 1 is true.', 'Counting without building the list saves memory (the optimal approach).', 'When the matching items themselves are needed later.'),
    N(3, 'Returns how many odd numbers were kept.', 'The filtered list holds exactly the odd numbers.', 'The length property of the new list.', 'Nothing else to compute.', 'Counting the result of a filter.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every element is tested once, and up to n odd numbers are copied.' },
  run({ nums }, t) {
    const odds: number[] = [];
    nums.forEach((x, i) => {
      if (x % 2 === 1) odds.push(i);
      t.emit('filter', 2, x % 2 === 1 ? `${S(x)} % 2 = 1: keep it.` : `${S(x)} % 2 = 0: leave it out.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: [...odds] }), [['x', x], ['kept', odds.length]]);
    });
    t.emit('return', 3, `The new list has ${S(odds.length)} number(s).`, arrayViz(nums, { settled: odds }), [['answer', odds.length]]);
    return odds.length;
  },
};

export const countOddArray: AlgorithmDef<In, number> = {
  id: 'count-odd-array',
  title: 'Count the odd numbers in an array',
  source: credit(873, 'Count of odd numbers in Array', 58, 'count-of-odd-numbers-in-array'),
  family: 'array',
  catalogueIds: ['t0873'],
  ...numsInput,
  optimalName: 'Count in one pass, keep nothing',
  approaches: [oddBrute],
  listing: `function solve({ nums }) {
  let count = 0;
  for (const x of nums) {
    if (x % 2 === 1) {
      count++;
    }
  }
  return count;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    listFn('counts how many numbers in the list are odd'),
    N(2, 'Starts the count at 0.', 'No odd number has been seen yet.', 'A let, because it grows in the loop.', 'Nothing to precompute.', 'Counting matches in a scan.'),
    N(3, 'Visits every number once.', 'Each one must be checked.', 'for…of hands over each value.', 'An index loop works the same.', 'Scanning a whole list.'),
    N(4, 'Checks whether x is odd.', 'Odd numbers leave a remainder of 1 when divided by 2.', 'x % 2 === 1 (all inputs here are positive).', 'For negative numbers use x % 2 !== 0, since -3 % 2 is -1.', 'Parity tests on any list.'),
    N(5, 'Counts the odd number.', 'The test just passed.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
    N(8, 'Returns the count.', 'Every number has been checked.', 'A plain return of the finished counter.', 'Nothing else to compute.', 'The end of a counting scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One test per element and a single counter.' },
  run({ nums }, t) {
    let count = 0;
    const odd: number[] = [];
    t.emit('init', 2, 'count = 0: nothing counted yet.', arrayViz(nums), [['count', 0]]);
    nums.forEach((x, i) => {
      t.emit('visit', 3, `Next number: ${S(x)} at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: [...odd] }), [['x', x], ['count', count]]);
      t.emit('test', 4, x % 2 === 1 ? `${S(x)} % 2 = 1: odd.` : `${S(x)} % 2 = 0: even, skip it.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: [...odd] }), [['x', x]]);
      if (x % 2 === 1) {
        count++;
        odd.push(i);
        t.emit('count', 5, `count is now ${S(count)}.`, arrayViz(nums, { marks: { i }, settled: [...odd] }), [['count', count]]);
      }
    });
    t.emit('return', 8, `Return ${S(count)} odd number(s).`, arrayViz(nums, { settled: odd }), [['answer', count]]);
    return count;
  },
  oracle: ({ nums }) => nums.length - nums.filter((x) => x % 2 === 0).length,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of positive whole numbers, count how many of them are odd.',
    inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 9,999.',
    outputFormat: 'How many of the numbers are odd.',
    intuition: 'Check each number\'s remainder when divided by 2 and keep a counter; no list of odd numbers is needed.',
    bruteForce: 'Filter the odd numbers into a new list and take its length: O(n) extra memory.',
    optimal: 'One pass with a counter: O(n) time, O(1) memory.',
    edgeCases: ['All even: the answer is 0.', 'All odd: the answer is the length of the list.'],
    mistakes: ['Testing x % 2 === 1 on negative numbers in other problems, where -3 % 2 is -1.', 'Counting even numbers by accident with === 0.'],
    hints: ['What does x % 2 tell you?', 'Do you need to keep the odd numbers, or only how many there are?'],
    interview: 'Mention that a counter beats building a filtered list when only the count is wanted.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Three odd numbers.' },
    { name: 'All even', raw: { nums: '2, 4, 6' }, why: 'Answer 0.' },
    { name: 'Single odd', raw: { nums: '7' }, why: 'Answer 1.' },
  ],
  generate: genNums,
};
