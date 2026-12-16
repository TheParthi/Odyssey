import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 9;
const MAX_V = 50;

const header = solveNote(
  'returns the largest product of five entries of nums taken at five different positions',
  'nums',
  'A plain function is enough; the answer is one number.',
  'Picking a fixed-size team or basket whose combined score multiplies, where negatives can flip signs.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const maximumProduct = problem<In, number>({
  id: 'maximum-product',
  title: 'Maximum Product',
  source: restCredit(1123, 'Maximum Product', [
    tufPage('maximum-product', 'Maximum Product'),
    page('Codeforces 1406B "Maximum Product" (the same five-element question)', 'https://codeforces.com/problemset/problem/1406/B'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1123'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `5 to ${String(MAX_N)} whole numbers from -${String(MAX_V)} to ${String(MAX_V)}, separated by commas.` }],
  limits: `5–${String(MAX_N)} numbers, each from -${String(MAX_V)} to ${String(MAX_V)}. (The original allows 100,000 numbers from -3,000 to 3,000 with a 64-bit answer; small values keep every product exact and every choice visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 5, max: MAX_N, lo: -MAX_V, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let best = -Infinity;
    for (let mask = 0; mask < 1 << nums.length; mask++) {
      const picked = nums.filter((_, k) => (mask >> k) & 1);
      if (picked.length === 5) best = Math.max(best, picked.reduce((p, x) => p * x, 1));
    }
    return best;
  },
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = v['a'] as number[];
      const k = at(v['k']);
      const i = at(v['i']);
      const marks: Record<string, number> = {};
      if (i !== null && i >= 0 && i < a.length) marks['i'] = i;
      const settled = k === null ? [] : [...Array.from({ length: Math.min(k, a.length) }, (_, x) => x), ...Array.from({ length: Math.max(0, 5 - k) }, (_, x) => a.length - 1 - x)];
      return arrayViz(a, { marks, highlight: i === null ? [] : [i], settled });
    }
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'k', 'l', 't', 'idx']) {
      const x = at(v[key]);
      if (x !== null && x < input.nums.length) marks[key] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every group of five',
    idea: 'Five nested loops pick positions i < j < k < l < t, multiply the five values and keep the largest product seen. It checks all C(n, 5) groups, which is fine for tiny inputs and hopeless for 100,000 numbers.',
    watch: ['i', 'j', 'k', 'l', 't', 'p', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = null;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        for (let l = k + 1; l < n; l++) {
          for (let t = l + 1; t < n; t++) {
            const p = nums[i] * nums[j] * nums[k] * nums[l] * nums[t];
            if (best === null || p > best) {
              best = p;
            }
          }
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of nums in n.', 'Every loop bound below uses it, so a short name keeps the lines readable.', 'nums.length is read once and kept in a constant.', 'Writing nums.length in every loop works the same, only longer.', 'Naming a value that several loops share.'),
      N(3, 'Starts best as null, meaning no group tried yet.', 'Products can be negative, so zero or -1 would be a wrong starting answer.', 'null is replaced by the first product without any comparison.', '-Infinity also works as a start, but it prints oddly in the panel.', 'A running maximum when every value may be negative.'),
      N(4, 'Chooses the first position i of the group.', 'Every index may be the smallest position of the best group.', 'i runs over every index of nums.', 'Stopping i at n - 5 would skip loops that cannot finish a group.', 'The outer loop of a fixed-size combination search.'),
      N(5, 'Chooses the second position j, after i.', 'Strictly increasing positions list each group exactly once.', 'j starts at i + 1 and runs to the end.', 'Starting at 0 would revisit groups and reuse positions.', 'Nesting loops to choose distinct positions in order.'),
      N(6, 'Chooses the third position k, after j.', 'The same ordering rule keeps the group free of repeats.', 'k starts at j + 1 and runs to the end.', 'A recursive chooser would replace all five loops with one function.', 'The middle level of a five-way combination.'),
      N(7, 'Chooses the fourth position l, after k.', 'One more distinct position is needed before the last one.', 'l starts at k + 1 and runs to the end.', 'Skipping this level would choose groups of four, not five.', 'A deeper level of a nested combination.'),
      N(8, 'Chooses the fifth position t, after l.', 'With t fixed the group of five is complete.', 't starts at l + 1 and runs to the end.', 'An early bound on t cannot change the answer, only the speed.', 'The innermost level, where each full group is formed.'),
      N(9, 'Multiplies the five chosen values into p.', 'The product of this group is the candidate answer.', 'Four multiplications of the values at i, j, k, l and t.', 'With the original limits this needs 64-bit integers; here it stays exact.', 'Scoring one candidate group.'),
      N(10, 'Checks whether this is the first group or a better product.', 'Only a larger product should replace the best so far.', 'The null test handles the first group; the second compares values.', 'Math.max with a -Infinity start would do the same in one line.', 'Updating a running maximum safely.'),
      N(11, 'Records p as the new best product.', 'It is the largest product of any group tried so far.', 'A plain assignment replaces the old best.', 'Storing the five positions too would allow printing the group.', 'Keeping the best candidate of an exhaustive search.'),
      N(18, 'Returns the largest product found.', 'Every group of five positions has been tried, so best is the answer.', 'n is at least 5, so best is always a real product here.', 'Returning the group instead of the product is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁵)', space: 'O(1)', reason: 'Five nested loops visit C(n, 5) groups, which grows like n to the fifth power; only a few numbers are stored.' },
  },
  better: {
    name: 'Sort, then mix the smallest and the largest',
    idea: 'After sorting, a best group always takes some k values from the small (most negative) end and the other 5 - k from the large end. Try all six splits k = 0..5 and keep the largest product.',
    watch: ['a', 'k', 'i', 'p', 'best'],
    listing: `function solve({ nums }) {
  const a = nums.slice().sort((x, y) => x - y);
  const n = a.length;
  let best = null;
  for (let k = 0; k <= 5; k++) {
    let p = 1;
    for (let i = 0; i < k; i++) {
      p *= a[i];
    }
    for (let i = n - 1; i >= n - (5 - k); i--) {
      p *= a[i];
    }
    if (best === null || p > best) {
      best = p;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy a of the numbers.', 'In sorted order the most negative values sit at the left end and the largest at the right.', 'slice copies; the comparator x - y sorts by value, not as text.', 'Sorting nums in place would change the caller\'s data.', 'Preparing extremes for an extreme-value argument.'),
      N(3, 'Stores the length in n.', 'The right-hand loop counts back from the end of a.', 'a.length is read once.', 'Using a.length everywhere works the same, only longer.', 'Naming a shared bound.'),
      N(4, 'Starts best as null, meaning no split tried yet.', 'Products may be negative, so a fixed starting number could be wrong.', 'The first split\'s product replaces null directly.', '-Infinity as a start works too but prints as null anyway.', 'A running maximum over a few candidates.'),
      N(5, 'Tries each split k: k values from the small end, 5 - k from the large end.', 'Six splits cover every shape a best group can take.', 'k runs from 0 to 5 inclusive.', 'Only k = 0, 2 and 4 can win when a product is positive, but trying all six is simpler and safe.', 'Enumerating a handful of structural candidates.'),
      N(6, 'Starts this split\'s product at 1.', '1 is the neutral value for multiplication.', 'A fresh product for every k.', 'Starting at 0 would make every product zero.', 'Accumulating a product.'),
      N(7, 'Walks over the k smallest values.', 'These are the most negative ones, useful in pairs to make a large positive.', 'i runs from 0 to k - 1.', 'Taking the k values with the largest magnitude needs absolute values, a different idea.', 'Taking a prefix of a sorted array.'),
      N(8, 'Multiplies the small value a[i] into p.', 'It is part of this split\'s group.', 'p is multiplied in place.', 'A reduce call over a slice does the same in one line.', 'Building a product step by step.'),
      N(10, 'Walks over the 5 - k largest values, from the end.', 'The rest of the group comes from the large end.', 'i counts down from n - 1 while it stays inside the last 5 - k slots.', 'Since n >= 5, the two ranges never overlap.', 'Taking a suffix of a sorted array.'),
      N(11, 'Multiplies the large value a[i] into p.', 'It completes this split\'s group of five.', 'p is multiplied in place.', 'A second accumulator joined at the end would also work.', 'Building a product step by step.'),
      N(13, 'Checks whether this split is the first or beats the best.', 'Only a larger product should replace the best so far.', 'The null test lets the first split through.', 'Math.max would combine the test and the update.', 'Updating a running maximum.'),
      N(14, 'Records p as the best product so far.', 'This split gives the largest product seen.', 'A plain assignment.', 'Recording k as well would tell which split won.', 'Keeping the best of a few candidates.'),
      N(17, 'Returns the best product over the six splits.', 'Some split always matches a best group, so the maximum is the answer.', 'best holds a real product after the first split.', 'Returning the split instead would answer a different question.', 'The end of a small candidate search.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the six splits then do at most 30 multiplications. The sorted copy uses O(n) memory.' },
  },
  optimal: {
    name: 'One pass keeping the largest and smallest product per count',
    idea: 'Walk through the numbers once. For each count c from 1 to 5, keep the largest and the smallest product of c values chosen so far. A new value x extends a (c - 1)-group: multiplying by x turns the smallest into the largest when x is negative, so both are kept.',
    watch: ['idx', 'x', 'c', 'a', 'b', 'hi', 'lo'],
    listing: `function solve({ nums }) {
  const hi = [1, null, null, null, null, null];
  const lo = [1, null, null, null, null, null];
  for (let idx = 0; idx < nums.length; idx++) {
    const x = nums[idx];
    for (let c = 5; c >= 1; c--) {
      if (hi[c - 1] === null) continue;
      const a = hi[c - 1] * x;
      const b = lo[c - 1] * x;
      hi[c] = hi[c] === null ? Math.max(a, b) : Math.max(hi[c], a, b);
      lo[c] = lo[c] === null ? Math.min(a, b) : Math.min(lo[c], a, b);
    }
  }
  return hi[5];
}`,
    notes: [
      header,
      N(2, 'Creates hi, the largest product for each count 0 to 5.', 'hi[c] will hold the best product of c values chosen from the prefix seen so far.', 'hi[0] is 1, the empty product; null marks counts not yet possible.', 'Using -Infinity instead of null works but hides "impossible" behind a number.', 'A dynamic-programming table indexed by how many items are taken.'),
      N(3, 'Creates lo, the smallest product for each count 0 to 5.', 'A very negative product can become the largest after one more negative value.', 'lo[0] is 1 and the rest start as null, like hi.', 'Tracking only hi fails on two negatives, as the sort method shows.', 'Keeping a min beside a max when signs can flip.'),
      N(4, 'Visits each position idx of nums in order.', 'Each value gets one chance to join the groups built before it, so positions stay distinct.', 'idx runs from 0 to the last index.', 'A for...of loop would hide the position from the picture.', 'The single pass of a prefix dynamic program.'),
      N(5, 'Reads the current value into x.', 'It is the value that may extend every smaller group.', 'A plain read of nums at idx.', 'Reading nums[idx] in each formula works but repeats the lookup.', 'Naming the item being considered.'),
      N(6, 'Tries counts c from 5 down to 1.', 'Going downward means hi[c - 1] still holds groups that do not use x, so x is used at most once.', 'c starts at 5 and decreases to 1.', 'Going upward would let x extend a group that already contains x.', 'The reverse inner loop of a 0/1 knapsack-style update.'),
      N(7, 'Skips count c when no group of c - 1 values exists yet.', 'With fewer than c - 1 values seen, a group of c cannot be formed.', 'A null entry means "not possible yet"; continue moves to the next c.', 'Starting c at the number of values seen would avoid the check, with more bookkeeping.', 'Guarding an update that depends on an earlier state.'),
      N(8, 'Computes a, x times the largest product of c - 1 values.', 'If x is positive, this is the best way to extend to c values.', 'One multiplication.', 'Computing it inside Math.max would make the picture lose the value.', 'Forming a candidate from a stored maximum.'),
      N(9, 'Computes b, x times the smallest product of c - 1 values.', 'If x is negative, the smallest product flips into the largest.', 'One multiplication.', 'Choosing a or b by the sign of x saves a step but adds a branch.', 'Forming a candidate from a stored minimum.'),
      N(10, 'Updates hi[c] with the larger of its old value, a and b.', 'The best c-group either skips x (old value) or uses x (a or b).', 'When hi[c] is still null only a and b are compared.', 'A separate if for the null case would split this line in two.', 'The take-or-skip transition of a dynamic program.'),
      N(11, 'Updates lo[c] with the smaller of its old value, a and b.', 'The smallest c-group is needed for later negative values.', 'Mirrors the hi update with Math.min.', 'Dropping lo would break inputs with an even number of negatives.', 'Maintaining both extremes when multiplication flips order.'),
      N(14, 'Returns hi[5], the largest product of five values.', 'After the last value, hi[5] covers every group of five positions.', 'n >= 5 guarantees hi[5] is a real number.', 'Returning lo[5] would answer the minimum-product question.', 'Reading the final cell of a dynamic-programming table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n values updates five counts with constant work; the two tables always hold six numbers each.' },
  },
  teaching: {
    statement: 'You are given a list of at least five integers, some possibly negative. Choose five entries at five different positions and multiply them. Return the largest product you can get.',
    inputFormat: 'nums: a list of integers (5 or more of them).',
    outputFormat: 'One integer: the largest product of five entries.',
    intuition: 'Only the extremes matter: big positive values help, and pairs of very negative values multiply into big positives. So a best group is always some values from the small end plus the rest from the large end. Tracking the largest and smallest product of each size handles the sign flips in one pass.',
    bruteForce: 'Five nested loops over all C(n, 5) groups, keeping the best product: O(n⁵) time, O(1) memory.',
    optimal: 'Either sort and try the six splits (k smallest plus 5 - k largest) in O(n log n), or keep the max and min product for each group size 0 to 5 in one O(n) pass with O(1) memory.',
    edgeCases: ['Exactly five numbers → the only group is all of them.', 'All numbers negative → the best is the five closest to zero, and the answer is negative.', 'Zeros present → 0 may be the best possible product.', 'Two very negative numbers can beat positive ones once multiplied together.', 'With 100,000 numbers the quadratic or worse methods are far too slow.'],
    mistakes: ['Taking only the five largest values, which misses two large negatives multiplying to a big positive.', 'Tracking only the maximum product per size, forgetting the minimum that a negative flips.', 'Using a 32-bit integer: five values of 3,000 multiply to about 2.4 × 10¹⁷.'],
    hints: ['Which values can possibly be in a best group: the middle of the sorted order, or the ends?', 'If a new value is negative, which earlier product becomes the best one when multiplied by it?', 'How many different mixes of "smallest" and "largest" values are there for a group of five?'],
    interview: 'Ask whether values can be negative or zero and how large the product can get (64-bit). Explain the sorting argument, give the six-split check, then mention the O(n) max/min dynamic program as a generalisation to any group size.',
  },
  examples: [
    { name: 'Two negatives pay off', raw: { nums: '3, -7, 2, -8, 5, 1, 4' }, why: 'The best group uses -7 and -8, whose product is a large positive, with 5, 4 and 3.' },
    { name: 'All negative', raw: { nums: '-2, -9, -1, -4, -6, -3' }, why: 'Edge case: five negatives always give a negative product, so the five closest to zero win.' },
    { name: 'Exactly five with a zero', raw: { nums: '6, 0, -3, 4, 2' }, why: 'Edge case: only one group exists, and its product is 0.' },
    { name: 'Positives only', raw: { nums: '1, 9, 2, 8, 3, 7, 4, 6' }, why: 'With no negatives the five largest values form the best group.' },
    { name: 'Four negatives and one big positive', raw: { nums: '-10, -9, 1, -8, -7, 2, 10' }, why: 'Taking all four negatives and the 10 beats any group with fewer negatives.' },
  ],
  generate(rand) {
    const n = randInt(rand, 5, MAX_N);
    const hi = rand() < 0.5 ? 9 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
