import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly banned: number[];
  readonly n: number;
  readonly maxSum: number;
}

const MAX_N = 30;
const MAX_B = 8;
const MAX_SUM = 500;

const header = solveNote(
  'returns the largest count of different allowed numbers from 1 to n whose total stays within maxSum',
  'banned, n and maxSum',
  'A plain function keeps the idea visible; nothing here needs a class.',
  'Fitting as many items as possible under a budget when cheaper items are always better: tickets, slots, IDs.',
);

function picture(v: Vars, input: In): Viz {
  if (Array.isArray(v['b'])) {
    const b = (v['b'] as unknown[]).filter((x): x is number => typeof x === 'number');
    const marks: Record<string, number> = {};
    const g = v['g'];
    if (typeof g === 'number' && g >= 1 && g < b.length) {
      marks['prev'] = g - 1;
      marks['g'] = g;
    }
    return arrayViz(b, { marks, highlight: Object.values(marks), range: typeof g === 'number' && g >= 1 && g < b.length ? [g - 1, g] : null });
  }
  const values = Array.from({ length: input.n }, (_, k) => k + 1);
  const ban = new Set(input.banned);
  const x = typeof v['x'] === 'number' ? v['x'] : 0;
  const marks: Record<string, number> = {};
  if (x >= 1 && x <= input.n) marks['x'] = x - 1;
  const settled = values.filter((y) => y < x && !ban.has(y)).map((y) => y - 1);
  return arrayViz(values, { marks, highlight: Object.values(marks), settled });
}

