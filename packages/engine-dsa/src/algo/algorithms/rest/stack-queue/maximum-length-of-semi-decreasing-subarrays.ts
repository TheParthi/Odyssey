import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

const header = solveNote(
  'returns the length of the longest subarray whose first element is strictly greater than its last, or 0 if there is none',
  'nums',
  'A plain function over one array; the answer is a single length.',
  'Questions about the widest pair (i, j) with i < j and a condition between nums[i] and nums[j].',
);

export const maximumLengthOfSemiDecreasingSubarrays = problem<In, number>({
  id: 'maximum-length-of-semi-decreasing-subarrays',
  title: 'Maximum Length of Semi Decreasing Subarrays',
  source: restCredit(572, 'Maximum Length of Semi Decreasing Subarrays', [
    tufPage('maximum-length-of-semi-decreasing-subarrays', 'Maximum Length of Semi Decreasing Subarrays'),
    doocs(2863, 'Maximum Length of Semi-Decreasing Subarrays'),
    leetcode('maximum-length-of-semi-decreasing-subarrays', 2863, 'Maximum Length of Semi-Decreasing Subarrays'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0572'],
  fields: [{ name: 'nums', label: 'Array', hint: 'Whole numbers from -1000000000 to 1000000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -10⁹ to 10⁹. (The original allows up to 100,000 numbers; ten keep every pair readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000000000, hi: 1000000000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: a }) {
    let best = 0;
    a.forEach((x, i) => {
      const last = a.map((y, j) => (y < x ? j : -1)).reduce((m, j) => Math.max(m, j), -1);
      if (last > i) best = Math.max(best, last - i + 1);
    });
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = num(v['i']);
    const j = num(v['j']);
    const st = nums(v['st']);
    const n = input.nums.length;
    const at = j !== null && j >= 0 && j < n ? j : i !== null && i < n ? i : null;
    const best = num(v['best']);
    const output = input.nums.map((_, k) => (k === at && best !== null ? `best ${S(best)}` : ''));
    return { kind: 'stack', tokens: input.nums.map(S), at, stack: st.map((k) => `${S(input.nums[k] ?? 0)} (#${S(k)})`), output };
  },
  brute: {
    name: 'Try every pair of ends',
    idea: 'Every subarray is fixed by its first index i and last index j. Try all pairs with i < j, and whenever nums[i] > nums[j] keep the length j - i + 1 if it is the longest so far. About n²/2 pairs.',
    watch: ['i', 'j', 'best'],
    pic(v, input) {
      const i = num(v['i']);
      const j = num(v['j']);
      const n = input.nums.length;
      const marks: Record<string, number> = {};
      if (i !== null && i < n) marks['i'] = i;
      if (j !== null && j < n) marks['j'] = j;
      const range: readonly [number, number] | null = i !== null && j !== null && j < n ? [i, j] : null;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] > nums[j]) {
        best = Math.max(best, j - i + 1);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no subarray qualifies.', 'If no earlier value is bigger than a later one, the problem asks for 0.', 'Any real answer is at least 2, so it replaces 0.', 'Starting at 1 would wrongly count a single element as semi-decreasing.', 'A running maximum with a "none found" value.'),
      N(3, 'Picks the first index i of the subarray.', 'Every position may start the longest subarray.', 'i runs over every index.', 'Sorting indices by value allows a faster sweep (the doocs approach).', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the last index j, always after i.', 'A subarray needs its last element after its first.', 'j runs from i + 1 to the end.', 'Running j from the end downwards and stopping at the first hit saves work for this i.', 'Enumerating ordered pairs of positions.'),
      N(5, 'Checks whether the first element is strictly bigger than the last.', 'That is exactly the semi-decreasing condition; the middle does not matter.', 'A single > comparison; equal ends do not count.', 'Using >= would accept subarrays with equal ends.', 'Testing a pair condition.'),
      N(6, 'Keeps the longer of best and this subarray\'s length.', 'The length from i to j inclusive is j - i + 1.', 'Math.max keeps the running maximum.', 'Storing i and j as well would let the subarray itself be returned.', 'Updating a running maximum.'),
      N(10, 'Returns the longest length found, or 0.', 'Every pair of ends has been tried.', 'best is still 0 if no pair qualified.', 'Returning the subarray would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two loops visit n(n - 1)/2 pairs of ends with constant work each; only best and two indices are stored.' },
  },
  optimal: {
    name: 'Stack of rising left ends, then sweep from the right',
    idea: 'Only an index holding a new running maximum (bigger than everything before it) can be the best left end: an earlier, at-least-as-big value would always give a longer subarray. Stack those indices. Then walk j from the right: while the stacked value on top is bigger than nums[j], j is the furthest right end that index will ever get, so record the length and pop it.',
    watch: ['i', 'j', 'st', 'best'],
    listing: `function solve({ nums }) {
  const st = [];
  for (let i = 0; i < nums.length; i++) {
    if (st.length === 0 || nums[i] > nums[st[st.length - 1]]) {
      st.push(i);
    }
  }
  let best = 0;
  for (let j = nums.length - 1; j >= 0; j--) {
    while (st.length > 0 && nums[st[st.length - 1]] > nums[j]) {
      best = Math.max(best, j - st[st.length - 1] + 1);
      st.pop();
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts an empty stack st of candidate left ends.', 'Only a few indices can ever start the longest subarray; they are kept here.', 'A plain array used as a stack of indices.', 'Sorting all indices by value is the O(n log n) alternative.', 'Collecting candidates for one side of a widest-pair search.'),
      N(3, 'Walks the array left to right, index i.', 'A candidate left end must beat everything before it, which needs the prefix seen so far.', 'i runs over every index once.', 'A separate prefix-maximum array would hold the same information.', 'Building a monotonic stack in one pass.'),
      N(4, 'Checks whether nums[i] is a new running maximum.', 'If an earlier value is at least as big, that earlier index is a better left end for every right end.', 'The stack is empty, or nums[i] beats the value on top, which is the largest so far.', 'Using >= would push equal values that can never do better.', 'Keeping only useful candidates.'),
      N(5, 'Pushes i as a candidate left end.', 'It is bigger than everything before it, so no earlier index dominates it.', 'The stacked values rise from bottom to top.', 'Pushing every index would make the second pass slower and wrong to pop.', 'Growing a strictly increasing stack.'),
      N(8, 'Starts best at 0, the answer when no subarray qualifies.', 'If no candidate ever finds a smaller value to its right, the answer is 0.', 'Any real answer is at least 2, so it replaces 0.', 'Starting at 1 would count a single element.', 'A running maximum with a "none found" value.'),
      N(9, 'Walks the right end j from the last index down to 0.', 'For each left end, the furthest smaller value on its right is the one that matters, and it is met first from this side.', 'j goes from n - 1 to 0.', 'Walking j forwards would give each left end its nearest, not furthest, partner.', 'Reverse traversal to meet the furthest partner first.'),
      N(10, 'Keeps going while the candidate on top of the stack is bigger than nums[j].', 'For that candidate, j is the furthest right end with a smaller value, so it is settled now.', 'The top holds the largest remaining candidate value; if even it is not bigger than nums[j], no candidate below it is, so the loop stops.', 'An if instead of while would settle at most one candidate per j.', 'Popping a monotonic stack once a partner is found.'),
      N(11, 'Records the length from the candidate to j if it is the longest so far.', 'The subarray from the top index to j starts bigger than it ends.', 'Length is j - top + 1; Math.max keeps the best.', 'A candidate to the right of j gives a length of 0 or less, which never beats best.', 'Updating a running maximum.'),
      N(12, 'Pops the candidate: it has its best right end.', 'Any later j is further left and would only make its subarray shorter.', 'pop removes the top; each index is popped at most once.', 'Leaving it on the stack would compare it again for nothing.', 'Retiring a settled candidate.'),
      N(15, 'Returns the longest length found, or 0.', 'Every candidate was settled or never found a smaller value to its right.', 'best is still 0 when no pair qualified.', 'Returning the indices too would need them stored at line 11.', 'The end of a widest-pair search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each pass touches every index once, and each index is pushed and popped at most once; the stack may hold n indices. (Sorting indices by value gives O(n log n), as on doocs.)' },
  },
  teaching: {
    statement: 'A subarray is called semi-decreasing when its first element is strictly greater than its last element; the elements in between can be anything. Given an array of integers, return the length of the longest semi-decreasing subarray, or 0 if there is none.',
    inputFormat: 'nums: a list of whole numbers, which may be negative.',
    outputFormat: 'One number: the longest length, which is 0 or at least 2.',
    intuition: 'Only the two ends matter, so this is a widest-pair search. A left end is worth keeping only if it is bigger than everything before it; a right end is best when it is as far right as possible. A stack of rising left ends and a sweep from the right match each left end with its furthest smaller value.',
    bruteForce: 'Try every pair i < j and keep the longest with nums[i] > nums[j]: O(n²) time, O(1) memory.',
    optimal: 'Stack the indices that set a new running maximum, then sweep j from the right and pop every candidate bigger than nums[j]: O(n) time, O(n) memory.',
    edgeCases: ['A single element has no pair of ends: the answer is 0.', 'A non-decreasing array (including all equal values) gives 0, since equal ends do not count.', 'Negative values compare like any others: -1 > -5.', 'The whole array qualifies when its first element is bigger than its last.'],
    mistakes: ['Thinking the subarray must decrease all the way, instead of only comparing its two ends.', 'Using >= and accepting equal ends.', 'Sweeping right ends from the left, which pairs each left end with its nearest smaller value instead of its furthest.'],
    hints: ['Does anything between the two ends affect the answer?', 'If an earlier value is at least as big as a later one, which of the two is the better left end?'],
    interview: 'Confirm "strictly greater" and that the answer is 0 when nothing qualifies. Recognise it as a widest-pair problem (like the maximum-width ramp). Give the O(n²) pairs, then the monotonic stack in O(n); sorting by value is an O(n log n) alternative.',
  },
  examples: [
    { name: 'Best pair is not the biggest drop', raw: { nums: '2, 7, 1, 8, 3, 9, 8' }, why: '7 at index 1 is bigger than 3 at index 4, giving length 4; bigger drops such as 9 to 8 are shorter.' },
    { name: 'Rising values', raw: { nums: '-3, 0, 4, 10' }, why: 'No earlier value beats a later one, so the answer is 0.' },
    { name: 'Negatives', raw: { nums: '-1, -5, 3, -2' }, why: '-1 > -2, so the whole array of length 4 qualifies.' },
    { name: 'Equal ends do not count', raw: { nums: '4, 4, 4' }, why: 'Every pair has equal ends; strictly greater is required, so the answer is 0.' },
    { name: 'One element', raw: { nums: '5' }, why: 'The smallest case: no pair of ends exists.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const big = rand() < 0.15;
    return { nums: Array.from({ length: n }, () => (big ? randInt(rand, -1000000000, 1000000000) : randInt(rand, -9, 9))).join(', ') };
  },
});
