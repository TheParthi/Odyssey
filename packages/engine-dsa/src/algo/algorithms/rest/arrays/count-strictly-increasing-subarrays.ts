import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many contiguous pieces of nums go strictly up from left to right',
  'nums',
  'A plain function is enough; two counters hold the whole state.',
  'Counting rising streaks in a series: growing sales days, climbing prices, increasing readings.',
);

export const countStrictlyIncreasingSubarrays = problem<In, number>({
  id: 'count-strictly-increasing-subarrays',
  title: 'Count Strictly Increasing Subarrays',
  source: restCredit(592, 'Count Strictly Increasing Subarrays', [
    tufPage('count-strictly-increasing-subarrays', 'Count Strictly Increasing Subarrays'),
    doocs(2393, 'Count Strictly Increasing Subarrays'),
    leetcode('count-strictly-increasing-subarrays', 2393, 'Count Strictly Increasing Subarrays'),
  ]),
  family: 'array',
  catalogueIds: ['t0592'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 1000000, separated by commas. 1 to 12 of them.' }],
  limits: '1–12 numbers, each from 1 to 1000000. (The original allows up to 100,000 numbers; twelve keeps every piece visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 1, hi: 1000000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let c = 0;
    for (let s = 0; s < nums.length; s++) {
      for (let e = s; e < nums.length; e++) {
        const piece = nums.slice(s, e + 1);
        if (piece.every((x, t) => t === 0 || x > (piece[t - 1] ?? 0))) c++;
      }
    }
    return c;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    let range: readonly [number, number] | null = null;
    if (typeof v['j'] === 'number' && typeof v['i'] === 'number' && v['j'] < n) range = [v['i'], v['j']];
    else if (typeof v['run'] === 'number' && typeof v['i'] === 'number' && v['i'] < n && v['run'] > 0) range = [v['i'] - v['run'] + 1, v['i']];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow a piece from every start',
    idea: 'From every start, the single number is one rising piece. Then extend to the right one number at a time; as soon as a number is not bigger than the one before it, no longer piece from this start can rise, so stop. Count every piece reached. Up to about n²/2 steps.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    count++;
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] <= nums[j - 1]) {
        break;
      }
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of rising pieces at 0.', 'No piece has been looked at yet.', 'A plain counter that only grows.', 'Collecting the pieces in a list would use memory just to count them.', 'Counting the items a search finds.'),
      N(3, 'Picks the start of the piece, i.', 'A rising piece can start at any index, so every start is tried.', 'i runs over every index from 0 to the last.', 'The faster method counts by end instead of by start and never restarts.', 'The outer loop of an all-subarrays search.'),
      N(4, 'Counts the one-number piece that starts and ends at i.', 'A single number has no neighbours to compare, so it always counts as rising.', 'count grows by one before any extension is tried.', 'Starting j at i and checking j > i inside the loop does the same with an extra test.', 'Counting the trivial case before extending.'),
      N(5, 'Extends the piece one number to the right, to j.', 'Each extension is one more candidate piece [i, j].', 'j starts just after i and runs to the end unless stopped.', 'Without the break the loop would keep testing pieces that already failed.', 'Growing a window from a fixed left edge.'),
      N(6, 'Checks whether the new number fails to rise above the one before it.', 'The piece is strictly increasing only if every number beats its left neighbour.', 'Compares nums[j] with nums[j - 1]; equal values also fail.', 'Checking only nums[j] > nums[i] would miss a dip in the middle.', 'Testing the newest pair of a growing sequence.'),
      N(7, 'Stops extending from this start.', 'Every longer piece from i also contains this failing pair, so none of them rise.', 'break leaves only the inner loop; the next start is tried.', 'continue would keep counting pieces that are no longer rising.', 'Early exit from a search that can only get worse.'),
      N(9, 'Counts the rising piece [i, j].', 'Every pair inside it rose, the newest one included.', 'count grows by one.', 'Counting j - i + 1 at the end of each run is what the faster method does instead.', 'Counting a valid candidate.'),
      N(12, 'Returns the number of rising pieces.', 'Every start has been extended as far as it can rise.', 'count holds one for every piece reached.', 'Returning the pieces themselves would be a listing task, not a count.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'A fully rising list lets every start extend to the end, about n²/2 steps; only counters are stored.' },
  },
  optimal: {
    name: 'Count by the end: length of the current rise',
    idea: 'Walk left to right keeping run, the length of the rising stretch that ends at i. Every rising piece ending at i is a tail of that stretch, so exactly run pieces end at i. Add run at every index.',
    watch: ['i', 'run', 'count'],
    listing: `function solve({ nums }) {
  let count = 0;
  let run = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > 0 && nums[i] > nums[i - 1]) {
      run++;
    } else {
      run = 1;
    }
    count += run;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of rising pieces at 0.', 'No piece has been counted yet.', 'A plain counter that only grows.', 'The answer can also be built from run lengths L as L(L + 1)/2 each.', 'Counting the items a scan finds.'),
      N(3, 'Starts the current rising stretch at length 0.', 'Before the first number there is no stretch at all.', 'run will hold the length of the rising stretch that ends at i.', 'Starting at 1 and looping from index 1 also works but needs index 0 handled first.', 'Opening a run-length counter.'),
      N(4, 'Moves to the next index i.', 'Each index is the right end of some rising pieces, and they are counted there.', 'i walks from 0 to the last index, once.', 'A for…of loop would lose the index needed to look at nums[i - 1].', 'The main pass of a run-length scan.'),
      N(5, 'Checks whether nums[i] rises above the number before it.', 'If it does, the rising stretch ending at i - 1 continues one more step.', 'i > 0 guards index 0, then a strict > compares the two neighbours.', 'Without the i > 0 guard, nums[-1] is undefined and the comparison is false anyway, but the guard says it plainly.', 'Deciding whether a streak continues.'),
      N(6, 'Lengthens the rising stretch by one.', 'The stretch ending at i is the one ending at i - 1 plus nums[i].', 'run grows by one.', 'Storing the stretch start instead and using i - start + 1 is equivalent.', 'Extending a streak.'),
      N(8, 'Restarts the rising stretch at length 1.', 'nums[i] did not rise, so only the piece holding nums[i] alone ends here.', 'run becomes 1, not 0, because a single number always counts.', 'Setting run to 0 here would miss every one-number piece.', 'Resetting a streak after a break.'),
      N(10, 'Adds the number of rising pieces that end at i.', 'Each tail of the stretch, from length 1 up to run, is a different rising piece ending at i.', 'count grows by run.', 'Adding L(L + 1)/2 once per finished stretch gives the same total.', 'Counting subarrays by their right end.'),
      N(12, 'Returns the number of rising pieces.', 'Every piece has been counted once, at the index where it ends.', 'count holds the sum of run over all indices.', 'A 64-bit counter is needed in typed languages: n(n + 1)/2 exceeds 32 bits.', 'The end of a run-length scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each index is visited once with O(1) work; only two counters are stored.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers. A piece is a contiguous part of the list, at least one number long. Count the pieces in which every number is strictly bigger than the number just before it. A piece of one number always counts.',
    inputFormat: 'nums: a non-empty list of positive whole numbers.',
    outputFormat: 'One whole number: how many strictly rising pieces there are.',
    intuition: 'Fix where a piece ends. If the longest rising stretch ending at i has length L, then the pieces of length 1, 2, …, L ending at i all rise, and no longer one does. So exactly L pieces end at i, and L is easy to keep up to date.',
    bruteForce: 'From every start, extend right until a number fails to rise, counting each piece: O(n²) time, O(1) memory.',
    optimal: 'Keep the length of the rising stretch ending at each index and add it to the count: O(n) time, O(1) memory.',
    edgeCases: ['A single number: one piece.', 'Every number equal or falling: only the n one-number pieces count.', 'A fully rising list of n numbers gives n(n + 1)/2 pieces, which overflows 32 bits for n = 100,000.', 'With 100,000 numbers the quadratic extension is too slow on rising input.'],
    mistakes: ['Treating equal neighbours as rising: the order must be strict.', 'Resetting the stretch to 0 instead of 1, which loses the one-number pieces.', 'Storing the count in a 32-bit int.'],
    hints: ['How many rising pieces end at index i, if the rising stretch ending at i has length L?', 'When nums[i] does not rise above nums[i - 1], what happens to that stretch?'],
    interview: 'Show the start-and-extend brute force, then count by the right end with a run length. Mention the equivalent L(L + 1)/2 per maximal stretch and the 64-bit total.',
  },
  examples: [
    { name: 'Rise, drop, flat, rise', raw: { nums: '1, 3, 5, 4, 4, 6' }, why: 'Stretch lengths ending at each index are 1, 2, 3, 1, 1, 2: a drop and an equal pair both restart the stretch. Total 10.' },
    { name: 'Single number', raw: { nums: '8' }, why: 'The smallest input: one piece.' },
    { name: 'Falling', raw: { nums: '5, 4, 3' }, why: 'Nothing rises, so only the three one-number pieces count.' },
    { name: 'Fully rising', raw: { nums: '2, 4, 7, 9' }, why: 'Every piece rises: 4 · 5 / 2 = 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const hi = rand() < 0.7 ? 9 : 1000000;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    if (rand() < 0.3) nums.sort((a, b) => a - b);
    return { nums: nums.join(', ') };
  },
});
