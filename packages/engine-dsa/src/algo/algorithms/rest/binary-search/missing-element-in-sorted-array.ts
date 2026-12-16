import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the k-th whole number, counting up from nums[0], that is missing from the sorted list nums',
  'nums and k',
  'A plain function fits: a sorted list and a count go in, one number comes out.',
  'Finding the k-th free ticket number, seat or ID after the first one in use.',
);

function picture(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  for (const key of ['i', 'lo', 'mid', 'hi']) {
    const at = v[key];
    if (typeof at === 'number' && at >= 0 && at < input.nums.length) marks[key] = at;
  }
  const x = v['x'];
  if (typeof x === 'number') {
    const at = input.nums.indexOf(x);
    if (at >= 0) marks['x'] = at;
  }
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const missingElementInSortedArray = problem<In, number>({
  id: 'missing-element-in-sorted-array',
  title: 'Missing Element in Sorted Array',
  source: restCredit(395, 'Missing Element in Sorted Array', [
    tufPage('missing-element-in-sorted-array', 'Missing Element in Sorted Array'),
    doocs(1060, 'Missing Element in Sorted Array'),
    leetcode('missing-element-in-sorted-array', 1060, 'Missing Element in Sorted Array'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0395'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: '1 to 8 different whole numbers from 1 to 60, in increasing order.' },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to 20: which missing number to find.' },
  ],
  limits: '1–8 strictly increasing numbers, each 1–60; k from 1 to 20. (The original allows 50,000 numbers up to 10⁷ and k up to 10⁸, which is why counting up one by one is too slow there.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 60 });
    if (!a.ok) return a;
    for (let i = 1; i < a.input.length; i++) {
      const prev = a.input[i - 1] ?? 0;
      const cur = a.input[i] ?? 0;
      if (cur <= prev) return err('nums', `The numbers must be different and in increasing order; ${String(cur)} comes after ${String(prev)}.`);
    }
    const k = intValue(raw['k'], 'k', 1, 20);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const first = nums[0] ?? 0;
    const last = nums[nums.length - 1] ?? 0;
    const gaps = Array.from({ length: last + k - first + 1 }, (_, d) => first + d).filter((x) => !nums.includes(x));
    return gaps[k - 1] ?? -1;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Count up from the first number',
    idea: 'Start at nums[0] and step up one whole number at a time, counting each number that is not in the list; stop when the count reaches k. Easy to trust, but the walk is as long as the answer minus nums[0], which can be 10⁸ steps in the original limits.',
    watch: ['present', 'x', 'missing'],
    listing: `function solve({ nums, k }) {
  const present = new Set(nums);
  let missing = 0;
  let x = nums[0];
  while (missing < k) {
    x++;
    if (!present.has(x)) {
      missing++;
    }
  }
  return x;
}`,
    notes: [
      header,
      N(2, 'Puts the numbers into a set, present.', 'The walk asks "is x in the list?" at every step, and a set answers in O(1).', 'new Set(nums) copies the values; order does not matter for lookups.', 'Scanning nums with includes each time costs O(n) per step.', 'Fast membership tests while walking a range.'),
      N(3, 'Starts the count of missing numbers at 0.', 'The walk stops when this count reaches k.', 'It grows by one per number not in the list.', 'Counting down from k works the same.', 'A running count towards a target.'),
      N(4, 'Starts the walk at the first number of the list, x.', 'Missing numbers are counted from nums[0] upwards, so it is the starting point.', 'nums[0] is present, so it never counts as missing.', 'Starting at 1 would count numbers below nums[0], which the problem excludes.', 'Choosing where a count begins.'),
      N(5, 'Keeps stepping until k missing numbers have been seen.', 'When the count reaches k, x is the k-th missing number.', 'The condition is checked before each step.', 'A for loop with a break inside does the same.', 'Walking until a target count is reached.'),
      N(6, 'Moves x up to the next whole number.', 'Every number after nums[0] is a candidate, in order.', 'x grows by one, the plain ++ step.', 'Jumping over a whole gap at once is the better version\'s idea.', 'Stepping through a range one value at a time.'),
      N(7, 'Checks whether x is missing from the list.', 'Only numbers not in the list are counted.', 'present.has is an O(1) lookup.', 'Comparing with the next list value works because the list is sorted.', 'Membership test against a set.'),
      N(8, 'Counts x as one more missing number.', 'x is not in the list, so it is the next missing number.', 'missing grows by one.', 'Pushing x into a list would let you show all of them.', 'Counting a hit while scanning.'),
      N(11, 'Returns x, the k-th missing number.', 'The loop stopped exactly when the count reached k, with x the last number counted.', 'x is returned unchanged.', 'Returning missing would just give k back.', 'The end of a walk-and-count search.'),
    ],
    complexity: { time: 'O(n + answer − nums[0])', space: 'O(n)', reason: 'Building the set takes O(n); the walk takes one step per whole number from nums[0] up to the answer.' },
  },
  better: {
    name: 'Skip whole gaps between neighbours',
    idea: 'Between nums[i - 1] and nums[i] there are nums[i] - nums[i - 1] - 1 missing numbers. Walk the neighbours, subtracting each gap from what is still needed; the gap that covers the rest holds the answer. If no gap does, the answer lies past the last number. O(n), independent of k.',
    watch: ['need', 'i', 'gap'],
    listing: `function solve({ nums, k }) {
  let need = k;
  for (let i = 1; i < nums.length; i++) {
    const gap = nums[i] - nums[i - 1] - 1;
    if (need <= gap) {
      return nums[i - 1] + need;
    }
    need -= gap;
  }
  return nums[nums.length - 1] + need;
}`,
    notes: [
      header,
      N(2, 'Copies k into need, the missing numbers still to pass.', 'Each gap uses up some of the count; need says how many are left.', 'A working copy, so k itself keeps its meaning.', 'Counting how many were passed and comparing with k works too.', 'A remaining-budget counter.'),
      N(3, 'Visits each pair of neighbours nums[i - 1], nums[i].', 'Missing numbers live in the gaps between neighbours.', 'i runs from 1 to the last index.', 'Starting at 0 would need a neighbour before the first number.', 'Walking adjacent pairs of a sorted list.'),
      N(4, 'Counts the missing numbers between the two neighbours, gap.', 'All of them are skipped or the answer is among them.', 'Strictly between a and b lie b - a - 1 whole numbers, none in the list.', 'Walking the gap one number at a time is the brute force.', 'Measuring a gap in a sorted list.'),
      N(5, 'Checks whether the answer lies inside this gap.', 'If need is no more than the gap, the need-th missing number is in it.', 'A single comparison.', 'Using < instead of <= would miss an answer at the gap\'s last number.', 'Locating which bucket holds the k-th item.'),
      N(6, 'Returns the need-th number after nums[i - 1].', 'Inside the gap the missing numbers are consecutive: nums[i - 1] + 1, + 2, and so on.', 'nums[i - 1] + need is that number.', 'Counting from nums[i] backwards gives the same value.', 'Indexing inside a run of consecutive values.'),
      N(8, 'Uses up this whole gap.', 'Its missing numbers all come before the answer.', 'need shrinks by gap.', 'Adding gaps to a passed count works the same.', 'Spending a budget bucket by bucket.'),
      N(10, 'Returns the answer past the last number.', 'Every gap was used up, so the remaining need numbers follow the end of the list, all missing.', 'The last number plus need.', 'Appending a huge sentinel to nums would let the loop handle this case.', 'The fall-through case of a bucket search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the neighbours with O(1) work each, however large k is; only two counters are kept.' },
  },
  optimal: {
    name: 'Binary search on the missing count',
    idea: 'Before index i, nums[i] - nums[0] - i numbers are missing, and this count never falls as i grows. Binary search for the last index whose count is still below k; the answer is that many steps past it: nums[lo] + (k - its count). O(log n).',
    watch: ['lo', 'hi', 'mid', 'missing'],
    listing: `function solve({ nums, k }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    const missing = nums[mid] - nums[0] - mid;
    if (missing < k) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return nums[lo] + k - (nums[lo] - nums[0] - lo);
}`,
    notes: [
      header,
      N(2, 'Puts lo on index 0.', 'Index 0 always has 0 missing numbers before it, which is below k, so it is a safe candidate.', 'lo is the leftmost index still possible.', 'Starting lo at -1 needs a different loop rule.', 'Opening a binary search on indices.'),
      N(3, 'Puts hi on the last index.', 'The answer index is never past the end of the list.', 'nums.length - 1.', 'An exclusive hi = nums.length works with matching updates.', 'Opening a binary search on indices.'),
      N(4, 'Searches while more than one index is possible.', 'When lo meets hi, that index is the last one with fewer than k missing numbers before it.', 'The range shrinks every pass.', 'lo <= hi with a separate answer variable is the other common style.', 'The loop of a "last index that passes" binary search.'),
      N(5, 'Picks the middle index, rounding up.', 'Rounding up guarantees lo = mid moves lo forward, so the loop cannot stall.', 'Math.floor((lo + hi + 1) / 2).', 'Rounding down with lo = mid would loop forever when hi = lo + 1.', 'Choosing a midpoint for a search that moves lo to mid.'),
      N(6, 'Counts the missing numbers below nums[mid].', 'Without gaps nums[mid] would be nums[0] + mid; every extra unit is a missing number.', 'nums[mid] - nums[0] - mid.', 'Summing the gaps one by one is the linear version.', 'Turning a sorted unique list into a monotone count.'),
      N(7, 'Checks whether fewer than k numbers are missing before mid.', 'Then the answer is still to the right of nums[mid], so mid is a valid candidate.', 'A single comparison with k.', 'Using <= would jump past the gap that holds the answer.', 'The test of a monotone binary search.'),
      N(8, 'Moves lo up to mid.', 'mid passes, and a later index might pass too.', 'lo becomes mid, keeping mid as a candidate.', 'lo = mid + 1 would lose mid when it is the answer index.', 'Keeping a passing midpoint.'),
      N(10, 'Moves hi below mid.', 'At least k numbers are missing before nums[mid], so the answer comes before it.', 'hi becomes mid - 1.', 'hi = mid would keep a failing index in range.', 'Dropping a failing midpoint.'),
      N(13, 'Steps the remaining count past nums[lo].', 'After nums[lo] every number up to the next list value is missing, so the answer is k minus the missing count before lo, added to nums[lo].', 'nums[lo] + k - missing(lo).', 'Equivalently k + nums[0] + lo, after simplifying.', 'Finishing a search by counting inside the last gap.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'The search halves the index range each pass; the missing count at any index is O(1) arithmetic, and only a few indices are stored.' },
  },
  teaching: {
    statement: 'You get a list of different whole numbers in increasing order and a number k. Counting upwards from the first number in the list, find the k-th whole number that does not appear in the list. The answer may be larger than every number in the list.',
    inputFormat: 'nums: different whole numbers in increasing order. k: a positive whole number.',
    outputFormat: 'One whole number: the k-th missing number, counting up from nums[0].',
    intuition: 'If nothing were missing, nums[i] would be nums[0] + i. So nums[i] - nums[0] - i is how many numbers are missing before index i, and that count only grows. Find the last index whose count is below k; the answer sits in the gap right after it.',
    bruteForce: 'Walk up from nums[0], counting numbers not in the list, until k are counted: O(answer − nums[0]) steps. Skipping whole gaps between neighbours brings it to O(n).',
    optimal: 'Binary search for the last index with fewer than k missing numbers before it, then add the remainder: O(log n) time, O(1) memory.',
    edgeCases: ['A single number: every number after it is missing, so the answer is nums[0] + k.', 'k = 1 → the first gap\'s first number, or nums[0] + 1 when nums[1] is not right after nums[0].', 'No gaps at all (consecutive numbers) → the answer is the last number + k.', 'k up to 10⁸ in the original: walking number by number is far too slow.'],
    mistakes: ['Counting missing numbers from 1 instead of from nums[0].', 'Rounding mid down while setting lo = mid, which loops forever.', 'Forgetting the case where the answer lies past the end of the list.'],
    hints: ['If no number were missing, what would nums[i] be?', 'Is the number of missing values before index i increasing, decreasing, or neither as i grows?'],
    interview: 'State the missing-count formula first, note that it is monotone, then binary search on it. Mention the linear gap walk as the warm-up and the answer-past-the-end case.',
  },
  examples: [
    { name: 'Answer inside a middle gap', raw: { nums: '3, 5, 6, 10, 11', k: '4' }, why: 'Missing from 3 upwards are 4, 7, 8, 9: the fourth one is 9, inside the gap between 6 and 10.' },
    { name: 'Single number', raw: { nums: '7', k: '1' }, why: 'The smallest case: no neighbours, so the answer is simply 7 + 1.' },
    { name: 'No gaps, answer past the end', raw: { nums: '2, 3, 4', k: '5' }, why: 'Nothing is missing inside the list, so all five missing numbers come after 4: the answer is 9.' },
    { name: 'Answer in the first gap', raw: { nums: '1, 4, 20', k: '2' }, why: 'The first gap already holds two missing numbers (2 and 3), so the search moves hi down.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const pool = new Set<number>();
    const spread = rand() < 0.4 ? 15 : 60;
    while (pool.size < Math.min(n, spread)) pool.add(randInt(rand, 1, spread));
    const nums = [...pool].sort((a, b) => a - b);
    const k = rand() < 0.5 ? randInt(rand, 1, 5) : randInt(rand, 1, 20);
    return { nums: nums.join(', '), k: S(k) };
  },
});
