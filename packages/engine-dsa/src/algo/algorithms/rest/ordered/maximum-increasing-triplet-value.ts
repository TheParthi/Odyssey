import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 9;

const header = solveNote(
  'returns the largest nums[i] - nums[j] + nums[k] over positions i < j < k with nums[i] < nums[j] < nums[k]',
  'nums',
  'A plain function is enough: the input is one list and the answer one number.',
  'Scoring patterns of three increasing picks, where the middle pick costs and the outer picks pay.',
);

function hasTriplet(a: ReadonlyArray<number>): boolean {
  return a.some((x, i) => a.some((y, j) => j > i && y > x && a.some((z, k) => k > j && z > y)));
}

export const maximumIncreasingTripletValue = problem<In, number>({
  id: 'maximum-increasing-triplet-value',
  title: 'Maximum Increasing Triplet Value',
  source: restCredit(659, 'Maximum Increasing Triplet Value', [
    page('TakeUForward practice page: "Maximum Increasing Triplet Value"', 'https://takeuforward.org/practice/dsa/maximum-increasing-triplet-value'),
    doocs(3073, 'Maximum Increasing Triplet Value'),
    leetcode('maximum-increasing-triplet-value', 3073, 'Maximum Increasing Triplet Value'),
  ]),
  family: 'array',
  catalogueIds: ['t0659'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `3 to ${S(MAX_N)} whole numbers from 1 to 99, separated by commas. Some three of them, left to right, must be strictly increasing.` },
  ],
  limits: `3–${S(MAX_N)} numbers, each 1–99, with at least one strictly increasing triplet. (The original allows 10⁵ numbers up to 10⁹; nine keeps the triple loop of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: MAX_N, lo: 1, hi: 99 });
    if (!a.ok) return a;
    if (!hasTriplet(a.input)) return err('nums', 'No three numbers increase strictly from left to right, so there is no triplet to score. The problem promises at least one.');
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const values: number[] = [];
    nums.forEach((x, i) => {
      nums.forEach((y, j) => {
        nums.forEach((z, k) => {
          if (i < j && j < k && x < y && y < z) values.push(x - y + z);
        });
      });
    });
    return Math.max(...values);
  },
  format: (o) => S(o),
  pic(v, input, line) {
    const left = Array.isArray(v['left']) ? (v['left'] as number[]) : null;
    if (left !== null && left.length > 0 && line >= 13 && line <= 22) {
      const marks: Record<string, number> = {};
      for (const name of ['lo', 'mid']) {
        const x = v[name];
        if (typeof x === 'number' && x >= 0 && x < left.length) marks[name] = x;
      }
      return arrayViz(left, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triplet',
    idea: 'Three nested loops pick positions i < j < k. Whenever the three values strictly increase, score nums[i] - nums[j] + nums[k] and keep the best. About n³/6 triplets, so it only suits tiny inputs.',
    watch: ['n', 'i', 'j', 'k', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (nums[i] < nums[j] && nums[j] < nums[k]) {
          best = Math.max(best, nums[i] - nums[j] + nums[k]);
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length, n.', 'All three loops run up to it.', 'Read once from the array.', 'Reading nums.length in every loop works but is noisier.', 'Naming a size used several times.'),
      N(3, 'Starts best at 0.', 'Every valid triplet scores more than 0 (nums[k] > nums[j] - nums[i]), so the first one replaces it.', 'A plain number used as a running maximum.', '-Infinity also works but prints badly.', 'A running maximum with a safe start.'),
      N(4, 'Picks the first position, i.', 'Any position may start a triplet.', 'i runs over every index.', 'Stopping at n - 3 would save a few empty passes.', 'The outer loop of an all-triplets search.'),
      N(5, 'Picks the middle position, j, after i.', 'The middle must sit strictly between the other two.', 'j starts at i + 1.', 'Starting at 0 would test unordered triplets.', 'Enumerating ordered choices.'),
      N(6, 'Picks the last position, k, after j.', 'The last pick sits to the right of the middle.', 'k starts at j + 1.', 'Starting at 0 would break the i < j < k rule.', 'The innermost loop of a triple search.'),
      N(7, 'Checks that the three values strictly increase.', 'Only increasing triplets count.', 'Two strict < tests joined with &&.', 'Using <= would allow equal values, which the rule forbids.', 'Filtering candidates.'),
      N(8, 'Keeps the larger of best and this triplet\'s score.', 'The answer is the best score over all valid triplets.', 'Score = nums[i] - nums[j] + nums[k]; Math.max keeps the larger.', 'Storing every score and taking the max later uses more memory.', 'Updating a running maximum.'),
      N(13, 'Returns the best score.', 'Every triplet has been checked.', 'best holds the maximum.', 'Returning the positions too answers a bigger question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops visit about n³/6 triplets; only a few numbers are stored.' },
  },
  better: {
    name: 'Fix the middle, scan both sides',
    idea: 'Fix the middle j. The score a - nums[j] + c is largest when a is the largest value left of j that is still below nums[j], and c is the largest value right of j (it only has to beat nums[j]). Two scans per middle find them, so the whole thing is O(n²).',
    watch: ['n', 'j', 'i', 'a', 'k', 'c', 'best'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = 0;
  let a = 0;
  let c = 0;
  for (let j = 1; j < n - 1; j++) {
    a = 0;
    c = 0;
    for (let i = 0; i < j; i++) {
      if (nums[i] < nums[j] && nums[i] > a) {
        a = nums[i];
      }
    }
    for (let k = j + 1; k < n; k++) {
      if (nums[k] > nums[j] && nums[k] > c) {
        c = nums[k];
      }
    }
    if (a > 0 && c > 0) {
      best = Math.max(best, a - nums[j] + c);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length, n.', 'The loops run up to it.', 'Read once from the array.', 'Reading nums.length each time works but is noisier.', 'Naming a size used several times.'),
      N(3, 'Starts best at 0.', 'Every valid triplet scores more than 0, so the first one replaces it.', 'A running maximum.', '-Infinity also works but prints badly.', 'A running maximum with a safe start.'),
      N(4, 'Declares a, the best left partner for the current middle.', 'Declared before the loop so the panel shows it on every step.', 'Reset for each middle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(5, 'Declares c, the best right partner for the current middle.', 'Declared before the loop so the panel shows it on every step.', 'Reset for each middle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(6, 'Tries every position j as the middle of the triplet.', 'Once the middle is fixed, the two sides can be chosen separately.', 'j runs from 1 to n - 2: it needs a value on each side.', 'Fixing i first would tie the choice of j and k together.', 'Fix the middle, optimise the sides.'),
      N(7, 'Resets a to 0, meaning "no left partner yet".', 'Values are at least 1, so 0 cannot be a real partner.', 'A sentinel value.', 'null would need extra checks in the comparisons.', 'Resetting a per-middle best.'),
      N(8, 'Resets c to 0, meaning "no right partner yet".', 'Values are at least 1, so 0 cannot be a real partner.', 'A sentinel value.', 'null would need extra checks in the comparisons.', 'Resetting a per-middle best.'),
      N(9, 'Scans every position left of j.', 'The left partner must come before the middle.', 'i runs from 0 to j - 1.', 'Remembering the left side in an ordered list avoids rescanning; that is the optimal idea.', 'A scan over a prefix.'),
      N(10, 'Checks for a value below nums[j] that beats the current a.', 'The left pick must be smaller than the middle, and larger is better for the score.', 'Two tests joined with &&.', 'Taking the largest left value regardless would break the increasing rule.', 'Best value under a cap.'),
      N(11, 'Takes this value as the best left partner so far.', 'It is below the middle and bigger than the previous candidate.', 'a becomes nums[i].', 'Storing the index would allow printing the triplet.', 'Updating a capped maximum.'),
      N(14, 'Scans every position right of j.', 'The right partner must come after the middle.', 'k runs from j + 1 to n - 1.', 'A suffix-maximum array answers this in O(1); used in the optimal version.', 'A scan over a suffix.'),
      N(15, 'Checks for a value above nums[j] that beats the current c.', 'The right pick must exceed the middle, and larger is better.', 'Two tests joined with &&.', 'Taking the overall largest and checking it once later is equivalent.', 'Best value above a floor.'),
      N(16, 'Takes this value as the best right partner so far.', 'It is above the middle and bigger than the previous candidate.', 'c becomes nums[k].', 'Storing the index would allow printing the triplet.', 'Updating a maximum.'),
      N(19, 'Checks that both partners were found.', 'Without a smaller left and a larger right, this middle forms no triplet.', 'Both a and c must have left their 0 sentinel.', 'Scoring anyway would count a fake triplet.', 'Validating a candidate.'),
      N(20, 'Scores the best triplet with this middle and keeps the best overall.', 'For a fixed middle, the largest a and largest c give the largest score.', 'a - nums[j] + c, then Math.max.', 'Scoring every (a, c) pair would bring back the cubic work.', 'Combining independent best choices.'),
      N(23, 'Returns the best score.', 'Every middle has been tried.', 'best holds the maximum.', 'Returning the positions answers a bigger question.', 'The end of a fix-the-middle search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n middles, the left and right scans together read n - 1 values: O(n²). Only a few numbers are stored.' },
  },
  optimal: {
    name: 'Suffix maximum + ordered set of the left side',
    idea: 'Precompute right[k], the largest value from k to the end, so the best right partner of j is right[j + 1] (if it beats nums[j]). Sweep j left to right keeping the values seen so far in an ordered set (here a sorted array with binary-search insert); a binary search finds the largest value below nums[j].',
    watch: ['n', 'right', 'k', 'left', 'best', 'j', 'lo', 'hi', 'mid'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const right = nums.slice();
  for (let k = n - 2; k >= 0; k--) {
    right[k] = Math.max(right[k], right[k + 1]);
  }
  const left = [];
  let best = 0;
  let lo = 0;
  let hi = 0;
  let mid = 0;
  for (let j = 0; j < n - 1; j++) {
    lo = 0;
    hi = left.length;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      if (left[mid] < nums[j]) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    if (lo > 0 && right[j + 1] > nums[j]) {
      best = Math.max(best, left[lo - 1] - nums[j] + right[j + 1]);
    }
    left.splice(lo, 0, nums[j]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length, n.', 'The loops and the suffix array use it.', 'Read once from the array.', 'Reading nums.length each time works but is noisier.', 'Naming a size used several times.'),
      N(3, 'Copies nums into right, to be turned into suffix maxima.', 'right[k] will hold the largest value from position k to the end.', 'slice() copies; the last entry is already its own suffix maximum.', 'A fresh array filled in the loop works the same.', 'Preparing a suffix-maximum array.'),
      N(4, 'Walks k from the second-last position back to the first.', 'Each suffix maximum depends on the one just to its right.', 'k counts down from n - 2 to 0.', 'Walking forward would need the future values first.', 'Building a suffix aggregate right to left.'),
      N(5, 'Sets right[k] to the larger of nums[k] and right[k + 1].', 'The largest value from k on is either here or further right.', 'Math.max of the two.', 'Rescanning the suffix for each k would cost O(n²).', 'Suffix maximum recurrence.'),
      N(7, 'Starts left, the ordered set of values seen before j.', 'The best left partner is the largest of them below nums[j].', 'A sorted array kept in order by binary-search inserts (a TreeSet in Java, std::set in C++).', 'An unsorted list would need a full scan per middle.', 'An ordered set for "largest value below x".'),
      N(8, 'Starts best at 0.', 'Every valid triplet scores more than 0, so the first one replaces it.', 'A running maximum.', '-Infinity also works but prints badly.', 'A running maximum with a safe start.'),
      N(9, 'Declares lo, the left edge of the binary search.', 'Declared before the loop so the panel shows it on every step.', 'Reset for each middle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(10, 'Declares hi, the right edge of the binary search.', 'Declared before the loop so the panel shows it on every step.', 'Reset for each middle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(11, 'Declares mid, the probe of the binary search.', 'Declared before the loop so the panel shows it on every step.', 'Set on each pass of the search.', 'A const inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(12, 'Sweeps j left to right as the middle of the triplet.', 'Values before j are exactly those already in left.', 'j stops at n - 2 because a right partner must exist after it.', 'Sweeping right to left would need the mirror set-up.', 'A sweep with a growing ordered set.'),
      N(13, 'Opens the search window at the start of left.', 'The answer can be any position of left.', 'lo is set back to 0 for this middle.', 'Starting at -1 is another convention.', 'Initialising a binary search.'),
      N(14, 'Closes the window just past the end of left.', 'nums[j] may be bigger than everything in left.', 'hi = length makes the window half-open.', 'length - 1 would miss the "after everything" slot.', 'Half-open binary search bounds.'),
      N(15, 'Halves the window until it is empty.', 'lo ends at the first value not below nums[j].', 'Each pass drops half.', 'lo <= hi belongs to the closed-window version.', 'The loop of a lower-bound search.'),
      N(16, 'Picks the middle of the window.', 'Comparing in the middle drops half the window.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing the probe of a binary search.'),
      N(17, 'Checks whether left[mid] is below nums[j].', 'Values below the middle value are the allowed left partners.', 'Strict < keeps equal values out, as the rule demands.', 'Using <= would let an equal value act as the left pick.', 'Lower-bound comparison.'),
      N(18, 'Moves the left edge past mid.', 'left[mid] and everything before it are below nums[j].', 'lo becomes mid + 1.', 'lo = mid could loop forever.', 'Shrinking a binary-search window from the left.'),
      N(20, 'Moves the right edge to mid.', 'left[mid] is not below nums[j], so the answer is at or before mid.', 'hi becomes mid, keeping mid in the window.', 'hi = mid - 1 could skip the answer.', 'Shrinking a binary-search window from the right.'),
      N(23, 'Checks that a smaller left value and a larger right value both exist.', 'lo > 0 means some value in left is below nums[j]; right[j + 1] is the biggest value after j.', 'Both tests joined with &&.', 'Scoring without them would count an invalid triplet.', 'Validating a candidate.'),
      N(24, 'Scores the best triplet with middle j and keeps the best overall.', 'left[lo - 1] is the largest value below nums[j]; right[j + 1] is the largest value after j.', 'a - nums[j] + c, then Math.max.', 'Taking the largest left value overall could break the increasing rule.', 'Combining the best choices on each side.'),
      N(26, 'Inserts nums[j] into left at its sorted position.', 'It becomes a possible left partner for later middles.', 'lo is already the right slot; splice inserts without removing.', 'Push then sort would cost O(n log n) each time; a tree inserts in O(log n).', 'Binary-search insert into a sorted array.'),
      N(28, 'Returns the best score.', 'Every middle has been tried.', 'best holds the maximum.', 'Returning the positions answers a bigger question.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The suffix maxima take O(n). Each middle does an O(log n) binary search; with a balanced tree the insert is O(log n) too (this sorted array shifts on splice). The suffix array and the ordered set take O(n) memory.' },
  },
  teaching: {
    statement: 'Given a list of positive whole numbers, choose three positions i < j < k whose values strictly increase: nums[i] < nums[j] < nums[k]. The value of the choice is nums[i] - nums[j] + nums[k]. Return the largest value any such choice can have. At least one increasing choice is guaranteed.',
    inputFormat: 'nums: 3 to 9 whole numbers from 1 to 99, containing at least one strictly increasing triplet.',
    outputFormat: 'One whole number: the largest nums[i] - nums[j] + nums[k] over all valid triplets.',
    intuition: 'Fix the middle. Then the two outer picks do not affect each other: take the largest value on the left that is still below the middle, and the largest value on the right (if it beats the middle). Keeping the left side in an ordered set and the right side as suffix maxima makes each middle cheap.',
    bruteForce: 'Three nested loops over all i < j < k, scoring the increasing ones: O(n³).',
    optimal: 'Suffix maxima give the best right partner in O(1); an ordered set of the values seen so far gives the largest left value below the middle by binary search. O(n log n) overall.',
    edgeCases: ['The largest left value can be too big: it must stay strictly below the middle.', 'Equal values never form a triplet (the increase is strict).', 'A middle whose right side has nothing bigger is skipped.', 'Exactly three numbers in increasing order: the only triplet is the answer.', 'In the original, values reach 10⁹: a - b + c stays below 2·10⁹, inside a 64-bit integer but close to the 32-bit limit.'],
    mistakes: ['Taking the overall largest value on the left, ignoring that it must be below the middle.', 'Allowing equal values.', 'Pairing the right partner with a value that is not after j (suffix maximum from j instead of j + 1).'],
    hints: ['If you fix the middle element, do the left choice and the right choice affect each other?', 'For the left side you need "largest value below x" among values seen so far. Which structure answers that in O(log n)?'],
    interview: 'Point out the fix-the-middle split first (O(n²)), then speed up each side: suffix maximum on the right, ordered set with floor/lower lookup on the left (TreeSet.lower in Java). Mention 64-bit sums for the original limits.',
  },
  examples: [
    { name: 'Best middle is not the largest', raw: { nums: '5, 9, 2, 7, 11, 4' }, why: 'With 7 in the middle: left partner 5, right partner 11 gives 5 - 7 + 11 = 9, better than 5 - 9 + 11 = 7 with 9 in the middle.' },
    { name: 'Biggest left value is too big', raw: { nums: '8, 3, 6, 12, 1' }, why: 'For middle 6 the 8 on its left is not allowed (not below 6), so the left partner is 3: 3 - 6 + 12 = 9.' },
    { name: 'Right side too small for one middle', raw: { nums: '4, 10, 6, 2, 7' }, why: 'Nothing after 10 beats it, so 10 cannot be a middle. Middle 6 gives 4 - 6 + 7 = 5.' },
    { name: 'Repeated values', raw: { nums: '3, 3, 5, 5, 8' }, why: 'Equal values never count as increasing; the best is 3 - 5 + 8 = 6.' },
    { name: 'Exactly three', raw: { nums: '1, 2, 3' }, why: 'The smallest input: the only triplet scores 1 - 2 + 3 = 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, MAX_N);
    const hi = rand() < 0.5 ? 12 : 99;
    let a = Array.from({ length: n }, () => randInt(rand, 1, hi));
    while (!hasTriplet(a)) a = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: a.join(', ') };
  },
});
