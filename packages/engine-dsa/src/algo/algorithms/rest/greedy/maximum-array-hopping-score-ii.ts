import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the largest total for hopping from the first index to the last, where a hop from i to a later j earns (j - i) · nums[j]',
  'nums, the value at each index',
  'A plain function is enough: the array is only read and one number comes back.',
  'Long routes paid at the rate of each stop where a stretch ends, when the input is far too long for a quadratic search.',
);

export const maximumArrayHoppingScoreII = problem<In, number>({
  id: 'maximum-array-hopping-score-ii',
  title: 'Maximum Array Hopping Score II',
  source: restCredit(561, 'Maximum Array Hopping Score II', [
    tufPage('maximum-array-hopping-score-ii', 'Maximum Array Hopping Score II'),
    doocs(3221, 'Maximum Array Hopping Score II'),
    leetcode('maximum-array-hopping-score-ii', 3221, 'Maximum Array Hopping Score II'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0561'],
  fields: [{ name: 'nums', label: 'Values', hint: `Whole numbers from 1 to 100, separated by commas. 2 to ${S(MAX_N)} of them.` }],
  limits: `2–${S(MAX_N)} values, each from 1 to 100. (The original allows 100,000 values up to 10^5, so the total needs a 64-bit integer; ten keep every hop visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: MAX_N, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let total = 0;
    for (let p = 1; p < nums.length; p++) total += Math.max(...nums.slice(p));
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    for (const k of ['i', 'j', 'from', 'to']) {
      const x = v[k];
      if (typeof x === 'number' && x >= 0 && x < n) marks[k] = x;
    }
    const settled = Array.isArray(v['stack']) ? (v['stack'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Best score to reach every index (table)',
    idea: 'Fill a table best[j], the highest score that ends a route at index j, from left to right: the last hop into j came from some earlier i, so best[j] is the largest best[i] + (j - i) · nums[j]. Correct for any input, but every pair (i, j) is looked at, which is quadratic and too slow for 100,000 values.',
    watch: ['j', 'i', 'cand', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const best = new Array(n).fill(0);
  let cand = 0;
  for (let j = 1; j < n; j++) {
    for (let i = 0; i < j; i++) {
      cand = best[i] + (j - i) * nums[j];
      if (cand > best[j]) best[j] = cand;
    }
  }
  return best[n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores n, how many indices there are.', 'The route must end at index n - 1, and the loops run up to it.', 'Reads nums.length once.', 'Reading nums.length each time is equally fine.', 'Setting up a table over positions.'),
      N(3, 'Makes the table best, one score per index, all 0.', 'best[0] = 0 because the route starts there having earned nothing; every other entry is raised by the loops.', 'An array of n zeros.', 'Filling with -Infinity is safer if scores could be negative; here every hop earns a positive amount.', 'Bottom-up dynamic programming over positions.'),
      N(4, 'Declares cand, the score of one particular last hop.', 'Declaring it before the loops keeps it visible in every step.', 'Overwritten for every pair (i, j).', 'A const inside the inner loop would hide it between passes.', 'Holding a candidate before judging it.'),
      N(5, 'Picks the landing index j, left to right.', 'best[j] needs every best[i] with i < j to be final already.', 'j runs from 1 to n - 1.', 'Going right to left would need the table defined the other way round (score from j to the end).', 'Filling a table in dependency order.'),
      N(6, 'Picks the index i the last hop into j starts from.', 'Any earlier index could be the previous stop.', 'i runs from 0 to j - 1.', 'Only looking at i = j - 1 would miss long hops.', 'Trying every predecessor.'),
      N(7, 'Scores the route that reaches i as well as possible and then hops to j, cand.', 'The hop i → j earns (j - i) · nums[j] on top of the best way to reach i.', 'One addition and one multiplication.', 'Recomputing best[i] by recursion would repeat work.', 'The transition of a dynamic programme.'),
      N(8, 'Keeps cand in best[j] if it is higher.', 'best[j] must end up as the maximum over all predecessors.', 'A comparison and an assignment.', 'Math.max does the same in one expression.', 'Updating a table entry with a running maximum.'),
      N(11, 'Returns the best score that ends at the last index.', 'The route must finish on index n - 1.', 'Reads the last table entry.', 'Returning the maximum of the whole table would allow ending early.', 'Reading the answer off a finished table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The two loops look at every pair i < j, about n²/2 of them; the table holds n scores.' },
  },
  optimal: {
    name: 'Monotonic stack of landing spots, then hop along it',
    idea: 'Every unit of distance is paid at the value of the index the hop lands on, so from any spot the best move is to land on the largest value still ahead (its last copy if it repeats). Those landing spots are exactly the indices that are larger than everything after them. A stack that drops smaller-or-equal values whenever a new value arrives keeps just those spots, in order; then walk them from index 0, adding each hop\'s score.',
    watch: ['i', 'stack', 'to', 'from', 'score'],
    listing: `function solve({ nums }) {
  const stack = [];
  for (let i = 1; i < nums.length; i++) {
    while (stack.length > 0 && nums[stack[stack.length - 1]] <= nums[i]) {
      stack.pop();
    }
    stack.push(i);
  }
  let score = 0;
  let from = 0;
  for (const to of stack) {
    score += (to - from) * nums[to];
    from = to;
  }
  return score;
}`,
    notes: [
      header,
      N(2, 'Starts an empty stack of landing indices.', 'It will hold, left to right, the indices whose value beats everything after them.', 'An array used with push and pop at its end.', 'A suffix-maximum array gives the same answer as a sum, but does not show the hops.', 'Building a decreasing monotonic stack.'),
      N(3, 'Reads every index i after the start.', 'Index 0 is where the route begins, so it is never a landing spot.', 'i runs from 1 to n - 1.', 'Starting at 0 would need a special case to skip a hop onto itself.', 'One left-to-right pass of a monotonic stack.'),
      N(4, 'Keeps popping while the stack\'s top value is not larger than nums[i].', 'A spot whose value is matched or beaten by a later one is never worth landing on: going on to the later spot pays at least as much per step.', 'Compares the value at the top index with nums[i].', 'Using < would keep equal values and hop to both copies, which earns the same but adds a useless stop.', 'Maintaining a strictly decreasing stack.'),
      N(5, 'Removes the top index from the stack.', 'It is beaten by nums[i], which comes later.', 'pop drops the last element.', 'Marking it as dead instead of removing it would leave it to be skipped later.', 'Discarding dominated candidates.'),
      N(7, 'Pushes i onto the stack.', 'Nothing after i has been seen yet, so for now i beats everything after it.', 'push adds i to the end.', 'Pushing the value instead of the index would lose the distance needed for scoring.', 'Adding a new candidate to a monotonic stack.'),
      N(9, 'Starts the score at 0.', 'Nothing has been earned before the first hop.', 'Grows by one hop\'s score at a time.', 'A reduce over the stack does the same in one expression.', 'Accumulating a total.'),
      N(10, 'Starts the route at index 0, from.', 'Every route begins at the first index.', 'from is where the current hop starts.', 'Pushing 0 onto the stack first would need it skipped when scoring.', 'Walking a chosen path.'),
      N(11, 'Takes each landing spot to in order.', 'The stack lists the greedy landing spots from left to right, ending at the last index.', 'for...of walks the stack from bottom to top.', 'Popping from the stack would visit the spots right to left.', 'Following the greedy route.'),
      N(12, 'Adds the score of the hop from → to.', 'The hop earns its length times the value it lands on.', '(to - from) · nums[to].', 'Adding nums[to] once per index passed gives the same total, one index at a time.', 'Scoring one move.'),
      N(13, 'Moves the route\'s position to to.', 'The next hop starts where this one landed.', 'from takes the value of to.', 'Keeping the previous index in a separate variable is the same.', 'Advancing along a path.'),
      N(15, 'Returns the total score.', 'The last hop landed on the last index, which is always the top of the stack.', 'score holds the sum of all hops.', 'In Java or C++ this must be a 64-bit value: it can reach about 10^10.', 'Reading off an accumulated total.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed once and popped at most once, and the walk visits each stack entry once. The stack can hold up to n indices (when values fall all the way).' },
  },
  teaching: {
    statement: 'You start on the first index of a list of positive numbers and must end on the last index. In one move you hop from index i to any later index j and earn (j - i) × nums[j]. Make as many moves as you like; return the largest total you can earn. The list can be very long.',
    inputFormat: 'nums: a list of at least two positive whole numbers.',
    outputFormat: 'One whole number: the largest total score from the first index to the last (it can exceed 32 bits in the original limits).',
    intuition: 'A hop of length d landing on value v earns d · v, the same as paying v for each of the d steps. So every single step should be paid at the highest value still ahead. From where you stand, hop straight to the largest value ahead (its last copy); from there, repeat. Those stops are the indices bigger than everything to their right.',
    bruteForce: 'A table best[j] = max over i < j of best[i] + (j - i) · nums[j], filled left to right: O(n²) time, too slow for 100,000 values.',
    optimal: 'Build a decreasing monotonic stack of indices (pop while the top value is <= the new one), which leaves the greedy landing spots; then sum (to - from) · nums[to] along them. O(n) time.',
    edgeCases: ['Two values: the only move is one hop of length 1, earning the last value.', 'Values rising left to right: hop one step at a time.', 'The last value is the largest: one long hop from index 0 earns (n - 1) × that value.', 'n up to 100,000 with values up to 10^5: the total reaches about 10^10, so use a 64-bit integer, and quadratic work is too slow.'],
    mistakes: ['Storing the total in a 32-bit int.', 'Always hopping one index at a time, which pays low values that a longer hop would skip.', 'Including index 0 as a landing spot.'],
    hints: ['A hop of length 3 onto value 7 earns the same as three single steps each paid 7. Which value would you like each step to be paid at?', 'Which indices could ever be a landing spot of a best route?'],
    interview: 'Show the O(n²) table first, then the exchange idea that each unit step is paid by its landing value, so the best is the maximum ahead. Present either the suffix-maximum sum or the monotonic stack; mention the 64-bit total.',
  },
  examples: [
    { name: 'Peak in the middle', raw: { nums: '4, 2, 9, 3, 6, 1' }, why: 'The greedy route lands on 9, then on 6, then on the last 1; the stack drops 2 and 3 along the way.' },
    { name: 'Rising values', raw: { nums: '1, 3, 5, 8' }, why: 'Every new value beats the one before, so the stack keeps only the last index: one long hop.' },
    { name: 'Two values', raw: { nums: '7, 2' }, why: 'The smallest input: one hop of length 1.' },
    { name: 'Equal values', raw: { nums: '3, 5, 2, 5, 4' }, why: 'The first 5 is popped by the second, equal 5, so the route lands only on the later copy.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.4 ? 5 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
