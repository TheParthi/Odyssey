import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly digitSum: number[];
}

const MOD = 1_000_000_007;
const POOL: number[] = [0, 1, 2, 29, 30, 31];

const header = solveNote(
  'counts the non-decreasing arrays of numbers from 0 to 5000 whose i-th entry has digit sum digitSum[i], modulo 1e9+7',
  'digitSum',
  'A plain function plus one helper keeps the counting visible.',
  'Counting sorted sequences where each slot has its own set of allowed values.',
);

const LISTS = 'const lists = digitSum.map((t) => Array.from({ length: 5001 }, (_, v) => v).filter((v) => String(v).split(\'\').reduce((acc, c) => acc + Number(c), 0) === t));';

const listsNote = (line: number) =>
  N(
    line,
    'Lists, for every position, the numbers 0 to 5000 with the required digit sum.',
    'Only those numbers may stand at that position, so the counting works on these lists alone.',
    'For each target t it scans 0..5000 once and keeps the numbers whose digits add up to t, already in increasing order.',
    'Generating the numbers digit by digit is faster but much longer to write.',
    'Precomputing the allowed values of each slot.',
  );

export const nonDecreasingArraysWithGivenDigitSums = problem<In, number>({
  id: 'non-decreasing-arrays-with-given-digit-sums',
  title: 'Non Decreasing Arrays With Given Digit Sums',
  source: restCredit(1337, 'Non Decreasing Arrays With Given Digit Sums', [
    page('TakeUForward practice page: "Non Decreasing Arrays With Given Digit Sums"', 'https://takeuforward.org/practice/dsa/non-decreasing-arrays-with-given-digit-sums'),
  ]),
  family: 'dp',
  catalogueIds: ['t1337'],
  fields: [{ name: 'digitSum', label: 'Digit sums', hint: '1 to 3 whole numbers from 0 to 50, each at most 2 or at least 29, separated by commas.' }],
  limits: '1–3 targets, each 0–2 or 29–50. (The original allows 1000 targets from 0 to 50; small and large digit sums keep the lists of matching numbers short enough to follow every choice of the brute force.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['digitSum'], 'digitSum', { min: 1, max: 3, lo: 0, hi: 50 });
    if (!a.ok) return a;
    for (const t of a.input) if (t > 2 && t < 29) return err('digitSum', `${S(t)} is not allowed here: use 0–2 or 29–50 so the lists of matching numbers stay short.`);
    return { ok: true, input: { digitSum: a.input } };
  },
  oracle({ digitSum }) {
    const sums: number[] = [];
    for (let v = 0; v <= 5000; v++) {
      let s = 0;
      for (let x = v; x > 0; x = Math.floor(x / 10)) s += x % 10;
      sums.push(s);
    }
    let f: number[] = Array.from({ length: 5001 }, (): number => 0);
    for (let v = 0; v <= 5000; v++) if (sums[v] === digitSum[0]) f[v] = 1;
    for (let i = 1; i < digitSum.length; i++) {
      const g: number[] = Array.from({ length: 5001 }, (): number => 0);
      let running = 0;
      for (let v = 0; v <= 5000; v++) {
        running = (running + (f[v] ?? 0)) % MOD;
        if (sums[v] === digitSum[i]) g[v] = running;
      }
      f = g;
    }
    return f.reduce((a, b) => (a + b) % MOD, 0);
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    if (Array.isArray(v['cur'])) {
      const cur = v['cur'] as number[];
      const at = Array.isArray(v['next']) ? (v['next'] as number[]).length : 0;
      return arrayViz(cur.length === 0 ? [-1] : cur, { marks: at < cur.length ? { value: at } : {}, highlight: at < cur.length ? [at] : [] });
    }
    if (Array.isArray(v['lists']) && typeof v['pos'] === 'number') {
      const lists = v['lists'] as number[][];
      const pos = v['pos'];
      const row = lists[pos];
      if (row !== undefined && row.length > 0) {
        const at = typeof v['value'] === 'number' ? row.indexOf(v['value']) : -1;
        return arrayViz(row, { marks: at >= 0 ? { value: at } : {}, highlight: at >= 0 ? [at] : [] });
      }
    }
    return arrayViz(input.digitSum, { marks: {}, highlight: [] });
  },
  brute: {
    name: 'Choose the values one position at a time',
    idea: 'List the numbers 0..5000 with each required digit sum. Then fill the array left to right with a recursive search: at each position try every allowed value that is at least the previous one, and count the complete arrays. The count can be huge, so this only works for tiny inputs.',
    watch: ['lists', 'pos', 'low', 'ways', 'value'],
    listing: `function solve({ digitSum }) {
  ${LISTS}
  return place(lists, 0, 0) % 1000000007;
}
function place(lists, pos, low) {
  if (pos === lists.length) return 1;
  let ways = 0;
  for (const value of lists[pos]) {
    if (value >= low) ways += place(lists, pos + 1, value);
  }
  return ways;
}`,
    notes: [
      header,
      listsNote(2),
      N(3, 'Counts all arrays starting at position 0 with no lower bound.', 'The first value may be anything allowed, and 0 is below every number.', 'place does the search; % 1000000007 applies the required modulus.', 'Taking the modulus inside the search is needed for big counts; tiny inputs do not reach it.', 'Starting a recursive count.'),
      N(5, 'Declares place, which counts the ways to fill positions pos onward with values of at least low.', 'The only thing the past decides is the smallest value allowed next.', 'lists is passed along so the helper needs nothing global.', 'Passing the whole partial array would also work but is not needed.', 'A recursive count with a small state.'),
      N(6, 'Counts one finished array when every position is filled.', 'Reaching past the last position means a valid array was built.', 'A single-line if returns 1.', 'Collecting the arrays would cost memory just to count them.', 'Base case of a counting recursion.'),
      N(7, 'Starts this call\'s count at zero.', 'Each allowed value adds the ways that follow it.', 'ways is local to this call.', 'A shared counter would also work but hides the structure.', 'Summing over choices.'),
      N(8, 'Tries each allowed value for this position.', 'Any number with the right digit sum might be used here.', 'for...of walks the precomputed list for pos.', 'Binary searching the first value ≥ low would skip the failing ones.', 'Branching over choices.'),
      N(9, 'Uses the value only if it keeps the array non-decreasing.', 'A value below low would break arr[i] ≥ arr[i - 1].', 'When allowed, the rest is counted with value as the new lower bound.', 'Filtering the list once per call reads the same but builds a new array.', 'Pruning a search by a constraint.'),
      N(11, 'Returns how many arrays complete from this position.', 'The caller adds this to its own count.', 'ways is the sum over all allowed values.', 'Memoising on (pos, low) would make this the dynamic programming solution.', 'Returning a count from recursion.'),
    ],
    complexity: { time: 'O(V·n + answer)', space: 'O(V + n)', reason: 'Building the lists scans V = 5001 numbers per position; the search then visits every valid array (and its prefixes) once, with recursion depth n.' },
  },
  optimal: {
    name: 'Running prefix sums over two sorted lists',
    idea: 'Let ways[x] be the number of valid prefixes ending with the value x of the current list. The next list\'s value y can follow every earlier value at most y, so its count is the sum of ways over those values. Both lists are sorted, so one pointer walking the previous list and a running sum give every count in a single pass.',
    watch: ['MOD', 'lists', 'prev', 'ways', 'cur', 'next', 'j', 'acc', 'value'],
    listing: `function solve({ digitSum }) {
  const MOD = 1000000007;
  ${LISTS}
  let prev = [-1];
  let ways = [1];
  for (const cur of lists) {
    const next = [];
    let j = 0;
    let acc = 0;
    for (const value of cur) {
      while (j < prev.length && prev[j] <= value) {
        acc = (acc + ways[j]) % MOD;
        j++;
      }
      next.push(acc);
    }
    prev = cur;
    ways = next;
  }
  return ways.reduce((a, b) => (a + b) % MOD, 0);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1e9 + 7.', 'The number of arrays can be astronomically large, so counts are kept modulo this prime.', 'Every addition below is followed by % MOD.', 'BigInt avoids the modulus but is slow and not what is asked.', 'Counting problems with large answers.'),
      listsNote(3),
      N(4, 'Starts with one imaginary previous value, -1.', 'Every first value is at least -1, so the first position has no real lower bound.', 'A one-element list stands for "before the array starts".', 'A special case for position 0 would do the same with more code.', 'Seeding a DP with a sentinel.'),
      N(5, 'Gives that imaginary start exactly one way.', 'There is one empty prefix to extend.', 'ways[k] lines up with prev[k].', 'Starting with ways of the first list set to 1 each is the same thing.', 'Base case of a counting DP.'),
      N(6, 'Moves to the next position\'s list of allowed values.', 'The counts for this position depend only on the previous position.', 'for...of walks the lists left to right.', 'A full table over all positions is not needed; two rows are enough.', 'Rolling DP rows.'),
      N(7, 'Starts the counts for this position.', 'next[k] will be the number of valid prefixes ending with cur[k].', 'It is filled in the same order as cur.', 'Filling a 5001-slot array per position also works, as the check oracle does.', 'Building the next DP row.'),
      N(8, 'Puts the pointer j at the start of the previous list.', 'j marks the first previous value not yet added to the running sum.', 'It only moves forward during this position.', 'Restarting j for every value would cost |prev| per value.', 'Two-pointer merge of sorted lists.'),
      N(9, 'Starts the running sum at zero.', 'acc will hold the ways of every previous value at most the current value.', 'It only grows as value grows.', 'Recomputing the sum for each value would be quadratic.', 'Prefix sums built on the fly.'),
      N(10, 'Takes each allowed value of this position, smallest first.', 'Its count is the sum of ways for previous values it can follow.', 'cur is sorted because the lists were built in increasing order.', 'Unsorted lists would need sorting first.', 'Sweeping sorted values.'),
      N(11, 'Adds in previous values while they do not exceed this value.', 'Those are exactly the values this one may follow (equal is allowed).', 'The test stops at the first previous value bigger than value.', 'Using < instead of <= would forbid equal neighbours.', 'Advancing a pointer through a sorted list.'),
      N(12, 'Adds that previous value\'s ways to the running sum.', 'Every prefix ending there can be extended by the current value.', 'The sum is reduced modulo MOD to stay small.', 'Skipping the modulus would overflow for long inputs.', 'Accumulating a prefix sum.'),
      N(13, 'Moves the pointer past the value just added.', 'It is now part of acc for this and every larger value.', 'j grows by one and never moves back.', 'Nothing simpler.', 'Advancing a two-pointer sweep.'),
      N(15, 'Stores the count for this value.', 'acc is the number of valid prefixes ending with value.', 'next lines up with cur position by position.', 'Storing it in a map keyed by value would work too.', 'Writing a DP cell.'),
      N(17, 'Makes the current list the previous one.', 'The next position compares against these values.', 'prev now refers to cur.', 'Keeping all lists is unnecessary once this row is done.', 'Rolling DP rows.'),
      N(18, 'Makes the new counts the previous counts.', 'ways and prev must stay aligned for the next position.', 'ways now refers to next.', 'Swapping two fixed arrays would also work.', 'Rolling DP rows.'),
      N(20, 'Adds up the counts of the last position.', 'Every valid array ends with one of the last list\'s values.', 'reduce sums them modulo MOD; an empty list gives 0.', 'Keeping a running total during the last pass works too.', 'Reading the answer from the final DP row.'),
    ],
    complexity: { time: 'O(n·V)', space: 'O(V)', reason: 'Building each position\'s list scans V = 5001 numbers; the two-pointer pass over two lists costs no more than their lengths.' },
  },
  teaching: {
    statement: 'You are given a list digitSum of length n. Count the arrays arr of length n such that every entry is a whole number from 0 to 5000, the array never decreases (arr[i] ≥ arr[i - 1], equal neighbours allowed), and the digits of arr[i] add up to exactly digitSum[i]. Return the count modulo 1,000,000,007.',
    inputFormat: 'digitSum: n whole numbers (here 1–3 of them, each 0–2 or 29–50).',
    outputFormat: 'One number: how many arrays qualify, modulo 1,000,000,007.',
    intuition: 'Only numbers with the right digit sum can sit in each slot, and there are few of them. If you know, for each candidate of the previous slot, how many valid prefixes end there, then a candidate y of the next slot extends all prefixes ending at values ≤ y. Sorted candidates turn that into a running sum.',
    bruteForce: 'Recursively choose a value for each slot that is at least the previous one, counting complete arrays: the work grows with the answer itself.',
    optimal: 'Rolling DP over the sorted candidate lists with a two-pointer running sum: O(n·5001) time, O(5001) memory.',
    edgeCases: ['A single target → the answer is just how many numbers up to 5000 have that digit sum.', 'A target above 31 → nothing up to 5000 reaches it (4999 gives the maximum 31), so the answer is 0.', 'Digit sum 0 → only the number 0, which then forces every earlier entry to be 0 too.', 'A later slot whose candidates are all smaller than an earlier slot\'s → answer 0.'],
    mistakes: ['Using < instead of <=, which wrongly forbids equal neighbours.', 'Forgetting the modulus while summing.', 'Resetting the pointer for every value, turning the sweep quadratic.'],
    hints: ['What is the largest digit sum of a number up to 5000?', 'For a fixed value y in slot i, which values of slot i - 1 can come before it?', 'Both candidate lists are sorted; what does that let a running sum do?'],
    interview: 'Point out that the values are bounded (0 to 5000), so precomputing digit sums is cheap. The DP state "last value" is natural; the improvement is the prefix sum over sorted candidates, which removes the inner loop.',
  },
  examples: [
    { name: 'One slot, digit sum 1', raw: { digitSum: '1' }, why: 'The smallest length: 1, 10, 100 and 1000 qualify, so 4.' },
    { name: 'Later slot too small', raw: { digitSum: '1, 0' }, why: 'The second entry must be 0, but the first is at least 1, so no array works.' },
    { name: 'Two small sums', raw: { digitSum: '2, 1' }, why: 'Pairs like (2, 10) and (11, 100) work, (20, 10) does not; the running sum counts them.' },
    { name: 'Large digit sums', raw: { digitSum: '29, 30, 31' }, why: 'Only a handful of big numbers fit; the last slot must be 4999.' },
    { name: 'Impossible target', raw: { digitSum: '1, 40' }, why: 'No number up to 5000 has digit sum 40, so the count is 0.' },
    { name: 'Three equal sums', raw: { digitSum: '2, 2, 2' }, why: 'Ten candidates per slot give many non-decreasing choices to count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 3);
    const digitSum = Array.from({ length: n }, (): number => (rand() < 0.15 ? randInt(rand, 32, 50) : (POOL[randInt(rand, 0, POOL.length - 1)] ?? 0)));
    return { digitSum: digitSum.join(', ') };
  },
});
