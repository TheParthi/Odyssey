import type { Parsed } from '../../../types.js';
import type { Vars } from '../../rest/kit.js';
import { N, S, arrayViz, doocs, intList, leetcode, nums, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 8;
const MAX_VAL = 9;

const header = solveNote(
  'returns the most points you can collect when taking a value wipes out every copy of the values one below and one above it',
  'nums',
  'A plain function; the brute force uses an inner helper, and nothing outlives one call.',
  'Choice problems where picking one item forbids its neighbours by value rather than by position.',
);

function picture(v: Vars, input: In) {
  const points = nums(v['points']);
  const marks: Record<string, number> = {};
  if (points.length > 0) {
    const at = typeof v['v'] === 'number' ? v['v'] : typeof v['x'] === 'number' ? v['x'] : -1;
    if (at >= 0 && at < points.length) marks['v'] = at;
    return arrayViz(points, { marks, highlight: Object.values(marks) });
  }
  const vals = nums(v['vals']);
  if (vals.length > 0) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    if (i >= 0 && i < vals.length) marks['i'] = i;
    return arrayViz(vals, { marks, highlight: Object.values(marks) });
  }
  return arrayViz(input.nums);
}

export const deleteAndEarn = problem<In, number>({
  id: 'delete-and-earn',
  title: 'Delete and Earn',
  source: xCredit('x037', 'Delete and Earn', [
    page('TakeUForward article: "Delete and Earn"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/delete-and-earn'),
    doocs(740, 'Delete and Earn'),
    leetcode('delete-and-earn', 740, 'Delete and Earn'),
  ]),
  family: 'dp',
  catalogueIds: ['x037'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to ${S(MAX_VAL)}, separated by commas, e.g. 2, 2, 3, 3, 3, 4.` }],
  limits: `1–${S(MAX_LEN)} numbers, each from 1 to ${S(MAX_VAL)}. (The original allows up to 2 · 10^4 numbers with values up to 10^4; eight small values keep the take/skip recursion short enough to watch.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: MAX_VAL });
    return p.ok ? { ok: true, input: { nums: p.input } } : p;
  },
  oracle({ nums: xs }) {
    const distinct: number[] = [...new Set(xs)];
    let best = 0;
    for (let mask = 0; mask < 1 << distinct.length; mask++) {
      const chosen: number[] = distinct.filter((_, k): boolean => ((mask >> k) & 1) === 1);
      const clash = chosen.some((a) => chosen.includes(a + 1));
      if (clash) continue;
      let total = 0;
      for (const x of xs) if (chosen.includes(x)) total += x;
      best = Math.max(best, total);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Take or skip each distinct value',
    idea: 'Sort the distinct values. For each one, either skip it, or take every copy of it, which is allowed only when the value just below it was not taken. Try both choices recursively and keep the larger total; up to 2^d branches for d distinct values.',
    watch: ['vals', 'i', 'lastTaken', 'v', 'skip', 'gain', 'take'],
    listing: `function solve({ nums }) {
  const vals = [...new Set(nums)].sort((a, b) => a - b);
  function best(i, lastTaken) {
    if (i === vals.length) return 0;
    const v = vals[i];
    const skip = best(i + 1, lastTaken);
    if (lastTaken === v - 1) return skip;
    const gain = nums.filter((x) => x === v).length * v;
    const take = gain + best(i + 1, v);
    return Math.max(skip, take);
  }
  return best(0, -1);
}`,
    notes: [
      header,
      N(2, 'Builds vals, the distinct values in increasing order.', 'Taking a value takes all its copies, so each value is one decision.', 'A Set drops repeats and sort puts neighbours by value side by side.', 'Deciding per array position would try copies of one value separately.', 'Reducing duplicates before a choice search.'),
      N(3, 'Declares best, the most points from vals[i] onward when lastTaken was the last value taken.', 'Only the previous taken value can forbid the current one.', 'lastTaken is -1 when nothing has been taken, which never equals v - 1.', 'Passing the whole chosen set would work but carries more state.', 'Recursion with the smallest state that decides legality.'),
      N(4, 'Stops when every distinct value has been decided.', 'No values remain, so no more points can be added.', 'i equal to vals.length means the list is used up.', 'Checking i > vals.length would recurse one level too far.', 'The base case of a take/skip recursion.'),
      N(5, 'Reads v, the value being decided now.', 'Both branches need it.', 'vals is sorted, so v is the smallest undecided value.', 'Reading vals[i] repeatedly is the same, just noisier.', 'Naming the current item in a recursion.'),
      N(6, 'Scores the skip branch: v is not taken.', 'Skipping is always allowed and leaves lastTaken unchanged.', 'The recursion moves to i + 1 with the same lastTaken.', 'Computing skip first means the early return below can reuse it.', 'The exclude branch of a subset search.'),
      N(7, 'Returns the skip score when v is forbidden.', 'If v - 1 was taken, every copy of v was deleted.', 'Values are sorted, so only the previous value can be v - 1.', 'Checking v + 1 too is unnecessary: larger values are decided later.', 'Pruning an illegal choice.'),
      N(8, 'Computes gain, the points from taking every copy of v.', 'Taking v once and then the other copies gives count · v points.', 'filter keeps the copies and length counts them.', 'A count map built once would avoid rescanning nums at every call.', 'Scoring a grouped choice.'),
      N(9, 'Scores the take branch: gain plus the best of the rest with v as lastTaken.', 'Taking v forbids v + 1, which the next call checks.', 'The recursion moves to i + 1 with lastTaken = v.', 'Skipping i + 1 outright would be wrong when vals[i + 1] is not v + 1.', 'The include branch of a subset search.'),
      N(10, 'Returns the larger of the two branches.', 'The best total takes whichever choice earns more.', 'Math.max compares skip and take.', 'Returning the choice too would let the picks be printed.', 'Combining branches by maximum.'),
      N(12, 'Starts at the first distinct value with nothing taken.', 'Every value is still undecided.', 'lastTaken = -1 is below every allowed value minus one.', 'Using null would need a separate check on line 7.', 'Starting a recursion with a sentinel.'),
    ],
    complexity: { time: 'O(2^d · n)', space: 'O(d)', reason: 'Each of the d distinct values branches two ways in the worst case, and a take scans all n numbers; the recursion is d deep.' },
  },
  optimal: {
    name: 'Points per value, then house robber',
    idea: 'Add up the points each value is worth (value times its count) in a table indexed by value. Now neighbouring values cannot both be taken, exactly like neighbouring houses that cannot both be robbed: walk the table keeping the best total up to the previous value and up to the current one.',
    watch: ['top', 'points', 'x', 'prev', 'cur', 'v', 'next'],
    listing: `function solve({ nums }) {
  const top = Math.max(...nums);
  const points = new Array(top + 1).fill(0);
  for (const x of nums) {
    points[x] += x;
  }
  let prev = 0;
  let cur = 0;
  for (let v = 1; v <= top; v++) {
    const next = Math.max(cur, prev + points[v]);
    prev = cur;
    cur = next;
  }
  return cur;
}`,
    notes: [
      header,
      N(2, 'Finds top, the largest value.', 'The points table needs one slot per value up to it.', 'Math.max over the spread array.', 'Sizing the table at the limit 10^4 also works, with more empty slots.', 'Sizing a table indexed by value.'),
      N(3, 'Makes points, one zero slot per value from 0 to top.', 'points[v] will hold everything earned by taking v.', 'fill(0) so values that never appear are worth nothing.', 'A Map would skip the empty slots but lose the neighbour-by-index walk.', 'Counting into buckets by value.'),
      N(4, 'Takes each number x of the input.', 'Every copy adds its value to its bucket.', 'for...of visits each number once.', 'Sorting first is not needed: buckets already order by value.', 'One pass to fill buckets.'),
      N(5, 'Adds x to the bucket of value x.', 'Taking value x earns x for every copy of it.', 'points[x] grows by x each time x appears.', 'Counting copies and multiplying later gives the same totals.', 'Aggregating a group\'s worth.'),
      N(7, 'Starts prev, the best total using values up to v - 2, at 0.', 'Before any value nothing has been earned.', 'It plays the role of dp[v - 2].', 'A full dp array keeps every total; two variables are enough.', 'Rolling variables for a two-back recurrence.'),
      N(8, 'Starts cur, the best total using values up to v - 1, at 0.', 'Value 0 never appears, so its best is 0.', 'It plays the role of dp[v - 1].', 'Starting the loop at 0 instead would only add a step.', 'Rolling variables for a two-back recurrence.'),
      N(9, 'Walks the values v from 1 up to top.', 'Each value is decided after the one below it.', 'v increases by one, so neighbours are visited next to each other.', 'Walking only the distinct values works too but must check for gaps.', 'A left-to-right linear DP.'),
      N(10, 'Computes next, the best total using values up to v.', 'Either skip v (keep cur) or take v (prev plus points[v], since v - 1 must be skipped).', 'Math.max picks the better choice.', 'Taking v on top of cur would allow v - 1 and v together, which is illegal.', 'The house-robber recurrence.'),
      N(11, 'Shifts prev forward to the old cur.', 'The next value needs the total two back, which is now cur.', 'Assigning before cur changes keeps the old value.', 'Swapping the two assignments would lose the old cur.', 'Advancing a rolling window.'),
      N(12, 'Stores next as cur, the new best up to v.', 'The next pass reads it as the one-back total.', 'Plain assignment.', 'A destructuring swap [prev, cur] = [cur, next] does both lines at once.', 'Advancing a rolling window.'),
      N(14, 'Returns cur, the best total using every value up to top.', 'All values have been decided.', 'cur is dp[top] after the last pass.', 'Returning prev would miss the last value\'s choice.', 'Reading the final DP state.'),
    ],
    complexity: { time: 'O(n + M)', space: 'O(M)', reason: 'One pass over the n numbers fills the buckets, then one pass over the M + 1 values; the bucket table has M + 1 slots, where M is the largest value.' },
  },
  teaching: {
    statement: 'You have a list of positive whole numbers. In one move you pick any number x still in the list, earn x points, and remove that x together with every copy of x - 1 and x + 1 still in the list. You may stop at any time. Return the largest total you can earn.',
    inputFormat: 'nums: a list of positive whole numbers (separated by commas in this playground).',
    outputFormat: 'One whole number: the most points that can be earned.',
    intuition: 'Once you pick some x, the other copies of x are still safe to pick, so you either take a value completely or not at all. Taking a value forbids its two neighbouring values, so group the points by value and you have the house-robber problem on the value line.',
    bruteForce: 'Recursively decide each distinct value in increasing order: skip it, or take all its copies if the value just below was not taken. Exponential in the number of distinct values.',
    optimal: 'Sum the points per value into an array indexed by value, then run the house-robber recurrence best(v) = max(best(v - 1), best(v - 2) + points[v]) with two rolling variables: O(n + M) time.',
    edgeCases: ['A single number: take it, and its value is the answer.', 'All numbers equal: take every copy, nothing is lost.', 'Values with gaps (like 1 and 3) do not interfere, so both can be taken.', 'A run of consecutive values forces alternate choices, like houses in a row.'],
    mistakes: ['Thinking each copy of x deletes the other copies of x; only x - 1 and x + 1 are deleted, so all copies of x can be earned.', 'Running house robber over array positions instead of values, which ignores which values are actually neighbours.', 'Sizing the points table by the array length instead of the largest value.'],
    hints: ['If you take one copy of x, is there any reason not to take all of them?', 'Which values does taking x rule out, and does that look like neighbours in a line?', 'What would you store for each value from 1 to the largest one?'],
    interview: 'Say the reduction out loud: group by value, then it is house robber on the value axis. Mention that the table is sized by the largest value, and that for huge values with few distinct ones you would sort the distinct values and treat a gap of more than one as no conflict.',
  },
  examples: [
    { name: 'One number', raw: { nums: '7' }, why: 'The smallest input: the only move earns 7.' },
    { name: 'Neighbours compete', raw: { nums: '3, 4, 2' }, why: 'Taking 4 deletes 3; taking 3 deletes 2 and 4. Taking 2 and 4 earns 6, the best.' },
    { name: 'Copies add up', raw: { nums: '2, 2, 3, 3, 3, 4' }, why: 'All three 3s earn 9 but delete the 2s and the 4; 2 + 2 + 4 = 8 is less, so the answer is 9.' },
    { name: 'Gaps do not interfere', raw: { nums: '1, 3, 5, 5' }, why: 'No two values are neighbours, so everything is taken: 1 + 3 + 5 + 5 = 14.' },
    { name: 'All equal', raw: { nums: '4, 4, 4' }, why: 'Every copy can be taken, earning 12.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_LEN);
    const hi = rand() < 0.5 ? 5 : MAX_VAL;
    return { nums: Array.from({ length: len }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
