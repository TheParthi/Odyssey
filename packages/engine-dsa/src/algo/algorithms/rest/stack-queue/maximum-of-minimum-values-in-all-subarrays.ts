import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

const header = solveNote(
  'returns ans, where ans[k] is the largest minimum over all subarrays of length k + 1',
  'nums',
  'A plain function over one array; the answer has one entry per subarray length.',
  'Questions of the form "the best worst-case over every group size", answered by each element\'s span as a minimum.',
);

const nNote = N(2, 'Remembers the length of the array, n.', 'There is one answer per subarray length, 1 to n, and n bounds every loop.', 'nums.length read once.', 'Reading nums.length everywhere works the same.', 'Naming the input size.');
const ansNote = N(3, 'Creates ans with n slots, all -1.', 'Every value is at least 0, so -1 is smaller than any real minimum and is always replaced.', 'new Array(n).fill(-1) makes the slots.', 'Filling with 0 also works here, but -1 makes "not yet set" visible.', 'A table of running maximums with a safe start.');

export const maximumOfMinimumValuesInAllSubarrays = problem<In, number[]>({
  id: 'maximum-of-minimum-values-in-all-subarrays',
  title: 'Maximum of Minimum Values in All Subarrays',
  source: restCredit(607, 'Maximum of Minimum Values in All Subarrays', [
    tufPage('maximum-of-minimum-values-in-all-subarrays', 'Maximum of Minimum Values in All Subarrays'),
    doocs(1950, 'Maximum of Minimum Values in All Subarrays'),
    leetcode('maximum-of-minimum-values-in-all-subarrays', 1950, 'Maximum of Minimum Values in All Subarrays'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0607'],
  fields: [{ name: 'nums', label: 'Array', hint: 'Whole numbers from 0 to 1000000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 0 to 10⁹. (The original allows up to 100,000 numbers; ten keep every span readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 1000000000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: a }) {
    const out: number[] = [];
    for (let len = 1; len <= a.length; len++) {
      const mins: number[] = [];
      for (let s = 0; s + len <= a.length; s++) mins.push(Math.min(...a.slice(s, s + len)));
      out.push(Math.max(...mins));
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.nums.length;
    const i = num(v['i']);
    const st = nums(v['st']);
    const ans = nums(v['ans']);
    const output = input.nums.map((_, k) => {
      const x = ans[k];
      return x === undefined || x < 0 ? '' : `len ${S(k + 1)}: ${S(x)}`;
    });
    return { kind: 'stack', tokens: input.nums.map(S), at: i !== null && i < n ? i : null, stack: st.map((k) => `${S(input.nums[k] ?? 0)} (#${S(k)})`), output };
  },
  brute: {
    name: 'Grow every subarray from each start',
    idea: 'Fix a start s and extend the end e one step at a time, keeping the running minimum of nums[s..e]. That minimum belongs to a subarray of length e - s + 1, so it competes for ans[e - s]. Every subarray is seen once: O(n²) in total.',
    watch: ['n', 'ans', 's', 'low', 'e'],
    pic(v, input) {
      const s = num(v['s']);
      const e = num(v['e']);
      const n = input.nums.length;
      const marks: Record<string, number> = {};
      if (s !== null && s < n) marks['s'] = s;
      if (e !== null && e < n) marks['e'] = e;
      const range: readonly [number, number] | null = s !== null && e !== null && e < n ? [s, e] : null;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const ans = new Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    let low = nums[s];
    for (let e = s; e < n; e++) {
      if (nums[e] < low) {
        low = nums[e];
      }
      if (low > ans[e - s]) {
        ans[e - s] = low;
      }
    }
  }
  return ans;
}`,
    notes: [
      header,
      nNote,
      ansNote,
      N(4, 'Picks the start s of the subarrays to grow.', 'Every subarray has exactly one start, so trying them all covers everything.', 's runs over every index.', 'Looping over lengths first and starts second would need the minimum recomputed for each window.', 'The outer loop of an all-subarrays scan.'),
      N(5, 'Starts the running minimum low at nums[s].', 'The first subarray from s is just nums[s] itself.', 'low will only ever go down as the end moves right.', 'Starting at Infinity and letting the loop lower it also works.', 'A running minimum over a growing window.'),
      N(6, 'Moves the end e from s to the last index.', 'Each step adds one element and gives the next longer subarray from s.', 'e starts at s so length 1 is included.', 'Starting at s + 1 would skip every length-1 subarray.', 'Growing a subarray one element at a time.'),
      N(7, 'Checks whether the new element is smaller than the running minimum.', 'Adding an element can only lower the minimum, never raise it.', 'A single comparison with low.', 'Math.min in one line does the same.', 'Maintaining a running minimum.'),
      N(8, 'Lowers low to the new element.', 'It is now the smallest value in nums[s..e].', 'A plain assignment.', 'Recomputing the minimum of the whole slice would cost O(n) here.', 'Updating a running minimum.'),
      N(10, 'Checks whether this subarray\'s minimum beats the best for its length.', 'ans[e - s] holds the largest minimum seen so far among subarrays of length e - s + 1.', 'Compares low with that slot.', 'Math.max on the slot does the same in one line.', 'Keeping a running maximum per bucket.'),
      N(11, 'Stores low as the new best for this length.', 'This subarray has the largest minimum of its length found so far.', 'Writes into the slot for length e - s + 1.', 'Storing s as well would let the winning subarray be shown.', 'Updating a bucket\'s running maximum.'),
      N(15, 'Returns the answer for every length.', 'Every subarray has competed for its length\'s slot.', 'ans[k] is the answer for length k + 1.', 'Returning only the overall maximum would answer a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n(n + 1)/2 subarrays is reached once by growing its start\'s window, with O(1) work each; apart from the answer only a few numbers are stored.' },
  },
  optimal: {
    name: 'Each element\'s span as the minimum, from one monotonic stack',
    idea: 'For each element, find the widest subarray in which it is the minimum: it reaches from just after the previous smaller element to just before the next smaller-or-equal one. A stack of indices with rising values gives both ends when the element is popped. That element is a candidate for its span\'s length; finally, a longer length\'s answer also works for every shorter length, so sweep from the right taking maximums.',
    watch: ['n', 'ans', 'st', 'i', 'top', 'left', 'span', 'k'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const ans = new Array(n).fill(-1);
  const st = [];
  let top = -1;
  let left = -1;
  let span = 0;
  for (let i = 0; i <= n; i++) {
    while (st.length > 0 && (i === n || nums[i] <= nums[st[st.length - 1]])) {
      top = st.pop();
      left = st.length > 0 ? st[st.length - 1] : -1;
      span = i - left - 1;
      ans[span - 1] = Math.max(ans[span - 1], nums[top]);
    }
    if (i < n) st.push(i);
  }
  for (let k = n - 2; k >= 0; k--) {
    ans[k] = Math.max(ans[k], ans[k + 1]);
  }
  return ans;
}`,
    notes: [
      header,
      nNote,
      ansNote,
      N(4, 'Starts an empty stack st of indices whose values rise from bottom to top.', 'An index waits here until a value no bigger than it arrives and ends its span on the right.', 'A plain array used as a stack.', 'Two separate passes for previous-smaller and next-smaller arrays also work, with more memory.', 'Finding each element\'s nearest smaller neighbours.'),
      N(5, 'Prepares top, the index being popped.', 'Declaring it before the loop keeps it visible in every step.', 'Starts at -1, meaning "none yet".', 'A const inside the loop is shorter but hides the value between steps.', 'Naming the element whose span is being settled.'),
      N(6, 'Prepares left, the index of the previous smaller element.', 'The span of the popped element starts just after it.', 'Starts at -1, which also means "no smaller element on the left".', 'A separate left-boundary array would store it for every index.', 'Using -1 as a sentinel boundary.'),
      N(7, 'Prepares span, the length of the widest subarray where the popped value is the minimum.', 'That length decides which answer slot the value competes for.', 'Starts at 0, set on every pop.', 'Computing it inline in line 13 works but reads worse.', 'Turning two boundaries into a length.'),
      N(8, 'Walks i over every index, plus one extra pass with i = n.', 'The extra pass acts as a smaller-than-everything value that empties the stack.', 'i runs from 0 to n inclusive.', 'A second loop after this one to flush the stack would repeat the pop code.', 'A sentinel pass to finish a monotonic stack.'),
      N(9, 'Keeps going while the top value is at least nums[i], or the end has been reached.', 'Such a top has found the right end of its span: nums[i] is not bigger than it.', 'The stack is non-empty and either i is the sentinel n or nums[i] <= the top value.', 'Popping only on < also gives correct spans, because the left boundary then stops at an equal value instead.', 'Popping a monotonic stack and settling each popped element.'),
      N(10, 'Pops the top index: its span is now known.', 'Its right end is i - 1, since nums[i] is no bigger.', 'pop returns the index and removes it.', 'Peeking and popping separately takes one more line.', 'Retiring a settled element.'),
      N(11, 'Finds the left boundary: the index now on top, or -1.', 'The stack below the popped index holds the previous strictly smaller value.', 'The conditional handles an empty stack, meaning the span reaches index 0.', 'Precomputing previous-smaller indices in another pass gives the same value.', 'Reading the previous smaller element off a monotonic stack.'),
      N(12, 'Computes span, the length of the widest subarray with nums[top] as its minimum.', 'It runs from left + 1 to i - 1.', 'i - left - 1 counts those positions.', 'Storing the two ends instead of the length would need the subtraction later.', 'Turning two boundaries into a length.'),
      N(13, 'Lets nums[top] compete for the answer of length span.', 'nums[top] is the minimum of a subarray of exactly that length.', 'Math.max keeps the larger of the old slot and this value; slot span - 1 holds length span.', 'Updating every length up to span here would make it O(n²).', 'Bucketing candidates by length.'),
      N(15, 'Pushes i onto the stack, unless this is the sentinel pass.', 'Its span is still open on the right.', 'After the pops, everything below has a smaller value, so the stack keeps rising.', 'Pushing n as well would be harmless but pointless.', 'Growing a monotonic stack.'),
      N(17, 'Walks the lengths from the second-longest down to 1.', 'A subarray of a longer length has shorter pieces whose minimum is at least as big.', 'k goes from n - 2 down to 0, reading slot k + 1.', 'Going upwards would not carry values through several slots.', 'A suffix maximum over buckets.'),
      N(18, 'Makes slot k at least as big as slot k + 1.', 'Any minimum achieved at length k + 2 is also achieved (or beaten) at length k + 1, and some lengths had no element whose span was exactly that long.', 'Math.max of the two neighbouring slots.', 'Skipping this sweep leaves -1 or too-small values in some slots.', 'Filling gaps with a running maximum from the right.'),
      N(20, 'Returns the answer for every length.', 'Each slot now holds the largest minimum for its length.', 'ans[k] is the answer for length k + 1.', 'Returning it reversed would mix up the lengths.', 'The end of a span-counting stack solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed and popped once, and the final sweep touches each slot once; the stack may hold n indices.' },
  },
  teaching: {
    statement: 'Given an array of non-negative integers of length n, answer n questions. For each length L from 1 to n, look at every subarray of length L, take the smallest value in each, and report the largest of those minimums. Return the n answers in order of length.',
    inputFormat: 'nums: a list of whole numbers from 0 upwards.',
    outputFormat: 'A list of n numbers: the answer for length 1, then length 2, and so on to length n.',
    intuition: 'Turn the question around: instead of asking each window for its minimum, ask each element how long a window can be while it is still the minimum. That span comes from its nearest smaller neighbours, which a monotonic stack finds in one pass.',
    bruteForce: 'Grow every subarray from each start with a running minimum and keep the best per length: O(n²) time. Recomputing each window\'s minimum from scratch would be O(n³).',
    optimal: 'A monotonic stack gives each element\'s widest span as a minimum; drop its value into that length\'s slot, then take maximums from the longest length down: O(n) time, O(n) memory.',
    edgeCases: ['A single element: the only answer is that element.', 'All values equal: every answer is that value; popping on <= lets the last of the run get the full span.', 'Length n has one subarray, so its answer is the overall minimum.', 'Values up to 10⁹ are only compared, never added, so nothing overflows.'],
    mistakes: ['Forgetting the final right-to-left sweep, which leaves some lengths unset.', 'With separate previous-smaller and next-smaller passes, stopping at equal values on both sides, which gives each value in a run of equals a span of 1.', 'Mixing up length and index: the answer for length L lives in slot L - 1.'],
    hints: ['For one element, what is the longest subarray in which it is the smallest value?', 'If the best minimum for length 5 is 7, what can you say about the answer for length 4?'],
    interview: 'Clarify the output order and that each answer covers all subarrays of that length. Give the O(n²) growing-window scan, then the span idea with a monotonic stack and the suffix-maximum sweep. The same problem is also known as "maximum of minimums for every window size".',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '3, 0, 6, 2, 6, 5' }, why: 'The 0 caps every window containing it, so the longer answers come from the right part; the sweep fills lengths no single span covered.' },
    { name: 'All equal', raw: { nums: '4, 4, 4' }, why: 'Equal values pop each other; the last 4 gets the full span, so every answer is 4.' },
    { name: 'Single element, zero', raw: { nums: '0' }, why: 'The smallest case, with the smallest allowed value: the answer is [0].' },
    { name: 'Falling values', raw: { nums: '9, 7, 5, 1' }, why: 'Each new value pops all before it; the answers fall with the length: [9, 7, 5, 1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.8 ? 9 : 1000000000;
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
