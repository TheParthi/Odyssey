import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);
const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Every window of every size, cut out with slice and measured with Math.min: no loops shared with the listings. */
function byWindows(arr: ReadonlyArray<number>): number[] {
  return arr.map((_, k) => Math.max(...arr.slice(0, arr.length - k).map((__, s) => Math.min(...arr.slice(s, s + k + 1)))));
}

const header = solveNote(
  'returns, for every window size from 1 to n, the largest of the minimums of all windows of that size',
  'arr',
  'A plain function over an array; the answer is an array with one entry per window size.',
  'Questions of the form "what is the strongest weakest link of any group of size k?".',
);

const nNote = N(2, 'Remembers the length of the array, n.', 'Window sizes run from 1 to n, and n is used in every loop bound.', 'arr.length read once.', 'Reading arr.length in every bound works the same.', 'Naming the input size.');

export const maximumOfMinimumsForEveryWindowSize = problem<In, number[]>({
  id: 'maximum-of-minimums-for-every-window-size',
  title: 'Maximum of Minimums for Every Window Size',
  source: restCredit(229, 'Maximum of Minimums for Every Window Size', [tufPage('maximum-of-minimums-for-every-window-size', 'Maximum of Minimums for Every Window Size')]),
  family: 'stack-queue',
  catalogueIds: ['t0229'],
  fields: [{ name: 'arr', label: 'Array', hint: 'Whole numbers from 1 to 1000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 1 to 1000000. (The original allows up to 100,000 numbers; ten keep every window readable and the cubic brute force short.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 1000000 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    return byWindows(arr);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const arr = input.arr;
    const i = num(v['i']);
    const st = nums(v['st']);
    const ans = nums(v['ans']);
    const output = arr.map((_, k) => {
      const x = ans[k + 1];
      return x === undefined || x === 0 ? '' : S(x);
    });
    return { kind: 'stack', tokens: arr.map(S), at: i !== null && i >= 0 && i < arr.length ? i : null, stack: st.map((j) => `${S(arr[j] ?? 0)} (#${S(j)})`), output };
  },
  brute: {
    name: 'Every window of every size',
    idea: 'For each size k, slide a window over every start s, scan it to find its minimum, and keep the largest minimum. Three nested loops: about n³/6 element reads, fine for a handful of numbers and hopeless for 100,000.',
    watch: ['n', 'ans', 'k', 'best', 's', 'low', 'j'],
    pic(v, input) {
      const s = num(v['s']);
      const k = num(v['k']);
      const j = num(v['j']);
      const marks: Record<string, number> = {};
      if (s !== null && k !== null && s + k <= input.arr.length) marks['s'] = s;
      if (j !== null && s !== null && k !== null && j < s + k) marks['j'] = j;
      const range: readonly [number, number] | null = s !== null && k !== null && s + k <= input.arr.length ? [s, s + k - 1] : null;
      return arrayViz(input.arr, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ arr }) {
  const n = arr.length;
  const ans = [];
  for (let k = 1; k <= n; k++) {
    let best = 0;
    for (let s = 0; s + k <= n; s++) {
      let low = arr[s];
      for (let j = s + 1; j < s + k; j++) {
        if (arr[j] < low) {
          low = arr[j];
        }
      }
      if (low > best) {
        best = low;
      }
    }
    ans.push(best);
  }
  return ans;
}`,
    notes: [
      header,
      nNote,
      N(3, 'Starts the answer list, empty.', 'One entry per window size will be pushed, size 1 first.', 'An array literal filled in order of k.', 'Allocating n slots up front would work too.', 'Collecting one result per round.'),
      N(4, 'Picks the window size k, from 1 up to n.', 'The answer needs one value for every size.', 'k runs 1, 2, …, n.', 'Going from n down to 1 would need unshift or a reverse at the end.', 'Looping over every parameter value of a question.'),
      N(5, 'Starts best at 0 for this size.', 'best will hold the largest window minimum seen for size k; every value is at least 1, so 0 is beaten at once.', 'A running maximum with a sentinel below every value.', '-Infinity would also work and does not depend on the value range.', 'A running maximum.'),
      N(6, 'Slides the window start s over every position where a size-k window fits.', 'Every window of size k must be checked.', 's runs while s + k <= n, so the window [s, s + k - 1] stays inside the array.', 'Stopping at s < n would read past the end.', 'Enumerating all windows of a fixed size.'),
      N(7, 'Starts the window\'s minimum at its first value.', 'The first value is a valid minimum until a smaller one turns up.', 'low = arr[s], the first value inside the window.', 'Starting at Infinity costs one extra comparison.', 'Seeding a running minimum.'),
      N(8, 'Scans the rest of the window, j from s + 1 to s + k - 1.', 'The minimum depends on every value in the window.', 'j stops before s + k, the first index outside.', 'Math.min over a slice does the same but hides the work.', 'Scanning a window from scratch.'),
      N(9, 'Checks whether arr[j] is smaller than the minimum so far.', 'Only a smaller value changes the window\'s minimum.', 'A single comparison.', 'Math.min(low, arr[j]) gives the same result without a branch.', 'Updating a running minimum.'),
      N(10, 'Records arr[j] as the new minimum.', 'It is the smallest value in the window so far.', 'low takes arr[j].', 'Storing the index instead would also allow reporting where it is.', 'Updating a running minimum.'),
      N(13, 'Checks whether this window\'s minimum beats the best for size k.', 'The answer for size k is the largest window minimum.', 'A single comparison with best.', 'Math.max(best, low) is the same without a branch.', 'Updating a running maximum.'),
      N(14, 'Records this minimum as the best for size k.', 'No window of size k seen so far has a larger minimum.', 'best takes the value of low.', 'Keeping the window start as well would show which window won.', 'Updating a running maximum.'),
      N(17, 'Appends the best minimum for size k to the answer.', 'Every window of size k has been checked.', 'push adds it at index k - 1.', 'Writing ans[k - 1] = best is the same.', 'Saving one round\'s result.'),
      N(19, 'Returns the answers for sizes 1 to n.', 'Every size has its value.', 'ans[0] is for size 1, ans[n - 1] for size n.', 'Returning only the largest size would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'For each of the n sizes, up to n windows are scanned in full: about n³/6 reads in all. Only counters are kept besides the answer.' },
  },
  better: {
    name: 'Grow windows from each start',
    idea: 'Fix a start s and grow the window one value at a time. The minimum of [s, e] is the minimum of [s, e - 1] and arr[e], so it updates in O(1) instead of being rescanned. Each window [s, e] has size e - s + 1 and offers its minimum to that size\'s answer. O(n²) in all.',
    watch: ['n', 'ans', 's', 'low', 'e'],
    pic(v, input) {
      const s = num(v['s']);
      const e = num(v['e']);
      const marks: Record<string, number> = {};
      if (s !== null && s < input.arr.length) marks['s'] = s;
      if (e !== null && e < input.arr.length) marks['e'] = e;
      const range: readonly [number, number] | null = s !== null && e !== null && e < input.arr.length && s <= e ? [s, e] : null;
      return arrayViz(input.arr, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ arr }) {
  const n = arr.length;
  const ans = new Array(n).fill(0);
  for (let s = 0; s < n; s++) {
    let low = arr[s];
    for (let e = s; e < n; e++) {
      low = Math.min(low, arr[e]);
      ans[e - s] = Math.max(ans[e - s], low);
    }
  }
  return ans;
}`,
    notes: [
      header,
      nNote,
      N(3, 'Makes one slot per window size, all 0.', 'ans[len - 1] will hold the best minimum seen for windows of size len; every value is at least 1, so 0 is beaten at once.', 'new Array(n).fill(0) gives n zeros.', 'Filling with -Infinity would not depend on the value range.', 'A table of running maximums, one per size.'),
      N(4, 'Picks the window start s.', 'Every window starts somewhere; growing from each start reaches every window once.', 's runs from 0 to n - 1.', 'Looping over sizes first forces a rescan of each window.', 'Enumerating windows by their left end.'),
      N(5, 'Starts the running minimum at arr[s].', 'The window [s, s] holds only arr[s].', 'low = arr[s]; it only goes down as the window grows.', 'Starting at Infinity costs one more comparison.', 'Seeding a running minimum.'),
      N(6, 'Grows the window\'s right end e from s to the last index.', 'Each e gives the window [s, e], of size e - s + 1.', 'e runs from s to n - 1.', 'Stopping early is not possible: a later window may still win its size.', 'Extending a window one step at a time.'),
      N(7, 'Folds arr[e] into the window\'s minimum.', 'The minimum of [s, e] is the smaller of the old minimum and the new value.', 'Math.min(low, arr[e]), one comparison.', 'Rescanning the window would cost O(len) per step, which is the brute force.', 'Updating a running minimum as a window grows.'),
      N(8, 'Offers this minimum to the answer for size e - s + 1.', 'The answer for a size is the largest minimum among its windows.', 'ans[e - s] is that size\'s slot; Math.max keeps the larger.', 'An if with an assignment is the same.', 'Updating a running maximum per bucket.'),
      N(11, 'Returns the answers for sizes 1 to n.', 'Every window has offered its minimum to its size.', 'ans[0] is for size 1, ans[n - 1] for size n.', 'Returning ans unchanged is enough: no final pass is needed here.', 'The end of a quadratic sweep.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n(n + 1)/2 windows, each handled in O(1) from the one before it; only counters are kept besides the answer.' },
  },
  optimal: {
    name: 'Monotonic stack: how far each value rules',
    idea: 'Every value arr[i] is the minimum of the widest window that reaches out to the nearest strictly smaller value on each side; its length is right[i] - left[i] - 1. Two passes with an increasing stack find left[i] and right[i]. Then arr[i] is a candidate for that length, and any answer for a length also works for every shorter length (a shorter window inside has a minimum at least as large), so one backward pass finishes. O(n) in all.',
    watch: ['n', 'left', 'right', 'st', 'i', 'ans', 'len'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const left = new Array(n).fill(-1);
  const right = new Array(n).fill(n);
  const st = [];
  for (let i = 0; i < n; i++) {
    while (st.length > 0 && arr[st[st.length - 1]] >= arr[i]) {
      st.pop();
    }
    if (st.length > 0) {
      left[i] = st[st.length - 1];
    }
    st.push(i);
  }
  st.length = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (st.length > 0 && arr[st[st.length - 1]] >= arr[i]) {
      st.pop();
    }
    if (st.length > 0) {
      right[i] = st[st.length - 1];
    }
    st.push(i);
  }
  const ans = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    const len = right[i] - left[i] - 1;
    ans[len] = Math.max(ans[len], arr[i]);
  }
  for (let len = n - 1; len >= 1; len--) {
    ans[len] = Math.max(ans[len], ans[len + 1]);
  }
  return ans.slice(1);
}`,
    notes: [
      header,
      nNote,
      N(3, 'Sets every left boundary to -1, "no smaller value on the left".', 'left[i] will be the index of the nearest strictly smaller value to the left of i.', 'new Array(n).fill(-1); -1 sits just before the array.', 'Using null would need a special case in the length formula.', 'Sentinel boundaries for previous-smaller queries.'),
      N(4, 'Sets every right boundary to n, "no smaller value on the right".', 'right[i] will be the index of the nearest strictly smaller value to the right of i.', 'new Array(n).fill(n); n sits just after the array.', 'Using null would need a special case in the length formula.', 'Sentinel boundaries for next-smaller queries.'),
      N(5, 'Starts an empty stack of indices.', 'Its values will increase from bottom to top, so the top is the nearest smaller candidate.', 'An array used as a stack of indices.', 'Storing values would lose the positions the lengths need.', 'The monotonic stack pattern.'),
      N(6, 'Scans i from left to right to find each left boundary.', 'Every value needs its nearest smaller value on the left.', 'i runs 0 … n - 1.', 'Searching left from each i separately costs O(n²).', 'A left-to-right previous-smaller pass.'),
      N(7, 'Checks whether the top of the stack is not smaller than arr[i].', 'Such an index can never be anyone\'s nearest smaller value from here on: arr[i] is closer and at least as small.', 'arr[st[st.length - 1]] is the value at the top index; >= also removes equal values.', 'Using > would stop at equal values and give shorter ranges for repeats; the final answer is the same.', 'Keeping a stack increasing.'),
      N(8, 'Pops that index off the stack.', 'It is blocked by arr[i] for every later position.', 'pop removes the top index.', 'Nothing simpler removes it.', 'Discarding dominated candidates.'),
      N(10, 'Checks whether any smaller value is left on the stack.', 'If the stack is empty, nothing to the left is smaller and left[i] stays -1.', 'A length test on the stack.', 'Pushing a sentinel index -1 at the start would remove this check.', 'Reading the answer off a monotonic stack.'),
      N(11, 'Records the top index as arr[i]\'s left boundary.', 'After the pops, the top holds the nearest strictly smaller value to the left.', 'left[i] takes st[st.length - 1].', 'Recording the value instead of the index would lose the distance.', 'Previous smaller element.'),
      N(13, 'Pushes i onto the stack.', 'arr[i] may be the nearest smaller value for positions further right.', 'push adds i as the new top; the stack stays increasing.', 'Pushing only when the stack is empty would miss candidates.', 'Keeping a monotonic stack.'),
      N(15, 'Empties the stack for the second pass.', 'The right-to-left pass needs a fresh stack.', 'Setting length to 0 clears the array in place.', 'Declaring a second stack works too, with one more name.', 'Reusing a buffer between passes.'),
      N(16, 'Scans i from right to left to find each right boundary.', 'Every value needs its nearest smaller value on the right.', 'i runs n - 1 … 0.', 'Searching right from each i separately costs O(n²).', 'A right-to-left next-smaller pass.'),
      N(17, 'Checks whether the top of the stack is not smaller than arr[i].', 'Such an index cannot be the nearest smaller value for anything further left.', 'The same test as the first pass, from the other side.', 'Using > here as well would give the same final answer.', 'Keeping a stack increasing.'),
      N(18, 'Pops that index off the stack.', 'arr[i] blocks it for every position further left.', 'pop removes the top index.', 'Nothing simpler removes it.', 'Discarding dominated candidates.'),
      N(20, 'Checks whether any smaller value is left on the stack.', 'If not, nothing to the right is smaller and right[i] stays n.', 'A length test on the stack.', 'A sentinel index n pushed first would remove this check.', 'Reading the answer off a monotonic stack.'),
      N(21, 'Records the top index as arr[i]\'s right boundary.', 'After the pops, the top holds the nearest strictly smaller value to the right.', 'right[i] takes st[st.length - 1].', 'Recording the value instead of the index would lose the distance.', 'Next smaller element.'),
      N(23, 'Pushes i onto the stack.', 'arr[i] may be the nearest smaller value for positions further left.', 'push adds i as the new top.', 'Pushing only when the stack is empty would miss candidates.', 'Keeping a monotonic stack.'),
      N(25, 'Makes one slot per window length 0 … n, all 0.', 'ans[len] collects the best minimum for windows of length len; slot 0 is unused.', 'n + 1 zeros, so ans[len] can be indexed by the length itself.', 'An n-slot array indexed by len - 1 works with more arithmetic.', 'Bucketing candidates by length.'),
      N(26, 'Visits every value i to place it as a candidate.', 'Each value is the minimum of exactly one widest window around it.', 'i runs 0 … n - 1.', 'The two stack passes could fill this in too, at the cost of clarity.', 'Combining two boundary arrays.'),
      N(27, 'Works out the length of the widest window where arr[i] is the minimum.', 'That window stretches from just after left[i] to just before right[i].', 'right[i] - left[i] - 1 counts the indices strictly between the two boundaries.', 'Storing the boundaries as lengths directly would save this line.', 'Span of influence of an element.'),
      N(28, 'Offers arr[i] to the answer for that length.', 'A window of this length has minimum arr[i]; the answer is the largest such minimum.', 'Math.max keeps the larger candidate.', 'An if with an assignment is the same.', 'Updating a bucketed maximum.'),
      N(30, 'Walks the lengths from n - 1 down to 1.', 'A length may have no candidate of its own; it inherits from the next longer length.', 'len runs n - 1 … 1; length n is already final.', 'Walking upwards would pass values the wrong way.', 'Suffix maximum over buckets.'),
      N(31, 'Lets length len take the answer of length len + 1 if that is bigger.', 'Inside a window of length len + 1 lies a window of length len whose minimum is at least as large.', 'Math.max of the two slots.', 'Skipping this pass leaves zeros for lengths that had no candidate.', 'Propagating a monotone bound.'),
      N(33, 'Returns the answers for lengths 1 to n.', 'Slot 0 was never used.', 'slice(1) drops slot 0.', 'Building a new array in a loop does the same.', 'The end of a monotonic-stack solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed and popped at most once per pass, and the two filling passes are linear; left, right, the stack and the answer each hold O(n) values.' },
  },
  teaching: {
    statement: 'Given an array of n positive whole numbers, look at every contiguous window of every size from 1 to n. For each size, take the minimum of each window of that size, and then the largest of those minimums. Return the n results, for size 1 first and size n last.',
    inputFormat: 'arr: positive whole numbers separated by commas.',
    outputFormat: 'A list of n numbers in brackets: entry k is the answer for windows of size k, from size 1 to size n.',
    intuition: 'Turn the question around: instead of asking each window for its minimum, ask each value how wide a window it can be the minimum of. That width runs to the nearest smaller value on each side, which a monotonic stack finds for every value in one pass per side.',
    bruteForce: 'For every size, for every start, scan the window for its minimum: O(n³). Growing each window from its start keeps the minimum in O(1) per step and brings it to O(n²).',
    optimal: 'Previous and next strictly smaller indices by monotonic stack, then one candidate per value for its widest window, then a backward pass so shorter lengths inherit longer ones: O(n) time, O(n) memory.',
    edgeCases: [
      'n = 1: the only window is the array itself, so the answer is [arr[0]].',
      'All values equal: every answer is that value.',
      'Some lengths get no candidate of their own; the backward pass fills them from the next longer length.',
      'With n up to 100,000, the O(n²) and O(n³) versions are far too slow; only the stack version fits.',
    ],
    mistakes: [
      'Forgetting the backward pass, which leaves zeros for lengths no value was assigned to.',
      'Computing the width as right - left + 1 instead of right - left - 1.',
      'Mixing up the answer order: the first entry is for size 1, which is just the largest value.',
    ],
    hints: [
      'For a given value, what is the longest window in which it is the smallest?',
      'If some window of length 5 has minimum 7, what can you say about the answer for length 4?',
    ],
    interview: 'State the brute force and its O(n³) cost, improve it to O(n²) by growing windows, then flip the view: each value rules a window that ends at its nearest smaller neighbours. Mention the two stack passes, the length formula and the suffix-maximum pass; check it on all-equal and strictly increasing inputs.',
  },
  examples: [
    { name: 'Seven mixed values', raw: { arr: '6, 2, 8, 5, 9, 3, 7' }, why: 'Different values rule different widths; some lengths get their answer only from the backward pass.' },
    { name: 'Single value', raw: { arr: '4' }, why: 'n = 1: one window, one answer.' },
    { name: 'All equal', raw: { arr: '5, 5, 5' }, why: 'Ties: each 5 is the minimum of the whole array, and every answer is 5.' },
    { name: 'Strictly increasing', raw: { arr: '1, 3, 6, 10' }, why: 'Each value rules only the windows to its right, so the answers fall off steadily: [10, 6, 3, 1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 1000000;
    return { arr: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
