import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, nums, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'builds each element\'s gcd with the running maximum, sorts those values, pairs smallest with largest inward and returns the sum of the pair gcds',
  'nums',
  'A plain function with a small gcd helper inside: the work is a few passes over one array.',
  'Prefix maxima, sorting, and pairing opposite ends of a sorted list.',
);

const gcdNotes = [
  N(2, 'Declares gcd(a, b), Euclid\'s greatest common divisor.', 'Every element and every pair needs a gcd.', 'Repeatedly replaces (a, b) by (b, a mod b) until b is 0.', 'Trying every divisor from min(a, b) down is far slower for big numbers.', 'Any gcd of two positive whole numbers.'),
  N(3, 'Repeats while the second number is not 0.', 'When b reaches 0, a holds the gcd.', 'Each pass shrinks b to a remainder smaller than b.', 'A recursive gcd(b, a % b) does the same with a call per step.', 'The loop of Euclid\'s algorithm.'),
  N(4, 'Computes the remainder of a divided by b as t.', 'gcd(a, b) equals gcd(b, a mod b), and the remainder is smaller.', 'The % operator on positive whole numbers.', 'Subtracting b from a repeatedly gives the same remainder, slower.', 'One step of Euclid\'s algorithm.'),
  N(5, 'Moves the value of b into a.', 'The pair becomes (b, remainder).', 'A plain assignment; t still holds the remainder.', 'A destructuring swap [a, b] = [b, a % b] does both moves at once.', 'Shifting a pair of values along.'),
  N(6, 'Moves the remainder into b.', 'The pair is now strictly smaller, so the loop must end.', 'A plain assignment from t.', 'Same destructuring alternative as above.', 'Completing one shift of the pair.'),
  N(8, 'Returns a, the greatest common divisor.', 'b is 0, and gcd(a, 0) = a.', 'a is at least 1 for positive inputs.', 'Returning b + a would also work here but reads oddly.', 'The end of Euclid\'s algorithm.'),
];

