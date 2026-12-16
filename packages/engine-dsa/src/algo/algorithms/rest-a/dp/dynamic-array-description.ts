import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly m: number;
  readonly arr: number[];
}

const MAX_N = 5;
const MAX_M = 4;

const header = solveNote(
  'returns how many ways the unknown entries (the zeros) can be filled with values 1..m so that neighbours differ by at most 1, modulo 1,000,000,007',
  'n (the length), m (the largest allowed value) and arr (the known values, 0 where unknown)',
  'A plain function is enough; the counts per value are all the state needed.',
  'Restoring a damaged log of slowly changing readings, such as a level that moves by at most one step per tick.',
);

function picture(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const shown = Array.isArray(v['next']) ? (v['next'] as number[]) : dp;
    if (typeof v['v'] === 'number' && v['v'] < shown.length) marks['v'] = v['v'];
    const hl = typeof v['v'] === 'number' && Array.isArray(v['next']) ? [v['v'] - 1, v['v'], v['v'] + 1].filter((x) => x >= 0 && x < shown.length) : Object.values(marks);
    return arrayViz(shown, { marks, highlight: hl });
  }
  if (typeof v['i'] === 'number' && v['i'] < input.n) marks['i'] = v['i'];
  return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
}

export const dynamicArrayDescription = problem<In, number>({
  id: 'dynamic-array-description',
  title: 'Dynamic Array Description',
  source: restCredit(1128, 'Dynamic Array Description', [
    tufPage('dynamic-array-description', 'Dynamic Array Description'),
    page('CSES Problem Set: "Array Description" (a related statement)', 'https://cses.fi/problemset/task/1746', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1128'],
  fields: [
    { name: 'n', label: 'Length n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'm', label: 'Largest value m', hint: `A whole number from 1 to ${S(MAX_M)}. Every entry must end up between 1 and m.` },
    { name: 'arr', label: 'Array', hint: 'Exactly n whole numbers from 0 to m, separated by commas; 0 marks an unknown entry.' },
  ],
  limits: `n from 1 to ${S(MAX_N)}, m from 1 to ${S(MAX_M)}. (The original allows n up to 10^5 and m up to 100; these small limits keep the plain recursion inside the step budget and every count visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, MAX_M);
    if (!m.ok) return m;
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_N, lo: 0, hi: MAX_M });
    if (!a.ok) return a;
    if (a.input.length !== n.input) return err('arr', `n is ${S(n.input)}, so arr needs ${S(n.input)} numbers; ${S(a.input.length)} given.`);
    const big = a.input.find((x) => x > m.input);
    if (big !== undefined) return err('arr', `${S(big)} is bigger than m = ${S(m.input)}; known values must be 1 to m (0 for unknown).`);
    return { ok: true, input: { n: n.input, m: m.input, arr: a.input } };
  },
  oracle({ n, m, arr }) {
    let count = 0;
    const total = m ** n;
    for (let code = 0; code < total; code++) {
      const fill: number[] = [];
      let c = code;
      for (let i = 0; i < n; i++) {
        fill.push((c % m) + 1);
        c = Math.floor(c / m);
      }
      const keeps = fill.every((x, i) => arr[i] === 0 || arr[i] === x);
      const smooth = fill.every((x, i) => i === 0 || Math.abs(x - (fill[i - 1] ?? x)) <= 1);
      if (keeps && smooth) count++;
    }
    return count % 1000000007;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every value, position by position',
    idea: 'Walk the array from left to right. At each position try every value from 1 to m that agrees with the known entry and stays within 1 of the previous value, and count the complete arrays this produces. Without remembering results, the same suffixes are counted again and again.',
    watch: ['i', 'prev', 'v', 'total'],
    listing: `function solve({ n, m, arr }) {
  const MOD = 1000000007;
  function go(i, prev) {
    if (i === n) return 1;
    let total = 0;
    for (let v = 1; v <= m; v++) {
      if (arr[i] !== 0 && v !== arr[i]) continue;
      if (i > 0 && Math.abs(v - prev) > 1) continue;
      total = (total + go(i + 1, v)) % MOD;
    }
    return total;
  }
  return go(0, 0);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The real counts grow far past what fits in a 64-bit integer, so they are kept modulo this prime.', 'Every sum below is reduced with % MOD.', 'Any large prime would work; this one is what the problem asks for.', 'Counting problems whose answers explode in size.'),
      N(3, 'Defines go(i, prev): ways to fill positions i..n-1 when position i-1 holds prev.', 'Only the previous value limits the next one, so it is all the call needs.', 'The helper sees n, m and arr from the enclosing solve.', 'Passing the whole partial array would carry information nobody reads.', 'Recursive counting where only the last choice matters.'),
      N(4, 'Stops when every position is filled.', 'A complete, valid array counts as exactly one way.', 'Returns 1 as soon as i reaches n.', 'Returning 0 here would make every count zero.', 'The base case of a counting recursion.'),
      N(5, 'Starts this call\'s count at zero.', 'The ways from each allowed value are added into it.', 'A plain number that grows in the loop.', 'Building a list of arrays would count them but use far more memory.', 'Summing the answers of sub-problems.'),
      N(6, 'Tries each value v from 1 to m for position i.', 'Any of them might be valid; the checks below filter them.', 'v runs from 1 up to m inclusive.', 'Trying only prev - 1 to prev + 1 is faster but hides the rule being checked.', 'Enumerating the choices for one slot.'),
      N(7, 'Skips v when position i is known and holds something else.', 'Known entries must keep their value.', 'arr[i] is 0 for unknown, so only non-zero entries restrict v.', 'Handling known positions in a separate branch works but repeats the neighbour check.', 'Respecting fixed cells while filling the rest.'),
      N(8, 'Skips v when it is more than 1 away from the previous value.', 'Neighbours may differ by at most 1.', 'Position 0 has no previous value, so the test only applies from i = 1.', 'Using prev = 0 as "none" without the i > 0 test would wrongly forbid values above 1 at the start.', 'Checking a constraint between neighbouring choices.'),
      N(9, 'Adds the ways to finish the array after choosing v.', 'Each valid v leads to its own family of complete arrays.', 'Recurse on position i + 1 with v as the new previous value, then reduce modulo MOD.', 'Memoising go(i, prev) would make this the DP; without it the same calls repeat.', 'The recursive step of a counting search.'),
      N(11, 'Returns the number of ways for this suffix.', 'The caller adds it to its own total.', 'total already holds the modular sum.', 'Returning an array of fillings would answer a different question.', 'Passing a sub-count back up the recursion.'),
      N(13, 'Counts the ways for the whole array.', 'Position 0 has no left neighbour; prev = 0 is a placeholder that the i > 0 test ignores.', 'Calls go(0, 0) and returns its answer.', 'Looping over the first value here would split the work in two places.', 'Starting a recursion from the first position.'),
    ],
    complexity: { time: 'O(3ⁿ · m)', space: 'O(n)', reason: 'After the first position each call has at most 3 valid next values, each call loops over m values, and the recursion is n deep.' },
  },
  optimal: {
    name: 'Count per value, one position at a time',
    idea: 'Let dp[v] be the number of valid ways to fill up to the current position with that position equal to v. The next position can be v only if the previous one was v - 1, v or v + 1, so next[v] is the sum of those three counts (and 0 if v contradicts a known entry).',
    watch: ['dp', 'i', 'v', 'next', 'total'],
    listing: `function solve({ n, m, arr }) {
  const MOD = 1000000007;
  let dp = new Array(m + 2).fill(0);
  for (let v = 1; v <= m; v++) {
    if (arr[0] === 0 || arr[0] === v) dp[v] = 1;
  }
  for (let i = 1; i < n; i++) {
    const next = new Array(m + 2).fill(0);
    for (let v = 1; v <= m; v++) {
      if (arr[i] !== 0 && arr[i] !== v) continue;
      next[v] = (dp[v - 1] + dp[v] + dp[v + 1]) % MOD;
    }
    dp = next;
  }
  let total = 0;
  for (let v = 1; v <= m; v++) {
    total = (total + dp[v]) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts grow exponentially with n, so they are stored modulo this prime.', 'Every addition below is reduced with % MOD.', 'BigInt would keep exact counts but the problem asks for the remainder.', 'Any DP that counts arrangements.'),
      N(3, 'Makes dp with slots 0..m+1, all zero.', 'Slots 0 and m+1 are padding that stay 0, so dp[v - 1] and dp[v + 1] never need a bounds check.', 'new Array(m + 2).fill(0) gives m + 2 zeros.', 'Without padding, v = 1 and v = m would need special cases.', 'Sentinel cells around a DP row.'),
      N(4, 'Visits each value v for the first position.', 'The first position has no left neighbour, so only its own known value limits it.', 'v runs from 1 to m.', 'Starting the main loop at i = 0 with a fake row would also work but is harder to read.', 'Setting up the base row of a DP.'),
      N(5, 'Gives value v one way at position 0 if it is allowed.', 'An unknown first entry can be any value; a known one only itself.', 'dp[v] becomes 1 when arr[0] is 0 or equals v.', 'Writing two separate ifs for known and unknown says the same thing longer.', 'The base case of a position-by-value DP.'),
      N(7, 'Moves on to position i.', 'Each row of counts is built from the row before it.', 'i runs from 1 to n - 1.', 'Recursion with memo visits the same states in a different order.', 'The outer loop of a row-by-row DP.'),
      N(8, 'Makes an empty row of counts for position i.', 'The old row is still needed while the new one is filled.', 'Another padded array of m + 2 zeros.', 'Updating dp in place would mix old and new counts.', 'Rolling two rows of a DP table.'),
      N(9, 'Visits each value v for position i.', 'Each value gets its own count.', 'v runs from 1 to m.', 'Only values allowed at position i matter; the skip below handles the rest.', 'Filling one row of a DP.'),
      N(10, 'Skips v when position i is known and holds another value.', 'next[v] must stay 0: no valid array has v there.', 'Known entries are non-zero, so unknown positions never skip.', 'Zeroing next[v] afterwards would do the same with an extra pass.', 'Enforcing fixed cells in a DP.'),
      N(11, 'Counts arrays ending in v at position i.', 'The previous value must be v - 1, v or v + 1, and each of those counts extends by v.', 'Sums the three neighbours in the old row and reduces modulo MOD.', 'A loop over all previous values with an |difference| test is the same in O(m) instead of O(1).', 'Transitions that only look at neighbouring states.'),
      N(13, 'Makes the new row the current one.', 'The next position only needs this row.', 'dp now points at next; the old row is dropped.', 'Keeping the whole n × m table would allow listing the arrays but costs more memory.', 'Rolling-array memory saving.'),
      N(15, 'Starts the final sum at zero.', 'The answer is the number of valid arrays, whatever value they end in.', 'A plain running number that the loop below grows.', 'dp.reduce would add the padding slots too, which are zero anyway.', 'Combining the last row of a DP.'),
      N(16, 'Visits each value v of the last position.', 'Every ending value is a separate group of valid arrays.', 'v runs from 1 to m.', 'Summing the whole padded row would also work.', 'Reading the answer off the last DP row.'),
      N(17, 'Adds the arrays that end in v.', 'Groups with different last values never overlap, so their counts add up.', 'Adds dp[v] and reduces modulo MOD.', 'Reducing only at the end could overflow in fixed-width languages.', 'Summing a DP row under a modulus.'),
      N(19, 'Returns the number of valid fillings.', 'Every valid array was counted exactly once by its last value.', 'total is already reduced.', 'Returning dp would show the counts per ending value instead.', 'The end of a counting DP.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(m)', reason: 'Each of the n positions fills m counts, each from three neighbours; only two rows of m + 2 numbers are kept.' },
  },
  teaching: {
    statement: 'An array of length n should hold whole numbers from 1 to m, and any two neighbouring entries may differ by at most 1. Some entries are known; the unknown ones are written as 0. Count how many ways the unknown entries can be filled in so that the rules hold. Give the count modulo 1,000,000,007.',
    inputFormat: 'n: the length. m: the largest allowed value. arr: n numbers, each 0 (unknown) or a known value from 1 to m.',
    outputFormat: 'One number: the count of valid fillings modulo 1,000,000,007 (0 if the known values already break the rule).',
    intuition: 'Whether a value fits at a position depends only on the value just before it. So for each position, count how many valid prefixes end in each value; the next position\'s count for v is the sum of the counts for v - 1, v and v + 1.',
    bruteForce: 'Recursively try every value at every position and count complete arrays: exponential in n, because the same suffixes are re-counted.',
    optimal: 'A DP over (position, value) with a rolling row: O(n · m) time and O(m) memory.',
    edgeCases: ['n = 1 with an unknown entry → m ways; with a known entry → 1 way.', 'm = 1 → every entry must be 1: one way if no known value says otherwise.', 'Known neighbours that differ by 2 or more → no way at all, answer 0.', 'With n up to 100,000 the exponential search is hopeless; the O(n · m) DP is required.'],
    mistakes: ['Forgetting that the first position has no left neighbour (using prev = 0 and rejecting values above 1).', 'Updating the counts in place, so a new count is used in the same row.', 'Reading dp[v - 1] or dp[v + 1] outside the array at v = 1 or v = m instead of padding.', 'Forgetting the modulus on each addition.'],
    hints: ['What is the only thing about the prefix that limits the next value?', 'If you know how many valid prefixes end in each value, how do you get the counts for one more position?'],
    interview: 'Clarify the range of values, the "at most 1" rule and the modulus. Start with the recursion, notice the repeated (position, previous value) states, then turn them into a table and keep only one row.',
  },
  examples: [
    { name: 'One gap between equal values', raw: { n: '3', m: '3', arr: '2, 0, 2' }, why: 'The middle may be 1, 2 or 3, all within 1 of 2: three ways.' },
    { name: 'Everything unknown', raw: { n: '4', m: '3', arr: '0, 0, 0, 0' }, why: 'Every position is free; the counts spread across all values.' },
    { name: 'Impossible known values', raw: { n: '3', m: '4', arr: '1, 0, 4' }, why: '1 and 4 are two positions apart but differ by 3, so no middle value works: 0.' },
    { name: 'Smallest case', raw: { n: '1', m: '1', arr: '0' }, why: 'n = 1 and m = 1: the only array is [1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const m = randInt(rand, 1, MAX_M);
    const arr = Array.from({ length: n }, () => (rand() < 0.5 ? 0 : randInt(rand, 1, m)));
    return { n: S(n), m: S(m), arr: arr.join(', ') };
  },
});
