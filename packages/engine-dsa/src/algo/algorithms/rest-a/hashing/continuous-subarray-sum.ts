import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'reports whether some stretch of at least two neighbouring entries adds up to a multiple of k',
  'nums and k',
  'A plain function is enough; the whole job is one scan or one pair of loops.',
  'Checking whether a run of consecutive readings can be split evenly into groups of k.',
);

export const continuousSubarraySum = problem<In, boolean>({
  id: 'continuous-subarray-sum',
  title: 'Continuous Subarray Sum',
  source: xCredit('x006', 'Continuous Subarray Sum', [
    page('TakeUForward article: "Continuous Subarray Sum"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/continuous-subarray-sum'),
    doocs(523, 'Continuous Subarray Sum'),
    leetcode('continuous-subarray-sum', 523, 'Continuous Subarray Sum'),
  ]),
  family: 'hashing',
  catalogueIds: ['x006'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 50, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Divisor k', hint: 'A whole number from 1 to 40.' },
  ],
  limits: '1–10 numbers, each 0–50; k from 1 to 40. (The original allows up to 100,000 numbers up to 10^9 and k up to 2^31 - 1; ten small numbers keep every stretch visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 40);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const pre: number[] = [0];
    nums.forEach((x) => pre.push((pre[pre.length - 1] ?? 0) + x));
    for (let a = 0; a < pre.length; a++) {
      for (let b = a + 2; b < pre.length; b++) {
        if (((pre[b] ?? 0) - (pre[a] ?? 0)) % k === 0) return true;
      }
    }
    return false;
  },
  format: (o) => S(o),
  pic(v, input) {
    const first = v['first'];
    if (first instanceof Map) {
      const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      const hot = typeof v['rem'] === 'number' ? S(v['rem']) : null;
      return hashViz(input.nums, first as Map<number, number>, i, hot, hot === null ? null : first.has(v['rem']));
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    if (typeof v['t'] === 'number' && v['t'] < input.nums.length) marks['t'] = v['t'];
    const range: [number, number] | null = typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < input.nums.length ? [v['i'], v['j']] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Add up every stretch from scratch',
    idea: 'Choose a start i and an end j at least one place later, add the entries between them one by one, and test the total against k. Three nested loops make this about n³ additions.',
    watch: ['n', 'i', 'j', 't', 'sum'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      sum = 0;
      for (let t = i; t <= j; t++) {
        sum += nums[t];
      }
      if (sum % k === 0) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the number of entries as n.', 'Every loop bound below is written in terms of the length.', 'Reads nums.length once into a constant.', 'Writing nums.length in each loop works the same; n is shorter to read.', 'Naming a size that several loops share.'),
      N(3, 'Declares the running total sum once, outside the loops.', 'Each stretch resets and refills it, so one variable serves them all.', 'Starts at 0; every stretch sets it back to 0 before adding.', 'Declaring it inside the loop also works but hides it between stretches.', 'Reusing one accumulator across many candidates.'),
      N(4, 'Picks the first index i of the stretch.', 'Any entry may begin the stretch that works.', 'i runs from 0 to the last index.', 'Starting from the end gives the same answers in another order.', 'The outer loop of an all-stretches search.'),
      N(5, 'Picks the last index j, at least one place after i.', 'A stretch must hold two or more entries, so j starts at i + 1.', 'j runs from i + 1 to the last index.', 'Starting j at i would wrongly allow single entries.', 'Enumerating every stretch with a minimum length.'),
      N(6, 'Resets the total for this new stretch.', 'The previous stretch total must not leak into this one.', 'A plain assignment back to zero.', 'Carrying the total forward is the better approach; here it restarts on purpose.', 'Starting a fresh sum for each candidate.'),
      N(7, 'Walks t over every index from i to j.', 'Each entry of the stretch has to be added in.', 't starts at i and stops after j (t <= j includes j).', 'Using slice and reduce makes a copy each time.', 'Summing a range by brute force.'),
      N(8, 'Adds the entry at t to the total.', 'The total grows by one entry per pass of the inner loop.', 'sum += nums[t] reads one entry and adds it.', 'A prefix-sum table would give the total in one step.', 'Accumulating a running sum.'),
      N(10, 'Tests whether the stretch total is a multiple of k.', 'That is exactly what the question asks about each stretch.', 'sum % k is the remainder; 0 means k divides the total (0 itself counts).', 'Comparing Math.floor(sum / k) * k with sum is the same test written longer.', 'Divisibility checks in any language.'),
      N(11, 'Reports success as soon as one stretch works.', 'One good stretch is enough to answer yes, so the search can stop.', 'Returns true straight out of all three loops.', 'Counting all stretches would answer a different question.', 'Early exit in an existence search.'),
      N(15, 'Reports that no stretch worked.', 'Every stretch of length two or more has been tried.', 'Returns false only after all loops finish.', 'Throwing or returning -1 would not fit a yes/no answer.', 'The fall-through of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(1)', reason: 'About n²/2 stretches, each summed entry by entry in up to n steps; only a few numbers are stored.' },
  },
  better: {
    name: 'Grow each stretch, keeping its total',
    idea: 'Fix the start i, then extend the end j one step at a time, adding just the new entry to the total. Each stretch costs one addition, so the work drops to about n² steps.',
    watch: ['n', 'i', 'j', 'sum'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum = nums[i];
    for (let j = i + 1; j < n; j++) {
      sum += nums[j];
      if (sum % k === 0) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the number of entries as n.', 'Both loops below stop at the length.', 'Reads nums.length once into a constant.', 'nums.length in each loop works the same.', 'Naming a size several loops share.'),
      N(3, 'Declares the running total sum once.', 'Each start index refills it as the stretch grows.', 'Starts at 0 and is overwritten at each new start.', 'Declaring it inside the loop also works.', 'One accumulator reused across starts.'),
      N(4, 'Picks the start index i of the stretch.', 'Every entry may begin the stretch that works.', 'i runs from 0 to the last index.', 'Fixing the end and moving the start left is the mirror image.', 'The outer loop of an extend-the-window search.'),
      N(5, 'Starts the total with the first entry of the stretch.', 'The stretch begins at i, so its total so far is just nums[i].', 'A plain assignment from the array.', 'Starting at 0 and letting j begin at i would also test one-entry stretches, which do not count.', 'Seeding a running sum.'),
      N(6, 'Extends the end j one place at a time.', 'Each extension makes a new stretch of length two or more.', 'j runs from i + 1 to the last index.', 'Recomputing the stretch from i each time is the brute force.', 'Growing a window from a fixed start.'),
      N(7, 'Adds only the newly included entry.', 'The previous total already covers i to j - 1, so one addition gives i to j.', 'sum += nums[j] reads one new entry.','Summing i..j again would cost j - i additions.', 'Incremental sums over a growing window.'),
      N(8, 'Tests the stretch total against k.', 'A remainder of 0 means the stretch is a multiple of k.', 'sum % k === 0; a total of 0 also passes.', 'Checking the remainder rather than the sum keeps the numbers small, but is not needed here.', 'Divisibility checks.'),
      N(9, 'Reports success at the first good stretch.', 'One good stretch settles the yes/no question.', 'Returns true out of both loops.', 'Continuing would only find more of the same.', 'Early exit in an existence search.'),
      N(13, 'Reports that no stretch worked.', 'Every start and every end were tried.', 'Returns false after both loops.', 'There is no other value a yes/no question needs.', 'The fall-through of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Each of the about n²/2 stretches costs one addition and one test; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Remember where each prefix remainder first appeared',
    idea: 'The stretch after index a up to index b is a multiple of k exactly when the running totals at a and b leave the same remainder mod k. Store the first index of each remainder; if it comes back at least two places later, the stretch between is long enough.',
    watch: ['first', 'rem', 'i'],
    listing: `function solve({ nums, k }) {
  const first = new Map();
  first.set(0, -1);
  let rem = 0;
  for (let i = 0; i < nums.length; i++) {
    rem = (rem + nums[i]) % k;
    if (!first.has(rem)) {
      first.set(rem, i);
    } else if (i - first.get(rem) >= 2) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates first, a map from remainder to the earliest index that gave it.', 'Two equal remainders mark a stretch whose total is a multiple of k.', 'A Map with remainders as keys and indices as values.', 'An array of length k also works but k can be huge in the original.', 'Prefix-sum plus hash map problems.'),
      N(3, 'Records remainder 0 at index -1, before the array starts.', 'A stretch that begins at index 0 is compared with this empty prefix.', 'set(0, -1) pretends an empty prefix ends just before index 0.', 'Without it, a whole-prefix answer like [0, 0] at the start would be missed.', 'Seeding any prefix-sum map.'),
      N(4, 'Starts the running remainder rem at 0.', 'The empty prefix has total 0, so remainder 0.', 'Only the remainder is kept, not the full total.', 'Keeping the full sum and taking % each time also works but the sum may overflow in other languages.', 'Running sums kept modulo k.'),
      N(5, 'Visits each index i in order.', 'Each index ends one prefix whose remainder is checked.', 'i goes from 0 to the last index.', 'A for...of loop would hide the index the length rule needs.', 'A single left-to-right scan.'),
      N(6, 'Updates the remainder of the prefix ending at i.', 'Adding nums[i] to the prefix total changes its remainder like this.', '(rem + nums[i]) % k keeps the value between 0 and k - 1.', 'Values here are never negative, so no extra fix for negative remainders is needed.', 'Modular running sums.'),
      N(7, 'Checks whether this remainder has been seen before.', 'A new remainder cannot close a stretch yet, so its index is saved.', 'first.has(rem) looks the key up in the map.', 'Looking up first.get(rem) and comparing with undefined does the same.', 'Hash lookups for an earlier match.'),
      N(8, 'Saves i as the first index with this remainder.', 'Keeping the earliest index gives the longest possible stretch later.', 'Only set when the key is new, so the earliest index is never overwritten.', 'Overwriting with the latest index would miss stretches of length two or more.', 'Keeping earliest positions in a map.'),
      N(9, 'Checks that the repeated remainder is at least two places back.', 'The stretch runs from first.get(rem) + 1 to i, so its length is i - first.get(rem), and it must be 2 or more.', 'A subtraction and a comparison.', 'Testing >= 1 would wrongly accept one-entry stretches that are multiples of k.', 'Length rules on prefix-sum matches.'),
      N(10, 'Reports success.', 'A long-enough stretch with total a multiple of k exists.', 'Returns true straight away.', 'Collecting the stretch itself would need the two indices returned too.', 'Early exit in an existence search.'),
      N(13, 'Reports that no stretch worked.', 'No remainder ever repeated far enough apart.', 'Returns false after the scan.', 'No other answer is possible after a full scan.', 'The fall-through of a scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(min(n, k))', reason: 'One pass with a constant-time map lookup per entry; the map holds at most one index per distinct remainder.' },
  },
  teaching: {
    statement: 'You get a list of non-negative whole numbers and a positive whole number k. Decide whether some stretch of two or more neighbouring entries has a total that is a multiple of k. A total of 0 counts as a multiple of k.',
    inputFormat: 'nums: a list of whole numbers, each 0 or more. k: a whole number, 1 or more.',
    outputFormat: 'true if such a stretch exists, otherwise false.',
    intuition: 'The total of a stretch is the difference of two running totals. A difference is a multiple of k exactly when the two running totals leave the same remainder when divided by k. So look for a remainder that repeats, with the two positions at least two apart.',
    bruteForce: 'Try every start and end at least one apart and add up the entries between them: O(n³) time. Growing the stretch from each start and adding one entry at a time brings it to O(n²).',
    optimal: 'Scan once, keeping the running total modulo k and a map from each remainder to the first index where it appeared (remainder 0 at index -1). When a remainder repeats at least two indices later, answer true: O(n) time, O(min(n, k)) memory.',
    edgeCases: ['A single number can never count, even if it is a multiple of k: the stretch needs two entries.', 'Two zeros side by side always work, because 0 is a multiple of every k.', 'k = 1 divides everything, so any list with two or more entries gives true.', 'A long list of large numbers: the running total can overflow a 32-bit integer in other languages, which is why only the remainder is kept.'],
    mistakes: ['Storing the latest index of a remainder instead of the first, which shortens stretches and misses answers.', 'Forgetting the starting entry (remainder 0 at index -1), so a stretch beginning at index 0 is never found.', 'Accepting a single entry that is a multiple of k.'],
    hints: ['How can the total of entries a+1..b be written using two running totals?', 'When is the difference of two numbers a multiple of k, in terms of their remainders?', 'Which index of a remainder should you keep to make stretches as long as possible?'],
    interview: 'Say out loud that 0 counts as a multiple and that the stretch needs at least two entries; both change the answer. Then move from the O(n²) growing-window scan to the remainder map. If negatives were allowed, mention normalising the remainder with ((x % k) + k) % k.',
  },
  examples: [
    { name: 'A stretch in the middle', raw: { nums: '4, 7, 1, 6', k: '7' }, why: '1 + 6 = 7 is a multiple of 7; the running remainders 4, 4, 5, 4 show a repeat three places apart.' },
    { name: 'Repeat too close', raw: { nums: '3, 5', k: '5' }, why: 'The only stretch adds to 8, not a multiple of 5. The remainder repeats, but only one place apart, which is a single entry (5).' },
    { name: 'One number only', raw: { nums: '6', k: '3' }, why: 'The smallest input: 6 is a multiple of 3, but a single entry is not a stretch of two.' },
    { name: 'Two zeros', raw: { nums: '0, 0', k: '9' }, why: 'The total 0 counts as a multiple of any k; it is found through the starting remainder 0 at index -1.' },
    { name: 'k = 1', raw: { nums: '2, 4, 3', k: '1' }, why: 'Every total is a multiple of 1, so the first stretch of two already works.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.3 ? 3 : 50;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    const k = rand() < 0.15 ? 1 : randInt(rand, 2, 40);
    return { nums: nums.join(', '), k: S(k) };
  },
});