export const sumOfGcdOfFormedPairs = problem<In, number>({
  id: 'sum-of-gcd-of-formed-pairs',
  title: 'Sum of GCD of Formed Pairs',
  source: restCredit(1324, 'Sum of GCD of Formed Pairs', [
    page('TakeUForward practice page: "Sum of GCD of Formed Pairs"', 'https://takeuforward.org/practice/dsa/sum-of-gcd-of-formed-pairs'),
  ]),
  family: 'math',
  catalogueIds: ['t1324'],
  fields: [{ name: 'nums', label: 'nums', hint: '1 to 8 whole numbers from 1 to 1000.' }],
  limits: '1–8 numbers, each 1–1000. (The original allows up to 100,000 numbers up to 10^9; eight keeps every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: values }) {
    const common = (x: number, y: number): number => {
      for (let d = Math.min(x, y); d > 1; d--) if (x % d === 0 && y % d === 0) return d;
      return 1;
    };
    const made = values.map((x, i) => common(x, Math.max(...values.slice(0, i + 1))));
    const sorted = [...made].sort((x, y) => x - y);
    let sum = 0;
    const half = Math.floor(sorted.length / 2);
    for (let q = 0; q < half; q++) sum += common(sorted[q] ?? 1, sorted[sorted.length - 1 - q] ?? 1);
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    const pg = nums(v['pg']);
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    const put = (name: string, at: unknown): void => {
      if (typeof at === 'number' && at >= 0 && at < n) marks[name] = at;
    };
    if (pg.length === n && v['sum'] !== undefined) {
      put('lo', v['lo']);
      put('hi', v['hi']);
      if (typeof v['p'] === 'number') {
        put('p', v['p']);
        put('q', n - 1 - v['p']);
      }
      return arrayViz(pg, { marks, highlight: Object.values(marks) });
    }
    if (pg.length === n) {
      put('x', v['x']);
      put('y', v['y']);
      return arrayViz(pg, { marks, highlight: Object.values(marks) });
    }
    put('i', v['i']);
    put('j', v['j']);
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: typeof v['i'] === 'number' && v['i'] < n ? [0, v['i']] : null });
  },
  brute: {
    name: 'Rescan every prefix, selection-sort, then pair',
    idea: 'Follow the recipe literally: for each index, rescan the prefix to find its maximum and take the gcd with the element; sort the results by comparing every pair of positions; finally add the gcd of the first with the last, the second with the second-to-last, and so on.',
    watch: ['n', 'pg', 'i', 'mx', 'j', 'x', 'y', 'sum', 'p', 'a', 'b', 't'],
    listing: `function solve({ nums }) {
  function gcd(a, b) {
    while (b > 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }
  const n = nums.length;
  const pg = [];
  for (let i = 0; i < n; i++) {
    let mx = 0;
    for (let j = 0; j <= i; j++) {
      mx = Math.max(mx, nums[j]);
    }
    pg.push(gcd(nums[i], mx));
  }
  for (let x = 0; x < n; x++) {
    for (let y = x + 1; y < n; y++) {
      if (pg[y] < pg[x]) {
        [pg[x], pg[y]] = [pg[y], pg[x]];
      }
    }
  }
  let sum = 0;
  for (let p = 0; p < Math.floor(n / 2); p++) {
    sum += gcd(pg[p], pg[n - 1 - p]);
  }
  return sum;
}`,
    notes: [
      header,
      ...gcdNotes,
      N(10, 'Stores the number of elements as n.', 'Every loop below runs over n positions.', 'Reads nums.length once.', 'Reading nums.length in each loop works too.', 'Naming a size used by several loops.'),
      N(11, 'Makes an empty list for the formed values.', 'pg[i] will be gcd(nums[i], largest of nums[0..i]).', 'Filled with push, one value per index.', 'Overwriting a copy of nums in place also works.', 'Collecting derived values in a new array.'),
      N(12, 'Walks over every index i.', 'Each index forms one value from its own prefix.', 'i runs from 0 to n - 1.', 'Nothing simpler: each index needs its own value.', 'Building one output per input position.'),
      N(13, 'Starts the prefix maximum at 0.', 'All numbers are at least 1, so any element replaces it.', 'A fresh maximum for each i, because this version rescans.', 'Keeping one running maximum across all i, as the optimal does, avoids the rescan.', 'Starting a maximum below every possible value.'),
      N(14, 'Walks over the prefix nums[0..i].', 'The largest of these is needed for index i.', 'j runs from 0 to i inclusive.', 'A running maximum makes this inner loop unnecessary.', 'Recomputing an aggregate over a prefix.'),
      N(15, 'Raises mx to nums[j] if that is larger.', 'After the inner loop mx is the prefix maximum.', 'Math.max of mx and nums[j].', 'An if (nums[j] > mx) does the same.', 'Updating a running maximum.'),
      N(17, 'Appends gcd(nums[i], prefix maximum) to the list.', 'That is the formed value for index i.', 'Calls the gcd helper and pushes the result.', 'Storing the pair and computing gcds later delays the same work.', 'Adding one derived value per index.'),
      N(19, 'Takes each position x of the list in turn.', 'Selection-style sorting puts the smallest remaining value at x.', 'x runs from 0 to n - 1.', 'The built-in sort is shorter and faster.', 'The outer loop of a quadratic sort.'),
      N(20, 'Compares position x with every later position y.', 'Any smaller value found later must move to x.', 'y runs from x + 1 to n - 1.', 'Finding the minimum first and swapping once saves swaps.', 'The inner loop of a quadratic sort.'),
      N(21, 'Checks whether the value at y is smaller than the one at x.', 'Then they are out of order for an ascending list.', 'A plain comparison of two list entries.', 'Comparing with <= would swap equal values needlessly.', 'Detecting an inversion.'),
      N(22, 'Swaps the values at x and y.', 'The smaller value moves forward to position x.', 'A destructuring assignment swaps both entries in one statement.', 'A temporary variable swap takes three lines.', 'Exchanging two array entries.'),
      N(26, 'Starts the answer at 0.', 'Pair gcds will be added to it.', 'A plain number that only grows.', 'Using reduce over pairs gives the same sum.', 'A running sum with a neutral start.'),
      N(27, 'Walks over the pair indices p from the outside in.', 'Pair p joins the p-th smallest with the p-th largest; an odd middle is left out.', 'p runs while p < floor(n / 2).', 'Two pointers moving inward do the same pairing.', 'Pairing opposite ends of a sorted list.'),
      N(28, 'Adds the gcd of the p-th smallest and p-th largest values.', 'That is the contribution of pair p.', 'Calls gcd on pg[p] and pg[n - 1 - p].', 'Collecting the pairs first and summing later does the same.', 'Accumulating a value per pair.'),
      N(30, 'Returns the total of the pair gcds.', 'Every pair has been added; a lone middle element counts nothing.', 'sum is 0 when n is 1.', 'Returning the list of pair gcds would answer a different question.', 'The end of an accumulate-and-return loop.'),
    ],
    complexity: { time: 'O(n² + n log V)', space: 'O(n)', reason: 'Each prefix is rescanned and every pair of positions is compared for sorting, about n² steps; each gcd takes O(log V) for values up to V. The formed list holds n values.' },
  },
  optimal: {
    name: 'Running maximum, built-in sort, two pointers',
    idea: 'Carry the prefix maximum along in one variable instead of rescanning, so every formed value costs one gcd. Sort the formed values with an O(n log n) sort, then walk two pointers inward from both ends, adding the gcd of each pair until they meet.',
    watch: ['n', 'pg', 'mx', 'i', 'sum', 'lo', 'hi', 'a', 'b', 't'],
    listing: `function solve({ nums }) {
  function gcd(a, b) {
    while (b > 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }
  const n = nums.length;
  const pg = [];
  let mx = 0;
  for (let i = 0; i < n; i++) {
    mx = Math.max(mx, nums[i]);
    pg.push(gcd(nums[i], mx));
  }
  pg.sort((x, y) => x - y);
  let sum = 0;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    sum += gcd(pg[lo], pg[hi]);
    lo++;
    hi--;
  }
  return sum;
}`,
    notes: [
      header,
      ...gcdNotes,
      N(10, 'Stores the number of elements as n.', 'The loop and the right pointer depend on it.', 'Reads nums.length once.', 'Reading nums.length directly works too.', 'Naming a size used by several lines.'),
      N(11, 'Makes an empty list for the formed values.', 'pg[i] will be gcd(nums[i], largest of nums[0..i]).', 'Filled with push in the loop below.', 'Mapping nums with a callback does the same in one expression.', 'Collecting derived values in a new array.'),
      N(12, 'Starts the running maximum at 0.', 'Every number is at least 1, so the first element replaces it.', 'One variable carried across the whole loop.', 'Starting at nums[0] works too but needs n ≥ 1, which holds here.', 'A prefix maximum kept as you go.'),
      N(13, 'Walks over every index i once.', 'Each index needs its formed value, and the maximum grows as i grows.', 'i runs from 0 to n - 1.', 'Nothing simpler: each index must be read.', 'A single pass with a running aggregate.'),
      N(14, 'Raises mx to nums[i] if that is larger.', 'mx is now the largest of nums[0..i] without any rescan.', 'Math.max of the old maximum and the new element.', 'An if (nums[i] > mx) does the same.', 'Updating a prefix maximum in O(1).'),
      N(15, 'Appends gcd(nums[i], mx) to the list.', 'That is the formed value for index i.', 'Calls the gcd helper and pushes the result.', 'Writing into a preallocated array by index works too.', 'Adding one derived value per index.'),
      N(17, 'Sorts the formed values in ascending order.', 'The pairing rule needs smallest-with-largest order.', 'A numeric comparator x - y; without it JavaScript would sort as text.', 'Counting sort is possible only for small values; the comparison sort always works.', 'Ordering values before pairing ends.'),
      N(18, 'Starts the answer at 0.', 'Pair gcds will be added to it.', 'A plain number that only grows.', 'Using reduce over pairs gives the same sum.', 'A running sum with a neutral start.'),
      N(19, 'Puts the left pointer on the smallest value.', 'It walks right through the small half.', 'lo starts at index 0.', 'An index p with mirror n - 1 - p works the same.', 'The left end of a two-pointer pairing.'),
      N(20, 'Puts the right pointer on the largest value.', 'It walks left through the large half.', 'hi starts at n - 1.', 'Computing n - 1 - lo each time avoids a second variable.', 'The right end of a two-pointer pairing.'),
      N(21, 'Continues while the pointers have not met.', 'When they meet on one index (odd n), that middle value is left unpaired.', 'The test lo < hi stops before a single leftover.', 'Looping floor(n / 2) times is equivalent.', 'Pairing from both ends until they meet.'),
      N(22, 'Adds the gcd of the current smallest and largest values.', 'That is the contribution of this pair.', 'Calls gcd on pg[lo] and pg[hi].', 'Collecting the pairs first and summing later does the same.', 'Accumulating a value per pair.'),
      N(23, 'Moves the left pointer one step right.', 'The next smallest value forms the next pair.', 'lo grows by one.', 'A for loop header could do this increment.', 'Advancing the left pointer.'),
      N(24, 'Moves the right pointer one step left.', 'The next largest value forms the next pair.', 'hi drops by one.', 'Recomputing hi from lo works as well.', 'Advancing the right pointer.'),
      N(26, 'Returns the total of the pair gcds.', 'Every pair has been added; a lone middle element counts nothing.', 'sum is 0 when n is 1.', 'Returning the list of pair gcds would answer a different question.', 'The end of a two-pointer accumulation.'),
    ],
    complexity: { time: 'O(n log n + n log V)', space: 'O(n)', reason: 'One pass forms the values with a gcd each (log V for values up to V), the sort costs n log n, and the pairing pass is linear; the formed list holds n values.' },
  },
  teaching: {
    statement: 'Given an array nums of n positive whole numbers, form a new value for every index i: the greatest common divisor of nums[i] and the largest element among nums[0..i]. Sort the formed values in increasing order, then pair the smallest with the largest, the second smallest with the second largest, and so on (with odd n, the middle value is left out). Return the sum of the gcds of all pairs.',
    inputFormat: 'nums: n positive whole numbers.',
    outputFormat: 'One number: the sum of the gcds of the formed pairs (0 when no pair forms).',
    intuition: 'The task is a recipe, so the only question is doing each step efficiently. The prefix maximum can be carried along instead of recomputed, the sort is a standard sort, and the pairing is two pointers moving inward.',
    bruteForce: 'Rescan each prefix for its maximum, selection-sort the formed values, then pair index p with n - 1 - p: O(n²) plus the gcds.',
    optimal: 'Keep a running prefix maximum, use an O(n log n) sort, and pair with two pointers: O(n log n + n log V).',
    edgeCases: ['A single element: no pair forms, so the answer is 0.', 'Odd n: the middle formed value is skipped.', 'An element that is a new maximum forms gcd with itself, which is the element.', 'With up to 100,000 values near 10^9 (original), the sum can exceed 32 bits, so a 64-bit total is needed, and the quadratic version is too slow.'],
    mistakes: ['Pairing in the original order instead of the sorted order.', 'Sorting numbers as text in JavaScript (no comparator).', 'Using the maximum of the whole array instead of the prefix up to i.', 'Counting the middle element of an odd-length list.'],
    hints: ['Do you need to rescan the prefix to know its maximum?', 'Once sorted, which index is paired with index p?', 'What happens to the element in the middle when n is odd?'],
    interview: 'Point out the three phases (form, sort, pair), give the cost of each, and note that the result needs a 64-bit integer under the original limits. Mention Euclid\'s algorithm and its logarithmic cost.',
  },
  examples: [
    { name: 'Odd length, middle left out', raw: { nums: '12, 8, 18, 5, 30' }, why: 'Formed values 12, 4, 18, 1, 30 sort to 1, 4, 12, 18, 30; pairs (1, 30) and (4, 18) give 1 + 2 = 3, and 12 is left out.' },
    { name: 'Three pairs', raw: { nums: '9, 6, 4, 15, 10, 3' }, why: 'Formed values 9, 3, 1, 15, 5, 3 sort to 1, 3, 3, 5, 9, 15; pairs give 1 + 3 + 1 = 5.' },
    { name: 'One pair', raw: { nums: '20, 10' }, why: 'Formed values 20 and 10 form one pair with gcd 10.' },
    { name: 'One element', raw: { nums: '7' }, why: 'The smallest case: nothing to pair, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 8);
    const hi = rand() < 0.5 ? 30 : 1000;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
