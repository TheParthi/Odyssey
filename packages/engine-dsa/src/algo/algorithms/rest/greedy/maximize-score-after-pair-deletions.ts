import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 10;

const header = solveNote(
  'returns the largest total score from removing pairs off the ends until at most two numbers are left',
  'nums, the row of numbers',
  'A plain function is enough: one list in, one number out.',
  'Games and puzzles where you repeatedly take items from the ends of a row.',
);

export const maximizeScoreAfterPairDeletions = problem<In, number>({
  id: 'maximize-score-after-pair-deletions',
  title: 'Maximize Score After Pair Deletions',
  source: restCredit(708, 'Maximize Score After Pair Deletions', [
    tufPage('maximize-score-after-pair-deletions', 'Maximize Score After Pair Deletions'),
    doocs(3496, 'Maximize Score After Pair Deletions'),
    leetcode('maximize-score-after-pair-deletions', 3496, 'Maximize Score After Pair Deletions'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0708'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from -100 to 100, separated by commas.` }],
  limits: `1 to ${S(MAX_LEN)} numbers, each from -100 to 100. (The original allows 100,000 numbers from -10,000 to 10,000; ten keeps every removal order of the brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const score = new Map<string, number>([['0,' + S(n - 1), 0]]);
    let bestEnd = Number.NEGATIVE_INFINITY;
    for (let width = n; width >= 1; width--) {
      for (let lo = 0; lo + width - 1 < n; lo++) {
        const hi = lo + width - 1;
        const got = score.get(`${S(lo)},${S(hi)}`);
        if (got === undefined) continue;
        if (width <= 2) {
          bestEnd = Math.max(bestEnd, got);
          continue;
        }
        const moves: Array<[number, number, number]> = [
          [lo + 2, hi, nums[lo]! + nums[lo + 1]!],
          [lo, hi - 2, nums[hi]! + nums[hi - 1]!],
          [lo + 1, hi - 1, nums[lo]! + nums[hi]!],
        ];
        for (const [a, b, gain] of moves) {
          const key = `${S(a)},${S(b)}`;
          score.set(key, Math.max(score.get(key) ?? Number.NEGATIVE_INFINITY, got + gain));
        }
      }
    }
    return bestEnd;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    if (typeof v['lo'] === 'number' && typeof v['hi'] === 'number') {
      marks['lo'] = v['lo'];
      marks['hi'] = v['hi'];
      range = [v['lo'], v['hi']];
    }
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Try every removal order',
    idea: 'The numbers still in play always form one window lo..hi. From each window try all three moves (two from the front, two from the back, one from each end), score the removed pair, and recurse on the smaller window. Return the best of the three; a window of two or fewer scores nothing more.',
    watch: ['lo', 'hi', 'a', 'b', 'c'],
    listing: `function solve({ nums }) {
  function best(lo, hi) {
    let a = 0, b = 0, c = 0;
    if (hi - lo + 1 <= 2) {
      return 0;
    }
    a = nums[lo] + nums[lo + 1] + best(lo + 2, hi);
    b = nums[hi - 1] + nums[hi] + best(lo, hi - 2);
    c = nums[lo] + nums[hi] + best(lo + 1, hi - 1);
    return Math.max(a, b, c);
  }
  return best(0, nums.length - 1);
}`,
    notes: [
      header,
      N(2, 'Declares best, the most score obtainable from the window lo..hi.', 'Every move removes from the ends, so what remains is always one unbroken window.', 'lo and hi are the first and last index still in play.', 'Passing copies of the array would work but costs a copy per call.', 'Recursion over the shrinking ends of an array.'),
      N(3, 'Declares the scores of the three possible moves.', 'Each move leads to a different smaller window, and the best of the three wins.', 'All three start at 0 and are filled below.', 'Declaring them where they are computed hides them in the first steps.', 'Comparing a fixed set of choices.'),
      N(4, 'Checks whether two or fewer numbers are left.', 'The removals stop then; no more score can be earned.', 'The window holds hi - lo + 1 numbers.', 'Stopping at one or zero numbers would allow a move the rules forbid.', 'The base case of a game recursion.'),
      N(5, 'Returns 0: nothing more can be scored.', 'The numbers left over are never added.', 'A plain 0 back to the caller.', 'Returning the leftover sum would answer the opposite question.', 'Base value of a maximising recursion.'),
      N(7, 'Scores removing the first two numbers, plus the best after that.', 'This is the first of the three allowed moves.', 'The two removed values plus best on lo + 2..hi.', 'Skipping a move would miss orders that need it.', 'Trying one branch of a choice.'),
      N(8, 'Scores removing the last two numbers, plus the best after that.', 'This is the second allowed move.', 'The two removed values plus best on lo..hi - 2.', 'Skipping it would miss answers that eat the back first.', 'Trying one branch of a choice.'),
      N(9, 'Scores removing the first and last numbers, plus the best after that.', 'This is the third allowed move.', 'The two end values plus best on lo + 1..hi - 1.', 'Skipping it would miss answers that keep a middle number.', 'Trying one branch of a choice.'),
      N(10, 'Returns the best of the three moves.', 'The player chooses whichever move leads to the most score.', 'Math.max of the three totals.', 'A memo table keyed by lo and hi would stop repeated windows being solved twice.', 'Maximising over choices in a recursion.'),
      N(12, 'Starts the search on the whole row.', 'Before any move, every number is in play.', 'The window is 0..n - 1.', 'Nothing simpler starts the recursion.', 'Launching a recursion from the full input.'),
    ],
    complexity: { time: 'O(3^(n/2))', space: 'O(n)', reason: 'Each call branches three ways and removes two numbers, so the call tree has about 3^(n/2) leaves; the recursion is at most n/2 deep.' },
  },
  optimal: {
    name: 'Think backwards: choose what is left over',
    idea: 'Every removed number is scored, so the score is the total minus whatever is left at the end. An odd-length row ends with one number, and any single number can be the survivor; an even-length row ends with two neighbours, and any neighbouring pair can be. So subtract the smallest number, or the smallest neighbouring pair sum.',
    watch: ['i', 'total', 'keep'],
    listing: `function solve({ nums }) {
  let total = 0;
  let keep = Infinity;
  let i = 0;
  for (i = 0; i < nums.length; i++) {
    total += nums[i];
  }
  if (nums.length % 2 === 1) {
    for (i = 0; i < nums.length; i++) {
      keep = Math.min(keep, nums[i]);
    }
  } else {
    for (i = 0; i + 1 < nums.length; i++) {
      keep = Math.min(keep, nums[i] + nums[i + 1]);
    }
  }
  return total - keep;
}`,
    notes: [
      header,
      N(2, 'Starts total, the sum of every number in the row.', 'The score equals this total minus whatever is left at the end.', 'It grows by each number in the first loop.', 'Tracking the score move by move is what the brute force does.', 'Reverse thinking: count what stays instead of what goes.'),
      N(3, 'Starts keep, the smallest possible leftover, at Infinity.', 'The leftover should be as small as possible to keep the score high.', 'Any real leftover is smaller than Infinity.', 'Starting at 0 would be wrong when every leftover is positive.', 'A running minimum with a sentinel start.'),
      N(4, 'Declares i, the index used by the loops.', 'Declared once so the trace shows it in every loop.', 'Each loop sets it from 0.', 'A separate counter per loop would add names without meaning.', 'Loop counters shown in a trace.'),
      N(5, 'Walks every number to add up the total.', 'Every number is either removed and scored or left over.', 'i runs over every index.', 'nums.reduce does the same in one line.', 'Summing an array.'),
      N(6, 'Adds this number to the total.', 'Its value counts unless it ends up left over.', 'Plain addition with +=.', 'Nothing simpler adds a value.', 'Accumulating a sum.'),
      N(8, 'Checks whether the row has an odd number of entries.', 'Each move removes two, so odd rows end with one number and even rows with two.', 'The remainder of the length divided by 2.', 'Checking & 1 tests the same bit.', 'Branching on parity.'),
      N(9, 'Walks every number as a possible lone survivor.', 'In an odd row, removals from the ends can leave any single number.', 'i runs over every index.', 'Math.min(...nums) finds it in one line.', 'Finding a minimum.'),
      N(10, 'Keeps the smaller of keep and this number.', 'The smallest survivor gives the largest score.', 'Math.min returns the smaller value.', 'Keeping the largest would minimise the score instead.', 'Updating a running minimum.'),
      N(13, 'Walks every pair of neighbours as a possible pair of survivors.', 'In an even row the last two numbers left are always next to each other.', 'i stops one before the end so i + 1 is valid.', 'Trying any two numbers would allow leftovers the moves cannot produce.', 'Scanning adjacent pairs.'),
      N(14, 'Keeps the smaller of keep and this neighbouring pair\'s sum.', 'The smallest pair left over gives the largest score.', 'Adds nums[i] and nums[i + 1], then Math.min.', 'Picking the two smallest numbers overall ignores that they must be neighbours.', 'Minimum over a sliding window of two.'),
      N(17, 'Returns the total minus the smallest leftover.', 'Everything not left over was removed and scored.', 'One subtraction.', 'Adding instead of subtracting is a sign slip worth checking for.', 'Turning a "what stays" minimum into a "what goes" maximum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass for the total and one for the leftover; only three numbers are kept.' },
  },
  teaching: {
    statement: 'You have a row of whole numbers, some possibly negative. While more than two numbers remain, remove either the first two, the last two, or the first and the last, and add the two removed values to your score. Return the largest score you can finish with.',
    inputFormat: 'nums: a list of whole numbers, which may be negative, separated by commas.',
    outputFormat: 'One whole number: the largest total score possible (0 when no move can be made).',
    intuition: 'Every number you remove is scored, so the score is the whole sum minus what is left. The moves only ever eat the ends, and with the right choices any single number (odd length) or any neighbouring pair (even length) can be the last one standing. So pick the cheapest thing to leave behind.',
    bruteForce: 'Recursively try all three moves from every window lo..hi and keep the best: about 3^(n/2) move orders.',
    optimal: 'Sum everything, then subtract the smallest number (odd length) or the smallest sum of two neighbours (even length): O(n) time, O(1) memory.',
    edgeCases: ['A single number → no move is allowed; the score is 0.', 'Exactly two numbers → no move is allowed either; the score is 0.', 'Negative numbers: removing them lowers the score, so the best leftover is the most negative one.', 'Every number negative: the score is still the total minus the smallest leftover, possibly negative.'],
    mistakes: ['Greedily taking the biggest pair at each move, which can strand a good number.', 'In an even row, leaving the two smallest numbers even when they are not neighbours.', 'Forgetting that a row of one or two numbers scores 0.'],
    hints: ['Every removed number is scored. What does that make the score in terms of what is left?', 'Which single numbers, or which pairs, can be the last ones standing?'],
    interview: 'Show the brute-force recursion on windows, then flip the view: maximise what is removed by minimising what remains. Argue that any single element (odd n) or any adjacent pair (even n) can remain, giving an O(n) scan.',
  },
  examples: [
    { name: 'Even row leaves a neighbouring pair', raw: { nums: '4, -3, 7, 2, -5, 6' }, why: 'The total is 11; the smallest neighbouring pair is 2 + (-5) = -3, so the best score is 14.' },
    { name: 'Odd row leaves one number', raw: { nums: '3, 8, -2, 5, 1' }, why: 'The total is 15; leaving the -2 in the middle scores 17.' },
    { name: 'One number', raw: { nums: '9' }, why: 'The smallest case: no move is allowed, so the score is 0.' },
    { name: 'Two numbers', raw: { nums: '-4, -6' }, why: 'Two numbers is already the stopping point, so the score is 0 even though both are negative.' },
    { name: 'All negative, odd length', raw: { nums: '-1, -7, -2' }, why: 'Leaving the -7 removes only -1 and -2, the least painful choice: score -3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const hi = rand() < 0.5 ? 9 : 100;
    return { nums: Array.from({ length: n }, () => S(randInt(rand, -hi, hi))).join(', ') };
  },
});
