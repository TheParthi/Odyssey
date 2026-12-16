import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
  readonly m: number;
}

const TITLE = 'Maximum Bitwise AND by Increment';
const MAX_N = 5;
const MAX_V = 8;
const MAX_K = 7;

const header = solveNote(
  'returns the largest AND of m chosen numbers after spending at most k single-step increases on them',
  'nums, k and m',
  'A plain function with one small helper keeps the cost rule in one place.',
  'Raising a few settings, within a total budget, so that they all share as many high flags as possible.',
);

/** The answer so far, the mask being tested, and the number being raised, as bits. */
function picture(v: Vars, input: In): Viz {
  const rows: Array<{ label: string; value: number }> = [];
  if (typeof v['ans'] === 'number') rows.push({ label: 'ans', value: v['ans'] });
  if (typeof v['v'] === 'number') rows.push({ label: 'v', value: v['v'] });
  if (typeof v['target'] === 'number') rows.push({ label: 'target', value: v['target'] });
  if (typeof v['x'] === 'number') rows.push({ label: 'x', value: v['x'] });
  if (typeof v['y'] === 'number') rows.push({ label: 'y', value: v['y'] });
  if (rows.length === 0) input.nums.forEach((x, k) => rows.push({ label: `nums[${S(k)}]`, value: x }));
  const width = Math.max(1, Math.ceil(Math.log2(Math.max(...input.nums) + input.k + 1)));
  return { kind: 'bits', width, rows, hot: rows.length - 1 };
}