export const maximumNumberOfIntegersToChooseFromARangeIi = problem<In, number>({
  id: 'maximum-number-of-integers-to-choose-from-a-range-ii',
  title: 'Maximum Number of Integers to Choose From a Range II',
  source: restCredit(657, 'Maximum Number of Integers to Choose From a Range II', [
    page('TakeUForward practice page: "Maximum Number of Integers to Choose From a Range II"', 'https://takeuforward.org/practice/dsa/maximum-number-of-integers-to-choose-from-a-range-ii'),
    doocs(2557, 'Maximum Number of Integers to Choose From a Range II'),
    leetcode('maximum-number-of-integers-to-choose-from-a-range-ii', 2557, 'Maximum Number of Integers to Choose From a Range II'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0657'],
  fields: [
    { name: 'banned', label: 'Banned numbers', hint: '1 to 8 whole numbers from 1 to n, separated by commas. Repeats are allowed.' },
    { name: 'n', label: 'Range end n', hint: 'A whole number from 1 to 30. Numbers 1 to n may be chosen.' },
    { name: 'maxSum', label: 'Budget maxSum', hint: 'A whole number from 1 to 500. The chosen numbers must add up to at most this.' },
  ],
  limits: '1–8 banned numbers inside 1..n; n from 1 to 30; maxSum from 1 to 500. (The original allows 100,000 banned numbers, n up to 10^9 and maxSum up to 10^15; small values keep the one-by-one brute force short. The optimal listing does not depend on n being small.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const b = intList(raw['banned'], 'banned', { min: 1, max: MAX_B, lo: 1, hi: MAX_N });
    if (!b.ok) return b;
    const outside = b.input.find((x) => x > n.input);
    if (outside !== undefined) return err('banned', `${S(outside)} is larger than n = ${S(n.input)}; banned numbers must lie in 1 to n.`);
    const m = intValue(raw['maxSum'], 'maxSum', 1, MAX_SUM);
    if (!m.ok) return m;
    return { ok: true, input: { banned: b.input, n: n.input, maxSum: m.input } };
  },
  oracle({ banned, n, maxSum }) {
    const allowed = Array.from({ length: n }, (_, k) => k + 1).filter((x) => !banned.includes(x));
    for (let c = allowed.length; c >= 0; c--) {
      if (allowed.slice(0, c).reduce((a, x) => a + x, 0) <= maxSum) return c;
    }
    return 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Take allowed numbers from 1 upward',
    idea: 'Smaller numbers use less budget, so the best choice is always the smallest allowed numbers. Walk x = 1, 2, … n, skip banned ones, and add x while the total stays within maxSum. Correct, but it visits every number up to n, which is hopeless when n is a billion.',
    watch: ['ban', 'x', 'sum', 'count'],
    listing: `function solve({ banned, n, maxSum }) {
  const ban = new Set(banned);
  let sum = 0;
  let count = 0;
  let x = 0;
  for (x = 1; x <= n; x++) {
    if (ban.has(x)) {
      continue;
    }
    if (sum + x > maxSum) {
      break;
    }
    sum += x;
    count++;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Puts the banned numbers in a set, ban.', 'Each number from 1 to n is checked against it, so the check must be fast.', 'A Set answers has(x) in constant time and ignores repeats.', 'banned.includes(x) would scan the list for every x.', 'Turning a list into a fast membership test.'),
      N(3, 'Starts the total of chosen numbers, sum, at 0.', 'Nothing has been chosen yet.', 'sum grows by each chosen number.', 'Recomputing the total each time would repeat work.', 'A running total against a budget.'),
      N(4, 'Starts the count of chosen numbers at 0.', 'The count is the answer.', 'count grows by one per chosen number.', 'Keeping the chosen numbers in a list would also give the count, with more memory.', 'Counting accepted items.'),
      N(5, 'Declares the candidate number x once.', 'Declaring it before the loop lets every step show it.', 'The loop assigns it 1, 2, 3 and so on.', 'Declaring it in the for header works but hides it after the loop.', 'Preparing a loop variable ahead of time.'),
      N(6, 'Walks the candidates from 1 to n, x.', 'Smaller numbers are always better, so they are considered first.', 'x runs upward from 1.', 'Walking downward would pick large numbers and waste budget.', 'Greedy order: cheapest first.'),
      N(7, 'Checks whether x is banned.', 'Banned numbers may never be chosen.', 'One lookup in the set.', 'Removing banned numbers beforehand needs a filtered list.', 'Filtering forbidden candidates.'),
      N(8, 'Skips the banned number.', 'It cannot be chosen, but larger numbers still might be.', 'continue jumps to the next x.', 'Breaking here would stop too early.', 'Skipping one item in a scan.'),
      N(10, 'Checks whether adding x would go over the budget.', 'If x does not fit, no larger number fits either.', 'sum + x is compared with maxSum.', 'Checking after adding would need an undo.', 'A budget check before committing.'),
      N(11, 'Stops: the budget is used up for every remaining number.', 'All later numbers are larger than x, so none of them fits.', 'break leaves the loop at once.', 'continue would keep testing numbers that can never fit.', 'Stopping a greedy scan early.'),
      N(13, 'Adds x to the total.', 'x fits the budget, so it is chosen.', 'sum grows by the value of x.', 'Storing x in a list is unnecessary for the count.', 'Committing to a choice.'),
      N(14, 'Counts the chosen number.', 'The answer is how many were chosen.', 'count grows by exactly one.', 'Deriving it from sum is impossible: different sets share totals.', 'Counting accepted items.'),
      N(16, 'Returns how many numbers were chosen.', 'Either every candidate was checked or the budget ran out.', 'count is the answer.', 'Returning sum would answer a different question.', 'The end of a greedy scan.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Every number from 1 to n is visited once with a constant-time set lookup; the set holds the m banned numbers.' },
  },
  optimal: {
    name: 'Walk the gaps between banned numbers, binary search each gap',
    idea: 'Sort and de-duplicate the banned numbers and put 0 and n + 1 at the ends. The allowed numbers form runs between neighbouring banned values. Inside a run from "from" to "to", taking the first t numbers costs an arithmetic sum, so binary search finds the largest t that fits the remaining budget. Stop at the first run that cannot be taken whole.',
    watch: ['b', 'budget', 'count', 'g', 'from', 'to', 'lo', 'hi', 'mid', 'cost'],
    listing: `function solve({ banned, n, maxSum }) {
  const b = [...new Set(banned)].sort((x, y) => x - y);
  b.unshift(0);
  b.push(n + 1);
  let budget = maxSum;
  let count = 0;
  let g = 0, from = 0, to = 0, lo = 0, hi = 0, mid = 0, cost = 0;
  for (g = 1; g < b.length; g++) {
    from = b[g - 1] + 1;
    to = b[g] - 1;
    if (from > to) {
      continue;
    }
    lo = 0;
    hi = to - from + 1;
    while (lo < hi) {
      mid = Math.floor((lo + hi + 1) / 2);
      cost = (from + from + mid - 1) * mid / 2;
      if (cost <= budget) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    count += lo;
    budget -= (from + from + lo - 1) * lo / 2;
    if (lo < to - from + 1) {
      break;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sorts the banned numbers without repeats, b.', 'The allowed numbers are the runs between neighbouring banned values, which only makes sense in order.', 'A Set drops repeats; sort with x - y orders by value.', 'Sorting with repeats left in creates empty runs, which the code would skip anyway.', 'Normalising a list before walking gaps.'),
      N(3, 'Puts 0 at the front of b as a fake banned value.', 'Then the run before the first real banned number starts at 1 like every other run.', 'unshift inserts at the start.', 'Handling the first run separately would duplicate the run logic.', 'A sentinel that removes a special case.'),
      N(4, 'Puts n + 1 at the end of b as a fake banned value.', 'Then the run after the last real banned number ends at n.', 'push appends at the end.', 'Handling the last run separately would duplicate the run logic.', 'A sentinel that removes a special case.'),
      N(5, 'Starts the remaining budget at maxSum.', 'Each run spends part of it.', 'budget shrinks by what each run costs.', 'Tracking the spent total and comparing with maxSum works the same way.', 'A budget that counts down.'),
      N(6, 'Starts the count of chosen numbers at 0.', 'The count is the answer.', 'Each run adds how many of its numbers were taken.', 'Listing the numbers would be impossible for huge n.', 'Counting accepted items.'),
      N(7, 'Declares the run and search variables once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; later lines only reassign them.', 'Declaring them in the loops works but hides them between passes.', 'Preparing reusable loop state.'),
      N(8, 'Walks the neighbouring pairs of b, g.', 'Each pair b[g - 1], b[g] encloses one run of allowed numbers.', 'g runs from 1 to the last index of b.', 'Walking every number is the brute force this avoids.', 'Iterating over gaps between sorted values.'),
      N(9, 'Sets the first number of the run, from.', 'It is one past the banned value on the left.', 'The left neighbour b[g - 1] plus one.', 'Storing runs in a separate list first costs memory.', 'Opening a gap between sorted values.'),
      N(10, 'Sets the last number of the run, to.', 'It is one before the banned value on the right.', 'The right neighbour b[g] minus one.', 'Storing runs in a separate list first costs memory.', 'Closing a gap between sorted values.'),
      N(11, 'Checks whether the run is empty.', 'Two banned numbers side by side (or 1 banned) leave no allowed number between them.', 'from is then larger than to.', 'Letting the search run on an empty run would also give 0, but less clearly.', 'Skipping empty gaps.'),
      N(12, 'Skips the empty run.', 'There is nothing to take here, but later runs may still fit.', 'continue moves to the next pair.', 'break would stop too early.', 'Skipping one item in a scan.'),
      N(14, 'Starts the search for how many to take at lo = 0.', 'Taking none of the run always fits.', 'lo is the largest count known to fit.', 'Starting at 1 would wrongly assume the first number fits.', 'The low end of a search for the last true answer.'),
      N(15, 'Sets the most that could be taken, hi, to the run\'s length.', 'The run has to - from + 1 numbers.', 'hi is the largest count still possible.', 'Using a huge bound works but adds rounds.', 'The high end of a binary search on a count.'),
      N(16, 'Keeps searching while lo and hi differ.', 'When they meet, lo is the largest count that fits.', 'Each round halves the range of counts.', 'Adding numbers one at a time is the slow way for a long run.', 'Binary search for the last value that passes a test.'),
      N(17, 'Picks the middle count, mid, rounding up.', 'Rounding up guarantees progress when lo = mid is the update.', 'The floor of (lo + hi + 1) / 2.', 'Rounding down here could loop forever with lo = mid.', 'The probe of an upper-bound binary search.'),
      N(18, 'Works out the cost of taking the first mid numbers of the run.', 'They are from, from + 1, …, from + mid - 1: an arithmetic series.', '(first + last) × count / 2.', 'Adding them one by one would cost mid steps.', 'Closed-form sums of consecutive numbers.'),
      N(19, 'Checks whether that cost fits the remaining budget.', 'If it fits, taking mid is possible and maybe more.', 'One comparison with budget.', 'cost < budget would refuse an exact fit.', 'The test of a binary search on a count.'),
      N(20, 'Keeps mid as a count that fits: lo = mid.', 'mid works, so the answer is at least mid.', 'lo takes the value of mid.', 'lo = mid + 1 would skip a correct answer.', 'Raising the known-good bound.'),
      N(22, 'Rules mid out: hi = mid - 1.', 'Taking mid numbers costs too much, and more would cost more.', 'hi moves just below mid.', 'hi = mid would loop forever.', 'Lowering the upper bound.'),
      N(25, 'Adds this run\'s taken numbers to the count.', 'lo numbers from this run were chosen.', 'count grows by lo.', 'Counting them one by one is the brute force.', 'Accumulating the answer run by run.'),
      N(26, 'Takes their cost out of the budget.', 'Later runs may only spend what is left.', 'The same arithmetic series with lo terms.', 'Remembering cost from the search can be stale, since the last probe may have failed.', 'Spending a budget.'),
      N(27, 'Checks whether the run could not be taken whole.', 'If even this run ran out of budget, every later (larger) number is out of reach too.', 'lo smaller than the run length means some were left.', 'Carrying on would find nothing more but waste work.', 'Stopping a greedy sweep early.'),
      N(28, 'Stops: the budget cannot reach any later number.', 'Later runs hold only larger numbers.', 'break leaves the loop at once.', 'continue would test runs that cannot fit.', 'Leaving a loop once the answer is fixed.'),
      N(31, 'Returns how many numbers were chosen.', 'Every useful run has been taken as far as the budget allows.', 'count is the answer.', 'Returning the budget left would answer a different question.', 'The end of a greedy sweep over gaps.'),
    ],
    complexity: { time: 'O(m log m + m log n)', space: 'O(m)', reason: 'Sorting the m banned numbers costs m log m; each of the m + 1 runs gets one binary search of about log2(n) rounds. The sorted copy holds m numbers.' },
  },
  teaching: {
    statement: 'You may pick different whole numbers from 1 to n, but never one from the banned list, and the numbers you pick must add up to at most maxSum. What is the largest number of numbers you can pick? n and maxSum can be huge, so walking through every number is not an option in the full version.',
    inputFormat: 'banned: whole numbers between 1 and n (repeats allowed). n: the end of the range. maxSum: the budget for the total.',
    outputFormat: 'One number: the largest count of allowed numbers whose total is at most maxSum.',
    intuition: 'To pick as many as possible, pick the cheapest: the smallest allowed numbers. Banned numbers split 1..n into runs of consecutive allowed numbers, and the cost of the first t numbers of a run has a formula, so binary search tells how far into a run the budget reaches.',
    bruteForce: 'Walk 1, 2, …, n, skip banned numbers, and add each one while the total stays within maxSum: O(n + m) time. Fine for small n, impossible for n near 10^9.',
    optimal: 'Sort the banned numbers, add 0 and n + 1 as sentinels, and for each run between neighbours binary search the largest prefix that fits the remaining budget: O(m log m + m log n) time, O(m) memory.',
    edgeCases: ['Banned numbers repeat → they must be counted once.', '1 is banned and maxSum = 1 → nothing fits, answer 0.', 'Two banned numbers side by side → an empty run in between.', 'In the full version n and maxSum exceed 32-bit integers, so sums need 64-bit arithmetic.'],
    mistakes: ['Forgetting the run after the last banned number (up to n).', 'Not removing repeated banned numbers, which can break gap logic in other languages.', 'Rounding mid down while updating lo = mid, which loops forever.'],
    hints: ['Which numbers would you pick first if you want as many as possible?', 'Between two banned numbers the allowed numbers are consecutive. What is the sum of the first t of them?'],
    interview: 'Start from the greedy argument (smallest first is optimal), then fix the n-is-huge problem by working per gap with the arithmetic-series formula. Mention 64-bit arithmetic for the original limits.',
  },
  examples: [
    { name: 'Budget ends inside a run', raw: { banned: '3, 5, 6', n: '10', maxSum: '20' }, why: 'Take 1, 2, 4 and 7 (total 14); 8 would bring it to 22, so the answer is 4.' },
    { name: 'Repeats, everything fits', raw: { banned: '1, 1, 2', n: '5', maxSum: '100' }, why: 'The repeated 1 counts once; 3 + 4 + 5 = 12 fits, so all 3 allowed numbers are picked.' },
    { name: 'Tiny budget', raw: { banned: '2', n: '4', maxSum: '1' }, why: 'Only the number 1 fits a budget of 1: answer 1.' },
    { name: 'Nothing fits', raw: { banned: '1', n: '3', maxSum: '1' }, why: 'The cheapest allowed number is 2, already over the budget: answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const m = randInt(rand, 1, MAX_B);
    const banned = Array.from({ length: m }, () => randInt(rand, 1, n));
    const maxSum = randInt(rand, 1, rand() < 0.5 ? 30 : MAX_SUM);
    return { banned: banned.join(', '), n: S(n), maxSum: S(maxSum) };
  },
});
