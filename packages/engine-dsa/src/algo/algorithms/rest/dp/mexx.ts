import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 7;

const header = solveNote(
  'returns the largest total of MEX values over all ways to cut nums into contiguous pieces',
  'nums',
  'A plain function keeps the idea visible; nothing here needs a class.',
  'Cutting a sequence into consecutive blocks to maximise a score that each block earns.',
);

function draw(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  const n = input.nums.length;
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : null;
  if (i !== null) marks['i'] = i;
  if (j !== null) marks['j'] = j;
  return arrayViz(input.nums, { marks, highlight: j === null ? [] : [j], range: i !== null && j !== null && j >= i ? [i, j] : null });
}

function drawTable(v: Vars, input: In): Viz {
  if (!Array.isArray(v['dp'])) return draw(v, input);
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] >= 0) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] + 1 <= input.nums.length) marks['j + 1'] = v['j'] + 1;
  return arrayViz(v['dp'] as number[], { marks, highlight: Object.values(marks) });
}

function mexOf(xs: ReadonlyArray<number>): number {
  const have = new Set(xs);
  let m = 0;
  while (have.has(m)) m++;
  return m;
}

export const mexx = problem<In, number>({
  id: 'mexx',
  title: 'MEXX',
  source: restCredit(738, 'MEXX', [tufPage('mexx', 'MEXX')]),
  family: 'dp',
  catalogueIds: ['t0738'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} whole numbers, each from 0 up to how many numbers there are, separated by commas.` }],
  limits: `1–${S(MAX_N)} numbers, each from 0 to n (n = how many numbers). (The original allows n up to 1000 per test; ${S(MAX_N)} keeps the plain search over every cut inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: MAX_N });
    if (!a.ok) return a;
    const big = a.input.find((x) => x > a.input.length);
    if (big !== undefined) return err('nums', `${S(big)} is larger than the count of numbers (${S(a.input.length)}); each value must be from 0 to n.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    let best = 0;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      let total = 0;
      let start = 0;
      for (let p = 0; p < n; p++) {
        if (p === n - 1 || (mask >> p) & 1) {
          total += mexOf(nums.slice(start, p + 1));
          start = p + 1;
        }
      }
      best = Math.max(best, total);
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every place for the next cut',
    idea: 'Starting at index i, the next piece can end at any j from i to the end. Grow the piece one number at a time, keeping its MEX up to date, and add the best score of the rest (found by the same search) after the cut. With no memory, the rest is solved again for every way of reaching it.',
    watch: ['n', 'i', 'j', 'seen', 'mex', 'top'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  function best(i) {
    if (i === n) {
      return 0;
    }
    let top = 0;
    const seen = new Array(n + 2).fill(false);
    let mex = 0;
    for (let j = i; j < n; j++) {
      seen[nums[j]] = true;
      while (seen[mex]) {
        mex++;
      }
      top = Math.max(top, mex + best(j + 1));
    }
    return top;
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are as n.', 'n is the end of the array and also bounds every MEX.', 'Reads nums.length once.', 'Writing nums.length everywhere works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Declares best(i): the largest MEX total for cutting nums[i..n-1] into pieces.', 'What happens before i is already decided and does not change the best for the rest.', 'i is the index where the next piece starts.', 'Passing the list of earlier pieces would work but blocks reuse later.', 'A suffix recursion for partition problems.'),
      N(4, 'Checks whether nothing is left to cut.', 'An empty rest has no pieces and scores nothing.', 'i equal to n means every number is in some piece.', 'Stopping at i = n - 1 needs a special one-number case.', 'The base case of a partition recursion.'),
      N(5, 'Scores the empty rest as 0.', 'No pieces means no MEX values to add.', 'Returns 0 to the caller.', 'Returning -1 would wrongly lower every total.', 'A neutral base value for a maximum of sums.'),
      N(7, 'Starts the best total for this start index at 0.', 'Every score is at least 0, so 0 is safe to beat.', 'A running maximum over the possible piece ends.', '-Infinity also works but 0 is already a lower bound.', 'Keeping the best over several choices.'),
      N(8, 'Makes a fresh "seen" table for the piece that starts at i.', 'The MEX depends only on which values are inside the current piece.', 'n + 2 false slots, enough for every value from 0 to n and the MEX one past it.', 'A Set works too; an array indexed by value is simpler for small values.', 'Tracking which values a growing window holds.'),
      N(9, 'Starts the piece\'s MEX at 0.', 'An empty piece has MEX 0.', 'mex only ever grows as numbers are added.', 'Recomputing the MEX from scratch for every end would cost an extra loop.', 'Keeping a running MEX.'),
      N(10, 'Tries every end j for the piece that starts at i.', 'The cut after j could be anywhere, so each end is a different choice.', 'j runs from i to n - 1; the piece is nums[i..j].', 'Only cutting where a 0 appears is a possible shortcut but needs proof.', 'Enumerating where the next block ends.'),
      N(11, 'Marks nums[j] as present in the piece.', 'The piece has grown by one number.', 'Sets seen[nums[j]] to true.', 'Counting copies is not needed: presence is all the MEX cares about.', 'Growing a window by one.'),
      N(12, 'Checks whether the current MEX is now inside the piece.', 'If it is, the smallest missing value is larger.', 'Looks up seen[mex]; no side effects.', 'An if would miss chains such as 0, 1, 2 all present.', 'Advancing a running MEX.'),
      N(13, 'Moves the MEX up by one.', 'The value mex is present, so it is not missing.', 'mex grows; it never has to come down while the piece only grows.', 'Searching from 0 again would repeat earlier checks.', 'Advancing a running MEX.'),
      N(15, 'Scores "cut after j": this piece\'s MEX plus the best for the rest, and keeps the larger total.', 'The answer from i is the best over every choice of j.', 'best(j + 1) solves the rest; Math.max keeps the higher score.', 'Storing every total then taking the maximum uses more memory.', 'The choice step of a partition recursion.'),
      N(17, 'Returns the best total from i.', 'Every end j has been tried.', 'top is that maximum.', 'Returning the cuts themselves is a different question.', 'Ending a maximising recursion.'),
      N(19, 'Asks for the best total for the whole array.', 'The first piece starts at index 0.', 'best(0) holds the whole answer.', 'A loop from the right does the same without recursion.', 'Kicking off a suffix recursion.'),
    ],
    complexity: { time: 'O(n · 2^n)', space: 'O(n²)', reason: 'Every one of the 2^(n - 1) ways to cut is reached, each with up to n steps of MEX upkeep; each of up to n nested calls holds its own seen table of n + 2 slots.' },
  },
  better: {
    name: 'Same search, remembering each suffix',
    idea: 'best(i) depends only on i, yet the plain search reaches the same i through many different earlier cuts. Store best(i) the first time it is worked out; there are only n + 1 starting points, and each loops over at most n ends.',
    watch: ['n', 'i', 'j', 'seen', 'mex', 'top', 'memo'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const memo = new Array(n + 1).fill(-1);
  function best(i) {
    if (i === n) {
      return 0;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    let top = 0;
    const seen = new Array(n + 2).fill(false);
    let mex = 0;
    for (let j = i; j < n; j++) {
      seen[nums[j]] = true;
      while (seen[mex]) {
        mex++;
      }
      top = Math.max(top, mex + best(j + 1));
    }
    memo[i] = top;
    return top;
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are as n.', 'n marks the end and sizes the tables.', 'Reads nums.length once.', 'Repeating nums.length is longer and no clearer.', 'Naming a size used many times.'),
      N(3, 'Makes a memo slot for every start index, all -1.', 'A score is never negative, so -1 safely means "not worked out yet".', 'n + 1 slots, one per start index including the empty end.', 'A Map keyed by i works too; an array is simpler for 0..n.', 'Top-down dynamic programming on one index.'),
      N(4, 'Declares best(i), the same suffix question as before.', 'Only the start of the rest matters, which is what makes caching possible.', 'i is where the next piece starts.', 'Turning it into a loop from the right is the next step.', 'A memoised suffix recursion.'),
      N(5, 'Checks whether nothing is left to cut.', 'An empty rest scores 0.', 'i equal to n means every number is placed.', 'Storing the base case in the memo would be harmless but pointless.', 'The base case of a partition recursion.'),
      N(6, 'Scores the empty rest as 0.', 'There are no pieces left to add.', 'Returns 0 to the caller.', 'Any other value would shift every total.', 'A neutral base value.'),
      N(8, 'Checks whether best(i) is already known.', 'Different earlier cuts lead to the same i.', 'Anything other than -1 is a finished answer.', 'Without the check this is the plain search again.', 'The cache lookup of memoised recursion.'),
      N(9, 'Returns the stored answer for i.', 'It was worked out on an earlier path.', 'Reads memo[i] back.', 'Recomputing gives the same value at exponential cost.', 'A cache hit in memoised recursion.'),
      N(11, 'Starts the best total from i at 0.', 'Every total is at least 0.', 'A running maximum.', '-Infinity also works but 0 is a valid lower bound here.', 'Keeping the best over several choices.'),
      N(12, 'Makes a fresh "seen" table for the piece starting at i.', 'The MEX is about the values inside this piece only.', 'n + 2 false slots cover values 0..n and the MEX one past them.', 'A Set would also work, with hashing instead of indexing.', 'Tracking a growing window\'s values.'),
      N(13, 'Starts the piece\'s MEX at 0.', 'An empty piece has MEX 0.', 'mex only grows as the piece grows.', 'Recomputing it per end adds a loop.', 'Keeping a running MEX.'),
      N(14, 'Tries every end j of the piece starting at i.', 'Each end is a different place for the next cut.', 'j runs from i to n - 1.', 'There is no proven shortcut that skips ends in general.', 'Enumerating where the next block ends.'),
      N(15, 'Marks nums[j] as present in the piece.', 'The piece now includes j.', 'Sets seen[nums[j]] to true.', 'Counting copies is unnecessary for a MEX.', 'Growing a window by one.'),
      N(16, 'Checks whether the MEX value is present now.', 'If it is, the smallest missing value is higher.', 'Reads seen[mex].', 'An if would stop after one step of a longer chain.', 'Advancing a running MEX.'),
      N(17, 'Moves the MEX up by one.', 'mex is present, so it is not the smallest missing value.', 'mex grows by one.', 'Starting over from 0 repeats work.', 'Advancing a running MEX.'),
      N(19, 'Scores "cut after j" and keeps the larger total.', 'The best from i is the best over all ends.', 'mex + best(j + 1), compared with top.', 'Collecting all totals first uses more memory.', 'The choice step of a partition recursion.'),
      N(21, 'Saves the best total for start index i.', 'Every later visit to i reuses it.', 'Writes top into memo[i].', 'Skipping this line brings back the exponential search.', 'Filling the cache after a miss.'),
      N(22, 'Returns the best total from i.', 'The caller adds it to its own piece\'s MEX.', 'Returns top, the value just stored.', 'Returning memo[i] is the same number.', 'Ending a memoised call.'),
      N(24, 'Asks for the best total from index 0.', 'That covers the whole array.', 'best(0) is called once from solve.', 'A right-to-left loop removes the recursion.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n start indices is worked out once, looping over at most n ends with amortised O(1) MEX upkeep; the recursion can be n deep, each level holding a seen table of n + 2 slots.' },
  },
  optimal: {
    name: 'Bottom-up table from the right',
    idea: 'Fill dp[i] = the best total for nums[i..n-1] from i = n - 1 down to 0, so dp[j + 1] is always ready when it is read. For each i grow the first piece to the right, keep its MEX, and keep the best of mex + dp[j + 1].',
    watch: ['n', 'i', 'j', 'seen', 'mex', 'dp'],
    pic: drawTable,
    listing: `function solve({ nums }) {
  const n = nums.length;
  const dp = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const seen = new Array(n + 2).fill(false);
    let mex = 0;
    for (let j = i; j < n; j++) {
      seen[nums[j]] = true;
      while (seen[mex]) {
        mex++;
      }
      dp[i] = Math.max(dp[i], mex + dp[j + 1]);
    }
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are as n.', 'n sizes the table and ends the loops.', 'Reads nums.length once.', 'Repeating nums.length works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Makes dp[0..n], all 0.', 'dp[i] will hold the best total for cutting nums[i..n-1]; dp[n] = 0 is the empty rest.', 'n + 1 zeros; 0 is also the lowest possible total.', 'Keeping only part of the table is not possible: any later dp[j + 1] may be read.', 'Setting up a suffix table.'),
      N(4, 'Takes start indices from the right end to the left.', 'dp[i] reads dp[j + 1] for j ≥ i, which are all to the right and already filled.', 'i runs from n - 1 down to 0.', 'Going left to right would read empty cells.', 'Choosing a fill order that respects the dependencies.'),
      N(5, 'Makes a fresh "seen" table for pieces starting at i.', 'The MEX is about this piece only.', 'n + 2 false slots, for values 0..n and the MEX one past them.', 'A Set works too; indexing an array is simpler.', 'Tracking a growing window\'s values.'),
      N(6, 'Starts the piece\'s MEX at 0.', 'An empty piece has MEX 0.', 'mex only grows as the piece grows.', 'Recomputing it per end adds a loop.', 'Keeping a running MEX.'),
      N(7, 'Grows the first piece to end at j.', 'Each end is a different place for the first cut.', 'j runs from i to n - 1.', 'No general rule lets ends be skipped.', 'Enumerating where the first block ends.'),
      N(8, 'Marks nums[j] as present in the piece.', 'The piece now includes j.', 'Sets seen[nums[j]] to true.', 'Counting copies is unnecessary for a MEX.', 'Growing a window by one.'),
      N(9, 'Checks whether the MEX value is now present.', 'If so, the smallest missing value is higher.', 'Reads seen[mex].', 'An if would stop after one step of a longer chain.', 'Advancing a running MEX.'),
      N(10, 'Moves the MEX up by one.', 'mex is present, so it is not missing.', 'mex grows by one and never shrinks while the piece grows.', 'Starting over from 0 repeats work.', 'Advancing a running MEX.'),
      N(12, 'Keeps the better of dp[i] and "this piece plus the best for the rest".', 'dp[i] is the best over every end j.', 'mex + dp[j + 1] reads a cell that is already final.', 'A separate variable for the maximum, written into dp[i] after the loop, is the same.', 'The choice step of a bottom-up partition table.'),
      N(15, 'Returns the best total for the whole array.', 'dp[0] covers nums[0..n-1].', 'Reads the first cell.', 'Returning Math.max(...dp) would wrongly allow skipping a prefix.', 'Reading the answer off a suffix table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Two nested loops over start and end; the MEX pointer moves at most n + 1 times per start. The table and one seen array take O(n).' },
  },
  teaching: {
    statement: 'You get a list of n whole numbers, each between 0 and n. Cut the list into one or more consecutive pieces so that every number is in exactly one piece. The MEX of a piece is the smallest whole number (0, 1, 2, …) that does not appear in it. Find the largest possible sum of the pieces\' MEX values.',
    inputFormat: 'nums: a list of whole numbers, each from 0 up to the length of the list.',
    outputFormat: 'One whole number: the largest total of MEX values over every way to cut the list.',
    intuition: 'Once the first cut is placed, the rest of the list is the same question on a shorter suffix. So the best total from index i is the best, over every end j of the first piece, of MEX(nums[i..j]) plus the best total from j + 1. As j moves right the MEX can only go up, so it is kept with a running pointer.',
    bruteForce: 'Recursively try every end for the first piece and solve the rest the same way, without remembering anything: every one of the 2^(n - 1) cuttings is visited.',
    optimal: 'Fill dp from the right: dp[i] = max over j ≥ i of mex(nums[i..j]) + dp[j + 1], with the MEX updated as j grows. O(n²) time, O(n) memory.',
    edgeCases: ['A single number 0 → one piece with MEX 1.', 'A single number 1 → MEX 0, total 0.', 'No zeros at all → every piece has MEX 0, so the answer is 0.', 'Several zeros → giving each zero its own piece already earns 1 per zero; a longer piece may do better.'],
    mistakes: ['Taking the MEX as the largest value plus one (1, 3 has MEX 0, not 4).', 'Resetting the MEX pointer for every end j instead of only for every new start i.', 'Filling dp left to right, so dp[j + 1] is read before it is known.', 'Making the seen table only n long when values can equal n and the MEX can be n + 1.'],
    hints: ['After choosing where the first piece ends, what problem is left?', 'When a piece grows by one number, can its MEX go down?', 'Which pieces can have a MEX above 0?'],
    interview: 'Recognise "cut into consecutive pieces, maximise the sum of a piece score" as the standard partition DP over suffixes. State the recurrence, then show the MEX is maintained in amortised O(1) as the piece grows, giving O(n²) overall, which fits n up to 1000 with the sum of n bounded.',
  },
  examples: [
    { name: 'Two zeros, one long piece wins', raw: { nums: '2, 0, 1, 3, 0, 1' }, why: 'Keeping 2, 0, 1, 3 together earns 4, and 0, 1 earns 2: total 6, more than cutting around each zero.' },
    { name: 'A single zero', raw: { nums: '0' }, why: 'The smallest input: one piece whose MEX is 1.' },
    { name: 'No zeros at all', raw: { nums: '1, 2, 2' }, why: 'Every piece misses 0, so every MEX is 0 and the answer is 0.' },
    { name: 'Zeros want their own pieces', raw: { nums: '0, 0, 0, 1' }, why: 'Three zeros: the best keeps them apart, with the 1 joining the last one (1 + 1 + 2 = 4).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? Math.min(n, 2) : n;
    return { nums: Array.from({ length: n }, () => S(randInt(rand, 0, hi))).join(', ') };
  },
});
