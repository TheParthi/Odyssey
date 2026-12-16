import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_TOTAL = 8;

const header = solveNote(
  'returns the smallest possible largest number after turning every 0 into an unused even number and every 1 into an unused odd number, keeping both arrays strictly increasing',
  'nums1 and nums2, two lists of 0s and 1s',
  'A plain function; the brute force adds one nested helper for the recursion.',
  'Handing out ticket numbers or IDs with a parity rule to two queues that must each stay in order.',
);

function cellsOf(v: Readonly<Record<string, unknown>>, input: In): string[][] {
  const f = v['f'];
  return Array.from({ length: input.nums1.length + 1 }, (_, i) =>
    Array.from({ length: input.nums2.length + 1 }, (_, j) => {
      if (!Array.isArray(f)) return '';
      const row: unknown = f[i];
      const x: unknown = Array.isArray(row) ? row[j] : undefined;
      if (typeof x !== 'number') return '';
      const ci = typeof v['i'] === 'number' ? v['i'] : -1;
      const cj = typeof v['j'] === 'number' ? v['j'] : -1;
      return i < ci || (i === ci && j <= cj) ? S(x) : '';
    }),
  );
}

export const constructingTwoIncreasingArrays = problem<In, number>({
  id: 'constructing-two-increasing-arrays',
  title: 'Constructing Two Increasing Arrays',
  source: restCredit(828, 'Constructing Two Increasing Arrays', [
    page('TakeUForward practice page: "Constructing Two Increasing Arrays"', 'https://takeuforward.org/practice/dsa/constructing-two-increasing-arrays'),
    doocs(3269, 'Constructing Two Increasing Arrays'),
    leetcode('constructing-two-increasing-arrays', 3269, 'Constructing Two Increasing Arrays'),
  ]),
  family: 'dp',
  catalogueIds: ['t0828'],
  fields: [
    { name: 'nums1', label: 'First array (0s and 1s)', hint: 'Digits 0 or 1 separated by commas. May be left empty. Both arrays together hold at most 8 digits.' },
    { name: 'nums2', label: 'Second array (0s and 1s)', hint: 'Digits 0 or 1 separated by commas. At least one digit. Both arrays together hold at most 8 digits.' },
  ],
  limits: `nums1 has 0 or more digits, nums2 at least 1, at most ${String(MAX_TOTAL)} digits in total, each 0 or 1. (The original allows 1,000 digits in each array; eight keeps every interleaving of the brute force on screen.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 0, max: MAX_TOTAL - 1, lo: 0, hi: 1 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_TOTAL, lo: 0, hi: 1 });
    if (!b.ok) return b;
    if (a.input.length + b.input.length > MAX_TOTAL) return err('nums2', `The two arrays hold ${String(a.input.length + b.input.length)} digits together; the limit is ${String(MAX_TOTAL)}.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    let states = new Set<string>(['0,0']);
    const goal = `${String(nums1.length)},${String(nums2.length)}`;
    for (let v = 1; ; v++) {
      const after = new Set<string>(states);
      for (const s of states) {
        const [i = 0, j = 0] = s.split(',').map(Number);
        if (i < nums1.length && nums1[i] === v % 2) after.add(`${String(i + 1)},${String(j)}`);
        if (j < nums2.length && nums2[j] === v % 2) after.add(`${String(i)},${String(j + 1)}`);
      }
      if (after.has(goal)) return v;
      states = after;
    }
  },
  format: (o) => S(o),
  pic(v, input) {
    const cells = cellsOf(v, input);
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const current: [number, number] | null = i !== null && j !== null && i <= input.nums1.length && j <= input.nums2.length ? [i, j] : null;
    const deps: [number, number][] = [];
    if (current !== null && Array.isArray(v['f'])) {
      if (current[0] > 0) deps.push([current[0] - 1, current[1]]);
      if (current[1] > 0) deps.push([current[0], current[1] - 1]);
    }
    return gridViz(cells, {
      rowLabels: ['none', ...input.nums1.map((x, k) => `${S(k + 1)} of nums1 (${S(x)})`)],
      colLabels: ['none', ...input.nums2.map((x, k) => `${S(k + 1)} of nums2 (${S(x)})`)],
      current,
      deps,
      depsLabel: 'the two smaller states it extends',
    });
  },
  brute: {
    name: 'Try every interleaving',
    idea: 'All numbers used are different, so listing them from small to large gives one merged order of the two arrays. Try every merged order by recursion: at each step place the next digit of nums1 or of nums2, giving it the smallest unused number above the last one with the right parity. Keep the smallest final number.',
    watch: ['i', 'j', 'last', 'best'],
    listing: `function solve({ nums1, nums2 }) {
  const m = nums1.length;
  const n = nums2.length;
  const next = (x, bit) => ((x + 1) % 2 === bit ? x + 1 : x + 2);
  function go(i, j, last) {
    if (i === m && j === n) {
      return last;
    }
    let best = 1000000;
    if (i < m) {
      best = Math.min(best, go(i + 1, j, next(last, nums1[i])));
    }
    if (j < n) {
      best = Math.min(best, go(i, j + 1, next(last, nums2[j])));
    }
    return best;
  }
  return go(0, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores m, the length of nums1.', 'The recursion stops once both arrays are fully placed, so it needs both lengths.', 'Reads nums1.length once.', 'Reading nums1.length each time is the same, only longer to write.', 'Naming sizes before a recursion over two indices.'),
      N(3, 'Stores n, the length of nums2.', 'The second index j runs up to n.', 'Reads nums2.length once.', 'Reading nums2.length inline would work the same way.', 'Naming sizes before a recursion over two indices.'),
      N(4, 'Defines next: the smallest number above x whose parity matches bit.', 'A 0 needs an even number and a 1 an odd one, and each number must beat the last one used.', 'x + 1 if it already has the right parity, otherwise x + 2.', 'Looping upward from x + 1 until the parity fits gives the same number more slowly.', 'Any "next free value with a property" step.'),
      N(5, 'Enters go: i digits of nums1 and j of nums2 are placed, the last number used is last.', 'These three values are everything the rest of the choices depend on.', 'Each call tries both possible next digits.', 'Passing the whole list of used numbers would also work but carries more state.', 'Recursion over two pointers into two sequences.'),
      N(6, 'Checks whether both arrays are fully placed.', 'With nothing left to place, the largest number used is last.', 'Both indices have reached their array lengths.', 'Checking i + j === m + n is the same test.', 'The base case of a merge recursion.'),
      N(7, 'Returns last, the largest number in this complete placement.', 'Numbers were handed out in increasing order, so the last one is the largest.', 'The value goes back up to the caller, which keeps the minimum.', 'Tracking a separate maximum is unnecessary because values only grow.', 'Finishing one leaf of the search.'),
      N(9, 'Starts best at a number larger than any possible answer.', 'Any real placement replaces it with something smaller.', '1000000 is far above the at most 16 that eight digits can need.', 'Infinity would also work but is not plain data for the trace.', 'A running minimum with a sentinel.'),
      N(10, 'Checks whether nums1 still has a digit to place.', 'Only then can the next number go to nums1.', 'Compares i with m.', 'Splitting into two helper functions would hide the choice.', 'Guarding one branch of a two-way choice.'),
      N(11, 'Tries giving the next number to nums1 and keeps the better result.', 'Placing nums1[i] now is one of the two possible next moves.', 'Recurses with i + 1 and the number next picks for this digit.', 'Memoizing on (i, j) would avoid repeats; that is the table version.', 'Exploring one branch of a choice tree.'),
      N(13, 'Checks whether nums2 still has a digit to place.', 'Only then can the next number go to nums2.', 'Compares j with n.', 'Checking both guards together would need more cases.', 'Guarding the other branch of a two-way choice.'),
      N(14, 'Tries giving the next number to nums2 and keeps the better result.', 'Placing nums2[j] now is the other possible next move.', 'Recurses with j + 1 and the number next picks for this digit.', 'Trying nums2 first gives the same minimum.', 'Exploring the second branch of a choice tree.'),
      N(16, 'Returns the smallest largest number found from this state.', 'Both choices have been tried, so best is the answer for this state.', 'The parent compares it with its other branch.', 'Returning the whole placement would show the numbers too.', 'Combining branches with a minimum.'),
      N(18, 'Starts the search with nothing placed and last = 0.', 'The first number must be a positive number above 0.', 'Calls go(0, 0, 0) and returns its result.', 'Starting last at -1 would allow 0, which is not positive.', 'The entry call of a recursion.'),
    ],
    complexity: { time: 'O(C(m + n, m))', space: 'O(m + n)', reason: 'Every merged order of the two arrays is tried, and there are C(m + n, m) of them; the recursion is at most m + n calls deep.' },
  },
  optimal: {
    name: 'Table over how much of each array is placed',
    idea: 'f[i][j] is the smallest possible largest number once the first i digits of nums1 and the first j of nums2 are placed. The last number placed went either to nums1[i - 1] or to nums2[j - 1]; extend the matching smaller state with the next fitting number and keep the smaller result.',
    watch: ['i', 'j', 'f'],
    listing: `function solve({ nums1, nums2 }) {
  const m = nums1.length;
  const n = nums2.length;
  const next = (x, bit) => ((x + 1) % 2 === bit ? x + 1 : x + 2);
  const f = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  let i = 0;
  let j = 0;
  for (i = 0; i <= m; i++) {
    for (j = 0; j <= n; j++) {
      if (i === 0 && j === 0) {
        continue;
      }
      if (j === 0) {
        f[i][j] = next(f[i - 1][j], nums1[i - 1]);
      } else if (i === 0) {
        f[i][j] = next(f[i][j - 1], nums2[j - 1]);
      } else {
        f[i][j] = Math.min(next(f[i - 1][j], nums1[i - 1]), next(f[i][j - 1], nums2[j - 1]));
      }
    }
  }
  return f[m][n];
}`,
    notes: [
      header,
      N(2, 'Stores m, the length of nums1.', 'The table has m + 1 rows, one per number of nums1 digits placed.', 'Reads nums1.length once.', 'Reading the length inline each time is the same.', 'Sizing a two-dimensional DP table.'),
      N(3, 'Stores n, the length of nums2.', 'The table has n + 1 columns, one per number of nums2 digits placed.', 'Reads nums2.length once.', 'Reading the length inline each time is the same.', 'Sizing a two-dimensional DP table.'),
      N(4, 'Defines next: the smallest number above x with the parity bit asks for.', 'Each placed digit takes the cheapest number that is larger than everything used so far.', 'x + 1 when its parity already fits, else x + 2.', 'Taking any larger number could only push the final maximum up.', 'A greedy step inside a DP transition.'),
      N(5, 'Builds the table f, all zeros, with m + 1 rows and n + 1 columns.', 'f[0][0] = 0 means nothing placed and no number used yet.', 'Array.from makes separate rows so writing one cell does not change others.', 'new Array(m + 1).fill(row) would share one row between all, a classic bug.', 'Allocating a DP table over two prefixes.'),
      N(6, 'Declares i, the number of nums1 digits placed.', 'Declaring it before the loop keeps it visible in every step.', 'Reused by the outer loop.', 'A let inside the for header would hide it from the trace between passes.', 'Listings with watched loop counters.'),
      N(7, 'Declares j, the number of nums2 digits placed.', 'The cell f[i][j] is the state being filled.', 'Reused by the inner loop.', 'Declaring it in the loop header also works but shows less.', 'Listings with watched loop counters.'),
      N(8, 'Walks the rows: i from 0 to m.', 'Row i needs row i - 1 already filled.', 'Top to bottom order guarantees that.', 'Filling column by column would also respect the dependencies.', 'Filling a table in dependency order.'),
      N(9, 'Walks the columns: j from 0 to n.', 'Cell (i, j) needs its left neighbour already filled.', 'Left to right order guarantees that.', 'A diagonal order works too but is harder to read.', 'Filling a table in dependency order.'),
      N(10, 'Checks for the starting cell (0, 0).', 'Nothing is placed there and its value 0 is already set.', 'Both counts are zero.', 'Starting the loops at 1 and filling the edges separately is equally valid.', 'Skipping the base case of a table.'),
      N(11, 'Skips the starting cell.', 'Its value 0 is the base case and must not be overwritten.', 'continue jumps to the next j.', 'Wrapping the rest in an else would nest the code deeper.', 'Leaving base cells untouched.'),
      N(13, 'Checks whether no nums2 digit is placed yet (first column).', 'Then the last number placed must have gone to nums1.', 'The column index j equals zero.', 'Padding the table with a large value would remove this case.', 'Edge cells with only one predecessor.'),
      N(14, 'Places nums1[i - 1] after the state above.', 'Only nums1 has been used, so the state above is the only way here.', 'next gives the cheapest number above f[i - 1][0] with the right parity.', 'Writing out the even/odd sequence directly needs the same parity logic.', 'Filling the first column of a two-sequence DP.'),
      N(15, 'Checks whether no nums1 digit is placed yet (first row).', 'Then the last number placed must have gone to nums2.', 'i is zero (and j is not, since (0, 0) was skipped).', 'Padding again would remove this case.', 'Edge cells with only one predecessor.'),
      N(16, 'Places nums2[j - 1] after the state to the left.', 'Only nums2 has been used, so the left state is the only way here.', 'next gives the cheapest number above f[0][j - 1] with the right parity.', 'Same logic as the first column, with the roles swapped.', 'Filling the first row of a two-sequence DP.'),
      N(18, 'Takes the better of the two ways to reach (i, j).', 'The largest number so far went either to nums1[i - 1] or to nums2[j - 1].', 'Extends both smaller states with next and keeps the minimum.', 'Keeping both values would not help: a smaller maximum is never worse later.', 'The core transition of an interleaving DP.'),
      N(22, 'Returns f[m][n], the answer for both arrays fully placed.', 'That cell covers every digit of both arrays.', 'Reads the bottom-right cell.', 'Recomputing it from neighbours is unnecessary.', 'Reading off the final DP state.'),
    ],
    complexity: { time: 'O(mn)', space: 'O(mn)', reason: 'Each of the (m + 1)(n + 1) cells is filled once from two neighbours. Keeping only one row would cut the memory to O(n).' },
  },
  teaching: {
    statement: 'You get two lists made only of 0s and 1s. Swap every 0 for a positive even number and every 1 for a positive odd number so that each list becomes strictly increasing and no number appears twice anywhere (not even once in each list). Make the largest number you use as small as possible and return it.',
    inputFormat: 'nums1: zero or more digits, each 0 or 1. nums2: one or more digits, each 0 or 1.',
    outputFormat: 'One positive whole number: the smallest possible value of the largest number used.',
    intuition: 'Write all chosen numbers from small to large: you get a merge of the two lists, each kept in its own order. Once the merge order is fixed, the best is to give every digit the smallest unused number above the previous one with the right parity. So the only real choice is which list the next number goes to, and that depends only on how many digits of each list are already placed.',
    bruteForce: 'Recursively try every merge order, handing out numbers greedily, and keep the smallest final number: about C(m + n, m) orders.',
    optimal: 'A table f[i][j] over the two placed counts, each cell extending its upper or left neighbour with the next fitting number: O(mn) time and memory.',
    edgeCases: ['nums1 empty: only nums2 is filled, so the numbers just alternate parity as needed.', 'A single digit in total: the answer is 1 for a 1 and 2 for a 0.', 'All zeros: only even numbers are used, so k digits need 2k.', 'Same-parity runs force skipping a number each time.'],
    mistakes: ['Letting the two lists reuse a number (each list increasing on its own is not enough).', 'Allowing 0 as an even number; the numbers must be positive.', 'Building the table rows with fill(row), which makes every row the same array.'],
    hints: ['If you sort every number used, what does the sorted list look like in terms of the two arrays?', 'After fixing which array gets the next number, is there ever a reason to give it more than the smallest fitting number?'],
    interview: 'Turn the "distinct numbers" rule into a merge order first; then say the greedy per step and the two-index DP. Mention that only one row is needed for O(n) memory.',
  },
  examples: [
    { name: 'Mixed digits in both arrays', raw: { nums1: '1, 0, 1', nums2: '0, 1' }, why: 'Both arrays compete for numbers; every kind of table cell (edge row, edge column, interior) is filled.' },
    { name: 'First array empty', raw: { nums1: '', nums2: '1' }, why: 'The smallest case: one odd number, so the answer is 1.' },
    { name: 'Only zeros', raw: { nums1: '0, 0', nums2: '0, 0' }, why: 'Every number must be even, so four digits need 2, 4, 6 and 8.' },
    { name: 'Long same-parity runs', raw: { nums1: '1, 1, 0, 1', nums2: '1, 0, 0, 1' }, why: 'Runs of equal digits force gaps, and the order of the merge matters.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 2 : MAX_TOTAL);
    const m = randInt(rand, 0, MAX_TOTAL - n);
    const bits = (k: number): string => Array.from({ length: k }, () => S(randInt(rand, 0, 1))).join(', ');
    return { nums1: bits(m), nums2: bits(n) };
  },
});
