import type { Parsed } from '../../../types.js';
import { N, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the numbers ordered by absolute value, the negative one first when two have the same absolute value',
  'nums',
  'A plain function is enough: the task is a sort with a custom order.',
  'Ordering readings by distance from zero, such as errors or temperature deviations.',
);

const show = (o: ReadonlyArray<number>): string => o.map((x) => String(x === 0 ? 0 : x)).join(', ');

export const sortArrayByAbsoluteValue = problem<In, number[]>({
  id: 'sort-array-by-absolute-value',
  title: 'Sort Array By Absolute Value',
  source: restCredit(1082, 'Sort Array By Absolute Value', [tufPage('sort-array-by-absolute-value', 'Sort Array By Absolute Value')]),
  family: 'search-sort',
  catalogueIds: ['t1082'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -100 to 100. (The original allows up to 100 numbers; ten keeps every comparison of the brute force visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const neg = nums.filter((x) => x < 0).map((x) => -x);
    const pos = nums.filter((x) => x >= 0);
    const out: number[] = [];
    for (let m = 0; m <= 100; m++) {
      for (const x of neg) if (x === m) out.push(-m);
      for (const x of pos) if (x === m) out.push(m);
    }
    return out;
  },
  format: show,
  pic(v, input) {
    if (Array.isArray(v['out'])) return arrayViz(v['out'] as number[]);
    return arrayViz(input.nums);
  },
  brute: {
    name: 'Selection sort with an absolute-value rule',
    idea: 'Repeatedly find the element that should come first among those not yet placed — smallest absolute value, and the smaller number on a tie — and swap it into the next position. Each position needs a scan of the rest, so the work is quadratic.',
    watch: ['a', 'i', 'm', 'j', 't'],
    pic(v, input) {
      const a = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
      const marks: Record<string, number> = {};
      for (const key of ['i', 'm', 'j']) {
        const x = v[key];
        if (typeof x === 'number' && x < a.length) marks[key] = x;
      }
      const i = v['i'];
      const settled = typeof i === 'number' ? Array.from({ length: i }, (_, p) => p) : [];
      return arrayViz(a, { marks, highlight: Object.values(marks), settled });
    },
    listing: `function solve({ nums }) {
  const a = nums.slice();
  for (let i = 0; i < a.length; i++) {
    let m = i;
    for (let j = i + 1; j < a.length; j++) {
      if (Math.abs(a[j]) < Math.abs(a[m]) || (Math.abs(a[j]) === Math.abs(a[m]) && a[j] < a[m])) {
        m = j;
      }
    }
    const t = a[i];
    a[i] = a[m];
    a[m] = t;
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into a.', 'Sorting the copy leaves the caller\'s array untouched.', 'slice() with no arguments copies the whole array.', 'Sorting nums in place is allowed by some versions of the problem, but surprises callers.', 'Working on a private copy before mutating.'),
      N(3, 'Chooses the position i to fill next.', 'After pass i, positions 0..i hold the right numbers in order.', 'i runs from the first index to the last.', 'Stopping at a.length - 2 is enough, since the last element is then in place.', 'The outer loop of selection sort.'),
      N(4, 'Assumes the element at i is the best so far, m.', 'The scan below only needs something to compare against.', 'm stores an index, not a value, so the swap knows where to take from.', 'Storing the value instead would lose its position.', 'Starting a minimum search.'),
      N(5, 'Scans every later position j.', 'The element that belongs at i can be anywhere after it.', 'j runs from i + 1 to the last index.', 'Starting at i would compare the element with itself for no gain.', 'The inner loop of selection sort.'),
      N(6, 'Checks whether a[j] should come before the current best a[m].', 'The order is by absolute value, and on a tie the smaller (negative) number goes first.', 'Compares absolute values first; only when they are equal does it compare the numbers themselves.', 'Comparing only absolute values would leave -3 and 3 in arbitrary order.', 'A two-level comparison: primary key, then tie-breaker.'),
      N(7, 'Records j as the new best position.', 'a[j] beats every element seen so far in this pass.', 'A plain assignment of the index.', 'Swapping immediately on every win would do many more writes.', 'Updating a running minimum.'),
      N(10, 'Saves a[i] in t before the swap.', 'The next line overwrites a[i], so its value must be kept.', 'A temporary variable holds the old value.', 'Destructuring [a[i], a[m]] = [a[m], a[i]] swaps without a named temporary.', 'The classic three-step swap.'),
      N(11, 'Moves the best element into position i.', 'Position i now holds the right number for the sorted order.', 'Copies a[m] into a[i].', 'Shifting elements right instead would turn this into insertion sort.', 'Placing the selected element.'),
      N(12, 'Puts the old a[i] where the best element was.', 'Nothing is lost: the two elements trade places.', 'Copies the saved t into a[m].', 'If m equals i the swap does nothing, which is harmless.', 'Completing a swap.'),
      N(14, 'Returns the sorted copy.', 'Every position has been filled with its correct number.', 'a now runs from smallest to largest absolute value.', 'Returning nothing and sorting in place is the other convention.', 'The end of a sort.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n positions scans the rest of the array; the copy takes n slots.' },
  },
  better: {
    name: 'Built-in sort with a comparator',
    idea: 'Hand the ordering rule to the language\'s sort: compare absolute values, and when they are equal compare the numbers themselves. The library sort runs in O(n log n).',
    watch: ['out'],
    listing: `function solve({ nums }) {
  const out = nums.slice();
  out.sort((x, y) => Math.abs(x) - Math.abs(y) || x - y);
  return out;
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into out.', 'Sorting the copy leaves the input as it was.', 'slice() copies the whole array.', 'Array.prototype.toSorted makes the copy and sorts in one call in newer engines.', 'Protecting input data before sorting.'),
      N(3, 'Sorts out by absolute value, smaller number first on ties.', 'The comparator must say which of two numbers goes first.', 'A negative result puts x first; when the absolute values are equal the first part is 0, so || falls through to x - y.', 'Sorting by absolute value alone leaves equal pairs like -5 and 5 in either order.', 'Sorting with a composite key.'),
      N(4, 'Returns the sorted copy.', 'The library sort has finished.', 'out is now in the required order.', 'Returning nums after sorting it in place would change the caller\'s data.', 'The end of a sort.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'A comparison sort makes O(n log n) comparisons; the copy takes n slots.' },
  },
  optimal: {
    name: 'Counting by value',
    idea: 'The numbers only range from -100 to 100, so count how many times each value occurs. Then walk absolute values 0, 1, 2, … 100 and write out the negative copies before the positive copies. No comparisons at all: O(n + R) for the range R.',
    watch: ['count', 'x', 'out', 'v', 'c'],
    listing: `function solve({ nums }) {
  const count = Array(201).fill(0);
  for (const x of nums) {
    count[x + 100]++;
  }
  const out = [];
  for (let v = 0; v <= 100; v++) {
    for (let c = 0; c < count[100 - v]; c++) {
      out.push(0 - v);
    }
    if (v === 0) {
      continue;
    }
    for (let c = 0; c < count[100 + v]; c++) {
      out.push(v);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates 201 counters, one for each value from -100 to 100.', 'Counting replaces comparing when the range of values is small.', 'Array(201).fill(0); value x lives at index x + 100.', 'A Map of counts works for any range but loses the free ordering of array indices.', 'Setting up a counting sort.'),
      N(3, 'Visits every input number x.', 'Each occurrence must be counted.', 'for...of yields the values directly.', 'An index loop would do the same with more noise.', 'The counting pass.'),
      N(4, 'Adds one to the counter for value x.', 'The counter remembers how many copies of x to write out later.', 'x + 100 shifts -100..100 into the indices 0..200.', 'Two arrays, one for negatives and one for non-negatives, avoid the shift.', 'Tallying values into buckets.'),
      N(6, 'Creates the output list out.', 'Values are appended in final order, so no later sorting is needed.', 'An empty array filled with push.', 'Preallocating n slots and writing by index is slightly faster.', 'Collecting a counting-sort result.'),
      N(7, 'Walks absolute values v from 0 to 100.', 'Smaller absolute values come first in the answer.', 'v runs over the whole possible range once.', 'Walking only up to the largest absolute value present would skip empty buckets.', 'Visiting buckets in key order.'),
      N(8, 'Repeats once per copy of the value -v.', 'On a tie, the negative number comes before the positive one.', 'count[100 - v] holds how many times -v occurred; the loop body runs that many times.', 'Pushing in a single call with spread would be shorter but less clear.', 'Emitting a bucket\'s contents.'),
      N(9, 'Appends -v to the answer.', 'This copy of -v belongs at the current end of the order.', '0 - v gives -v but turns 0 into +0 rather than -0.', 'Writing -v would produce -0 for zero, which prints oddly in some places.', 'Writing a value from its bucket.'),
      N(11, 'Checks whether v is zero.', 'Zero was already written by the negative-side loop; writing it again would duplicate it.', 'A strict comparison with 0.', 'Starting the positive loop only for v >= 1 by restructuring the loops is equivalent.', 'Guarding a special case.'),
      N(12, 'Skips the positive side for zero.', 'Zero has only one bucket, already emptied.', 'continue moves on to v = 1.', 'An if around the positive loop does the same thing with more nesting.', 'Early skip inside a loop.'),
      N(14, 'Repeats once per copy of the value +v.', 'Positive numbers follow the negatives with the same absolute value.', 'count[100 + v] holds how many times v occurred.', 'Merging both sides into one loop would complicate the order.', 'Emitting a bucket\'s contents.'),
      N(15, 'Appends v to the answer.', 'This copy of v belongs at the current end of the order.', 'push adds it to the end.', 'Writing by a running index into a preallocated array is the classic layout.', 'Writing a value from its bucket.'),
      N(18, 'Returns the numbers in order.', 'Every bucket has been emptied in the required order.', 'out has exactly as many entries as nums.', 'Overwriting nums in place would save the extra array.', 'The end of a counting sort.'),
    ],
    complexity: { time: 'O(n + R)', space: 'O(R)', reason: 'One pass counts the n numbers and one pass walks the R = 201 possible values; the counters take R slots.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, return them sorted by their distance from zero (absolute value), smallest first. When two numbers are equally far from zero, the negative one comes first, so -4 comes before 4.',
    inputFormat: 'nums: a list of whole numbers, possibly negative.',
    outputFormat: 'The same numbers, reordered.',
    intuition: 'This is an ordinary sort with a two-part key: first |x|, then x itself to break ties. And because the values are confined to -100..100, you can skip comparisons entirely and count each value.',
    bruteForce: 'Selection sort with the custom rule: O(n²) comparisons.',
    optimal: 'A library sort with the comparator (|x| − |y|) || (x − y) is O(n log n); with the small value range, a counting sort is O(n + R).',
    edgeCases: ['A single number → returned as it is.', 'Negative numbers → -3 and 3 are tied on absolute value; -3 comes first.', 'Repeated values → all copies stay, next to each other.', 'Zero → it has the smallest absolute value and goes first.'],
    mistakes: ['Comparing only absolute values, leaving ties in an order that depends on the sort.', 'Using the default JavaScript sort, which compares numbers as text.', 'Returning the absolute values instead of the original signed numbers.'],
    hints: ['What should a comparator return for -5 and 5?', 'How many different values can appear at all? Could you avoid comparing?'],
    interview: 'Clarify the tie rule first. Write the comparator version, then note that the small value range permits a linear-time counting sort.',
  },
  examples: [
    { name: 'Mixed signs and a zero', raw: { nums: '6, -8, 0, -3, 4, 3' }, why: 'Zero first, then -3 before 3, then 4, 6, -8.' },
    { name: 'Single negative number', raw: { nums: '-9' }, why: 'The smallest input comes back unchanged.' },
    { name: 'Ties and repeats', raw: { nums: '5, -5, -5, 1' }, why: 'Both -5s come before the 5; 1 comes first of all.' },
    { name: 'Range ends', raw: { nums: '100, -100, -1, 0, 0' }, why: 'Two zeros, then -1, then -100 before 100.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 6 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
