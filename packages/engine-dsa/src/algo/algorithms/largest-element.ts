import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let largest = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > largest) {
      largest = nums[i];
    }
  }
  return largest;
}`;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Sort a copy and read the last element',
  idea: 'Sort a copy of the list into ascending order; the largest value is then the last element. Correct and short, but sorting does O(n log n) work and needs a copy just to read one value.',
  listing: `function solve({ nums }) {
  const sorted = nums.slice();
  sorted.sort((a, b) => a - b);
  return sorted[sorted.length - 1];
}`,
  syntaxLines: [5],
  notes: [
    N(1, 'Declares the function; its input is one array of numbers.', 'The playground and the tests call solve with the parsed list.', 'The caller\'s array is never changed: the work happens on a copy.', 'Sorting the caller\'s array in place would save the copy but reorder their data.', 'Any question that becomes trivial once the data is sorted.'),
    N(2, 'Copies the list before sorting it.', 'Sorting rearranges its array, and the caller\'s order should survive.', 'slice() with no arguments copies every element.', 'Spreading, [...nums], makes the same copy.', 'Defensive copies before a mutating operation.'),
    N(3, 'Sorts the copy into ascending order.', 'After sorting, position decides rank: the largest value is last.', 'The comparator a − b sorts numbers by value, not as text.', 'Without the comparator, [10, 9] would sort as text and put 10 first.', 'Ranking questions where the whole order is useful.'),
    N(4, 'Returns the last element of the sorted copy.', 'In ascending order nothing comes after the largest value.', 'sorted.length − 1 is the last valid index.', 'sorted[0] would give the smallest value instead.', 'Reading an extreme from sorted data.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting n numbers costs O(n log n) comparisons, and the sorted copy holds all n of them.' },
  run({ nums }, t) {
    const sorted = nums.slice();
    t.emit('copy', 2, `Copy the list: [${sorted.join(', ')}].`, arrayViz(sorted), [['sorted', [...sorted]]]);
    sorted.sort((a, b) => a - b);
    t.emit('sort', 3, `Sorted ascending: [${sorted.join(', ')}]. The largest is now at the right end.`, arrayViz(sorted, { settled: sorted.map((_, k) => k) }), [['sorted', [...sorted]]]);
    const last = sorted.length - 1;
    const answer = sorted[last] ?? 0;
    t.emit('return', 4, `Return sorted[${String(last)}] = ${String(answer)}, the largest value.`, arrayViz(sorted, { marks: { last }, best: [last, last], settled: sorted.map((_, k) => k) }), [['answer', answer]]);
    return answer;
  },
};

export const largestElement: AlgorithmDef<In, number> = {
  id: 'largest-element',
  title: 'Largest element in an array',
  source: tufCredit(702, 'Largest Element', 69),
  family: 'array',
  catalogueIds: ['t0702'],
  optimalName: 'One scan with a running maximum',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Negatives welcome. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    let largest = nums[0] ?? 0;
    let at = 0;
    t.emit('init', 2, `The first number, ${String(largest)}, is the largest seen so far — it is the only one seen.`, arrayViz(nums, { marks: { best: at }, best: [at, at] }), [['largest', largest]]);
    for (let i = 1; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 3, `i = ${String(i)}: look at ${String(x)}.`, arrayViz(nums, { marks: { i, best: at }, highlight: [i], best: [at, at], settled: Array.from({ length: i }, (_, k) => k) }), [['i', i], ['largest', largest]]);
      t.emit('compare', 4, x > largest ? `${String(x)} > ${String(largest)}: a new largest.` : `${String(x)} is not larger than ${String(largest)}; nothing changes.`, arrayViz(nums, { marks: { i, best: at }, highlight: [i, at], best: [at, at] }), [['i', i], ['largest', largest]]);
      if (x > largest) {
        largest = x;
        at = i;
        t.emit('take', 5, `largest = ${String(largest)}, from index ${String(i)}.`, arrayViz(nums, { marks: { i, best: at }, highlight: [i], best: [at, at] }), [['i', i], ['largest', largest]]);
      }
    }
    t.emit('done', 8, `Every number has been compared once. The largest is ${String(largest)}, at index ${String(at)}.`, arrayViz(nums, { marks: { best: at }, best: [at, at], settled: nums.map((_, k) => k) }), [['largest', largest]]);
    return largest;
  },
  oracle({ nums }) {
    // Independent: a reduce over the values (the sort-based answer is now the brute approach).
    return nums.reduce((m, x) => Math.max(m, x), -Infinity);
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [6, 7, 9],
  notes: [
    { line: 1, what: 'Declares the function; its input is one array of numbers.', why: 'The playground and the tests call `solve({ nums })`.', how: 'The array is only read, never changed.', choice: 'Returning the value, not its index, answers exactly what is asked; the picture shows the index too.', when: 'Any one-pass scan over a list.' },
    { line: 2, what: 'Seeds the answer with the first number.', why: 'A real element is always a valid candidate, so negatives work without a special value.', how: 'With [-7, -3] the answer is -3; seeding with 0 would wrongly answer 0.', choice: '`-Infinity` also works but needs the list to be non-empty anyway; `nums[0]` says the same thing with a real value.', when: 'Every maximum or minimum search over a non-empty collection.' },
    { line: 3, what: 'Visits every other index once, from the second onward.', why: 'Each number must be compared, or the largest might be the one skipped.', how: 'n − 1 iterations; index 0 is already in `largest`.', choice: 'Starting at 1 avoids comparing the first element with itself; starting at 0 is also correct, one wasted comparison.', when: 'Scans where the first element seeds the state.' },
    { line: 4, what: 'Asks whether this number beats the largest so far.', why: 'Only a strictly larger number changes the answer.', how: 'One comparison per element: n − 1 in all, the fewest possible.', choice: 'Strict `>` keeps the first occurrence on ties; `>=` would keep the last. The value is the same either way.', when: 'Running maximum over a stream you see once.' },
    { line: 5, what: 'Records the new largest.', why: 'Everything to the left has now been beaten, so this is the largest of the prefix.', how: 'One assignment; earlier values are forgotten, which is fine — they are smaller.', choice: 'Storing the index instead (`best = i`) lets you report the position as well.', when: 'Whenever a running best must be kept.' },
    { line: 8, what: 'Returns the largest number.', why: 'After the loop every element has been compared, so the prefix is the whole array.', how: 'A single value, not a copy of the array.', choice: 'Sorting and taking the last is shorter to write but O(n log n) and changes order; the scan is O(n) and read-only.', when: 'At the end of any running-maximum scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One loop compares each of the n numbers once; the only state is one number (and its index in the picture).' },
  teaching: {
    statement: 'Given a non-empty list of whole numbers, return the largest of them.',
    inputFormat: 'A non-empty list of whole numbers; negatives allowed.',
    outputFormat: 'One number: the largest value in the list.',
    intuition: 'Hold the best seen so far in your hand. Walk the list once; whenever you meet a bigger number, swap it into your hand.',
    bruteForce: 'Sort the list and take the last element: O(n log n), and it reorders (or copies) the data.',
    optimal: 'A single left-to-right scan keeping a running maximum: n − 1 comparisons, O(1) memory.',
    edgeCases: ['One number → that number.', 'All negative → the one closest to zero.', 'The largest appears more than once → the value is the same.'],
    mistakes: ['Starting the running maximum at 0, which fails when every number is negative.', 'Sorting just to read one value.', 'Returning the index when the value was asked for, or the reverse.'],
    hints: ['What do you need to remember after looking at each number?', 'What should that remembered value be before you have looked at anything but the first number?'],
    interview: 'State the n − 1 comparison bound and why it is optimal (every non-maximum must lose at least once). Mention the all-negative case before being asked.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '4, 17, 3, 9, 17, 2' }, why: 'The largest appears twice; the first one is kept.' },
    { name: 'All negative', raw: { nums: '-9, -4, -12, -5' }, why: 'Seeding with 0 would answer wrongly; seeding with the first element does not.' },
    { name: 'Largest at the front', raw: { nums: '50, 1, 2, 3' }, why: 'No comparison ever succeeds — the seed was already the answer.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The loop never runs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -50, 50)).join(', ') };
  },
};
