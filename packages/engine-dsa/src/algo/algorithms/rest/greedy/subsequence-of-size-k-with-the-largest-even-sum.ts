import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest even total of exactly k entries, or -1 when no k entries add up to an even number',
  'nums and k',
  'A plain function is enough; the answer is one number built from a few running values.',
  'Picking a fixed-size team or basket whose total must have a given parity.',
);

export const subsequenceOfSizeKWithTheLargestEvenSum = problem<In, number>({
  id: 'subsequence-of-size-k-with-the-largest-even-sum',
  title: 'Subsequence of Size K With the Largest Even Sum',
  source: restCredit(413, 'Subsequence of Size K With the Largest Even Sum', [
    page('TakeUForward practice page: "Subsequence of Size K With the Largest Even Sum"', 'https://takeuforward.org/practice/dsa/subsequence-of-size-k-with-the-largest-even-sum'),
    doocs(2098, 'Subsequence of Size K With the Largest Even Sum'),
    leetcode('subsequence-of-size-k-with-the-largest-even-sum', 2098, 'Subsequence of Size K With the Largest Even Sum'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0413'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 50, separated by commas. 1 to 6 of them.' },
    { name: 'k', label: 'How many to pick, k', hint: 'A whole number from 1 up to how many numbers you entered.' },
  ],
  limits: '1–6 numbers, each 0–50; 1 ≤ k ≤ how many numbers. (The original allows 100,000 numbers up to 100,000; six keeps every subset of the brute force on screen.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 0, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 6);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k is ${S(k.input)} but there are only ${S(a.input.length)} numbers to pick from.`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let best = -1;
    const pick = (from: number, left: number, total: number): void => {
      if (left === 0) {
        if (total % 2 === 0) best = Math.max(best, total);
        return;
      }
      for (let p = from; p <= nums.length - left; p++) pick(p + 1, left - 1, total + (nums[p] ?? 0));
    };
    pick(0, k, 0);
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = v['a'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < a.length) marks['i'] = v['i'];
      return arrayViz(a, { marks, highlight: Object.values(marks), range: [0, input.k - 1] });
    }
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const chosen = input.nums.map((_, b) => b).filter((b) => ((mask >> b) & 1) === 1);
    return arrayViz(input.nums, { marks, highlight: chosen });
  },
  brute: {
    name: 'Try every subset',
    idea: 'Each of the 2^n bitmasks names one subset: bit j set means entry j is taken. Keep the subsets with exactly k entries whose total is even, and remember the largest total. Simple to trust, but the work doubles with every extra number.',
    watch: ['mask', 'j', 'count', 'sum', 'best'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  let best = -1;
  let mask = 0;
  let j = 0;
  let count = 0;
  let sum = 0;
  for (mask = 0; mask < (1 << n); mask++) {
    count = 0;
    sum = 0;
    for (j = 0; j < n; j++) {
      if ((mask >> j) & 1) {
        count++;
        sum += nums[j];
      }
    }
    if (count === k && sum % 2 === 0 && sum > best) {
      best = sum;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are, n.', 'n sets both the number of bitmasks and the length of each one.', 'Reads nums.length once into a constant.', 'Writing nums.length everywhere works too but is noisier.', 'Any subset enumeration over an array.'),
      N(3, 'Starts best at -1, the answer when nothing qualifies.', 'The problem asks for -1 when no k entries make an even total.', 'Every real even total is 0 or more, so it beats -1.', 'A separate "found" flag would say the same thing with more code.', 'A running maximum with a sentinel value.'),
      N(4, 'Declares the bitmask, mask, before the loop.', 'Declared up front, the variables panel can show it from the first step.', 'Starts at 0, the empty subset.', 'Declaring it inside the for header would hide it before the loop starts.', 'Loops whose counter is watched on every step.'),
      N(5, 'Declares the bit position j before the loops.', 'j walks over the n bits of each mask; declaring it once keeps the trace quick.', 'Starts at 0; the inner loop resets it each time.', 'A const inside the loop would be redeclared on every pass.', 'Inner loop counters that the picture marks.'),
      N(6, 'Declares count, the number of entries in the current subset.', 'Only subsets with exactly k entries are allowed.', 'Reset to 0 for every mask, then raised once per set bit.', 'Counting bits with a popcount trick would be shorter but less readable.', 'Checking the size of a subset.'),
      N(7, 'Declares sum, the total of the current subset.', 'The total decides both the parity test and the comparison with best.', 'Reset to 0 for every mask, then grows by each chosen entry.', 'Rebuilding the subset as an array first would use more memory.', 'Scoring a candidate subset.'),
      N(8, 'Walks every mask from 0 up to 2^n - 1.', 'Each mask is one subset, so this visits all of them exactly once.', '1 << n is 2 to the power n; mask counts up through all n-bit patterns.', 'Recursion choosing only k entries visits fewer subsets but is harder to follow.', 'Exhaustive search over subsets of a small set.'),
      N(9, 'Resets count for the new subset.', 'The previous subset\'s count must not leak into this one.', 'A plain assignment back to 0.', 'Declaring count inside the loop would also reset it.', 'Starting a fresh tally per candidate.'),
      N(10, 'Resets sum for the new subset.', 'Each subset is totalled from scratch.', 'A plain assignment back to 0.', 'Updating the sum incrementally between masks (Gray code) is faster but much harder to follow.', 'Starting a fresh total per candidate.'),
      N(11, 'Visits each bit position j of the mask.', 'Every position may or may not be in the subset.', 'j runs from 0 to n - 1.', 'Peeling the lowest set bit only visits chosen entries but needs bit tricks.', 'Reading the members of a bitmask subset.'),
      N(12, 'Checks whether bit j of the mask is set.', 'A set bit means entry j belongs to this subset.', 'Shifts mask right by j and keeps the lowest bit with & 1.', 'mask & (1 << j) tests the same bit without shifting the mask.', 'Testing membership in a bitmask.'),
      N(13, 'Adds one to the size of the subset.', 'Entry j is in the subset, so the subset is one bigger.', 'count++ raises it by one.', 'count += 1 means exactly the same.', 'Counting chosen items.'),
      N(14, 'Adds entry j to the subset total.', 'The total is what has to be even and as large as possible.', 'sum grows by nums[j].', 'Summing afterwards from a list of chosen entries costs a second pass.', 'Totalling chosen items.'),
      N(17, 'Checks size k, an even total, and a new record together.', 'Only subsets that meet both rules may become the answer, and only a bigger total improves it.', 'Three conditions joined by &&, so the first false one stops the test.', 'Splitting it into nested ifs reads the same but adds lines.', 'Filtering candidates and keeping the best in one test.'),
      N(18, 'Records this total as the best so far.', 'It is the largest qualifying even total seen yet.', 'A plain assignment over the old best.', 'Storing the mask too would let us print the chosen entries.', 'Updating a running maximum.'),
      N(21, 'Returns the best even total, or -1.', 'Every subset has been checked, so best is final.', 'best still holds -1 when no subset qualified.', 'Returning the subset itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(1)', reason: 'There are 2^n masks and each one is read bit by bit in n steps; only a few counters are stored.' },
  },
  optimal: {
    name: 'Take the k largest, then fix the parity with one swap',
    idea: 'Sort from largest to smallest and take the first k. If that total is even, nothing can beat it. If it is odd, one swap fixes the parity at the smallest cost: drop the smallest odd taken for the largest even left out, or drop the smallest even taken for the largest odd left out. Keep the better of the two.',
    watch: ['a', 'i', 'sum', 'minOddIn', 'minEvenIn', 'maxOddOut', 'maxEvenOut', 'best'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice().sort((x, y) => y - x);
  let sum = 0;
  let minOddIn = -1;
  let minEvenIn = -1;
  let maxOddOut = -1;
  let maxEvenOut = -1;
  let best = -1;
  let i = 0;
  for (i = 0; i < k; i++) {
    sum += a[i];
    if (a[i] % 2 === 1) {
      minOddIn = a[i];
    } else {
      minEvenIn = a[i];
    }
  }
  if (sum % 2 === 0) {
    return sum;
  }
  for (i = k; i < a.length; i++) {
    if (a[i] % 2 === 1 && maxOddOut === -1) {
      maxOddOut = a[i];
    } else if (a[i] % 2 === 0 && maxEvenOut === -1) {
      maxEvenOut = a[i];
    }
  }
  if (maxEvenOut !== -1) {
    best = Math.max(best, sum - minOddIn + maxEvenOut);
  }
  if (minEvenIn !== -1 && maxOddOut !== -1) {
    best = Math.max(best, sum - minEvenIn + maxOddOut);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the numbers sorted from largest to smallest, a.', 'The k largest values are then simply the first k cells.', 'slice copies; the comparator y - x puts bigger numbers first.', 'A heap of size k finds the k largest in O(n log k) but needs more code.', 'Greedy problems that start from the biggest items.'),
      N(3, 'Starts the total of the taken numbers at 0.', 'The first k values are added into it one by one.', 'A plain counter that only grows.', 'Summing with reduce after slicing does the same in one line.', 'Totalling a prefix of a sorted list.'),
      N(4, 'Starts minOddIn, the smallest odd value taken, at -1 (none yet).', 'If the total is odd, this is the cheapest odd value to give up.', 'Values are never negative, so -1 safely means "none".', 'Infinity as the "none" value would also work.', 'Remembering the cheapest item to swap out.'),
      N(5, 'Starts minEvenIn, the smallest even value taken, at -1 (none yet).', 'The other repair gives up an even value; this is the cheapest one.', 'Same -1 convention as minOddIn.', 'Keeping both kinds in one variable would mix up the two repairs.', 'Remembering the cheapest item to swap out.'),
      N(6, 'Starts maxOddOut, the largest odd value left out, at -1.', 'Bringing in an odd value flips the parity of the total.', 'Filled by the second loop if an odd value exists past k.', 'Searching for it inside the repair step would scan the rest twice.', 'Remembering the best item to swap in.'),
      N(7, 'Starts maxEvenOut, the largest even value left out, at -1.', 'Swapping an odd out for an even in also flips the parity.', 'Filled by the second loop if an even value exists past k.', 'The same "none" sentinel as the other three keeps the checks uniform.', 'Remembering the best item to swap in.'),
      N(8, 'Starts best at -1, the answer when no repair is possible.', 'If neither swap is available, no k entries make an even total.', 'Any real even total is 0 or more and replaces it.', 'Returning early from each case would duplicate the comparison.', 'A running maximum with a sentinel value.'),
      N(9, 'Declares the index i once for both loops.', 'Both loops share it, and the panel can show it from the start.', 'Starts at 0; each for header sets its own start.', 'Two separate let i in each for header would also work.', 'Watched loop counters.'),
      N(10, 'Walks over the k largest values.', 'These are the greedy first choice: the biggest possible total of k entries.', 'i runs from 0 to k - 1 over the sorted copy.', 'Taking any other k values can only give a smaller total.', 'Taking the top k of a sorted list.'),
      N(11, 'Adds a[i] to the total.', 'The total of the top k is the best possible if it happens to be even.', 'sum grows by a[i].', 'A prefix-sum array is not needed for one fixed prefix.', 'Totalling a prefix.'),
      N(12, 'Checks whether a[i] is odd.', 'Odd and even values are remembered separately for the two possible repairs.', 'a[i] % 2 is 1 for odd values (all values are non-negative).', 'Testing a[i] & 1 checks the same bit.', 'Splitting items by parity.'),
      N(13, 'Records a[i] as the smallest odd value taken so far.', 'The list is sorted downwards, so each later odd value is smaller; the last one wins.', 'Overwrite on every odd value.', 'Math.min would be needed if the list were not sorted.', 'Tracking a minimum in a descending scan.'),
      N(15, 'Records a[i] as the smallest even value taken so far.', 'Same reasoning: the last even value seen in a descending scan is the smallest.', 'Overwrite on every even value.', 'Keeping a list of all evens is unnecessary; only the smallest matters.', 'Tracking a minimum in a descending scan.'),
      N(18, 'Checks whether the top-k total is already even.', 'An even total of the k largest values cannot be beaten by any other choice.', 'sum % 2 is 0 for even totals.', 'Running the repair anyway would only make the total smaller.', 'Early exit once the greedy answer already meets the rule.'),
      N(19, 'Returns the top-k total.', 'It is the largest total of any k entries and it is even.', 'Leaves the function straight away.', 'Storing it in best and falling through would do extra work.', 'The fast path of a greedy-then-repair method.'),
      N(21, 'Walks over the values that were left out.', 'A repair brings in one of these, and only the largest of each parity matters.', 'i continues from k to the end of the sorted copy.', 'Scanning the whole array again would revisit the taken values.', 'Scanning the rest of a sorted list.'),
      N(22, 'Checks for the first odd value left out.', 'In a descending scan the first odd value seen is the largest one.', 'maxOddOut === -1 means none was found yet.', 'Comparing with Math.max on every odd value gives the same result with more work.', 'Taking the first match in sorted order.'),
      N(23, 'Records the largest odd value left out.', 'Swapping it in for an even value flips the total to even.', 'Set once; later odd values are smaller and are skipped.', 'Breaking out of the loop early needs both values found first.', 'Remembering the best swap-in candidate.'),
      N(24, 'Checks for the first even value left out.', 'In a descending scan the first even value seen is the largest one.', 'Only tested when the odd branch did not take this value.', 'A separate if would test even values twice for nothing.', 'Taking the first match in sorted order.'),
      N(25, 'Records the largest even value left out.', 'Swapping it in for an odd value flips the total to even.', 'Set once; later even values are smaller and are skipped.', 'The same first-match rule as maxOddOut.', 'Remembering the best swap-in candidate.'),
      N(28, 'Checks that an even value is available to bring in.', 'The total is odd, so at least one odd value was taken; the swap needs an even partner from outside.', 'maxEvenOut is -1 when no even value was left out.', 'Also testing minOddIn would always be true here because an odd total needs an odd value.', 'Guarding a repair that might be impossible.'),
      N(29, 'Tries the repair: smallest odd out, largest even in.', 'Changing one odd for one even makes the total even at the smallest loss.', 'sum - minOddIn + maxEvenOut, kept if bigger than best.', 'Swapping two values at once can never lose less than the best single swap.', 'Repairing a greedy answer with the cheapest exchange.'),
      N(31, 'Checks that the other repair is possible.', 'It needs an even value among the taken ones and an odd value among the rest.', 'Both sentinels must have been replaced.', 'Skipping this check would subtract -1 or add -1 and give nonsense.', 'Guarding a repair that might be impossible.'),
      N(32, 'Tries the repair: smallest even out, largest odd in.', 'This also flips the parity; it may lose less than the first repair.', 'sum - minEvenIn + maxOddOut, kept if bigger than best.', 'Comparing the two repairs explicitly with if/else is equivalent.', 'Picking the better of two exchanges.'),
      N(34, 'Returns the best repaired total, or -1.', 'If neither swap was possible, no k entries make an even total.', 'best is -1 only when both guards failed.', 'Throwing an error instead of -1 would not match the problem.', 'The end of a greedy-with-repair method.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting dominates at O(n log n); the two scans are linear. The sorted copy takes O(n) memory (O(log n) if the input may be sorted in place).' },
  },
  teaching: {
    statement: 'You are given a list of non-negative whole numbers and a count k. Choose exactly k of the entries (any k positions, order does not matter for the total) so that their total is even and as large as possible. Return that total, or -1 if every choice of k entries has an odd total.',
    inputFormat: 'nums: a list of whole numbers, each 0 or more. k: how many entries to choose, between 1 and the length of nums.',
    outputFormat: 'One number: the largest even total of k entries, or -1 when no such total exists.',
    intuition: 'Without the even rule the answer is just the k largest values. If their total is odd, the parity must flip, and the cheapest way is a single exchange of one taken value for one left-out value of the other parity: give up as little as possible, gain as much as possible.',
    bruteForce: 'Enumerate all 2^n subsets with bitmasks, keep those of size k with an even total, and remember the largest: O(2^n · n) time.',
    optimal: 'Sort descending, take the first k. If the total is odd, try the two one-swap repairs and keep the better: O(n log n) time.',
    edgeCases: ['A single number with k = 1: the answer is that number if it is even, otherwise -1.', 'k equals the length: there is nothing to swap in, so an odd total means -1.', 'All values odd and k odd: every total is odd, so the answer is -1.', 'Zeros are even values and can be the swap that fixes the parity.'],
    mistakes: ['Only trying one of the two repairs (for example, always dropping the smallest odd value).', 'Using the largest odd value taken instead of the smallest one when dropping.', 'Forgetting -1 when no repair is possible, or adding the -1 sentinel into the total.'],
    hints: ['What is the best total of k entries if parity did not matter?', 'If that total is odd, what single change flips it to even while losing the least?', 'There are exactly two kinds of single swaps that flip the parity. Which values does each one use?'],
    interview: 'Say the greedy first (top k), then argue why one swap is enough: any even k-subset differs from the top k by at least one parity-flipping exchange, and the best such exchange uses the extreme values. Mention a heap or quickselect for O(n) average if sorting is too slow.',
  },
  examples: [
    { name: 'Top three already even', raw: { nums: '9, 4, 7, 2, 6', k: '3' }, why: 'The three largest are 9, 7 and 6, totalling 22, which is even, so no repair is needed.' },
    { name: 'Odd total, swap odd for even', raw: { nums: '12, 7, 4, 1, 3', k: '2' }, why: '12 + 7 = 19 is odd. Dropping 7 for 4 gives 16; dropping 12 for 3 gives only 10. The answer is 16.' },
    { name: 'Odd total, swap even for odd', raw: { nums: '9, 8, 7, 1', k: '2' }, why: '9 + 8 = 17 is odd. No even value is left out, so the only repair drops 8 for 7: 16.' },
    { name: 'One odd number', raw: { nums: '9', k: '1' }, why: 'The smallest input: the only choice has an odd total, so the answer is -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const hi = rand() < 0.3 ? 5 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, 0, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
