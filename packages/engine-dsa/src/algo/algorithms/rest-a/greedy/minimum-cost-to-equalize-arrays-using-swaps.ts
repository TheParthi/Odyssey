import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX = 6;

const header = solveNote(
  'returns the fewest paid cross swaps that give both arrays the same values, or -1 when that cannot happen',
  'nums1 and nums2 (two arrays of the same length)',
  'A plain function is enough; the arrays are only read or copied.',
  'Balancing two collections that may be reshuffled freely but trade items only at a price.',
);

const cellsOf = (v: unknown, fallback: number[]): string[] => (Array.isArray(v) ? v.map((x) => S(x)) : fallback.map((x) => S(x)));

export const minimumCostToEqualizeArraysUsingSwaps = problem<In, number>({
  id: 'minimum-cost-to-equalize-arrays-using-swaps',
  title: 'Minimum Cost to Equalize Arrays Using Swaps',
  source: restCredit(1288, 'Minimum Cost to Equalize Arrays Using Swaps', [
    tufPage('minimum-cost-to-equalize-arrays-using-swaps', 'Minimum Cost to Equalize Arrays Using Swaps'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1288'],
  fields: [
    { name: 'nums1', label: 'First array', hint: `Whole numbers from 1 to 9, separated by commas. 2 to ${S(MAX)} of them.` },
    { name: 'nums2', label: 'Second array', hint: 'Whole numbers from 1 to 9, the same count as the first array.' },
  ],
  limits: `Both arrays have the same length, 2–${S(MAX)}; values 1–9. (The original allows 80,000 values up to 80,000; six keeps every swap visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 2, max: MAX, lo: 1, hi: 9 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 2, max: MAX, lo: 1, hi: 9 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${S(b.input.length)} values but nums1 has ${S(a.input.length)}; they must match.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const values = [...new Set([...nums1, ...nums2])];
    let total = 0;
    for (const v of values) {
      const inFirst = nums1.reduce((acc: number, x) => acc + (x === v ? 1 : 0), 0);
      const inSecond = nums2.reduce((acc: number, x) => acc + (x === v ? 1 : 0), 0);
      if ((inFirst + inSecond) % 2 === 1) return -1;
      if (inFirst > inSecond) total += (inFirst - inSecond) / 2;
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (v['diff'] instanceof Map) {
      const i = typeof v['i'] === 'number' && v['i'] < input.nums1.length ? v['i'] : null;
      const hot = typeof v['v'] === 'number' ? v['v'] : i === null ? null : input.nums1[i] ?? null;
      return hashViz(input.nums1, v['diff'] as Map<number, number>, i, hot === null ? null : S(hot));
    }
    const a = cellsOf(v['a'], input.nums1);
    const b = cellsOf(v['b'], input.nums2);
    const i = typeof v['i'] === 'number' && v['i'] >= 0 ? v['i'] : -1;
    const j = typeof v['j'] === 'number' && v['j'] >= 0 ? v['j'] : -1;
    const tones = [a.map((_, k): 'on' | 'plain' => (k === i ? 'on' : 'plain')), b.map((_, k): 'on' | 'plain' => (k === j ? 'on' : 'plain'))];
    return gridViz([a, b], { rowLabels: ['nums1', 'nums2'], tones, depsLabel: 'surplus values picked for a cross swap' });
  },
  brute: {
    name: 'Swap one surplus pair at a time',
    idea: 'First refuse the input if some value appears an odd number of times overall. Then, while the first array holds more copies of some value than the second, find a value the second array has too many of, swap the two across (free shuffles line them up), and pay 1. Counting with filters makes each round cost O(n²).',
    watch: ['a', 'b', 'all', 'v', 'total', 'cost', 'i', 'j', 't'],
    listing: `function solve({ nums1, nums2 }) {
  const a = nums1.slice();
  const b = nums2.slice();
  const all = a.concat(b);
  let cost = 0;
  for (const v of all) {
    const total = all.filter((x) => x === v).length;
    if (total % 2 === 1) {
      return -1;
    }
  }
  let i = a.findIndex((x) => a.filter((y) => y === x).length > b.filter((y) => y === x).length);
  while (i !== -1) {
    const j = b.findIndex((x) => b.filter((y) => y === x).length > a.filter((y) => y === x).length);
    const t = a[i];
    a[i] = b[j];
    b[j] = t;
    cost++;
    i = a.findIndex((x) => a.filter((y) => y === x).length > b.filter((y) => y === x).length);
  }
  return cost;
}`,
    notes: [
      header,
      N(2, 'Copies the first array into a, which the swaps will change.', 'The simulation moves values between the arrays and must not touch the caller\'s data.', 'slice with no arguments returns a shallow copy of the whole array.', 'Working on nums1 directly would change the input the oracle and the caller still read.', 'Any simulation that edits its own working copy of the input.'),
      N(3, 'Copies the second array into b.', 'Swaps write into both arrays, so both need a private copy.', 'slice again, this time on nums2.', 'A single combined array would lose which side each value sits on.', 'Simulating trades between two separate holdings.'),
      N(4, 'Joins both arrays into one list, all, for the parity test.', 'Whether a value can be split evenly depends on its count across both arrays together.', 'concat returns a new array holding a\'s values followed by b\'s.', 'Counting in a and b separately and adding works too, at twice the scans.', 'Checking a feasibility rule over the union of two collections.'),
      N(5, 'Starts the paid swap counter at 0.', 'Free internal shuffles cost nothing; only cross swaps are counted here.', 'A plain number that grows by one per cross swap.', 'Counting at the end from a diff of the arrays would need the same counting work again.', 'Tallying the price of a sequence of moves.'),
      N(6, 'Visits every value in the combined list, v.', 'Each value must have an even total so both arrays can hold half of it.', 'for…of walks all; repeated values are simply checked again.', 'Visiting distinct values only would save repeats but needs a Set.', 'Validating every element against a global rule.'),
      N(7, 'Counts how often v appears in both arrays together, total.', 'An odd total can never be split into two equal halves.', 'filter keeps the copies equal to v; length counts them.', 'A count map built once would avoid rescanning for each value.', 'Counting occurrences by brute scanning.'),
      N(8, 'Checks whether that total is odd.', 'An odd count means the two arrays can never hold the same multiset.', 'total % 2 is 1 exactly for odd numbers here, because counts are positive.', 'Checking total & 1 gives the same answer with a bit test.', 'The parity test for "can this be shared equally".'),
      N(9, 'Gives up with -1.', 'No sequence of swaps can fix an odd total, so the problem asks for -1.', 'Returns at once without trying any swap.', 'Throwing an error would not match the expected answer format.', 'Early exit when a feasibility test fails.'),
      N(12, 'Finds the first index i in a whose value is over-represented in a.', 'Such a value must travel to b; if none exists, the arrays already match.', 'findIndex tests each value: more copies in a than in b; -1 means none.', 'Tracking surpluses in a map would avoid the repeated filters.', 'Locating the next item that is out of balance.'),
      N(13, 'Keeps trading while a still has a surplus value.', 'Each pass fixes one unit of surplus on both sides, so the loop ends.', 'The loop stops when findIndex returns -1, meaning both arrays hold the same counts.', 'A loop that ran a fixed number of times would need the answer in advance.', 'Repeat-until-balanced simulations.'),
      N(14, 'Finds an index j in b whose value is over-represented in b.', 'One unit of a\'s surplus must be traded for one unit of b\'s surplus, never for a balanced value.', 'Both arrays have the same length, so if a has a surplus, b has one too; j is never -1.', 'Picking any j would sometimes trade a balanced value and waste a swap.', 'Matching an excess on one side with an excess on the other.'),
      N(15, 'Remembers a[i] in t before it is overwritten.', 'A swap needs a temporary holder or one value would be lost.', 'A plain const holding the old a[i].', 'Destructuring [a[i], b[j]] = [b[j], a[i]] swaps without the extra name.', 'The classic three-step swap.'),
      N(16, 'Moves b[j] into a at position i.', 'Free shuffles let j\'s value line up with position i, so one cross swap trades them.', 'Plain assignment into the copy.', 'Physically shuffling first and then swapping index i would add steps but no cost.', 'Applying the trade to the first holding.'),
      N(17, 'Moves the saved value t into b at position j.', 'Completes the trade: a gave up its surplus value and received b\'s.', 'Plain assignment from the temporary.', 'Skipping the temporary would copy b[j] into both places.', 'Finishing a three-step swap.'),
      N(18, 'Pays 1 for this cross swap.', 'Only cross swaps cost anything; internal reordering is free.', 'cost grows by one.', 'Adding the cost after the loop needs the number of passes, which is the same counter.', 'Counting paid moves in a simulation.'),
      N(19, 'Looks again for a value a still has too many of.', 'The swap changed both arrays, so the surplus picture must be checked afresh.', 'The same findIndex test as before the loop.', 'Updating a running surplus total would avoid the rescans.', 'Refreshing the loop condition after each move.'),
      N(21, 'Returns the number of cross swaps paid.', 'No surplus is left, so both arrays now hold the same values.', 'cost was raised once per trade.', 'Returning the final arrays would answer a different question.', 'The end of a balancing simulation.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Up to n/2 trades, each scanning every index with a filter of length n, which is O(n²) per trade; the two copies and the joined list take O(n).' },
  },
  optimal: {
    name: 'One difference map, then halve the surpluses',
    idea: 'Count, per value, copies in nums1 minus copies in nums2. An odd difference means an odd total, so the answer is -1. Each cross swap fixes 2 of a positive difference (and 2 of a negative one), so the answer is the sum of the positive differences divided by 2.',
    watch: ['diff', 'i', 'cost', 'v', 'd'],
    listing: `function solve({ nums1, nums2 }) {
  const diff = new Map();
  for (let i = 0; i < nums1.length; i++) {
    diff.set(nums1[i], (diff.get(nums1[i]) ?? 0) + 1);
    diff.set(nums2[i], (diff.get(nums2[i]) ?? 0) - 1);
  }
  let cost = 0;
  for (const [v, d] of diff) {
    if (d % 2 !== 0) {
      return -1;
    }
    if (d > 0) {
      cost += d / 2;
    }
  }
  return cost;
}`,
    notes: [
      header,
      N(2, 'Creates diff: value → (copies in nums1) − (copies in nums2).', 'One signed number per value says which side has too many and by how much.', 'A Map keyed by the value; missing keys read as 0 below.', 'Two separate count maps work too but need a second pass to subtract.', 'Comparing two multisets in a single table.'),
      N(3, 'Walks both arrays together by index i.', 'They have the same length, so one loop reads a value from each side.', 'i runs from 0 to n - 1.', 'Two separate loops would do the same work in two passes.', 'Paired scans of equal-length arrays.'),
      N(4, 'Adds 1 for the value nums1[i].', 'A copy in the first array pushes that value\'s balance towards the first side.', 'get with ?? 0 reads a missing key as 0, then set writes the new count.', 'An object would turn the numbers into string keys; a Map keeps them as numbers.', 'Incrementing a counter in a hash map.'),
      N(5, 'Subtracts 1 for the value nums2[i].', 'A copy in the second array pushes the balance the other way.', 'The same get/set pattern with - 1.', 'Counting nums2 separately and subtracting later needs a second map.', 'Building a signed difference in one table.'),
      N(7, 'Starts the answer at 0.', 'With no surplus anywhere, no paid swap is needed.', 'A plain number that will collect half of each positive difference.', 'Summing absolute values and dividing by 4 gives the same total.', 'Accumulating an answer over map entries.'),
      N(8, 'Visits every value v with its difference d.', 'Each value is judged on its own: its parity and its surplus.', 'for…of over a Map yields [key, value] pairs, destructured into v and d.', 'Iterating diff.keys() and calling get would read the map twice.', 'Reading back every entry of a count table.'),
      N(9, 'Checks whether d is odd.', 'd and the total count have the same parity, so an odd d means an odd total that cannot be split.', 'd % 2 is 1 or -1 for odd numbers, never 0.', 'Testing d % 2 === 1 would miss negative odd values, where % gives -1.', 'Feasibility checks by parity.'),
      N(10, 'Returns -1: no swaps can balance an odd total.', 'The problem asks for -1 when equal arrays are impossible.', 'Ends the function at once.', 'Collecting all odd values first is pointless: one is enough to fail.', 'Early exit on an impossible input.'),
      N(12, 'Checks whether the first array has too many copies of v.', 'Only surpluses on one side need counting; the other side\'s surplus is fixed by the same swaps.', 'd > 0 means nums1 holds more copies of v.', 'Counting d < 0 instead gives the same total, since both sides\' surpluses are equal.', 'Picking one side of a balanced exchange to count.'),
      N(13, 'Adds half of the surplus to the cost.', 'Each cross swap sends one copy of v across, which moves d down by 2; free shuffles line up a partner from the other side\'s surplus.', 'd is even here, so d / 2 is a whole number.', 'Adding d would count each swap twice, once per side.', 'Turning a count difference into a number of moves.'),
      N(16, 'Returns the total number of cross swaps.', 'Every positive surplus has been halved and added; that is both the lower bound and achievable.', 'cost is a whole number.', 'Returning early when cost exceeds a budget would answer a different question.', 'The end of a count-and-sum solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass fills the map with at most 2n keys and a second pass reads every key once; the map holds one entry per distinct value.' },
  },
  teaching: {
    statement: 'You are given two arrays of the same length. Inside either array you may reorder the values for free as often as you like. You may also pay 1 to pick a position i and exchange the value at that position in the first array with the value at the same position in the second array. Find the least total payment that makes the two arrays identical, or return -1 if they can never be made identical.',
    inputFormat: 'nums1 and nums2: two lists of positive whole numbers with the same length.',
    outputFormat: 'One number: the fewest paid exchanges, or -1.',
    intuition: 'Free reordering means only how many copies of each value sit on each side matters. Each paid exchange moves one value across and one value back. A value with an odd total can never be split evenly. Otherwise, every extra pair of copies on the first side needs exactly one exchange, paired with an extra copy from the second side.',
    bruteForce: 'Check parity by scanning, then repeatedly find a value the first array has too many of and one the second has too many of, swap them and pay 1. Each round rescans the arrays: O(n³) in the worst case.',
    optimal: 'Store count-in-first minus count-in-second for each value. Any odd difference → -1. Otherwise add up the positive differences and halve the sum. O(n) time and O(n) memory.',
    edgeCases: ['Arrays that already hold the same values (in any order) → 0, because reordering is free.', 'A value with an odd total (for example 1 appears three times overall) → -1.', 'Two arrays of length 2 with nothing in common, such as [1, 1] and [2, 2] → 1 exchange.', 'Every surplus is on one value per side: the answer is half that surplus.'],
    mistakes: ['Counting every mismatched position instead of every surplus value: positions do not matter when reordering is free.', 'Adding the full positive difference instead of half of it (one exchange fixes two units of difference).', 'Checking d % 2 === 1, which misses negative odd differences.'],
    hints: ['If reordering inside an array is free, what about each array actually matters?', 'One paid exchange changes a value\'s first-minus-second difference by how much?', 'Can a value whose total number of copies is odd ever be shared equally?'],
    interview: 'Point out early that free internal swaps reduce the arrays to value counts. Then state the parity test and the "half the positive surplus" formula, and argue both directions: a lower bound (each exchange fixes at most 2 units on each side) and a construction that reaches it.',
  },
  examples: [
    { name: 'One exchange fixes it', raw: { nums1: '1, 1, 2', nums2: '2, 3, 3' }, why: 'Value 1 is two too many on the left and 3 two too many on the right; one exchange sends a 1 across and brings a 3 back.' },
    { name: 'Odd total is impossible', raw: { nums1: '1, 2, 2', nums2: '1, 1, 3' }, why: 'Value 1 appears three times overall, so the arrays can never hold the same values: -1.' },
    { name: 'Already equal after reordering', raw: { nums1: '4, 5, 6', nums2: '6, 4, 5' }, why: 'Reordering is free, so the answer is 0 and no trade happens.' },
    { name: 'Two exchanges needed', raw: { nums1: '7, 7, 7, 7, 1, 2', nums2: '9, 9, 9, 9, 1, 2' }, why: 'Four extra 7s on the left and four extra 9s on the right: two exchanges move two 7s and two 9s.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX);
    const hi = rand() < 0.5 ? 3 : 6;
    if (rand() < 0.5) {
      const pool = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
      const both = [...pool, ...pool];
      for (let k = both.length - 1; k > 0; k--) {
        const r = randInt(rand, 0, k);
        const tmp = both[k] ?? 1;
        both[k] = both[r] ?? 1;
        both[r] = tmp;
      }
      return { nums1: both.slice(0, n).join(', '), nums2: both.slice(n).join(', ') };
    }
    const a = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const b = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
