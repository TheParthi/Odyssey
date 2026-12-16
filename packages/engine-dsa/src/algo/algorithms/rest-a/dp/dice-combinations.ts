import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns how many ordered sequences of die rolls (each 1 to 6) add up to exactly n, modulo 1,000,000,007',
  'n, the target total',
  'A plain function is enough; the brute-force helper only needs its own argument.',
  'Counting ordered ways to build a total from fixed step sizes: stairs, coins in order, message encodings.',
);

const MAX = 8;
const MOD = 1000000007n;

/** n choose r as a BigInt (0 when r is out of range). */
function choose(n: number, r: number): bigint {
  if (r < 0 || n < 0 || r > n) return 0n;
  let out = 1n;
  for (let x = 1; x <= r; x++) out = (out * BigInt(n - r + x)) / BigInt(x);
  return out;
}

export const diceCombinations = problem<In, number>({
  id: 'dice-combinations',
  title: 'Dice Combinations',
  source: restCredit(1116, 'Dice Combinations', [
    tufPage('dice-combinations', 'Dice Combinations'),
    page('CSES Problem Set: "Dice Combinations" (a similar statement)', 'https://cses.fi/problemset/task/1633', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1116'],
  fields: [{ name: 'n', label: 'Target total n', hint: `A whole number from 1 to ${String(MAX)}.` }],
  limits: `n from 1 to ${String(MAX)}. (The original allows n up to 1,000,000, which is why the answer is taken modulo 10^9 + 7; ${String(MAX)} keeps the plain recursion within the step budget while still letting n pass 6, so the "faces stop at 6" rule matters.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let total = 0n;
    for (let parts = 1; parts <= n; parts++) {
      for (let over = 0; over <= parts; over++) {
        const term = choose(parts, over) * choose(n - 6 * over - 1, parts - 1);
        total += over % 2 === 0 ? term : -term;
      }
    }
    return Number(((total % MOD) + MOD) % MOD);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const dp = v['dp'] as number[];
      const s = typeof v['s'] === 'number' ? v['s'] : -1;
      const marks: Record<string, number> = {};
      if (s >= 0 && s < dp.length) marks['s'] = s;
      const face = typeof v['face'] === 'number' ? v['face'] : 0;
      const highlight = face > 0 && s - face >= 0 ? [s - face] : [];
      const range: [number, number] | null = s > 0 ? [Math.max(0, s - 6), s - 1] : null;
      return arrayViz(dp, { marks, highlight, range });
    }
    const rest = typeof v['rest'] === 'number' ? v['rest'] : input.n;
    const left = Array.from({ length: input.n + 1 }, (_, k) => k);
    const marks: Record<string, number> = { rest };
    const face = typeof v['face'] === 'number' ? v['face'] : 0;
    if (face > 0 && rest - face >= 0) marks['next'] = rest - face;
    return arrayViz(left, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count every roll sequence by recursion',
    idea: 'To make a total, the first roll is some face from 1 to 6 (no more than what is left); after it, count the ways to make the rest. Adding those counts over the faces counts every sequence once, but the same remainders are recounted many times.',
    watch: ['rest', 'face', 'count'],
    listing: `function solve({ n }) {
  function ways(rest) {
    if (rest === 0) return 1;
    let count = 0;
    for (let face = 1; face <= Math.min(6, rest); face++) {
      count = (count + ways(rest - face)) % 1000000007;
    }
    return count;
  }
  return ways(n);
}`,
    notes: [
      header,
      N(2, 'Defines ways(rest): how many roll sequences add up to exactly rest.', 'Counting for n splits into counting for smaller totals after the first roll.', 'It calls itself on rest - face for each allowed face.', 'A table filled from 0 upwards (the optimal approach) avoids recounting.', 'Writing a counting recurrence directly.'),
      N(3, 'A total of 0 is made in exactly one way: by rolling nothing more.', 'This ends every sequence that hit the target exactly; it counts as one finished sequence.', 'Returns 1 at once when rest is 0.', 'Returning 0 here would make every count 0.', 'The base case of every "count the ways to reach a total" recursion.'),
      N(4, 'Starts the count for this remainder at 0.', 'Each face adds its own sequences to it.', 'A plain running sum.', 'Collecting the counts in an array and adding them at the end is longer.', 'Summing over choices.'),
      N(5, 'Tries each face for the next roll, but never more than what is left.', 'A face bigger than rest would overshoot the target.', 'face runs from 1 to the smaller of 6 and rest.', 'Looping to 6 and skipping faces with an if gives the same result with more steps.', 'Enumerating the first move of a sequence.'),
      N(6, 'Adds the sequences that start with this face.', 'After rolling face, any sequence for rest - face completes it, and different faces give different sequences.', 'Calls ways(rest - face) and keeps the sum below 1,000,000,007.', 'Taking the remainder only at the end risks numbers too large to be exact for big n.', 'Sum rule for counting, with a modulus.'),
      N(8, 'Returns the number of sequences for this remainder.', 'Every possible first face has been counted.', 'count holds the sum modulo 1,000,000,007.', 'Returning the sequences themselves would blow up in size.', 'Finishing a counting recursion.'),
      N(10, 'Counts the sequences for the full target and returns that.', 'The question is about totals of exactly n.', 'Calls ways(n) once from the top.', 'Counting forward from 0 up to n is the same recursion in reverse.', 'Launching a top-down recursion from the goal.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Without memory the number of calls roughly doubles with each extra unit of n; the recursion is at most n calls deep.' },
  },
  optimal: {
    name: 'Fill a counting table from 0 up',
    idea: 'dp[s] is the number of sequences adding up to s. The last roll is a face from 1 to 6, so dp[s] is the sum of the six entries before it (fewer near the start). Filling s = 1, 2, …, n uses each entry only after it is final.',
    watch: ['s', 'face', 'total', 'dp'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  const dp = [1];
  for (let s = 1; s <= n; s++) {
    let total = 0;
    for (let face = 1; face <= 6 && face <= s; face++) {
      total = (total + dp[s - face]) % MOD;
    }
    dp.push(total);
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts grow exponentially, so the problem asks for them modulo this prime.', 'A constant used in every addition.', 'Writing the number inline in each sum is easy to mistype.', 'Any counting problem with a large answer.'),
      N(3, 'Starts the table with dp[0] = 1: one way to make 0 (roll nothing).', 'Every sequence ends by reaching 0 left over; this is the seed all counts grow from.', 'An array holding the base case; later counts are pushed on.', 'Starting with dp[1..6] filled by hand is longer and error-prone.', 'Seeding a counting DP.'),
      N(4, 'Visits each total s from 1 up to n.', 'dp[s] needs dp[s - 1] … dp[s - 6], which are already final.', 's runs upwards from 1 to n.', 'Going downwards would read counts not computed yet.', 'Ordering a DP so dependencies come first.'),
      N(5, 'Starts the count for total s at 0.', 'Each possible last face adds its share.', 'A plain running sum for this cell.', 'Using dp[s - 1] * 2 minus an old entry is a clever shortcut with its own edge cases.', 'Summing a DP cell over choices.'),
      N(6, 'Tries each face as the last roll, but only faces no bigger than s.', 'A last roll larger than s would need a negative total before it.', 'face runs from 1 while it is at most 6 and at most s.', 'Padding dp with zeros at negative indices would remove the second condition.', 'Scanning a fixed window of earlier DP cells.'),
      N(7, 'Adds the sequences that end with this face.', 'Any sequence for s - face followed by this face makes s, and different last faces give different sequences.', 'Adds dp[s - face] and reduces modulo MOD.', 'Reducing only at the end would overflow exact integers for large n.', 'Sum rule over the last step, with a modulus.'),
      N(9, 'Stores the finished count for total s.', 'Larger totals read it as dp[s - face].', 'push appends it at index s.', 'Keeping only the last six counts would save memory but hide the table.', 'Saving a finished DP cell.'),
      N(11, 'Returns the count for the full target.', 'dp[n] is the number of sequences adding up to n.', 'Reads the final table entry.', 'Returning total after the loop gives the same value for n ≥ 1.', 'Reading the goal cell of a DP table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n totals sums at most six earlier counts; the table keeps one count per total (six rolling values would make it O(1)).' },
  },
  teaching: {
    statement: 'You roll an ordinary six-sided die again and again, adding up the faces, and stop when the sum is exactly n. Count how many different roll sequences do this; order matters, so 1 then 2 and 2 then 1 are different. Because the count gets huge, return it modulo 1,000,000,007.',
    inputFormat: 'n: one whole number, the target sum (1 to 8 here).',
    outputFormat: 'One number: the count of ordered roll sequences, modulo 1,000,000,007.',
    intuition: 'Look at the last roll of a sequence: it is some face f from 1 to 6, and what came before adds up to n - f. So the count for n is the sum of the counts for n - 1, …, n - 6.',
    bruteForce: 'Recurse on the first roll: ways(rest) = sum of ways(rest - f) for f = 1..min(6, rest), with ways(0) = 1. Exponential, because remainders repeat.',
    optimal: 'Fill dp[0..n] upwards with dp[0] = 1 and dp[s] = dp[s-1] + … + dp[s-6] (terms that exist), modulo 10^9 + 7: O(n) time.',
    edgeCases: ['n = 1 → only one sequence: a single 1.', 'n ≤ 6 → the six-face limit never bites, and the count is 2^(n-1).', 'n = 7 → the first time the limit matters: 63 rather than 64.', 'n up to 1,000,000 in the original: the answer must be reduced modulo 10^9 + 7 at every step.'],
    mistakes: ['Starting with dp[0] = 0, which makes every count 0.', 'Counting unordered sets of faces (partitions) instead of ordered sequences.', 'Reading dp[s - face] with s - face negative.', 'Taking the modulus only at the end, after the numbers have lost precision.'],
    hints: ['Think about the last roll of a sequence that ends exactly on n.', 'How many ways are there to make a total of 0?'],
    interview: 'Say it is the "climbing stairs" recurrence with six step sizes. Mention the O(1)-memory version with six rolling values (or dp[s] = 2·dp[s-1] - dp[s-7]), and why the modulus is applied on every addition.',
  },
  examples: [
    { name: 'Small target', raw: { n: '3' }, why: 'Four sequences: 1+1+1, 1+2, 2+1 and 3.' },
    { name: 'Faces stop at 6', raw: { n: '7' }, why: 'The first total where a single roll cannot do it all: 63 sequences, not 64.' },
    { name: 'Smallest target', raw: { n: '1' }, why: 'Only one sequence: a single roll of 1.' },
    { name: 'Largest allowed here', raw: { n: '8' }, why: 'The largest target in these limits: 125 sequences.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX)) };
  },
});
