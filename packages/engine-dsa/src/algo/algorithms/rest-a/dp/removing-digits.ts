import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const MAX = 25;

const header = solveNote(
  'returns the fewest moves that bring n down to 0, where one move subtracts one of the current number\'s non-zero digits',
  'n, the starting number',
  'A plain function is enough; the recursive helper only needs the number that is left.',
  'Shortest-sequence questions where the moves allowed depend on the current state.',
);

export const removingDigits = problem<In, number>({
  id: 'removing-digits',
  title: 'Removing Digits',
  source: restCredit(1117, 'Removing Digits', [
    tufPage('removing-digits', 'Removing Digits'),
    page('CSES Problem Set: "Removing Digits" (a similar statement)', 'https://cses.fi/problemset/task/1637', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1117'],
  fields: [{ name: 'n', label: 'Starting number n', hint: `A whole number from 1 to ${String(MAX)}.` }],
  limits: `n from 1 to ${String(MAX)}. (The original allows n up to 1,000,000; ${String(MAX)} keeps the plain recursion inside the step budget while still giving two-digit numbers with a 0 digit.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const dist = new Map<number, number>([[n, 0]]);
    const queue = [n];
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head] ?? 0;
      const here = dist.get(cur) ?? 0;
      if (cur === 0) return here;
      for (const ch of new Set(String(cur).split(''))) {
        const next = cur - Number(ch);
        if (Number(ch) > 0 && !dist.has(next)) {
          dist.set(next, here + 1);
          queue.push(next);
        }
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const d = typeof v['d'] === 'number' ? v['d'] : 0;
    if (Array.isArray(v['dp'])) {
      const dp = v['dp'] as number[];
      const at = typeof v['v'] === 'number' ? v['v'] : -1;
      const marks: Record<string, number> = {};
      if (at >= 0 && at < dp.length) marks['v'] = at;
      const highlight = at >= 0 && d > 0 && at - d >= 0 && at - d < dp.length ? [at - d] : [];
      return arrayViz(dp, { marks, highlight, settled: dp.map((_, k) => k) });
    }
    const rest = typeof v['rest'] === 'number' ? v['rest'] : input.n;
    const line = Array.from({ length: input.n + 1 }, (_, k) => k);
    const marks: Record<string, number> = { rest };
    if (d > 0 && rest - d >= 0) marks['next'] = rest - d;
    return arrayViz(line, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every digit by recursion',
    idea: 'From a number, each non-zero digit gives one possible move. The fewest moves from here is one more than the fewest moves from the best number reached. Plain recursion recomputes the same numbers again and again.',
    watch: ['rest', 'x', 'd', 'best'],
    listing: `function solve({ n }) {
  function steps(rest) {
    if (rest === 0) return 0;
    let best = Infinity;
    let x = rest;
    while (x > 0) {
      const d = x % 10;
      x = Math.floor(x / 10);
      if (d > 0) {
        best = Math.min(best, 1 + steps(rest - d));
      }
    }
    return best;
  }
  return steps(n);
}`,
    notes: [
      header,
      N(2, 'Defines steps(rest): the fewest moves that take rest down to 0.', 'The answer for a number depends only on the answers for the numbers one move away.', 'It calls itself on rest - d for every non-zero digit d of rest.', 'A table filled from 0 upwards (the optimal approach) avoids repeated work.', 'Turning a "fewest moves" rule straight into a recurrence.'),
      N(3, 'Zero needs no more moves, so it returns 0.', 'Every chain of moves ends here; without it the recursion never stops.', 'Returns at once when rest is exactly 0.', 'Stopping at single digits (one move each) also works but is one more rule.', 'The base case of a minimum-moves recursion.'),
      N(4, 'Starts the best count for this number at Infinity.', 'Any real move count is smaller, so the first digit tried always replaces it.', 'Infinity is larger than every number in JavaScript.', 'Starting at rest also works, since subtracting 1s never takes more moves than that.', 'A running minimum with a sentinel.'),
      N(5, 'Copies rest into x so its digits can be peeled off.', 'rest itself is still needed to compute rest - d for each digit.', 'A plain copy; x shrinks while rest stays fixed.', 'Turning rest into a string and reading characters is the other common way.', 'Reading the digits of a number one at a time.'),
      N(6, 'Keeps going while x still has digits left.', 'Each pass handles one digit of the number.', 'x loses its last digit every pass, so the loop ends after as many passes as digits.', 'A for loop over the characters of String(rest) does the same.', 'The digit-peeling loop.'),
      N(7, 'Takes the last digit of x as d.', 'd is the amount this move would subtract.', 'x % 10 is the remainder after dividing by ten: the units digit.', 'Reading characters of a string gives digits most significant first; the order does not matter here.', 'Extracting the units digit.'),
      N(8, 'Drops that last digit from x.', 'The next pass must look at the next digit to the left.', 'Math.floor(x / 10) removes the units digit.', 'Integer division with | 0 also works for small numbers.', 'Shifting a number right by one decimal place.'),
      N(9, 'Checks that the digit is not 0.', 'Subtracting 0 would not change the number and the recursion would loop forever.', 'A single comparison with 0.', 'Collecting digits into a Set first would also drop repeated digits.', 'Skipping moves that make no progress.'),
      N(10, 'Tries subtracting d and keeps the smaller move count.', 'One move now plus the fewest moves from rest - d is the cost of choosing this digit.', 'Calls steps(rest - d), adds 1, and takes the minimum with best.', 'Remembering results in a Map (memoisation) would make each number solved once.', 'Minimising over choices in a recursion.'),
      N(13, 'Returns the fewest moves found for rest.', 'Every non-zero digit has been tried as the first move.', 'best holds the smallest 1 + steps(rest - d).', 'Returning the sequence of moves would need the choices recorded too.', 'Finishing a minimum-moves recursion.'),
      N(15, 'Solves for the starting number and returns it.', 'The question asks about n itself.', 'Calls steps(n) once from the top.', 'Starting from 0 and counting upwards is the table version of the same idea.', 'Launching a top-down recursion from the goal.'),
    ],
    complexity: { time: 'O(c^n)', space: 'O(n)', reason: 'Exponential for some constant c > 1: without memory each number branches into up to as many calls as it has non-zero digits, and the same values are solved repeatedly; the recursion depth is at most n.' },
  },
  optimal: {
    name: 'Fill a table of move counts from 0 up',
    idea: 'dp[v] is the fewest moves from v to 0. A move from v lands on a smaller number, so filling v = 1, 2, …, n in order means every dp[v - d] is already final when dp[v] needs it.',
    watch: ['v', 'x', 'd', 'best', 'dp'],
    listing: `function solve({ n }) {
  const dp = [0];
  for (let v = 1; v <= n; v++) {
    let best = Infinity;
    let x = v;
    while (x > 0) {
      const d = x % 10;
      x = Math.floor(x / 10);
      if (d > 0) {
        best = Math.min(best, dp[v - d] + 1);
      }
    }
    dp.push(best);
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Starts the table with dp[0] = 0.', 'Zero is already reached, so it needs no moves; every other count builds on it.', 'An array holding the base case; later counts are pushed on in order.', 'new Array(n + 1).fill(Infinity) with dp[0] = 0 works too.', 'Seeding a bottom-up DP.'),
      N(3, 'Visits every value v from 1 up to n.', 'dp[v] reads only smaller values, which are already filled.', 'v runs upwards one at a time.', 'Going downwards from n would read values not computed yet.', 'Ordering a DP so each cell depends only on earlier ones.'),
      N(4, 'Starts the best count for v at Infinity.', 'The first usable digit will replace it.', 'Infinity is larger than every real count.', 'dp[v - 1] + 1 is also a valid start, since v always has a non-zero digit.', 'A running minimum per DP cell.'),
      N(5, 'Copies v into x to read its digits.', 'v is still needed to index dp[v - d].', 'A plain copy that the loop shrinks.', 'String(v) and its characters give the same digits.', 'Reading the digits of a number.'),
      N(6, 'Keeps going while x still has digits.', 'Each pass looks at one digit of v.', 'x loses its last digit every pass.', 'A loop over the characters of a string does the same.', 'The digit-peeling loop.'),
      N(7, 'Takes the units digit of x as d.', 'd is one amount v may subtract in a single move.', 'x % 10 is the units digit.', 'Any order of digits gives the same minimum.', 'Extracting the units digit.'),
      N(8, 'Drops the units digit from x.', 'The next pass needs the next digit to the left.', 'Math.floor(x / 10) removes it.', 'Integer division with | 0 also works for small numbers.', 'Shifting a number right by one decimal place.'),
      N(9, 'Checks that the digit is not 0.', 'Subtracting 0 makes no progress and would read dp[v], which is not ready.', 'A single comparison with 0.', 'Skipping 0 with continue is the same check in another form.', 'Skipping moves that make no progress.'),
      N(10, 'Compares moving by d with the best so far.', 'One move to v - d plus the known fewest moves from there is a candidate.', 'Reads dp[v - d], adds 1, keeps the minimum.', 'Recomputing that count by recursion is the brute force this table replaces.', 'The transition of a minimum-moves DP.'),
      N(13, 'Stores the fewest moves for v at the end of the table.', 'Later values may land on v and will read it.', 'push puts it at index v, since the table already holds 0 … v - 1.', 'dp[v] = best is the same with a pre-sized array.', 'Writing a finished DP cell.'),
      N(15, 'Returns the fewest moves for n.', 'Every value up to n is filled, so dp[n] is final.', 'Reads the last cell of the table.', 'Keeping only a few recent cells is not possible here, since a move can jump back by up to 9.', 'Reading the answer from a filled DP table.'),
    ],
    complexity: { time: 'O(n · log n)', space: 'O(n)', reason: 'Each of the n values looks at its digits, about log10(v) of them; the table holds n + 1 counts.' },
  },
  teaching: {
    statement: 'You start with a positive whole number n. In one move you pick any non-zero digit of the current number and subtract it. Find the smallest number of moves that brings the number to exactly 0.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'One number: the fewest moves needed to reach 0.',
    intuition: 'Every move makes the number smaller, so the answer for a number only depends on answers for smaller numbers. Work those out first, from 0 upwards, and each new number just tries its digits and looks up where they land.',
    bruteForce: 'Recursively try every non-zero digit at every number and take the minimum: correct but exponential, because the same numbers are reached by many different routes.',
    optimal: 'A table dp[0..n] filled upwards: dp[v] = 1 + the minimum of dp[v - d] over the non-zero digits d of v. O(n log n) time, O(n) memory.',
    edgeCases: ['n = 1 → one move (subtract 1).', 'A single-digit n always takes exactly one move: subtract itself.', 'Numbers with a 0 digit, like 10 or 30: the 0 is not a legal move.', 'For n near 1,000,000 a quadratic or exponential method is far too slow; the table is linear in n.'],
    mistakes: ['Allowing the digit 0, which makes the recursion loop forever.', 'Always subtracting 1, which is legal but far from the fewest moves.', 'Filling the table downwards, reading values that are not computed yet.'],
    hints: ['After one move, what kind of number are you left with, and could its answer already be known?', 'If you knew the fewest moves for every number below v, how would you get v\'s?'],
    interview: 'Point out that every move decreases the number, so the states form a DAG and a bottom-up table works. Mention that subtracting the largest digit each time is a known greedy that also gives the minimum here, but the DP is the version you can argue for directly.',
  },
  examples: [
    { name: 'Two digits, choices matter', raw: { n: '24' }, why: 'From 24 the moves are 2 or 4; the shortest route keeps taking the larger digit: 24 → 20 → 18 → 10 → 9 → 0, five moves.' },
    { name: 'A zero digit is skipped', raw: { n: '10' }, why: 'The 0 of 10 is not a move, so the only first move is to 9, then 9 → 0: two moves.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'The edge case n = 1: a single move.' },
    { name: 'Upper limit', raw: { n: '25' }, why: 'The largest allowed n here; the plain recursion is already close to its step budget.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 9) : randInt(rand, 1, MAX);
    return { n: S(n) };
  },
});
