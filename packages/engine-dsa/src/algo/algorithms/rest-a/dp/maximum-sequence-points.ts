import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const MAX_N = 10;
const MAX_V = 10;

const header = solveNote(
  'returns the largest score from repeatedly taking a value x (scoring x) and wiping out every x - 1 and x + 1',
  'arr (the numbers on the table)',
  'A plain function; the work happens on a small per-value table.',
  'Picking rewards where choosing one level rules out its neighbouring levels, such as booking shifts that clash with adjacent ones.',
);

export const maximumSequencePoints = problem<In, number>({
  id: 'maximum-sequence-points',
  title: 'Maximum Sequence Points',
  source: restCredit(1191, 'Maximum Sequence Points', [tufPage('maximum-sequence-points', 'Maximum Sequence Points')]),
  family: 'dp',
  catalogueIds: ['t1191'],
  fields: [{ name: 'arr', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each 1–${S(MAX_V)}. (The original allows 100,000 numbers up to 100,000; small values keep the value table readable and the plain recursion short.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const vals = [...new Set(arr)].sort((x, y) => x - y);
    let best = 0;
    for (let mask = 0; mask < 1 << vals.length; mask++) {
      const picked = vals.filter((_, k) => (mask >> k) & 1);
      const clash = picked.some((x) => picked.includes(x + 1));
      if (clash) continue;
      const score = arr.filter((x) => picked.includes(x)).reduce((s, x): number => s + x, 0);
      best = Math.max(best, score);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['pts'])) {
      const pts = v['pts'] as number[];
      const at = typeof v['v'] === 'number' ? v['v'] : typeof v['x'] === 'number' ? v['x'] : null;
      return arrayViz(pts, { marks: at === null ? {} : { v: at }, highlight: at === null ? [] : [at], range: at === null || at < 2 ? null : [Math.max(0, at - 2), at] });
    }
    return arrayViz(input.arr);
  },
  brute: {
    name: 'Plain recursion over values: take v or skip it',
    idea: 'Add up the points each value offers (v times how often it appears). Going down from the largest value, either skip v and solve for v - 1, or take all copies of v and jump to v - 2 (v - 1 is wiped out). The recursion recomputes the same smaller values again and again, so it grows exponentially with the largest value.',
    watch: ['top', 'pts', 'v', 'skip', 'take'],
    listing: `function solve({ arr }) {
  const top = Math.max(...arr);
  const pts = new Array(top + 1).fill(0);
  for (const v of arr) {
    pts[v] += v;
  }
  function best(v) {
    if (v <= 0) {
      return 0;
    }
    const skip = best(v - 1);
    const take = best(v - 2) + pts[v];
    return Math.max(skip, take);
  }
  return best(top);
}`,
    notes: [
      header,
      N(2, 'Finds the largest number on the table, top.', 'Values above top never appear, so the table and the recursion can stop there.', 'Math.max over the spread array.', 'Sorting first would also reveal the maximum, at more cost.', 'Sizing a table indexed by value.'),
      N(3, 'Makes a points table pts with one slot per value 0..top.', 'Taking a value means taking every copy of it, so only its total matters.', 'A new array filled with zeros.', 'A Map keyed by value also works, but an array makes v - 1 and v - 2 easy to reach.', 'Bucketing items by value before a DP over values.'),
      N(4, 'Visits every number v on the table.', 'Each copy adds its value to its bucket.', 'for...of reads the values in order; v is reused as the name for a value, as in best(v).', 'An index loop does the same with more syntax.', 'Filling a frequency-style table.'),
      N(5, 'Adds v to the points for value v.', 'Once v is chosen, all copies of v score, since nothing removes them.', 'pts[v] grows by v.', 'Storing counts and multiplying later gives the same totals.', 'Turning a multiset into per-value rewards.'),
      N(7, 'Defines best(v): the top score using only values 1..v.', 'Splitting by the largest value still allowed gives a clean choice: take it or not.', 'A nested function that reads pts from the enclosing scope.', 'Recursing over the original array positions would face far more choices.', 'Recursion over a value line where neighbours clash.'),
      N(8, 'Checks whether no values are left.', 'With no values allowed the score is zero; v can reach -1 after a take.', 'v <= 0 covers both 0 and -1.', 'Two separate base cases (0 and 1) also work.', 'The base case of a take-or-skip recursion.'),
      N(9, 'Returns zero points for an empty range of values.', 'Nothing can be taken, so nothing is scored.', 'The recursion bottoms out here.', 'Returning pts[0] would be the same, since it is always 0.', 'Ending a recursion branch.'),
      N(11, 'Scores the choice of skipping value v.', 'If v is not taken, v - 1 is still free to take.', 'A recursive call for the values 1..v - 1.', 'Memoising this call is what turns the brute force into the DP.', 'The "leave it" branch of a take-or-skip choice.'),
      N(12, 'Scores the choice of taking value v.', 'Taking v wipes out v - 1, so only 1..v - 2 remain, plus the points for v.', 'A recursive call for v - 2 plus pts[v].', 'Also wiping out v + 1 is unnecessary: values are decided from the top down.', 'The "take it" branch of a take-or-skip choice.'),
      N(13, 'Returns the better of skipping and taking.', 'best(v) is the larger of the two complete options.', 'Math.max picks the larger score.', 'Tracking which branch won would allow listing the chosen values.', 'Combining branches of an optimisation recursion.'),
      N(15, 'Returns the best score using every value up to top.', 'All values on the table are at most top.', 'One call starts the whole recursion.', 'Calling best(top + 1) would give the same score with extra work.', 'Starting a top-down recursion from the full range.'),
    ],
    complexity: { time: 'O(2^m)', space: 'O(m)', reason: 'Each call makes two more until v reaches 0, so the calls grow like the Fibonacci numbers in m = the largest value; the call stack is at most m deep.' },
  },
  optimal: {
    name: 'Bottom-up DP over values with two running totals',
    idea: 'Fill the same recurrence from small values upward: best(v) = max(best(v - 1), best(v - 2) + pts[v]). Only the last two results are ever needed, so two variables, prev and cur, replace the whole table of answers.',
    watch: ['top', 'pts', 'x', 'v', 'next', 'prev', 'cur'],
    listing: `function solve({ arr }) {
  const top = Math.max(...arr);
  const pts = new Array(top + 1).fill(0);
  for (const x of arr) {
    pts[x] += x;
  }
  let prev = 0;
  let cur = 0;
  for (let v = 1; v <= top; v++) {
    const next = Math.max(cur, prev + pts[v]);
    prev = cur;
    cur = next;
  }
  return cur;
}`,
    notes: [
      header,
      N(2, 'Finds the largest number on the table, top.', 'The DP only needs to run over the values 1..top.', 'Math.max over the spread array.', 'With huge values, sorting the distinct values and skipping gaps saves memory.', 'Sizing a table indexed by value.'),
      N(3, 'Makes a points table pts with one slot per value 0..top.', 'Every copy of a taken value scores, so each value is worth its total.', 'A new array filled with zeros.', 'A Map would also work but loses the easy v - 1 neighbour lookup.', 'Bucketing items by value before a DP over values.'),
      N(4, 'Visits every number x on the table.', 'Each copy must be added to its bucket once.', 'for...of reads the values in order.', 'An index loop does the same with more syntax.', 'Filling a frequency-style table.'),
      N(5, 'Adds x to the points for value x.', 'This is the reward for choosing value x at all.', 'pts[x] grows by x.', 'Counts times value, computed later, give the same totals.', 'Turning a multiset into per-value rewards.'),
      N(7, 'Sets prev, the best score using values up to v - 2, to zero.', 'Before any value is considered nothing has been scored.', 'prev plays the role of best(v - 2).', 'A full dp array works too but uses O(m) memory.', 'The older of two rolling DP cells.'),
      N(8, 'Sets cur, the best score using values up to v - 1, to zero.', 'At the start no value has been allowed yet.', 'cur plays the role of best(v - 1).', 'Starting v at 2 with cur = pts[1] is the same thing unrolled.', 'The newer of two rolling DP cells.'),
      N(9, 'Moves through the values from 1 to top.', 'Each value depends only on the two values just below it, so small first is the right order.', 'v grows by one each pass.', 'Going top-down is the memoised recursion instead.', 'Filling a 1-D DP left to right.'),
      N(10, 'Computes next, the best score using values up to v.', 'Either v is skipped (cur) or taken, which forbids v - 1 (prev + pts[v]).', 'Math.max of the two options.', 'Writing it as an if/else on which option wins is equivalent.', 'The house-robber style recurrence.'),
      N(11, 'Shifts cur into prev.', 'For the next value, today\'s "up to v - 1" becomes "up to v - 2".', 'A plain assignment before cur is overwritten.', 'Swapping in the other order would lose the old cur.', 'Rolling a two-cell DP window forward.'),
      N(12, 'Stores next as the new cur.', 'It is now the best score using values up to v.', 'A plain assignment.', 'Destructuring [prev, cur] = [cur, next] does both shifts at once.', 'Rolling a two-cell DP window forward.'),
      N(14, 'Returns the best score using every value up to top.', 'After the last pass cur covers all values on the table.', 'cur holds best(top).', 'Returning Math.max(prev, cur) is the same, since cur is never smaller.', 'Reading the final cell of a rolling DP.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'One pass over the n numbers fills the table, and one pass over the m possible values runs the recurrence; the table has m + 1 slots.' },
  },
  teaching: {
    statement: 'A list of positive numbers is on the table. In one move you pick any number x still there, add x to your score, and remove it together with every copy of x - 1 and x + 1. You keep moving until the table is empty. What is the largest score you can reach?',
    inputFormat: 'arr: a list of positive whole numbers.',
    outputFormat: 'One whole number: the largest possible score.',
    intuition: 'Once you take one copy of x, taking its other copies costs nothing more (their neighbours are already gone), so a value is either taken completely or not at all. That turns the game into choosing values on a number line where neighbours clash: the classic "no two adjacent" pick.',
    bruteForce: 'Recurse from the largest value: skip it, or take all its copies and skip its lower neighbour. Without memory the same subproblems repeat, giving exponential time in the largest value.',
    optimal: 'Bucket points by value, then sweep the values upward with two rolling totals: O(n + m) time, O(m) memory for the buckets.',
    edgeCases: ['One number → the score is that number.', 'All copies of one value, such as 3, 3, 3 → 9.', 'Values with gaps (2, 5) never clash, so both are taken.', 'A dense run such as 1, 2, 3 forces a choice between neighbours.'],
    mistakes: ['Treating each copy separately and forgetting that the others of the same value stay free.', 'Greedily taking the largest value first, which can lose to two smaller values with many copies.', 'Using 32-bit integers when the real limits make the score up to about 10^10.'],
    hints: ['If you take one 4, is there any reason not to take every 4?', 'Put the total points of each value on a number line. Which two neighbours can you not have together?'],
    interview: 'Recognise the reduction to "no two adjacent values" (house robber over the value line). Mention the large-value variant: sort the distinct values and only treat consecutive ones as neighbours.',
  },
  examples: [
    { name: 'Many copies beat a bigger value', raw: { arr: '2, 2, 2, 3, 4, 4' }, why: 'Taking all 2s and 4s scores 14; taking the single 3 instead would wipe out both groups.' },
    { name: 'Single number', raw: { arr: '7' }, why: 'The smallest input (N = 1): the only move scores 7.' },
    { name: 'Gap between values', raw: { arr: '1, 3, 5, 6' }, why: '1, 3 and either 5 or 6 never clash with each other; the 6 is better than the 5.' },
    { name: 'Dense run', raw: { arr: '1, 2, 3, 4, 5' }, why: 'Neighbours all clash, so the best picks alternate values: 1 + 3 + 5 = 9.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.75 ? randInt(rand, 1, 6) : MAX_V;
    return { arr: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
