import { hashViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many ordered triples of different positions have a sum divisible by exactly one of their three values',
  'nums',
  'A plain function: counting needs only loops and, in the fast version, one count table.',
  'Counting tuples under a divisibility rule when the values are small but the list is long.',
);

const MAX_N = 6;
const MAX_V = 12;

function tripletOracle(nums: ReadonlyArray<number>): number {
  let unordered = 0;
  for (let p = 0; p < nums.length; p++) {
    for (let q = p + 1; q < nums.length; q++) {
      for (let r = q + 1; r < nums.length; r++) {
        const three = [nums[p] ?? 1, nums[q] ?? 1, nums[r] ?? 1];
        const total = three.reduce((x, y) => x + y, 0);
        if (three.filter((x) => total % x === 0).length === 1) unordered++;
      }
    }
  }
  return unordered * 6;
}

export const numberOfSingleDivisorTriplets = problem<In, number>({
  id: 'number-of-single-divisor-triplets',
  title: 'Number of Single Divisor Triplets',
  source: restCredit(845, 'Number of Single Divisor Triplets', [
    page('TakeUForward practice page: "Number of Single Divisor Triplets"', 'https://takeuforward.org/practice/dsa/number-of-single-divisor-triplets'),
    doocs(2198, 'Number of Single Divisor Triplets'),
    leetcode('number-of-single-divisor-triplets', 2198, 'Number of Single Divisor Triplets'),
  ]),
  family: 'math',
  catalogueIds: ['t0845'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_V)}, separated by commas. 3 to ${S(MAX_N)} of them.` }],
  limits: `3–${S(MAX_N)} numbers, each 1–${S(MAX_V)}, so the n³ brute force stays readable. The original allows up to 10⁵ numbers, each 1–100.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle: ({ nums }) => tripletOracle(nums),
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'k']) {
      const at = v[key];
      if (typeof at === 'number' && at < input.nums.length) marks[key] = at;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every ordered triple of positions',
    idea: 'Pick three different positions i, j, k in every order, add their values, and count how many of the three values divide the sum. Keep the triple when exactly one does. With n numbers that is about n³ triples.',
    watch: ['i', 'j', 'k', 's', 'hits', 'count'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        if (i === j || j === k || i === k) continue;
        const s = nums[i] + nums[j] + nums[k];
        const hits = (s % nums[i] === 0 ? 1 : 0) + (s % nums[j] === 0 ? 1 : 0) + (s % nums[k] === 0 ? 1 : 0);
        if (hits === 1) count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values as n.', 'All three loops run over the same range of positions.', 'Reads nums.length once.', 'Writing nums.length in each loop works the same, only longer.', 'Naming a size used by nested loops.'),
      N(3, 'Starts the count of good triples at 0.', 'Nothing has been checked yet.', 'A plain counter, raised by one per good triple.', 'Collecting the triples in a list would cost memory for no gain.', 'Counting matches in an exhaustive search.'),
      N(4, 'Chooses the first position i.', 'Triples are ordered, so i can be any position.', 'i runs over 0 to n - 1.', 'Restricting to i < j < k and multiplying by 6 is a valid shortcut, not used here.', 'Outer loop of an all-triples search.'),
      N(5, 'Chooses the second position j.', 'Every order counts as a different triple, so j also runs over all positions.', 'j runs over 0 to n - 1; clashes are skipped below.', 'Starting j at i + 1 would count unordered triples only.', 'Middle loop of an all-triples search.'),
      N(6, 'Chooses the third position k.', 'The triple is complete once k is picked.', 'k runs over 0 to n - 1.', 'The same full range, for the same reason as j.', 'Inner loop of an all-triples search.'),
      N(7, 'Skips the triple when two positions are the same.', 'The three positions must all be different.', 'Three equality tests joined with ||; continue jumps to the next k.', 'Writing the loops to avoid clashes needs more conditions in each loop header.', 'Filtering out repeated indices in an ordered search.'),
      N(8, 'Adds the three chosen values.', 'The divisibility test is about this sum.', 'Three array reads and two additions.', 'Recomputing it three times in the next line would repeat work.', 'Scoring a candidate before judging it.'),
      N(9, 'Counts how many of the three values divide the sum.', 'The triple is good only when exactly one of them does.', 'Each test s % x === 0 gives 1 or 0; the three are added.', 'An array filter would allocate a small array per triple.', 'Counting how many conditions hold.'),
      N(10, 'Counts the triple when exactly one value divides the sum.', 'Zero, two or three dividers do not qualify.', 'Compares hits with 1 and raises count when it matches.', 'hits <= 1 would wrongly accept triples with no divider.', 'Tallying matches as they are found.'),
      N(14, 'Returns the number of good ordered triples.', 'Every ordered triple of different positions has been judged.', 'count holds the tally.', 'Dividing by 6 would give unordered triples, which is not what is asked.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops over n positions make n³ passes; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Count each value once, then try value triples',
    idea: 'Only the values matter, not where they sit. Count how often each value appears, then try every ordered triple of distinct-or-repeated values (a, b, c). If exactly one divides a + b + c, add the number of ways to pick positions holding a, b and c: count[a] · (count[b] minus 1 if b = a) · (count[c] minus the earlier picks equal to c).',
    watch: ['x', 'cnt', 'vals', 'a', 'b', 'c', 's', 'hits', 'ways', 'count'],
    pic(v, input) {
      const table = v['cnt'] instanceof Map ? (v['cnt'] as Map<number, number>) : new Map<number, number>();
      const hot = typeof v['c'] === 'number' ? S(v['c']) : typeof v['x'] === 'number' ? S(v['x']) : null;
      return hashViz(input.nums, table, null, hot, hot === null ? null : true);
    },
    listing: `function solve({ nums }) {
  const cnt = new Map();
  for (const x of nums) {
    cnt.set(x, (cnt.get(x) ?? 0) + 1);
  }
  const vals = [...new Set(nums)].sort((x, y) => x - y);
  let count = 0;
  for (const a of vals) {
    for (const b of vals) {
      for (const c of vals) {
        const s = a + b + c;
        const hits = (s % a === 0 ? 1 : 0) + (s % b === 0 ? 1 : 0) + (s % c === 0 ? 1 : 0);
        if (hits !== 1) continue;
        const ways = cnt.get(a) * (cnt.get(b) - (a === b ? 1 : 0)) * (cnt.get(c) - (a === c ? 1 : 0) - (b === c ? 1 : 0));
        count += ways;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes an empty count table, value → how many times it appears.', 'Later steps need the number of positions holding each value without scanning the list again.', 'A Map with the value as key and its count as value.', 'An array of 101 slots works too, since values are at most 100.', 'Counting when the value range is small.'),
      N(3, 'Visits each number in the list once.', 'Each one adds to the count of its value.', 'for…of gives the values in order.', 'An index loop does the same.', 'Building a frequency table in one pass.'),
      N(4, 'Adds one to the count of this value.', 'Later, the number of positions holding a value is read from here.', 'Reads the old count (0 when missing) and stores it plus one.', 'Sorting and counting runs would cost a sort.', 'Tallying a frequency.'),
      N(6, 'Lists the different values that appear, smallest first.', 'Only values that occur can be part of a triple.', 'A Set removes repeats; the spread makes an array; the sort orders it numerically.', 'Looping over all 100 values and skipping zero counts gives the same result with more passes.', 'Reducing a long list to its distinct values.'),
      N(7, 'Starts the count of good triples at 0.', 'Nothing has been added yet.', 'A plain number, raised by whole groups of triples at a time.', 'Counting triple by triple is what the brute force does.', 'Accumulating a weighted count.'),
      N(8, 'Chooses the first value a.', 'Triples are ordered, so every value can come first.', 'for…of over the distinct values.', 'Choosing a ≤ b ≤ c and multiplying by the number of orders also works but needs more cases.', 'Outer loop over value triples.'),
      N(9, 'Chooses the second value b.', 'b may equal a when a appears at least twice.', 'for…of over the same values.', 'Skipping b = a would miss triples like 2, 2, 5.', 'Middle loop over value triples.'),
      N(10, 'Chooses the third value c.', 'The value triple is complete once c is picked.', 'for…of over the same values.', 'The same full range, as for b.', 'Inner loop over value triples.'),
      N(11, 'Adds the three values.', 'The divisibility rule is about this sum.', 'Two additions of small whole numbers.', 'There is nothing simpler here.', 'Scoring a value triple.'),
      N(12, 'Counts how many of a, b, c divide the sum.', 'Positions holding these values all share this answer, so it is computed once for all of them.', 'Each test gives 1 or 0 and the three are added.', 'Testing per position, as the brute force does, repeats the same test many times.', 'Counting how many conditions hold.'),
      N(13, 'Skips the value triple unless exactly one value divides the sum.', 'Only single-divisor triples count.', 'continue jumps to the next c.', 'Wrapping the next two lines in an if does the same.', 'Filtering candidates early.'),
      N(14, 'Counts the ways to choose positions holding a, b and c.', 'Each good value triple stands for many position triples; equal values cannot reuse a position.', 'cnt[a] choices, then cnt[b] less one if b = a, then cnt[c] less the earlier picks equal to c.', 'Listing positions per value and combining them would be the brute force again.', 'Counting ordered picks without reusing an item.'),
      N(15, 'Adds those ways to the total.', 'All of them are good position triples.', 'count grows by ways, which may be 0.', 'Skipping ways = 0 with another if gains nothing.', 'Accumulating a weighted count.'),
      N(19, 'Returns the number of good ordered triples.', 'Every value triple has been weighed by how many position triples it stands for.', 'count holds the total.', 'Returning it as a 64-bit integer matters in the original, where it can pass 2³¹.', 'The end of a counting-by-value solution.'),
    ],
    complexity: { time: 'O(n + M³)', space: 'O(M)', reason: 'Counting takes one pass over the n numbers; the triple loops run over at most M = 100 distinct values, independent of n. The count table holds M slots.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers. Choose three different positions i, j and k (order matters, so the same three positions in another order are another choice). The choice is good when the sum of the three values is divisible by exactly one of those three values. Count the good choices.',
    inputFormat: 'nums: a list of at least three positive whole numbers.',
    outputFormat: 'One whole number: how many ordered triples of different positions are good.',
    intuition: 'Whether a triple is good depends only on its three values, not on where they sit. With values at most 100 there are far fewer value triples than position triples, so judge each value triple once and multiply by how many position triples carry it.',
    bruteForce: 'Three nested loops over positions, skipping repeated positions, testing each sum: O(n³) time, O(1) memory.',
    optimal: 'Count each value, loop over ordered triples of distinct values present, and add count[a] · count[b] · count[c] (each lowered by the picks already used on equal values) for every good one: O(n + M³) with M = 100.',
    edgeCases: ['All values equal → each value divides 3x, so three dividers and the answer is 0.', 'Exactly three numbers → at most 6 ordered triples, all from the same positions.', 'A value appearing once cannot be used twice in one triple.', 'Value 1 divides every sum, so a triple containing 1 needs the other two not to divide.'],
    mistakes: ['Counting unordered triples when ordered ones are asked (off by a factor of 6).', 'Allowing the same position twice when values repeat.', 'Using a 32-bit counter in the original, where the answer can exceed 2³¹.'],
    hints: ['Does the answer for a triple change if you swap two positions holding equal values?', 'How many different values can there be at most? Loop over those instead of positions.'],
    interview: 'Confirm that triples are ordered and positions must differ. Give the O(n³) loops first, then point out values are at most 100 and switch to counting by value, which is independent of n.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '3, 1, 2, 6, 4' }, why: 'Several value triples have one, two or three dividers, so both the skip and the add run.' },
    { name: 'Repeated value', raw: { nums: '2, 6, 2, 1' }, why: 'The 2 appears twice and (2, 2, 1) is good (sum 5, only 1 divides it), so the ways formula has to subtract a used pick.' },
    { name: 'All equal', raw: { nums: '1, 1, 1' }, why: 'Every sum is 3 and all three values divide it: the answer is 0.' },
    { name: 'Six numbers', raw: { nums: '7, 3, 4, 9, 12, 5' }, why: 'The largest size allowed here, with all values different.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? MAX_N : randInt(rand, 3, MAX_N - 2);
    const hi = [3, 6, MAX_V][randInt(rand, 0, 2)] ?? MAX_V;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
