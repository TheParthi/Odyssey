import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'reports whether some i < j < k has nums[i] < nums[k] < nums[j]',
  'nums',
  'A plain function is enough; the fast version only needs one array used as a stack.',
  'Spotting a "low, high, middle" shape in a sequence, such as a price that rose and then fell back part of the way.',
);

export const detect132Pattern = problem<In, boolean>({
  id: 'detect-132-pattern',
  title: 'Detect 132 Pattern',
  source: restCredit(1362, 'Detect 132 Pattern', [
    page('TakeUForward practice page: "Detect 132 Pattern"', 'https://takeuforward.org/practice/dsa/detect-132-pattern'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1362'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -1000000000 to 1000000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -10^9 to 10^9. (The original allows up to 200,000 numbers; ten keeps every triple of the slow version visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -1000000000, hi: 1000000000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.some((mid, k) => k >= 2 && nums.slice(0, k).some((high, j) => high > mid && j >= 1 && Math.min(...nums.slice(0, j)) < mid));
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input): Viz {
    if (Array.isArray(v['stack'])) {
      const at = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.nums.length ? v['i'] : null;
      const third = v['third'];
      const output = input.nums.map((_, k): string => (k === at && typeof third === 'number' ? `third ${S(third)}` : ''));
      return { kind: 'stack', tokens: input.nums.map((x) => S(x)), at, stack: (v['stack'] as unknown[]).map((x) => S(x)), output };
    }
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triple',
    idea: 'Pick every i < j < k and test nums[i] < nums[k] < nums[j] directly. It is the definition turned into three loops, so it is easy to trust but takes about n³/6 tests.',
    watch: ['n', 'i', 'j', 'k'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (nums[i] < nums[k] && nums[k] < nums[j]) {
          return true;
        }
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of values.', 'All three loops run up to n.', 'nums.length read once.', 'Reading nums.length in each loop works the same.', 'Bounding nested loops.'),
      N(3, 'Picks i, the position of the smallest of the three ("1").', 'Any position can hold the low value.', 'i runs over every index.', 'Stopping at n - 2 saves two passes that find nothing.', 'Outer loop of an all-triples search.'),
      N(4, 'Picks j after i, the position of the largest ("3").', 'The high value must come after the low one.', 'j starts at i + 1.', 'Starting at 0 would test orders the pattern does not allow.', 'Middle loop of an all-triples search.'),
      N(5, 'Picks k after j, the position of the middle value ("2").', 'The middle value must come last.', 'k starts at j + 1.', 'Fixing k first and looking left is an equally valid order.', 'Inner loop of an all-triples search.'),
      N(6, 'Tests nums[i] < nums[k] < nums[j].', 'This is exactly the 132 shape: low, then high, then something strictly between.', 'Two strict comparisons joined with &&.', 'Using <= would accept equal values, which the pattern forbids.', 'Checking a definition directly.'),
      N(7, 'Reports that a 132 pattern exists.', 'One triple is enough; there is no need to keep looking.', 'Returns true at once.', 'Counting all triples would answer a harder question.', 'Early exit from a search.'),
      N(12, 'Reports that no triple has the shape.', 'Every triple has been tested.', 'Returns false after all loops end.', 'Nothing cheaper can prove absence for the brute force.', 'Exhaustive search with no hit.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops test n(n - 1)(n - 2)/6 triples; only loop counters are stored.' },
  },
  better: {
    name: 'Fix the "3", keep the smallest value before it',
    idea: 'For a chosen j, the best "1" is the smallest value before j, because a smaller low value lets more middle values fit. Keep that minimum as j moves right, and scan every k after j for a value strictly between the minimum and nums[j].',
    watch: ['n', 'low', 'j', 'k'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let low = nums[0];
  for (let j = 1; j < n; j++) {
    for (let k = j + 1; k < n; k++) {
      if (low < nums[k] && nums[k] < nums[j]) {
        return true;
      }
    }
    low = Math.min(low, nums[j]);
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of values.', 'Both loops run up to n.', 'nums.length read once.', 'Reading nums.length each time works the same.', 'Bounding nested loops.'),
      N(3, 'Starts low at nums[0], the smallest value before j = 1.', 'Only values before j can be the "1", and only the smallest one matters.', 'A plain copy of the first value.', 'Starting at Infinity would print badly and needs j to start at 0.', 'Running prefix minimum.'),
      N(4, 'Picks j, the position of the "3".', 'Index 0 has nothing before it, so j starts at 1.', 'j runs from 1 to n - 1.', 'Picking k as the outer loop needs a different helper value.', 'Fixing the middle element of a triple.'),
      N(5, 'Scans k after j for the "2".', 'The middle value must come after the high value.', 'k runs from j + 1 to n - 1.', 'A sorted structure of values after j could find a fit faster.', 'Searching the suffix.'),
      N(6, 'Tests low < nums[k] < nums[j].', 'If even the smallest earlier value is not below nums[k], no earlier value is.', 'Two strict comparisons with the prefix minimum.', 'Testing every i again would bring back the third loop.', 'Replacing a loop with a running best value.'),
      N(7, 'Reports that a 132 pattern exists.', 'low, nums[j] and nums[k] form one, in that order.', 'Returns true at once.', 'Recording the indices would need low\'s position too.', 'Early exit from a search.'),
      N(10, 'Folds nums[j] into the running minimum.', 'For the next j, the values before it now include nums[j].', 'Math.min keeps the smaller one.', 'Updating before the k loop would let j be its own "1".', 'Maintaining a prefix minimum.'),
      N(12, 'Reports that no triple has the shape.', 'Every j was tried with the best possible "1".', 'Returns false after the loops.', 'Nothing is missed: a smaller "1" never hurts.', 'Exhaustive search with a pruned dimension.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit each pair j < k once; the third loop is replaced by the running minimum.' },
  },
  optimal: {
    name: 'Monotonic stack from the right',
    idea: 'Walk from right to left. The stack holds candidate "3" values, decreasing from bottom to top. When nums[i] is larger than values on top, those values become candidate "2"s with a bigger "3" (nums[i]) to their left; keep the largest such popped value as third. If a later (further left) value is below third, it is the "1".',
    watch: ['stack', 'third', 'i'],
    listing: `function solve({ nums }) {
  const stack = [];
  let third = null;
  for (let i = nums.length - 1; i >= 0; i--) {
    if (third !== null && nums[i] < third) {
      return true;
    }
    while (stack.length > 0 && stack[stack.length - 1] < nums[i]) {
      third = stack.pop();
    }
    stack.push(nums[i]);
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Makes an empty stack of candidate "3" values seen to the right.', 'Its values decrease from bottom to top, so the ones smaller than a new value are all on top.', 'A plain array with push and pop.', 'A sorted set of the right side also works, at O(n log n).', 'Monotonic stack.'),
      N(3, 'Starts third, the best "2" found so far, as null (none yet).', 'third is always a value that has a larger value to its left among the scanned ones.', 'null means no pair "3, 2" is known yet.', '-Infinity works as well but prints as null in JSON anyway.', 'Optional best value.'),
      N(4, 'Walks i from the last index down to 0.', 'Scanning right to left means every "3, 2" pair is known before its "1" is reached.', 'i decreases by one each pass.', 'Scanning left to right needs a different and trickier stack invariant.', 'Reverse scan with a stack.'),
      N(5, 'Checks whether nums[i] can be the "1".', 'third has a larger "3" between it and i, so nums[i] < third completes the pattern.', 'third must exist, then one strict comparison.', 'Testing <= third would accept equal values.', 'Completing a pattern with a stored candidate.'),
      N(6, 'Reports that a 132 pattern exists.', 'nums[i], the "3" that popped third, and third form one.', 'Returns true at once.', 'Continuing would only find more patterns.', 'Early exit once the answer is known.'),
      N(8, 'While the top of the stack is smaller than nums[i], pops it.', 'Each popped value has nums[i], a bigger value, on its left: a valid "3, 2" pair.', 'Compares the top with nums[i]; stops on an empty stack or a top that is not smaller.', 'Popping on <= would make equal values into a "2" with an equal "3", which is not allowed.', 'Monotonic stack maintenance.'),
      N(9, 'Keeps the popped value as third.', 'Values pop in increasing order, so the last one popped is the largest "2" for this "3", and a larger third accepts more "1"s.', 'third takes the value from stack.pop().', 'Math.max(third, popped) is not needed: later pops are always larger than earlier third values.', 'Remembering the best candidate.'),
      N(11, 'Pushes nums[i] as a candidate "3".', 'It may be the high value for something further left.', 'Pushed on top; the stack stays decreasing.', 'Skipping the push would lose possible "3"s.', 'Monotonic stack push.'),
      N(13, 'Reports that no 132 pattern exists.', 'Every value was tested as a "1" against the best "2" to its right.', 'Returns false after the scan.', 'Nothing else needs checking.', 'Finishing a one-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each value is pushed once and popped at most once; the stack can hold all n values when they only decrease to the right.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, decide whether three of them, taken in their original left-to-right order, go "low, high, middle": positions i < j < k with nums[i] < nums[k] < nums[j]. Answer true or false.',
    inputFormat: 'nums: a list of whole numbers (they may be negative).',
    outputFormat: 'true if such a triple exists, false otherwise.',
    intuition: 'For the "1", the smallest value so far is always the best choice. For the "3, 2" pair, scanning from the right with a stack of decreasing values tells you, at each step, the largest value that has something bigger to its left. Then you only need one comparison per position.',
    bruteForce: 'Three loops over i < j < k: O(n³).',
    optimal: 'A right-to-left scan with a decreasing stack and a single "third" value: O(n) time.',
    edgeCases: ['Fewer than three numbers: always false.', 'Strictly increasing or strictly decreasing lists have no pattern.', 'Equal values never count: 5, 6, 5 is not a pattern.', 'Negative values work the same way.'],
    mistakes: ['Using <= instead of < anywhere in the comparison.', 'Popping equal values off the stack, turning equal numbers into a pattern.', 'Scanning left to right with the right-to-left stack rules.', 'Including nums[j] in the prefix minimum before testing it as the "3".'],
    hints: ['If you fix the "3", which "1" is the best one to pair with it?', 'Scanning from the right, which value would you like to remember as the "2"?', 'Why can a stack of decreasing values give you that "2" cheaply?'],
    interview: 'Confirm that the comparisons are strict and the order is by position. Present the O(n²) prefix-minimum idea first, then the right-to-left monotonic stack and why each value is pushed and popped at most once.',
  },
  examples: [
    { name: 'Low, high, then middle', raw: { nums: '4, 9, 1, 6' }, why: '4, 9 and 6 form the pattern: 4 < 6 < 9.' },
    { name: 'Only rising', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Nothing ever falls back, so there is no "2" after a "3".' },
    { name: 'Single value', raw: { nums: '7' }, why: 'The smallest input: three positions are needed, so the answer is false.' },
    { name: 'Equal values do not count', raw: { nums: '5, 5, 6, 5' }, why: '5, 6, 5 has the right shape except that 5 < 5 is false.' },
    { name: 'Negatives, pattern found late', raw: { nums: '8, 10, 7, -4, 3, -2, 1' }, why: 'The early values give no pattern; -4, 3 and then 1 do (-4 < 1 < 3).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const big = rand() < 0.15;
    const nums = Array.from({ length: n }, (): number => (big ? randInt(rand, -1000000000, 1000000000) : randInt(rand, -5, 9)));
    return { nums: nums.join(', ') };
  },
});
