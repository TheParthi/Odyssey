import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns, for every index, the length of the longest subarray in which that element is the maximum',
  'nums',
  'A plain function is enough; the optimal version only adds one array used as a stack.',
  'Span questions: how far does each bar of a histogram or each day\'s price dominate its neighbours?',
);

export const maximalRangeThatEachElementIsMaximalInIt = problem<In, number[]>({
  id: 'maximal-range-that-each-element-is-maximal-in-it',
  title: 'Maximal Range That Each Element is Maximal in It',
  source: restCredit(968, 'Maximal Range That Each Element is Maximal in It', [
    page('TakeUForward practice page: "Maximal Range That Each Element is Maximal in It"', 'https://takeuforward.org/practice/dsa/maximal-range-that-each-element-is-maximal-in-it'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0968'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 different whole numbers from 1 to 99, separated by commas.' }],
  limits: '1 to 10 numbers, each 1 to 99, all different. (The original allows 100 000 numbers up to 1 000 000, still all different.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 99 });
    if (!a.ok) return a;
    if (new Set(a.input).size !== a.input.length) return err('nums', 'The numbers must all be different.');
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.map((x, i) => {
      let best = 0;
      for (let a = 0; a <= i; a++) {
        for (let b = i; b < nums.length; b++) {
          if (Math.max(...nums.slice(a, b + 1)) === x) best = Math.max(best, b - a + 1);
        }
      }
      return best;
    });
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    const l = typeof v['l'] === 'number' ? v['l'] : null;
    const r = typeof v['r'] === 'number' ? v['r'] : null;
    const done = Array.isArray(v['ans']) ? (v['ans'] as unknown[]).map((_, k) => k) : [];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: l !== null && r !== null ? [l, r] : null, settled: done });
  },
  brute: {
    name: 'Expand both ways from each element',
    idea: 'For every index i, walk left while the neighbour is smaller than nums[i], then walk right the same way. The stretch between the two stops is the longest range where nums[i] is the maximum. Up to n steps per element, so O(n²).',
    watch: ['n', 'ans', 'i', 'l', 'r'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const ans = [];
  for (let i = 0; i < n; i++) {
    let l = i;
    while (l > 0 && nums[l - 1] < nums[i]) {
      l--;
    }
    let r = i;
    while (r < n - 1 && nums[r + 1] < nums[i]) {
      r++;
    }
    ans.push(r - l + 1);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'It bounds the right-hand walk.', 'nums.length, read once.', 'Repeating nums.length is possible but noisier.', 'Naming a size used in loop bounds.'),
      N(3, 'Starts an empty answer list.', 'One length is added per index, in order.', 'An array filled with push.', 'Preallocating with new Array(n) works too.', 'Building a per-element result.'),
      N(4, 'Visits each index i.', 'Every element needs its own range.', 'i runs from 0 to n - 1.', 'There is no way to skip an element in this approach.', 'The outer loop of a per-element scan.'),
      N(5, 'Starts the left edge at i itself.', 'A one-element range always has nums[i] as its maximum.', 'l will move left as far as allowed.', 'Starting at 0 and moving right would need a different stop rule.', 'Growing a window outward.'),
      N(6, 'Keeps moving left while the next element to the left is smaller.', 'A larger neighbour would become the maximum, so the range must stop before it.', 'Stops at index 0 or at the first larger value.', 'Values are distinct, so "smaller" and "not larger" mean the same.', 'Expanding a window under a condition.'),
      N(7, 'Takes one more element on the left.', 'It is smaller, so nums[i] is still the maximum.', 'l shrinks by one.', 'Jumping straight to the previous greater element needs a stack.', 'Stepping a window edge.'),
      N(9, 'Starts the right edge at i.', 'The right walk is independent of the left one.', 'r will move right as far as allowed.', 'Sharing one variable for both walks would be confusing.', 'Growing a window outward.'),
      N(10, 'Keeps moving right while the next element to the right is smaller.', 'The first larger value on the right ends the range.', 'Stops at the last index or at a larger value.', 'Values are distinct, so ties cannot occur.', 'Expanding a window under a condition.'),
      N(11, 'Takes one more element on the right.', 'nums[i] is still the largest in the window.', 'r grows by one step.', 'Jumping to the next greater element needs a stack.', 'Stepping a window edge.'),
      N(13, 'Records the range length r - l + 1.', 'That is the longest stretch with nums[i] on top.', 'Both edges are inclusive, hence the + 1.', 'Storing the edges instead would answer a richer question.', 'Turning edges into a length.'),
      N(15, 'Returns the list of lengths.', 'Every index has its answer.', 'ans is in index order.', 'Returning edges would answer a different question.', 'The end of a per-element scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each element can walk across the whole array (for example in sorted input), so n walks of up to n steps; apart from the answer only two indices are kept.' },
  },
  optimal: {
    name: 'Monotonic stack: previous and next greater',
    idea: 'nums[i] is the maximum exactly between the nearest larger value on its left and the nearest larger value on its right. One left-to-right pass with a stack of indices whose values decrease finds both: popping an index means its next greater is i, and whatever stays on top is i\'s previous greater.',
    watch: ['n', 'left', 'right', 'stack', 'i', 'ans'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const left = new Array(n).fill(-1);
  const right = new Array(n).fill(n);
  const stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length > 0 && nums[stack[stack.length - 1]] < nums[i]) {
      right[stack.pop()] = i;
    }
    if (stack.length > 0) {
      left[i] = stack[stack.length - 1];
    }
    stack.push(i);
  }
  const ans = [];
  for (let i = 0; i < n; i++) {
    ans.push(right[i] - left[i] - 1);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'It is the "no larger value on the right" marker as well as the loop bound.', 'nums.length, read once.', 'Repeating nums.length is possible but noisier.', 'Naming a size used in several places.'),
      N(3, 'Defaults every previous-greater index to -1.', 'With no larger value on the left, the range reaches the start, just after index -1.', 'One slot per element.', 'Using null would need a special case in the subtraction.', 'Sentinels for nearest-greater searches.'),
      N(4, 'Defaults every next-greater index to n.', 'With no larger value on the right, the range runs to the end, just before index n.', 'One slot per element.', 'Using null would need a special case.', 'Sentinels for nearest-greater searches.'),
      N(5, 'Starts an empty stack of indices.', 'It will hold indices whose values decrease from bottom to top: elements still waiting for a larger value on the right.', 'A plain array with push and pop.', 'Storing values instead of indices would lose where they sit.', 'Monotonic stacks.'),
      N(6, 'Visits each index i from left to right.', 'Each element arrives once and is pushed once.', 'i runs from 0 to n - 1.', 'Two separate passes (one per direction) also work.', 'Single-pass nearest-greater search.'),
      N(7, 'Keeps popping while the top value is smaller than nums[i].', 'nums[i] is the first larger value to the right of each of them.', 'Checks the stack is not empty, then compares the top\'s value.', 'Comparing with <= would matter only with duplicates, which this problem rules out.', 'Resolving waiting elements in a monotonic stack.'),
      N(8, 'Records i as the popped index\'s next greater element.', 'That element\'s range ends just before i.', 'stack.pop() removes the top index and uses it as the slot to fill.', 'Popping into a variable first takes one more line.', 'Filling next-greater answers on pop.'),
      N(10, 'Checks whether any larger value remains to the left.', 'After popping, the stack holds only larger values.', 'An empty stack means nothing on the left is larger.', 'Skipping the check would read undefined.', 'Reading a previous-greater element.'),
      N(11, 'Records the top index as i\'s previous greater element.', 'It is the nearest larger value on the left.', 'The top of the stack is the closest survivor.', 'Scanning left for it would be the O(n²) walk.', 'Previous-greater from a monotonic stack.'),
      N(13, 'Pushes i onto the stack.', 'i now waits for a larger value to its right.', 'Values in the stack still decrease from bottom to top.', 'Pushing the value would lose the index.', 'Maintaining a monotonic stack.'),
      N(15, 'Starts an empty answer list.', 'Lengths are computed after both neighbours are known.', 'An array filled with push.', 'Computing lengths during the pass is possible but more tangled.', 'Building a per-element result.'),
      N(16, 'Visits each index again.', 'Every element\'s neighbours are now known.', 'i runs from 0 to n - 1.', 'A map over the indices does the same.', 'Combining two arrays elementwise.'),
      N(17, 'Adds the range length right[i] - left[i] - 1.', 'The range is strictly between the two larger neighbours.', 'Both ends are exclusive, hence the - 1.', 'Storing the edges would answer a richer question.', 'Turning exclusive edges into a length.'),
      N(19, 'Returns the list of lengths.', 'Every index has its answer.', 'ans is in index order.', 'Returning edges would answer a different question.', 'The end of a stack-based scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every index is pushed once and popped at most once, so the while loop runs at most n times in total; left, right, the stack and the answer each take O(n).' },
    pic(v, input): Viz {
      const at = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      const stack = Array.isArray(v['stack']) ? (v['stack'] as number[]).map((k) => `${S(input.nums[k] ?? 0)} @${S(k)}`) : [];
      const ans = Array.isArray(v['ans']) ? (v['ans'] as number[]) : [];
      return { kind: 'stack', tokens: input.nums.map(S), at, stack, output: input.nums.map((_, k) => (ans[k] === undefined ? '' : S(ans[k]))) };
    },
  },
  teaching: {
    statement: 'You get a list of different positive numbers. For each position, find the length of the longest contiguous stretch of the list that contains that position and in which the number at that position is the largest. Return these lengths in order.',
    inputFormat: 'nums: different whole numbers.',
    outputFormat: 'A list of n lengths, one per position, in the same order.',
    intuition: 'An element stays the maximum until a larger value appears. So its range runs from just after the nearest larger value on the left to just before the nearest larger value on the right.',
    bruteForce: 'From each element walk left and right until a larger value: O(n²) in the worst case (a sorted list).',
    optimal: 'One pass with a stack of indices whose values decrease. When nums[i] arrives, every smaller value on top learns its right edge is i; whatever stays on top is i\'s left edge. Length = right - left - 1. O(n) time and memory.',
    edgeCases: ['A single number: its range is the whole list, length 1.', 'The largest number\'s range is the whole list, length n.', 'In an increasing list every element reaches back to the start but not forward.', 'Values are distinct, so there are no ties to break.'],
    mistakes: ['Forgetting the sentinels -1 and n, so the first or last element gets a wrong length.', 'Using right - left + 1 with exclusive edges.', 'Storing values on the stack and then not knowing their positions.'],
    hints: ['Where does the range of nums[i] have to stop on each side?', 'Can the "next larger element" of many elements be found in one pass?'],
    interview: 'Name it as previous-greater / next-greater and say the monotonic stack gives both in O(n). If duplicates were allowed, mention that one side must use < and the other <= to avoid double counting.',
  },
  examples: [
    { name: 'Peaks and valleys', raw: { nums: '1, 5, 4, 3, 6' }, why: '5 rules indices 0..3 (length 4) until 6 appears; 6 is the largest and rules all 5.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The smallest input: the only range is the number itself, and the stack never pops.' },
    { name: 'Increasing list', raw: { nums: '2, 4, 6, 8' }, why: 'Every element pops the one before it, so each reaches back to the start: 1, 2, 3, 4.' },
    { name: 'Decreasing list', raw: { nums: '9, 7, 3' }, why: 'Nothing is ever popped; each element reaches to the end: 3, 2, 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const pool = Array.from({ length: 99 }, (_, k) => k + 1);
    const out: number[] = [];
    for (let t = 0; t < n; t++) {
      const k = randInt(rand, 0, pool.length - 1);
      out.push(pool[k] ?? 1);
      pool.splice(k, 1);
    }
    return { nums: out.join(', ') };
  },
});
