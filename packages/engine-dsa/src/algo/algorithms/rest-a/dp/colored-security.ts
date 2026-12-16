import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly colors: number[];
}

const header = solveNote(
  'returns the most cash that can be taken from a row of houses when two neighbours of the same colour may not both be robbed',
  'nums and colors',
  'A plain function is enough; the state fits in a couple of numbers.',
  'Picking items from a line where only some neighbouring pairs conflict, such as scheduling with compatible neighbours.',
);

export const coloredSecurity = problem<In, number>({
  id: 'colored-security',
  title: 'Colored Security',
  source: restCredit(1354, 'Colored Security', [
    page('TakeUForward practice page: "Colored Security"', 'https://takeuforward.org/practice/dsa/colored-security'),
  ]),
  family: 'dp',
  catalogueIds: ['t1354'],
  fields: [
    { name: 'nums', label: 'Cash per house', hint: '1 to 7 whole numbers from 1 to 100000, separated by commas.' },
    { name: 'colors', label: 'Alarm colour per house', hint: 'Same count as the cash list; whole numbers from 1 to 100000.' },
  ],
  limits: '1–7 houses; cash and colours from 1 to 100000. (The original allows 100000 houses; seven keep the full search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 7, lo: 1, hi: 100000 });
    if (!a.ok) return a;
    const c = intList(raw['colors'], 'colors', { min: 1, max: 7, lo: 1, hi: 100000 });
    if (!c.ok) return c;
    if (c.input.length !== a.input.length) return err('colors', `There are ${S(a.input.length)} houses but ${S(c.input.length)} colours; give one colour per house.`);
    return { ok: true, input: { nums: a.input, colors: c.input } };
  },
  oracle({ nums, colors }) {
    const n = nums.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let ok = true;
      let total = 0;
      for (let h = 0; h < n; h++) {
        if ((mask >> h) & 1) {
          total += nums[h] ?? 0;
          if (h > 0 && (mask >> (h - 1)) & 1 && colors[h] === colors[h - 1]) ok = false;
        }
      }
      if (ok && total > best) best = total;
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Rob or skip each house',
    idea: 'go(i, tookPrev) decides house i: skip it, or rob it unless the previous house was robbed and has the same colour. Both choices recurse to the next house and the better total is kept, which explores every allowed plan.',
    watch: ['i', 'tookPrev', 'best', 'take'],
    listing: `function solve({ nums, colors }) {
  function go(i, tookPrev) {
    if (i === nums.length) {
      return 0;
    }
    let best = go(i + 1, false);
    if (!tookPrev || colors[i] !== colors[i - 1]) {
      const take = nums[i] + go(i + 1, true);
      best = Math.max(best, take);
    }
    return best;
  }
  return go(0, false);
}`,
    notes: [
      header,
      N(2, 'Defines go(i, tookPrev): the most cash from houses i onward.', 'Whether house i may be robbed depends only on whether house i - 1 was robbed.', 'tookPrev carries that one fact forward.', 'Passing the whole set of robbed houses would carry far more than needed.', 'Recursive choice with a small state.'),
      N(3, 'Checks whether every house has been decided.', 'Past the last house there is nothing more to take.', 'i === nums.length is the base case.', 'Checking i > nums.length - 1 is the same test written differently.', 'The base case of a left-to-right recursion.'),
      N(4, 'Returns 0 when no houses remain.', 'An empty tail adds no cash.', 'A plain return of zero.', 'Returning null would make every caller check for it.', 'Ending a recursion branch.'),
      N(6, 'Takes the total from skipping house i.', 'Skipping is always allowed and frees the next house.', 'The next call is told the previous house was not robbed.', 'Trying "rob" first works equally well.', 'The "skip" branch of a take-or-skip recursion.'),
      N(7, 'Checks whether robbing house i is allowed.', 'It is forbidden only when the previous house was robbed and shares its colour.', 'colors[i - 1] is only read when tookPrev is true, so i ≥ 1 there.', 'Ignoring colours gives classic house robber, which is too strict here.', 'Guarding a choice by a neighbour rule.'),
      N(8, 'Takes the total from robbing house i.', 'This house\'s cash plus the best tail after it, told that i was robbed.', 'nums[i] plus the recursive result.', 'Memoising go by (i, tookPrev) turns this into O(n).', 'The "take" branch of a take-or-skip recursion.'),
      N(9, 'Keeps the better of skipping and robbing.', 'The best plan from house i is whichever choice yields more cash.', 'Math.max of the two totals.', 'An if (take > best) best = take does the same.', 'Choosing the better branch.'),
      N(11, 'Returns the best total from house i onward.', 'The caller adds its own choice on top of this.', 'best holds the larger branch total.', 'Returning the chosen houses would need extra bookkeeping.', 'Returning a subproblem\'s answer.'),
      N(13, 'Starts at the first house with no robbed neighbour before it.', 'House 0 has no left neighbour, so it is always allowed.', 'go(0, false) solves the whole row.', 'Special-casing house 0 outside the recursion adds code for nothing.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each house can branch into skip and rob, so the calls double per house; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'Rolling best totals',
    idea: 'Keep last = best cash from the houses so far and before = the same one house earlier. If house i differs in colour from house i - 1, robbing it never conflicts, so add it to last. Otherwise it is the classic choice: keep last, or rob i on top of before.',
    watch: ['before', 'last', 'i', 'here'],
    listing: `function solve({ nums, colors }) {
  let before = 0;
  let last = nums[0];
  for (let i = 1; i < nums.length; i++) {
    let here = Math.max(last, before + nums[i]);
    if (colors[i] !== colors[i - 1]) {
      here = last + nums[i];
    }
    before = last;
    last = here;
  }
  return last;
}`,
    notes: [
      header,
      N(2, 'Sets before to 0, the best total from zero houses.', 'Robbing house 1 on top of "nothing before house 0" needs this value.', 'No houses means no cash.', 'A full table dp[-1] = 0 would need an index shift.', 'The empty-prefix base case of a rolling DP.'),
      N(3, 'Sets last to the cash of house 0.', 'With one house, robbing it is best because all cash is positive.', 'nums[0] is the best total for the first house alone.', 'Starting the loop at 0 with last = 0 also works but needs one more pass.', 'The one-item base case of a rolling DP.'),
      N(4, 'Walks the houses from index 1 to the end.', 'Each house extends the best totals by one position.', 'i starts at 1 because house 0 is already counted.', 'Iterating over a full dp array costs O(n) memory.', 'A left-to-right DP over a line.'),
      N(5, 'Computes the same-colour rule: skip i, or rob i on top of before.', 'If i and i - 1 share a colour they cannot both be robbed.', 'Math.max of last (skip) and before + nums[i] (rob).', 'Splitting into two named variables adds lines without new ideas.', 'The classic house-robber recurrence.'),
      N(6, 'Checks whether house i has a different colour from house i - 1.', 'Different colours never conflict, so robbing i is free of the neighbour rule.', 'A single comparison of the two colours.', 'Checking equality and swapping the branches is equivalent.', 'Choosing between two recurrences by a local rule.'),
      N(7, 'Robs house i on top of the best total so far.', 'Cash is positive and nothing blocks i, so adding it always helps.', 'last + nums[i] replaces the same-colour value.', 'Math.max(last, last + nums[i]) is the same since nums[i] > 0.', 'Overriding a default with an unconstrained choice.'),
      N(9, 'Shifts last into before.', 'The next house needs the total from two positions back.', 'A plain assignment before last changes.', 'Swapping the order of these two lines would lose the old last.', 'Rolling two DP values forward.'),
      N(10, 'Makes here the new best total up to house i.', 'The next pass treats it as the previous position.', 'A plain assignment.', 'Storing every here in an array would allow rebuilding the plan.', 'Rolling two DP values forward.'),
      N(12, 'Returns the best total for the whole row.', 'last covers every house after the loop.', 'For one house the loop is skipped and last is nums[0].', 'Returning max(before, last) is unnecessary since last never decreases.', 'Reading the answer from a rolling DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with constant work per house; only two running totals are stored.' },
  },
  teaching: {
    statement: 'A row of houses each holds some cash and has an alarm with a colour code. You may rob any set of houses, except that two neighbouring houses with the same colour may not both be robbed; neighbours with different colours can both be robbed. Return the most cash you can take.',
    inputFormat: 'nums: cash per house (positive). colors: the alarm colour of each house, same length.',
    outputFormat: 'One number: the largest total cash.',
    intuition: 'Only a neighbour of the same colour can block a house. Where the colour changes, the row effectively splits: each side can be solved without caring about the other. Inside a run of equal colours it is the classic "no two adjacent" choice.',
    bruteForce: 'For each house, skip it or rob it if allowed, recursing to the next house: O(2^n) time, O(n) recursion depth.',
    optimal: 'Roll two best totals along the row: add the house outright when its colour differs from the previous one, otherwise take max(skip, rob on top of two-back). O(n) time, O(1) memory.',
    edgeCases: ['A single house → take its cash.', 'All colours different → rob everything.', 'All colours equal → the classic house robber answer.', 'Up to 100000 houses → an exponential or quadratic method is far too slow.'],
    mistakes: ['Forbidding every pair of neighbours, ignoring the colours (plain house robber).', 'Reading colors[i - 1] for house 0.', 'Updating last before copying it into before.'],
    hints: ['When does robbing house i ever conflict with anything?', 'If house i differs in colour from house i - 1, is there any reason not to rob it?'],
    interview: 'Relate it to house robber and point out that a colour change removes the constraint, so the DP adds the house directly there. State O(n) time and O(1) memory, and that 64-bit totals are needed for the original limits.',
  },
  examples: [
    { name: 'Mixed colours', raw: { nums: '6, 2, 9, 4, 3', colors: '1, 1, 2, 2, 3' }, why: 'Some neighbours conflict and some do not; both rules of the DP are used.' },
    { name: 'One house', raw: { nums: '8', colors: '5' }, why: 'The smallest input: the loop never runs and the answer is that house\'s cash.' },
    { name: 'All one colour', raw: { nums: '4, 9, 3, 7', colors: '2, 2, 2, 2' }, why: 'Every neighbour conflicts, so it becomes the classic no-two-adjacent choice.' },
    { name: 'Alternating colours', raw: { nums: '5, 5, 5', colors: '1, 2, 1' }, why: 'No neighbours conflict, so every house is robbed.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 2, 7);
    const hi = rand() < 0.8 ? 20 : 100000;
    const pal = randInt(rand, 1, 3);
    const a = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const c = Array.from({ length: n }, (): number => randInt(rand, 1, pal));
    return { nums: a.join(', '), colors: c.join(', ') };
  },
});
