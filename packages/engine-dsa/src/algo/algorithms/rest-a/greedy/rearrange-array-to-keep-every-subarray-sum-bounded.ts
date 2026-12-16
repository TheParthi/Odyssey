import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns an order of nums in which every block of neighbours has a total smaller in size than max - min, or [] if none exists',
  'nums',
  'A plain function returning the new order; nothing needs a class.',
  'Scheduling deposits and withdrawals so the running balance never swings too far.',
);

/** The largest |sum| of any block, as maxPrefix - minPrefix, compared with max - min. */
function isBounded(o: ReadonlyArray<number>): boolean {
  let best = 0;
  for (let l = 0; l < o.length; l++) {
    let s = 0;
    for (let r = l; r < o.length; r++) {
      s += o[r] ?? 0;
      best = Math.max(best, Math.abs(s));
    }
  }
  return best < Math.max(...o) - Math.min(...o);
}

export const rearrangeArrayToKeepEverySubarraySumBounded = problem<In, number[]>({
  id: 'rearrange-array-to-keep-every-subarray-sum-bounded',
  title: 'Rearrange Array to Keep Every Subarray Sum Bounded',
  source: restCredit(1169, 'Rearrange Array to Keep Every Subarray Sum Bounded', [
    page('TakeUForward practice page: "Rearrange Array to Keep Every Subarray Sum Bounded"', 'https://takeuforward.org/practice/dsa/rearrange-array-to-keep-every-subarray-sum-bounded'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1169'],
  fields: [{ name: 'nums', label: 'Numbers (they must add up to 0)', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 6 of them, total exactly 0.' }],
  limits: '1–6 numbers, each from -20 to 20, adding up to exactly 0. (The original allows 300,000 numbers from -10^9 to 10^9; six keeps the try-every-order search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const total = a.input.reduce((x, y) => x + y, 0);
    if (total !== 0) return { ok: false, errors: [{ field: 'nums', message: `The numbers add up to ${S(total)}; this problem needs a total of exactly 0.` }] };
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const a = nums.slice();
    let found: number[] = [];
    const permute = (k: number): void => {
      if (found.length > 0) return;
      if (k === a.length) {
        if (isBounded(a)) found = a.slice();
        return;
      }
      for (let i = k; i < a.length; i++) {
        [a[k], a[i]] = [a[i] ?? 0, a[k] ?? 0];
        permute(k + 1);
        [a[k], a[i]] = [a[i] ?? 0, a[k] ?? 0];
      }
    };
    permute(0);
    return found;
  },
  format: (o) => (o.length === 0 ? 'no valid order: []' : isBounded(o) ? `a valid order of [${o.slice().sort((x, y) => x - y).join(', ')}]` : `INVALID order [${o.join(', ')}]`),
  pic(v, input) {
    if (Array.isArray(v['out'])) {
      const out = v['out'] as number[];
      return arrayViz(out, { highlight: out.length > 0 ? [out.length - 1] : [] });
    }
    return arrayViz(input.nums);
  },
  brute: {
    name: 'Try every order, pruning on the running total',
    idea: 'Every block total is the difference of two running totals (counting the empty start, 0), so the order works exactly when the highest and lowest running totals are less than max - min apart. Build orders one number at a time and abandon a branch as soon as that gap is reached.',
    watch: ['lo', 'hi', 'a', 'used', 'out', 'sum', 'low', 'high', 'k', 's', 'ok', 'found'],
    listing: `function solve({ nums }) {
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const a = nums.slice().sort((x, y) => x - y);
  const used = a.map(() => false);
  const out = [];
  function place(sum, low, high) {
    if (high - low >= hi - lo) {
      return false;
    }
    for (let k = 0; k < a.length; k++) {
      if (used[k] || (k > 0 && a[k] === a[k - 1] && !used[k - 1])) {
        continue;
      }
      used[k] = true;
      out.push(a[k]);
      const s = sum + a[k];
      const ok = place(s, Math.min(low, s), Math.max(high, s));
      if (ok) {
        return true;
      }
      out.pop();
      used[k] = false;
    }
    return out.length === a.length;
  }
  const found = place(0, 0, 0);
  if (found) {
    return out;
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Finds the smallest number, lo.', 'The allowed bound is max - min, so the minimum is needed.', 'Math.min over the spread-out list.', 'A manual loop would find it too; spreading is fine for a few numbers.', 'Computing the fixed bound before a search.'),
      N(3, 'Finds the largest number, hi.', 'Together with lo it fixes the bound hi - lo that every block must stay under.', 'Math.max over the spread-out list.', 'Sorting first and reading both ends would also give lo and hi.', 'Computing the fixed bound before a search.'),
      N(4, 'Makes a sorted copy a of the numbers.', 'Sorting puts equal numbers side by side, so repeated orders can be skipped.', 'slice copies; sort with x - y orders numbers by value.', 'Without the sort, duplicates would make the search try the same order many times.', 'Preparing a multiset for permutation search.'),
      N(5, 'Marks every number as not used yet.', 'Each number must appear exactly once in the order.', 'map builds a list of false, one per number.', 'A Set of used indices works too but is slower to read.', 'Tracking choices in a permutation search.'),
      N(6, 'Starts the order being built, out, empty.', 'Numbers are appended and removed as the search goes deeper and back.', 'A plain array used as a stack.', 'Passing a new array into each call would copy it every time.', 'Building a permutation in place.'),
      N(7, 'Defines place(sum, low, high): can the rest be added while the gap stays small?', 'sum is the running total, low and high the lowest and highest running totals so far.', 'The helper reads lo, hi, a, used and out from solve.', 'Recomputing every block total at the end would cost O(n²) per order.', 'Backtracking that carries a running summary instead of the whole history.'),
      N(8, 'Checks whether the running totals have spread too far apart.', 'Some block already has a total of size high - low, which is not below hi - lo.', 'Compares the spread with the bound.', 'Waiting until the order is complete would explore hopeless branches.', 'Pruning a search as soon as a rule breaks.'),
      N(9, 'Abandons this branch.', 'Adding more numbers can only keep or widen the spread, never shrink it.', 'Returns false to the caller.', 'Continuing would only find more broken orders.', 'The failing exit of a pruned search.'),
      N(11, 'Tries each unused number, index k, as the next one.', 'Any remaining number could come next in a valid order.', 'k walks the sorted copy from left to right.', 'Choosing only by sign, as the greedy does, needs the proof the greedy gives.', 'Enumerating the next element of a permutation.'),
      N(12, 'Checks whether index k is used or repeats an equal unused neighbour.', 'Used numbers cannot return, and swapping equal numbers would rebuild the same order.', 'An equal value at k - 1 that is still unused must be picked first.', 'Deduplicating finished orders with a Set would still waste the search.', 'Skipping duplicate branches in permutations of a multiset.'),
      N(13, 'Skips this choice of k.', 'It would either reuse a number or repeat an order already tried.', 'continue jumps to the next k.', 'Wrapping the rest of the body in an else adds nesting for nothing.', 'Filtering choices inside a search loop.'),
      N(15, 'Marks a[k] as used.', 'Deeper levels must not pick it again.', 'Sets used[k] to true.', 'Removing it from the array would shift indices and need copying.', 'Taking a choice in backtracking.'),
      N(16, 'Appends a[k] to the order.', 'out is the answer if this branch succeeds.', 'push adds it at the end.', 'Writing at index out.length is the same thing.', 'Extending a partial permutation.'),
      N(17, 'Computes the new running total s.', 'It becomes one more running total whose spread must stay small.', 'Adds a[k] to sum.', 'Summing out again each time would cost O(n).', 'Maintaining a prefix sum during a search.'),
      N(18, 'Asks whether the rest can be placed, with the updated low and high.', 'The rest of the order is the same question with one more number fixed.', 'Passes s and the new extremes; the answer goes to ok.', 'Calling inside an if would hide the call in a condition, which the trace re-evaluates.', 'The recursive step of backtracking.'),
      N(19, 'Checks whether that branch found an order.', 'If it did, out already holds the full valid order.', 'ok holds the result of the call.', 'Inspecting out.length would also tell, but ok says it directly.', 'Propagating success in a search.'),
      N(20, 'Passes the success up.', 'The caller must stop too and keep out as it is.', 'Returns true without undoing anything.', 'Undoing here would destroy the answer held in out.', 'Short-circuiting a successful search.'),
      N(22, 'Removes a[k] from the end of the order.', 'This choice failed, so the next k starts from the same partial order.', 'pop drops the last element.', 'Truncating with out.length = ... does the same.', 'Undoing a choice in backtracking.'),
      N(23, 'Marks a[k] as free again.', 'Other positions may still use this number.', 'Sets used[k] back to false.', 'Forgetting this would make later branches miss numbers.', 'Undoing a choice in backtracking.'),
      N(25, 'Reports whether this call holds a complete order.', 'With every number placed, the loop skipped all of them and the order is valid; otherwise no choice worked.', 'True exactly when out has all n numbers, false for a partial order whose choices all failed.', 'A separate base case before the loop would do the same check one step earlier.', 'The exit of a backtracking level that doubles as its success test.'),
      N(27, 'Starts the search with total 0 and spread 0.', 'The empty start counts as a running total of 0.', 'Calls place(0, 0, 0) and keeps its answer in found.', 'Starting low and high at the first number would forget blocks that start at index 0.', 'Launching a backtracking search.'),
      N(28, 'Checks whether an order was found.', 'Only then does out hold a complete answer.', 'found is the search\'s true/false answer.', 'Checking out.length === nums.length is an equivalent test.', 'Choosing between the answer and the "none" value.'),
      N(29, 'Returns the order that was found.', 'It satisfies the bound for every block.', 'Returns out itself.', 'Returning a copy is not needed: nothing changes it afterwards.', 'Returning the result of a search.'),
      N(31, 'Returns an empty list: no order works.', 'This happens only when max - min is 0, i.e. all numbers are 0.', 'Returns [] as the problem asks.', 'Returning null would not match the required output type.', 'The "impossible" answer of a construction problem.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'Without pruning there are up to n! orders, each built one number at a time; the recursion and the order take O(n) memory.' },
  },
  optimal: {
    name: 'Greedy on the sign of the running total',
    idea: 'If all numbers are 0, no order works. Otherwise keep a running total: when it is 0 or below, add a non-negative number; when it is above 0, add a negative one. The running total then never goes above max or down to min, so any two running totals differ by less than max - min.',
    watch: ['pos', 'neg', 'out', 'sum', 'p', 'q'],
    listing: `function solve({ nums }) {
  if (nums.every((x) => x === 0)) {
    return [];
  }
  const pos = nums.filter((x) => x >= 0);
  const neg = nums.filter((x) => x < 0);
  const out = [];
  let sum = 0;
  let p = 0;
  let q = 0;
  while (out.length < nums.length) {
    if (sum <= 0) {
      sum += pos[p];
      out.push(pos[p]);
      p++;
    } else {
      sum += neg[q];
      out.push(neg[q]);
      q++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Checks whether every number is 0.', 'Then max - min is 0 and no block total can be strictly below it.', 'every stops at the first non-zero number.', 'Comparing Math.max and Math.min gives the same test.', 'Ruling out the impossible case before constructing.'),
      N(3, 'Returns an empty list for the all-zero case.', 'The problem asks for [] when no order works.', 'Returns a new empty array.', 'Throwing an error would not match the required output.', 'The "impossible" answer of a construction problem.'),
      N(5, 'Collects the non-negative numbers, pos.', 'These are added when the running total is 0 or below.', 'filter keeps x >= 0 in their original order.', 'Putting zeros with the negatives breaks the rule: the total may be 0 with only zeros and positives left.', 'Splitting items by the role they play in a greedy.'),
      N(6, 'Collects the negative numbers, neg.', 'These are added when the running total is above 0.', 'filter keeps x < 0.', 'Sorting the groups is not needed; any order inside a group works.', 'Splitting items by the role they play in a greedy.'),
      N(7, 'Starts the answer order, out, empty.', 'Numbers are appended one at a time.', 'A plain array that only grows at its end.', 'Writing into a fixed-size array with an index is the same.', 'Building an output sequence greedily.'),
      N(8, 'Starts the running total at 0.', 'Block totals are differences of running totals, starting from 0.', 'sum holds the total of out so far.', 'Recomputing the total of out would cost O(n) per step.', 'Maintaining a prefix sum.'),
      N(9, 'Starts p at the first non-negative number.', 'p is the next unused entry of pos.', 'An index into pos.', 'Shifting pos would cost O(n) per removal.', 'A read pointer into a list of items.'),
      N(10, 'Starts q at the first negative number.', 'q is the next unused entry of neg.', 'An index into neg.', 'Popping from the end of neg would work just as well.', 'A read pointer into a list of items.'),
      N(11, 'Keeps adding until every number is placed.', 'Each pass places exactly one number.', 'Compares the length of out with n.', 'A for loop over n passes would read the same.', 'A construction loop with one item per pass.'),
      N(12, 'Checks whether the running total is 0 or below.', 'Then a non-negative number is safe and always exists while numbers remain.', 'The rest of the numbers add up to -sum, which is at least 0, so they cannot all be negative.', 'Using sum < 0 would let the total sit at 0 with only negatives chosen next, which can still work but needs another argument.', 'The sign test of a balancing greedy.'),
      N(13, 'Adds the next non-negative number to the running total.', 'Starting from 0 or below, adding at most max keeps the total at most max.', 'sum grows by pos[p].', 'Picking the largest one first is not needed; any one keeps the bound.', 'Updating a prefix sum.'),
      N(14, 'Appends that number to the order.', 'It is the next element of the answer.', 'push adds pos[p] at the end.', 'Building the order backwards would need reversing later.', 'Emitting the greedy choice.'),
      N(15, 'Moves p past the used number.', 'It must not be used twice.', 'p grows by one, to the next unused entry.', 'Removing it from pos would cost more.', 'Advancing a read pointer.'),
      N(17, 'Adds the next negative number to the running total.', 'From above 0, adding something no smaller than min keeps the total above min.', 'sum drops by the size of neg[q].', 'Adding a non-negative here could push the total past max.', 'Updating a prefix sum.'),
      N(18, 'Appends that negative number to the order.', 'It is the next element of the answer.', 'push adds neg[q] at the end.', 'Any negative works; the order inside neg does not matter.', 'Emitting the greedy choice.'),
      N(19, 'Moves q past the used number.', 'It must not be used twice.', 'q grows by one, to the next unused entry.', 'A negative always remains here, because the rest add up to -sum, below 0.', 'Advancing a read pointer.'),
      N(22, 'Returns the finished order.', 'All running totals lie above min and at most max, so every block total is smaller in size than max - min.', 'Returns out, which now holds all n numbers.', 'Verifying every block again would cost O(n²) and is not needed after the proof.', 'Returning a greedy construction.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass splits the numbers by sign and one pass places each number once; the two groups and the answer take O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers that add up to 0. Reorder them so that for every block of consecutive positions, the absolute value of the block\'s total is strictly smaller than (largest number - smallest number). Return such an order, or an empty list if none exists. Any valid order is accepted.',
    inputFormat: 'nums: a list of whole numbers (they may be negative) whose total is exactly 0.',
    outputFormat: 'A reordering of nums meeting the rule, or [] if impossible. Odyssey shows whether the order is valid and which numbers it uses, since many orders can be right.',
    intuition: 'A block total is the difference between two running totals (one of them can be the 0 before the first number). So the rule says: the running totals must stay within a window narrower than max - min. Keep the running total near 0 by adding a non-negative number whenever it is 0 or below and a negative one whenever it is above 0.',
    bruteForce: 'Try orders one number at a time, tracking the lowest and highest running totals and abandoning a branch once they are max - min apart. Up to n! orders in the worst case.',
    optimal: 'If all numbers are 0, return []. Otherwise apply the sign greedy: every running total ends up above min and at most max, so the gap is below max - min. O(n) time.',
    edgeCases: ['A single number: it must be 0 (the total is 0), so the answer is [].', 'All numbers 0: max - min is 0 and nothing is strictly below 0, so [].', 'Zeros mixed with other numbers: zeros are safe to add while the total is 0 or below.', 'One large positive balanced by many small negatives: the greedy keeps adding negatives while the total stays above 0.'],
    mistakes: ['Checking only the whole array or single numbers instead of every block.', 'Forgetting that the empty prefix (total 0) counts as a running total.', 'Adding a positive number while the total is already positive, which can push it above max.'],
    hints: ['How can the total of positions l..r be written using two running totals?', 'If the running total is negative, what kind of number can you add without leaving the safe window?'],
    interview: 'State the prefix-sum reformulation first: max |block total| equals max prefix minus min prefix. Then argue the greedy keeps every prefix in (min, max], and mention the all-zero case as the only impossible input. Clarify that any valid order is accepted.',
  },
  examples: [
    { name: 'Three numbers', raw: { nums: '3, -2, -1' }, why: 'A small mixed list; both methods find an order whose running totals stay inside the window.' },
    { name: 'All zeros', raw: { nums: '0, 0, 0' }, why: 'max - min is 0, so no order can work and the answer is [].' },
    { name: 'Single zero', raw: { nums: '0' }, why: 'The smallest input; a single number must be 0, so this is also impossible.' },
    { name: 'Search has to back up', raw: { nums: '-3, -3, -3, -3, 6, 6' }, why: 'Putting three -3s first reaches a running total of -9, which equals max - min, so the brute force must back up.' },
    { name: 'Zeros among others', raw: { nums: '0, 5, -4, 0, -1' }, why: 'Zeros join the non-negative group and are placed while the total is 0 or below.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    if (n === 1) return { nums: '0' };
    const hi = rand() < 0.5 ? 5 : 15;
    for (let tries = 0; tries < 20; tries++) {
      const a: number[] = Array.from({ length: n - 1 }, (): number => randInt(rand, -hi, hi));
      const last = -a.reduce((x, y) => x + y, 0);
      if (Math.abs(last) <= 20) return { nums: [...a, last].join(', ') };
    }
    return { nums: Array.from({ length: n }, (): number => 0).join(', ') };
  },
});