export const maximumBitwiseAndByIncrement = problem<In, number>({
  id: 'maximum-bitwise-and-by-increment',
  title: TITLE,
  source: restCredit(1318, TITLE, [tufPage('maximum-bitwise-and-by-increment', TITLE)]),
  family: 'bits',
  catalogueIds: ['t1318'],
  fields: [
    { name: 'nums', label: 'nums', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'k', label: 'k (budget)', hint: `How many +1 steps may be spent in total: 0 to ${S(MAX_K)}.` },
    { name: 'm', label: 'm (how many to pick)', hint: 'A whole number from 1 to the number of entries.' },
  ],
  limits: `1–${S(MAX_N)} numbers, each 1–${S(MAX_V)}; 0 ≤ k ≤ ${S(MAX_K)}; 1 ≤ m ≤ number of entries. (The original allows 5 × 10^4 numbers and values and k up to 10^9; tiny values keep the try-every-answer version short. k = 0 is allowed: the original lists k ≥ 1 but the case is natural and well defined.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, MAX_K);
    if (!k.ok) return k;
    const m = intValue(raw['m'], 'm', 1, MAX_N);
    if (!m.ok) return m;
    if (m.input > a.input.length) return err('m', `m (${S(m.input)}) cannot be more than the number of entries (${S(a.input.length)}).`);
    return { ok: true, input: { nums: a.input, k: k.input, m: m.input } };
  },
  oracle({ nums, k, m }) {
    let best = 0;
    const go = (i: number, taken: number, left: number, acc: number): void => {
      if (taken === m) {
        best = Math.max(best, acc);
        return;
      }
      if (nums.length - i < m - taken) return;
      const x = nums[i] ?? 0;
      go(i + 1, taken, left, acc);
      for (let d = 0; d <= left; d++) go(i + 1, taken + 1, left - d, acc & (x + d));
    };
    go(0, 0, k, -1);
    return best;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Try every answer from the top down',
    idea: 'For each candidate value v from the largest reachable down to 1, work out what it costs each number to grow until it contains every bit of v, add the m cheapest costs, and stop at the first v that fits the budget. Every value is tried, so the work grows with the size of the numbers.',
    watch: ['top', 'v', 'costs', 'x', 'spend', 'i', 'y', 'c', 'target'],
    listing: `function solve({ nums, k, m }) {
  let top = 0;
  while (2 ** top <= Math.max(...nums) + k) {
    top++;
  }
  function cost(x, target) {
    let y = x;
    for (let c = top - 1; c >= 0; c--) {
      if (((target >> c) & 1) === 1 && ((y >> c) & 1) === 0) {
        y = ((y >> c) | 1) << c;
      }
    }
    return y - x;
  }
  for (let v = 2 ** top - 1; v > 0; v--) {
    const costs = [];
    for (const x of nums) {
      costs.push(cost(x, v));
    }
    costs.sort((p, q) => p - q);
    let spend = 0;
    for (let i = 0; i < m; i++) {
      spend += costs[i];
    }
    if (spend <= k) {
      return v;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Starts the bit width at zero.', 'No number can grow past the largest value plus the whole budget.', 'top will be the number of bits needed for that largest reachable value.', 'A fixed width of 31 bits would be safe but try far more values.', 'Bounding a search by the largest reachable value.'),
      N(3, 'Keeps going while 2^top is not above the largest reachable value.', 'Once 2^top is bigger, top bits are enough for every possible answer.', 'Compares a power of two with max(nums) + k.', 'Using < would miss the top bit of an exact power of two.', 'Finding the bit length of a number.'),
      N(4, 'Adds one more bit to the width.', 'The largest reachable value still needs a higher bit.', 'top++ grows the width by one.', 'Math.clz32 would find the width in one call, less readably.', 'Counting binary digits.'),
      N(6, 'Computes the fewest +1 steps that make x contain every bit of target.', 'Each candidate answer needs this cost for every number.', 'Returns y - x, where y is the smallest number at least x whose bits include target.', 'Adding 1 repeatedly until the bits match is simpler but can take many steps.', 'The cost of reaching a bit pattern from below.'),
      N(7, 'Starts y at x itself.', 'If x already contains target, no increase is needed.', 'y will only move upward.', 'Starting at x | target overshoots when a cheaper number exists.', 'Searching for the next value with a property.'),
      N(8, 'Visits bit positions from the highest down.', 'The highest missing bit decides how far y must jump.', 'c runs from top - 1 down to 0.', 'Going from low to high would let a later high jump undo earlier work.', 'Building a minimal number bit by bit.'),
      N(9, 'Checks whether target needs bit c and y does not have it.', 'Only a missing required bit forces y to grow.', 'Shifts both right by c and tests the lowest bit.', 'Using (target & (1 << c)) !== 0 is the same test written differently.', 'Testing single bits of two numbers.'),
      N(10, 'Sets bit c in y and clears every bit below it.', 'That is the smallest number above y with bit c on and the higher bits kept; lower required bits are added by later passes.', 'Shift right by c, set the lowest bit, shift back left: the low bits become 0.', 'y | (1 << c) keeps the low bits and can overshoot the cheapest number.', 'Jumping to the next number with a given bit set.'),
      N(13, 'Returns how many +1 steps x needs.', 'The difference between the new and the old value is the number of increments.', 'y - x is never negative because y only grew.', 'Returning y would make the caller subtract.', 'Turning a target value into a cost.'),
      N(15, 'Tries each candidate answer v from the largest down.', 'The first v that fits the budget is the largest possible answer.', 'v runs from 2^top - 1 down to 1.', 'Going upward would need to finish the whole range before answering.', 'Searching candidate answers in order of preference.'),
      N(16, 'Starts an empty list of costs for this v.', 'Each number gets its own cost to reach v.', 'An empty array filled by the loop below.', 'nums.map with a callback would do it in one line.', 'Collecting one value per item.'),
      N(17, 'Visits each number x.', 'Any number may be one of the m chosen ones.', 'for...of walks nums in order.', 'An index loop works too; the position is not needed.', 'Scoring every item against a candidate.'),
      N(18, 'Adds the cost of raising x to contain v.', 'The cheapest m costs decide whether v is reachable.', 'Calls cost and pushes the result.', 'Keeping only the m smallest with a heap saves memory on large inputs.', 'Computing a per-item price.'),
      N(20, 'Sorts the costs from cheapest to dearest.', 'The best m numbers to pick are the m cheapest.', 'sort with p - q orders numbers by value.', 'A partial selection of the m smallest is faster but more code.', 'Choosing the cheapest items.'),
      N(21, 'Starts the total spend at zero.', 'The m cheapest costs are added next.', 'A running total.', 'A slice and reduce would hide the steps.', 'Summing a prefix.'),
      N(22, 'Visits the m cheapest costs.', 'Exactly m numbers must be chosen.', 'i runs from 0 to m - 1.', 'Taking more than m would only add cost.', 'Summing the first m items of a sorted list.'),
      N(23, 'Adds cost number i to the spend.', 'Each chosen number uses part of the budget.', 'spend grows by costs[i].', 'Stopping once spend passes k would save a little work.', 'Accumulating a total.'),
      N(25, 'Checks whether the m cheapest costs fit in the budget.', 'If they do, v (or something containing it) is reachable.', 'Compares the total with k.', 'Using < k would wrongly reject spending the whole budget.', 'Testing feasibility of a candidate.'),
      N(26, 'Returns v as the answer.', 'Every larger candidate was already rejected.', 'The scan goes downward, so the first success is the maximum.', 'Collecting all feasible values first wastes work.', 'Stopping at the first success of an ordered search.'),
      N(29, 'Returns 0 when no positive value is reachable.', 'An AND of 0 is always possible with no increments.', 'Reached only if every v from the top down to 1 failed.', 'Starting the loop at 0 would make this line unnecessary but hide the fallback.', 'The fallback answer of a search.'),
    ],
    complexity: { time: 'O(V · n log n)', space: 'O(n)', reason: 'Up to V = max(nums) + k candidates, each costing n bit-by-bit cost checks and a sort; the cost list takes O(n) memory.' },
  },
  optimal: {
    name: 'Build the answer one bit at a time, highest first',
    idea: 'Keep the bits already secured in ans. For each bit from the highest down, ask whether m numbers can be raised, within k, to contain ans plus this bit: take each number\'s cheapest raise and add the m smallest. If it fits, keep the bit. A high bit is worth more than all lower bits together.',
    watch: ['top', 'ans', 'b', 'target', 'costs', 'x', 'spend', 'i', 'y', 'c'],
    listing: `function solve({ nums, k, m }) {
  let top = 0;
  while (2 ** top <= Math.max(...nums) + k) {
    top++;
  }
  function cost(x, target) {
    let y = x;
    for (let c = top - 1; c >= 0; c--) {
      if (((target >> c) & 1) === 1 && ((y >> c) & 1) === 0) {
        y = ((y >> c) | 1) << c;
      }
    }
    return y - x;
  }
  let ans = 0;
  for (let b = top - 1; b >= 0; b--) {
    const target = ans | (1 << b);
    const costs = [];
    for (const x of nums) {
      costs.push(cost(x, target));
    }
    costs.sort((p, q) => p - q);
    let spend = 0;
    for (let i = 0; i < m; i++) {
      spend += costs[i];
    }
    if (spend <= k) {
      ans = target;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the bit width at zero.', 'No number can grow past the largest value plus the whole budget.', 'top will be the number of bits needed for that largest reachable value.', 'A fixed width of 31 bits is also correct, with more passes.', 'Bounding a bit-by-bit search.'),
      N(3, 'Keeps going while 2^top is not above the largest reachable value.', 'Bits at or above top can never be reached within the budget.', 'Compares a power of two with max(nums) + k.', 'Using < would miss the top bit of an exact power of two.', 'Finding the bit length of a number.'),
      N(4, 'Adds one more bit to the width.', 'The largest reachable value still needs a higher bit.', 'top++ grows the width by one.', 'Math.clz32 would find the width in one call, less readably.', 'Counting binary digits.'),
      N(6, 'Computes the fewest +1 steps that make x contain every bit of target.', 'Each trial mask needs this cost for every number.', 'Returns y - x, where y is the smallest number at least x whose bits include target.', 'Adding 1 repeatedly until the bits match can take up to k steps per number.', 'The cost of reaching a bit pattern from below.'),
      N(7, 'Starts y at x itself.', 'If x already contains target, no increase is needed.', 'y will only move upward.', 'Starting at x | target overshoots when a cheaper number exists.', 'Searching for the next value with a property.'),
      N(8, 'Visits bit positions from the highest down.', 'The highest missing bit decides how far y must jump.', 'c runs from top - 1 down to 0.', 'Going from low to high would let a later high jump undo earlier work.', 'Building a minimal number bit by bit.'),
      N(9, 'Checks whether target needs bit c and y does not have it.', 'Only a missing required bit forces y to grow.', 'Shifts both right by c and tests the lowest bit.', 'Using (target & (1 << c)) !== 0 is the same test written differently.', 'Testing single bits of two numbers.'),
      N(10, 'Sets bit c in y and clears every bit below it.', 'That is the smallest number above y with bit c on and the higher bits kept; lower required bits are added by later passes.', 'Shift right by c, set the lowest bit, shift back left: the low bits become 0.', 'y | (1 << c) keeps the low bits and can overshoot the cheapest number.', 'Jumping to the next number with a given bit set.'),
      N(13, 'Returns how many +1 steps x needs.', 'The difference between the new and the old value is the number of increments.', 'y - x is never negative because y only grew.', 'Returning y would make the caller subtract.', 'Turning a target value into a cost.'),
      N(15, 'Starts with no bits secured.', 'An AND of 0 is always reachable without spending anything.', 'ans collects the bits proven reachable so far.', 'Starting from all ones and clearing bits would need a different test.', 'Greedy bit search that sets bits into an empty mask.'),
      N(16, 'Visits each bit from the highest to the lowest.', 'Securing a high bit is worth more than every lower bit together.', 'b runs from top - 1 down to 0.', 'Going from low to high could secure small bits that block a big one.', 'Greedy decisions on bits, most significant first.'),
      N(17, 'Builds the trial mask: the secured bits plus bit b.', 'The chosen numbers must keep every secured bit and gain this one.', 'ans | (1 << b) sets bit b.', 'Testing bit b alone would forget the bits already promised.', 'Extending a mask by one bit.'),
      N(18, 'Starts an empty list of costs for this trial.', 'Each number gets its own cost to contain the trial mask.', 'An empty array filled by the loop below.', 'nums.map with a callback would do it in one line.', 'Collecting one value per item.'),
      N(19, 'Visits each number x.', 'Any number may be one of the m chosen ones.', 'for...of walks nums in order.', 'An index loop works too; the position is not needed.', 'Scoring every item against a candidate.'),
      N(20, 'Adds the cost of raising x to contain the trial mask.', 'The cheapest m costs decide whether the trial is reachable.', 'Calls cost and pushes the result.', 'Keeping only the m smallest with a heap saves memory on large inputs.', 'Computing a per-item price.'),
      N(22, 'Sorts the costs from cheapest to dearest.', 'The best m numbers to pick are the m cheapest.', 'sort with p - q orders numbers by value.', 'A partial selection of the m smallest is faster but more code.', 'Choosing the cheapest items.'),
      N(23, 'Starts the total spend at zero.', 'The m cheapest costs are added next.', 'A running total.', 'A slice and reduce would hide the steps.', 'Summing a prefix.'),
      N(24, 'Visits the m cheapest costs.', 'Exactly m numbers must be chosen.', 'i runs from 0 to m - 1.', 'Taking more than m would only add cost.', 'Summing the first m items of a sorted list.'),
      N(25, 'Adds cost number i to the spend.', 'Each chosen number uses part of the budget.', 'spend grows by costs[i].', 'Stopping once spend passes k would save a little work.', 'Accumulating a total.'),
      N(27, 'Checks whether the m cheapest costs fit in the budget.', 'If they do, the trial mask is reachable.', 'Compares the total with k.', 'Using < k would wrongly reject spending the whole budget.', 'Accepting or rejecting a greedy step.'),
      N(28, 'Secures bit b in the answer.', 'Some choice of m numbers can contain all of ans and bit b within k.', 'ans becomes the trial mask.', 'Recording only b and rebuilding later adds work.', 'Committing a greedy decision.'),
      N(31, 'Returns the largest reachable AND.', 'Every bit was secured whenever that stayed affordable, highest bits first.', 'ans is the set of secured bits, which is exactly the best AND.', 'Returning the chosen numbers would need them tracked per pass.', 'Answering a bit-by-bit greedy search.'),
    ],
    complexity: { time: 'O(B · n · (B + log n))', space: 'O(n)', reason: 'For each of the B bits every number pays an O(B) cost check and the costs are sorted; the cost list takes O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers, a budget k and a count m. One operation adds 1 to one number, and you may use at most k operations in total. Choose exactly m numbers (raising them within the budget) so that the bitwise AND of the chosen, raised numbers is as large as possible. Return that AND.',
    inputFormat: 'nums: positive whole numbers. k: the total number of +1 steps allowed. m: how many numbers to choose, from 1 to the length of nums.',
    outputFormat: 'One number: the largest AND that can be reached.',
    intuition: 'An AND contains a bit only if every chosen number has it. Decide bits from the highest down: a high bit is worth more than all lower bits together, so secure it if the budget allows. For a set of required bits, each number has one cheapest raise to the smallest value containing them, so the best choice is simply the m cheapest numbers.',
    bruteForce: 'Try every candidate answer from max(nums) + k down to 1; for each, add the m cheapest raises and stop at the first one within budget: O(V · n log n).',
    optimal: 'Grow the answer bit by bit from the highest, keeping a bit whenever the m cheapest raises to contain the secured bits plus it fit in k: O(B · n · (B + log n)).',
    edgeCases: ['m = 1 → raise the best single number; with k large it can reach a value of all ones.', 'k = 0 → no raising at all; the answer is the best AND of m numbers as they are.', 'A single number → the answer is that number raised as far as helps.', 'Answer 0 → when no bit can be shared within the budget.'],
    mistakes: ['Raising a number to x | target, which can cost more than the smallest number containing target.', 'Testing a new bit on its own instead of together with the bits already secured.', 'Choosing the m largest numbers instead of the m cheapest for the current mask.'],
    hints: ['For a fixed set of required bits, what is the cheapest value at least x that has all of them?', 'Is it worth giving up all lower bits to gain one higher bit?'],
    interview: 'Separate the two ideas: the cost of making one number contain a mask (jump at the highest missing bit and clear the bits below), and the high-to-low bit greedy over masks. Mention that sorting can be replaced by selecting the m smallest costs.',
  },
  examples: [
    { name: 'Raising beats keeping', raw: { nums: '5, 2, 6', k: '3', m: '2' }, why: '5 AND 6 is 4 for free, but raising 5 to 7 (2 steps) and 6 to 7 (1 step) gives 7 within the budget.' },
    { name: 'Nothing can be shared', raw: { nums: '1, 2, 4, 8', k: '0', m: '4' }, why: 'Each number has a different single bit and nothing may be raised, so the AND is 0 and every candidate is rejected.' },
    { name: 'Single number', raw: { nums: '6', k: '1', m: '1' }, why: 'One step turns 6 into 7, which is all ones in three bits.' },
    { name: 'Lifting both copies', raw: { nums: '3, 3, 8', k: '2', m: '2' }, why: 'The two 3s AND to 3 as they are, but one step each makes them 4 and 4, so the answer is 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, MAX_V));
    const k = randInt(rand, 0, MAX_K);
    const m = randInt(rand, 1, n);
    return { nums: nums.join(', '), k: S(k), m: S(m) };
  },
});
