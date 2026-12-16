import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly r: number;
}

const MOD = 1_000_000_007;

const header = solveNote(
  'counts the ways to seat n people in r numbered seats (order matters), modulo 1,000,000,007',
  'n and r',
  'A plain function is enough: the answer is one number built from n and r.',
  'Counting ordered arrangements: podium places, seat plans, passwords with no repeated symbol.',
);

export const permutationsInWhichNPeopleCanOccupyRSeats = problem<In, number>({
  id: 'permutations-in-which-n-people-can-occupy-r-seats',
  title: 'Permutations in which N people can occupy R seats',
  source: restCredit(1065, 'Permutations in which N people can occupy R seats', [
    tufPage('permutations-in-which-n-people-can-occupy-r-seats', 'Permutations in which N people can occupy R seats'),
    page('TakeUForward article: "Permutations in which N people can occupy R seats"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/permutations-in-which-n-people-can-occupy-r-seats'),
  ]),
  family: 'math',
  catalogueIds: ['t1065'],
  fields: [
    { name: 'n', label: 'People n', hint: 'A whole number from 1 to 20.' },
    { name: 'r', label: 'Seats r', hint: 'A whole number from 1 to n.' },
  ],
  limits: '1 ≤ r ≤ n ≤ 20, as in the original. The answer is given modulo 1,000,000,007.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 20);
    if (!n.ok) return n;
    const r = intValue(raw['r'], 'r', 1, 20);
    if (!r.ok) return r;
    if (r.input > n.input) return { ok: false, errors: [{ field: 'r', message: `r = ${String(r.input)} is more than n = ${String(n.input)}; there are not enough people to fill the seats.` }] };
    return { ok: true, input: { n: n.input, r: r.input } };
  },
  oracle({ n, r }) {
    let top = 1n;
    for (let k = 2n; k <= BigInt(n); k++) top *= k;
    let bottom = 1n;
    for (let k = 2n; k <= BigInt(n - r); k++) bottom *= k;
    return Number((top / bottom) % BigInt(MOD));
  },
  format: (o) => S(o),
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : 0;
    const factors = Array.from({ length: input.r }, (_, s) => input.n - s);
    const marks: Record<string, number> = k < input.r ? { k } : {};
    return arrayViz(factors, { marks, highlight: Object.values(marks), settled: Array.from({ length: Math.min(k, input.r) }, (_, s) => s) });
  },
  brute: {
    name: 'Table: does the last person sit or not?',
    idea: 'P(i, j) counts the ways to fill j seats from i people. Look at person i: either they stand (P(i - 1, j) ways) or they take one of the j seats (j × P(i - 1, j - 1) ways). Filling the table row by row reaches P(n, r) without any division, but it does about n × r additions.',
    watch: ['P', 'i', 'j'],
    pic(v, input) {
      const P = v['P'];
      const row = Array.isArray(P) && typeof v['i'] === 'number' && Array.isArray(P[v['i']]) ? (P[v['i']] as number[]) : Array.from({ length: input.r + 1 }, (_, j) => (j === 0 ? 1 : 0));
      const marks: Record<string, number> = {};
      if (typeof v['j'] === 'number' && v['j'] <= input.r) marks['j'] = v['j'];
      return arrayViz(row, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ n, r }) {
  const MOD = 1000000007;
  const P = Array.from({ length: n + 1 }, () => Array(r + 1).fill(0));
  for (let i = 0; i <= n; i++) {
    P[i][0] = 1;
    for (let j = 1; j <= Math.min(i, r); j++) {
      P[i][j] = (P[i - 1][j] + j * P[i - 1][j - 1]) % MOD;
    }
  }
  return P[n][r];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts grow past what a number can hold exactly, so every result is kept modulo this prime.', 'A constant used after each addition.', 'BigInt would hold the exact count but the problem asks for the remainder.', 'Any counting problem whose answer is asked "modulo 10^9 + 7".'),
      N(3, 'Builds an (n + 1) × (r + 1) table of zeros, P.', 'P[i][j] will hold the ways to fill j seats from the first i people.', 'Array.from makes a fresh row for every i, each filled with zeros.', 'Array(n + 1).fill(row) would share one row between all i.', 'Setting up a two-dimensional counting table.'),
      N(4, 'Takes the people one at a time, i = 0 to n.', 'Each row is built from the row before it.', 'i counts how many people are available so far.', 'A recursive function with memory would fill the same cells on demand.', 'Row-by-row filling of a recurrence table.'),
      N(5, 'Records one way to fill zero seats.', 'With no seats to fill there is exactly one arrangement: nobody sits.', 'Column 0 of every row is set to 1.', 'Leaving it 0 would make every count 0.', 'Base case of a counting recurrence.'),
      N(6, 'Goes through the seat counts j = 1 up to the smaller of i and r.', 'More seats than people gives 0 ways, which the table already holds.', 'j stops at Math.min(i, r).', 'Running j to r always works too, adding zeros.', 'Limiting a table loop to the cells that can be non-zero.'),
      N(7, 'Adds the ways where person i stands to the ways where person i takes one of the j seats.', 'Person i either sits nowhere (P[i - 1][j]) or in one of j seats with the rest filled by others (j × P[i - 1][j - 1]).', 'The sum is taken modulo MOD so it stays exact.', 'Multiplying n × (n - 1) × … directly is shorter; this shows where the formula comes from.', 'Building a count by deciding about one item.'),
      N(10, 'Returns the count for all n people and r seats.', 'The last row, column r, is the question asked.', 'P[n][r] read from the table.', 'Returning the whole table would answer every smaller question too.', 'Reading the answer off a filled table.'),
    ],
    complexity: { time: 'O(n·r)', space: 'O(n·r)', reason: 'The table has (n + 1) × (r + 1) cells and each one is filled with one addition.' },
  },
  optimal: {
    name: 'Multiply the choices seat by seat',
    idea: 'The first seat can take any of n people, the second any of the n - 1 left, and so on down to n - r + 1 for the last seat. Multiply those r numbers, taking the remainder after each step: nPr = n! / (n - r)! without any division.',
    watch: ['ans', 'k'],
    listing: `function solve({ n, r }) {
  const MOD = 1000000007;
  let ans = 1;
  for (let k = 0; k < r; k++) {
    ans = (ans * (n - k)) % MOD;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The product can pass what a number holds exactly, so it is reduced after each step.', 'A constant used inside the loop.', 'BigInt would give the exact count, then one remainder at the end.', 'Any counting problem whose answer is asked "modulo 10^9 + 7".'),
      N(3, 'Starts the count at 1.', 'Multiplying the choices together needs 1 as its starting value.', 'An empty product is 1.', 'Starting at n and looping from k = 1 does the same.', 'Starting a running product.'),
      N(4, 'Fills the seats one at a time, k = 0 to r - 1.', 'Each seat multiplies the count by the number of people still standing.', 'k is how many seats are already filled.', 'Computing n! and (n - r)! and dividing needs a modular inverse once the remainder is taken.', 'Counting ordered choices without repetition.'),
      N(5, 'Multiplies by n - k, the people still free for this seat.', 'k people already sit, so n - k can take this seat.', 'The product is reduced modulo MOD; it stays below 2^53, so the multiply is exact.', 'With a much larger modulus the product could lose precision and need BigInt.', 'A running product under a modulus.'),
      N(7, 'Returns the number of seatings.', 'All r seats have been counted.', 'ans holds n × (n - 1) × … × (n - r + 1) modulo MOD.', 'Returning ans as a string would only matter for exact huge counts.', 'The end of a product loop.'),
    ],
    complexity: { time: 'O(r)', space: 'O(1)', reason: 'One multiplication per seat, r in all, and only the running product is kept.' },
  },
  teaching: {
    statement: 'There are n people and r numbered seats, with r no more than n. Each seat must get exactly one person and nobody sits twice. Two seatings are different if some seat holds a different person. Count the seatings, and give the count modulo 1,000,000,007.',
    inputFormat: 'n: the number of people. r: the number of seats (1 ≤ r ≤ n ≤ 20).',
    outputFormat: 'One whole number: the number of seatings modulo 1,000,000,007.',
    intuition: 'Fill the seats in order. Seat 1 has n candidates, seat 2 has the n - 1 who are left, and seat r has n - r + 1. Every combination of choices is a different seating, so the counts multiply.',
    bruteForce: 'Fill a table P(i, j) = P(i - 1, j) + j × P(i - 1, j - 1) by deciding whether the last person sits: O(n·r) time and memory.',
    optimal: 'Multiply n × (n - 1) × … × (n - r + 1), reducing modulo 1,000,000,007 each step: O(r) time, O(1) memory.',
    edgeCases: ['r = n: every person sits, the answer is n!.', 'r = 1: any one person takes the seat, n ways.', 'n = 20, r = 20: 20! is about 2.4 × 10^18, past exact JavaScript numbers, so the remainder must be taken along the way.'],
    mistakes: ['Dividing n! by (n - r)! after taking remainders, which gives wrong answers.', 'Counting combinations (nCr) instead: here the order of the seats matters.', 'Taking the remainder only at the end, after the product has already lost precision.'],
    hints: ['How many people can take the first seat? How many are left for the second?', 'How does the count change if r more seats meant r more factors?'],
    interview: 'Say the formula nPr = n! / (n - r)! and why it is a product of r falling factors. Point out that with a modulus you multiply as you go instead of dividing; mention BigInt or modular inverses only if asked for nCr or larger n.',
  },
  examples: [
    { name: 'Four people, two seats', raw: { n: '4', r: '2' }, why: '4 choices for the first seat and 3 for the second: 12.' },
    { name: 'Everyone sits', raw: { n: '7', r: '7' }, why: 'r = n gives n! = 5040.' },
    { name: 'One seat', raw: { n: '9', r: '1' }, why: 'Any one of the 9 people can take it.' },
    { name: 'Largest input', raw: { n: '20', r: '20' }, why: '20! is too big for exact numbers, so the remainder after each step matters.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 20);
    return { n: S(n), r: S(randInt(rand, 1, n)) };
  },
});
