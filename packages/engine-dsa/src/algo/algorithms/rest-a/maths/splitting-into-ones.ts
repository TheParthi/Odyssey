import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, nums, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the smallest total penalty for cutting a block of size n down to n blocks of size 1',
  'n',
  'A plain function is enough; the whole state is one number or one small table.',
  'Cost-of-splitting questions where each cut is charged by the sizes of its two pieces.',
);

export const splittingIntoOnes = problem<In, number>({
  id: 'splitting-into-ones',
  title: 'Splitting into Ones',
  source: restCredit(1351, 'Splitting into Ones', [
    page('TakeUForward practice page: "Splitting into Ones"', 'https://takeuforward.org/practice/dsa/splitting-into-ones'),
  ]),
  family: 'math',
  catalogueIds: ['t1351'],
  fields: [{ name: 'n', label: 'Block size n', hint: 'A whole number from 1 to 20.' }],
  limits: 'n from 1 to 20. (The original allows n up to 5000; 20 keeps the table of every size readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 20);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let total = 0;
    let size = n;
    while (size > 1) {
      total += 1 * (size - 1);
      size -= 1;
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const cost = nums(v['cost']);
    if (cost.length > 0) {
      const marks: Record<string, number> = {};
      if (typeof v['x'] === 'number' && v['x'] < cost.length) marks['x'] = v['x'];
      if (typeof v['a'] === 'number' && v['a'] < cost.length) marks['a'] = v['a'];
      return arrayViz(cost, { marks, highlight: Object.values(marks) });
    }
    const vals: number[] = [input.n];
    if (typeof v['pairs'] === 'number') vals.push(v['pairs']);
    return arrayViz(vals, { marks: {}, highlight: vals.length > 1 ? [1] : [] });
  },
  brute: {
    name: 'Try every first cut for every size',
    idea: 'Fill a table cost[x] for x = 2 … n: a block of size x is first cut into a and x - a, paying a·(x - a), then both pieces are finished as cheaply as possible. Trying every a and keeping the minimum gives the true optimum without assuming anything.',
    watch: ['cost', 'x', 'a', 'here'],
    listing: `function solve({ n }) {
  const cost = new Array(n + 1).fill(0);
  for (let x = 2; x <= n; x++) {
    cost[x] = -1;
    for (let a = 1; a < x; a++) {
      const here = a * (x - a) + cost[a] + cost[x - a];
      if (cost[x] < 0 || here < cost[x]) {
        cost[x] = here;
      }
    }
  }
  return cost[n];
}`,
    notes: [
      header,
      N(2, 'Creates the table cost with one slot per block size from 0 to n.', 'Sizes 0 and 1 need no cuts at all, so their cost stays 0 forever.', 'new Array(n + 1).fill(0) makes n + 1 zeros in one call.', 'A Map keyed by size would also work, but an array indexed by size is simpler.', 'Bottom-up dynamic programming over a single size parameter.'),
      N(3, 'Walks the block sizes x from 2 up to n.', 'A block of size x is finished from smaller blocks, so smaller sizes must be solved first.', 'x starts at 2 because a block of size 1 is already a one.', 'A memoised recursion from n downward computes the same table in another order.', 'Any table whose entry depends only on smaller entries.'),
      N(4, 'Marks cost[x] as not yet known with -1.', 'The first candidate cut must be accepted whatever its value.', 'Real costs are never negative, so -1 cannot be confused with an answer.', 'Infinity also works but prints badly in the variables panel.', 'Starting a running minimum with a sentinel value.'),
      N(5, 'Tries every size a for the left piece of the first cut.', 'Any of the x - 1 cut positions might lead to the cheapest finish.', 'a runs from 1 to x - 1; the right piece is then x - a.', 'Stopping at x / 2 halves the work since a and x - a are symmetric.', 'Interval-style splitting where every cut point is a candidate.'),
      N(6, 'Prices this first cut plus the cheapest finish of both pieces.', 'The total for the block is the cut penalty plus the best costs of the two parts.', 'a * (x - a) is the penalty; cost[a] and cost[x - a] come from the table.', 'Recursing on the pieces again would repeat work the table already holds.', 'The recurrence step of a split-based dynamic program.'),
      N(7, 'Checks whether this cut is the first one tried or beats the best so far.', 'Only a strictly smaller total should replace the stored value.', 'cost[x] < 0 means nothing was stored yet; otherwise compare totals.', 'Math.min would need a starting value larger than any total.', 'Keeping a running minimum with an unset marker.'),
      N(8, 'Stores this total as the best for size x.', 'It is the cheapest way found so far to finish a block of size x.', 'A plain assignment into the table slot.', 'Recording the cut a too would let us print the full plan.', 'Updating a running minimum inside a table.'),
      N(12, 'Returns the best total for the full block of size n.', 'cost[n] now holds the minimum over every possible first cut.', 'For n = 1 the loop never ran and cost[1] is still 0.', 'Returning the whole table would answer every size at once.', 'Reading the final answer out of a dynamic-programming table.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'For each size x the inner loop tries x - 1 cuts, about n²/2 tries in all; the table holds n + 1 numbers.' },
  },
  optimal: {
    name: 'Count the pairs of ones',
    idea: 'Every cut of a into a and b charges a·b, which is exactly the number of pairs of unit cells that end up on opposite sides. Each pair of the n cells is separated exactly once, so every plan costs n(n - 1)/2.',
    watch: ['pairs'],
    listing: `function solve({ n }) {
  const pairs = n * (n - 1) / 2;
  return pairs;
}`,
    notes: [
      header,
      N(2, 'Counts the unordered pairs among the n unit cells.', 'Every plan pays exactly one unit for each pair of cells it separates, and every pair is separated once.', 'n * (n - 1) / 2 is the number of ways to choose 2 cells out of n.', 'Summing 1 + 2 + … + (n - 1) in a loop gives the same number in O(n).', 'Whenever a cost can be re-read as a count of pairs.'),
      N(3, 'Returns the pair count as the minimum penalty.', 'Since all plans cost the same, the minimum equals that common cost.', 'The value is a whole number because n or n - 1 is even.', 'Returning a BigInt is only needed for n far above the original limit.', 'Closing a problem once an invariant fixes the answer.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One multiplication and one division, no matter how large n is.' },
  },
  teaching: {
    statement: 'A bar of length n has to be broken into n pieces of length 1. One move takes any piece of length x ≥ 2 and breaks it into two pieces of lengths a and b with a + b = x; that move costs a × b. Find the smallest possible total cost.',
    inputFormat: 'n: a whole number, the starting length.',
    outputFormat: 'One number: the minimum total cost.',
    intuition: 'Think of the bar as n separate unit cells glued together. Breaking a piece into a and b separates a × b pairs of cells that were together. Every pair of cells is together at the start and apart at the end, and once apart they never meet again, so every pair is paid for exactly once — whatever the plan.',
    bruteForce: 'Table cost[x] for every length: try every first cut a, add a·(x - a) and the best costs of both parts, keep the minimum. O(n²) time, O(n) memory.',
    optimal: 'Every plan costs the same, the number of cell pairs: n(n - 1)/2. O(1).',
    edgeCases: ['n = 1 → nothing to break, cost 0.', 'n = 2 → one forced break of 1 and 1, cost 1.', 'Large n → n(n - 1)/2 still fits easily in a 64-bit number (about 12.5 million for n = 5000).'],
    mistakes: ['Assuming halving each time must be cheapest and coding a greedy that is never checked.', 'Forgetting that n = 1 needs no break and returning 1.', 'Computing n * (n - 1) / 2 in 32-bit arithmetic for a much larger n and overflowing.'],
    hints: ['Try a few different plans for n = 5. What do you notice about their totals?', 'What does a × b count if the two pieces are made of unit cells?'],
    interview: 'Start with the honest O(n²) table, then test it on several n and notice the answers are n(n - 1)/2. Explain the pair-counting argument; interviewers want the proof, not just the formula. The follow-up "cost a + b per break" changes the answer to a Huffman-style greedy.',
  },
  examples: [
    { name: 'Length 6', raw: { n: '6' }, why: 'Many different plans exist; the table shows they all reach 15 = 6·5/2.' },
    { name: 'Smallest bar', raw: { n: '1' }, why: 'Nothing to break: the table loop never runs and the answer is 0.' },
    { name: 'Length 4', raw: { n: '4' }, why: 'Halving (2 + 2) and peeling (1 + 3) both cost 6, showing every plan ties.' },
    { name: 'Length 2', raw: { n: '2' }, why: 'One forced break of 1 and 1 costs exactly 1.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 3) : randInt(rand, 1, 14);
    return { n: S(n) };
  },
});
