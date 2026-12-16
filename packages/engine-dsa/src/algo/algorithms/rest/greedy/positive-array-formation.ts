import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest entries to overwrite so that every stretch of three or more neighbours has a positive sum',
  'nums',
  'A plain function returning one number; the array is only read, never changed.',
  'Repairing a signal or a ledger with as few edits as possible so no long window goes non-positive.',
);

function fewestFixes(nums: number[]): number {
  const n = nums.length;
  let best = n;
  for (let mask = 0; mask < 1 << n; mask++) {
    let size = 0;
    for (let k = 0; k < n; k++) if ((mask >> k) & 1) size++;
    if (size >= best) continue;
    let fine = true;
    for (let l = 0; l < n && fine; l++) {
      let total = 0;
      let hit = false;
      for (let r = l; r < n; r++) {
        total += nums[r] ?? 0;
        if ((mask >> r) & 1) hit = true;
        if (r - l >= 2 && !hit && total <= 0) {
          fine = false;
          break;
        }
      }
    }
    if (fine) best = size;
  }
  return best;
}

export const positiveArrayFormation = problem<In, number>({
  id: 'positive-array-formation',
  title: 'Positive Array Formation',
  source: restCredit(835, 'Positive Array Formation', [tufPage('positive-array-formation', 'Positive Array Formation')]),
  family: 'greedy',
  catalogueIds: ['t0835'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 3 to 10 of them.' }],
  limits: '3–10 numbers, each from -20 to 20. (The original allows 100,000 numbers from -10^9 to 10^9, and a new value may be anything from -10^18 to 10^18.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: 10, lo: -20, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return fewestFixes(nums);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const n = input.nums.length;
    const i = v['i'];
    const j = v['j'];
    const start = v['start'];
    if (typeof i === 'number' && i < n) marks['i'] = i;
    if (typeof j === 'number' && j >= 0 && j < n) marks['j'] = j;
    if (typeof start === 'number' && start < n) marks['start'] = start;
    const range: [number, number] | null = typeof i === 'number' && i < n && typeof start === 'number' && start <= i ? [start, i] : null;
    const span: [number, number] | null = typeof j === 'number' && typeof i === 'number' && j >= 0 && j <= i && i < n ? [j, i] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range, best: span });
  },
  brute: {
    name: 'Fix at the right end, checking every new stretch directly',
    idea: 'Scan left to right. At each i, add up every stretch that ends at i, starts at or after the last fix and is at least three long. If one is not positive, overwrite nums[i] with a huge value: it fixes every bad stretch through i, and the right end reaches furthest into the future. Each check walks back, so the scan is quadratic.',
    watch: ['ops', 'start', 'i', 'sum', 'j'],
    listing: `function solve({ nums }) {
  let ops = 0;
  let start = 0;
  let sum = 0;
  let j = 0;
  for (let i = 2; i < nums.length; i++) {
    sum = nums[i] + nums[i - 1];
    for (j = i - 2; j >= start; j--) {
      sum += nums[j];
      if (sum <= 0) break;
    }
    if (j >= start) {
      ops++;
      start = i + 1;
    }
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Starts the count of overwritten entries at 0.', 'The answer is how many entries had to be replaced.', 'A plain counter.', 'Storing the fixed positions would also give the count.', 'Counting greedy decisions.'),
      N(3, 'Marks where the current unfixed stretch begins, start.', 'A replaced entry gets a huge value, so no stretch through it can be bad; only stretches after it still matter.', 'start is the first index after the last fix.', 'Rechecking stretches through a fix would be wasted work.', 'Restarting a scan after a cut.'),
      N(4, 'Declares sum, the total of the stretch being checked.', 'Declared before the loops so the trace can show it on every pass.', 'Starts at 0; each pass resets it.', 'A fresh const per pass would hide it at the loop heads.', 'Hoisting a loop variable.'),
      N(5, 'Declares j, the left end of the stretch being checked.', 'Its value after the inner loop tells whether a bad stretch was found.', 'Declared outside the inner loop so it survives the loop.', 'A separate boolean flag would say the same thing.', 'Reading a loop index after the loop.'),
      N(6, 'Moves the right end i along, from index 2.', 'A stretch needs at least three entries, so the first possible right end is 2.', 'i runs to the last index.', 'Scanning left ends instead loses the "fix the right end" rule.', 'Greedy by earliest right end.'),
      N(7, 'Starts the sum with the two entries ending at i.', 'Every stretch checked below contains nums[i] and nums[i - 1].', 'The inner loop adds one more entry per step to the left.', 'Starting at nums[i] alone would also test stretches shorter than three.', 'Growing a window leftwards.'),
      N(8, 'Extends the stretch one entry to the left, to j.', 'Each j gives a stretch [j, i] of length at least three.', 'j runs from i - 2 down to start; stretches through an earlier fix are skipped.', 'Prefix sums answer all these at once: that is the optimal version.', 'Checking every stretch that ends at i.'),
      N(9, 'Adds nums[j] to the stretch sum.', 'The sum now covers nums[j..i].', 'One addition per step.', 'Recomputing the sum from scratch would cost another loop.', 'A running window sum.'),
      N(10, 'Stops if this stretch is not positive.', 'One bad stretch ending at i is enough to force a fix.', 'break leaves j pointing at the bad stretch\'s left end.', 'Finishing the loop would waste steps.', 'Early exit on the first violation.'),
      N(12, 'Checks whether the inner loop found a bad stretch.', 'If it ran to the end, j fell below start; if it broke early, j is still ≥ start.', 'A single comparison reads the loop\'s outcome.', 'A boolean set inside the loop is the other way.', 'Reading the result of a search loop.'),
      N(13, 'Counts one overwrite, at index i.', 'Replacing nums[i] with a huge positive value makes every stretch through i positive.', 'The value itself never needs to be written; only the count matters.', 'Fixing an earlier index might miss a bad stretch further right; i reaches furthest.', 'Interval stabbing at the right end.'),
      N(14, 'Moves start past the fixed index.', 'Stretches that contain index i are now safe and need no more checks.', 'start becomes i + 1.', 'Leaving start would recheck stretches the fix already covers.', 'Cutting the problem after a greedy choice.'),
      N(17, 'Returns the number of overwrites.', 'Every bad stretch has been stabbed, using the fewest fixes possible.', 'ops holds the count.', 'Returning the positions would describe one optimal set of fixes.', 'The end of a greedy scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each right end i the inner loop may walk back to start, up to n steps; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Same greedy, prefix sums and a running maximum',
    idea: 'A stretch [j, i] has sum pre[i + 1] - pre[j], which is not positive exactly when pre[j] ≥ pre[i + 1]. So keep the largest prefix pre[j] over the allowed left ends (start ≤ j ≤ i - 2); one comparison per i replaces the whole inner loop.',
    watch: ['pre', 'k', 'ops', 'start', 'maxPre', 'i'],
    listing: `function solve({ nums }) {
  const pre = [0];
  for (let k = 0; k < nums.length; k++) {
    pre.push(pre[k] + nums[k]);
  }
  let ops = 0;
  let start = 0;
  let maxPre = -Infinity;
  for (let i = 2; i < nums.length; i++) {
    if (i - 2 >= start) maxPre = Math.max(maxPre, pre[i - 2]);
    if (maxPre >= pre[i + 1]) {
      ops++;
      start = i + 1;
      maxPre = -Infinity;
    }
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Starts the prefix sums with pre[0] = 0.', 'pre[k] will be the sum of the first k entries, so any stretch sum is a difference of two prefixes.', 'An array holding the empty prefix.', 'Keeping only a running sum works too, with the maximum tracked alongside.', 'Setting up prefix sums.'),
      N(3, 'Walks the entries to build the prefixes, k.', 'Each entry extends the previous prefix.', 'k runs over every index of nums.', 'A reduce would hide the steps.', 'One pass to build prefix sums.'),
      N(4, 'Appends pre[k + 1] = pre[k] + nums[k].', 'Now sum(nums[j..i]) = pre[i + 1] - pre[j] for any j ≤ i.', 'push adds the new prefix at the end.', 'Writing into a preallocated array is the same.', 'Building prefix sums.'),
      N(6, 'Starts the count of overwritten entries at 0.', 'The answer is how many entries had to be replaced.', 'A plain counter.', 'Storing the fixed positions would also give the count.', 'Counting greedy decisions.'),
      N(7, 'Marks where the current unfixed stretch begins, start.', 'Stretches through a fixed entry are safe, so only left ends ≥ start count.', 'start is the first index after the last fix.', 'Rechecking older stretches would be wasted work.', 'Restarting a scan after a cut.'),
      N(8, 'Starts the largest allowed prefix at -Infinity.', 'No left end is allowed yet, so nothing can make a stretch bad.', '-Infinity loses every comparison.', 'A null check would need extra branches.', 'A running maximum with a sentinel.'),
      N(9, 'Moves the right end i along, from index 2.', 'A stretch needs at least three entries, so i - 2 is its furthest-right left end.', 'i runs to the last index.', 'Scanning left ends instead loses the "fix the right end" rule.', 'Greedy by earliest right end.'),
      N(10, 'Adds left end i - 2 to the running maximum, if it is allowed.', 'Left end j = i - 2 is the newest one making a stretch of length three or more.', 'Only when i - 2 ≥ start, i.e. it lies after the last fix.', 'Recomputing the maximum each time would bring back the quadratic loop.', 'A sliding running maximum that only grows until reset.'),
      N(11, 'Checks for a bad stretch ending at i.', 'Some stretch [j, i] has sum ≤ 0 exactly when the largest allowed pre[j] is at least pre[i + 1].', 'One comparison against the running maximum.', 'Using > would accept sums of exactly 0, which are not positive.', 'Turning "some window is bad" into one comparison.'),
      N(12, 'Counts one overwrite, at index i.', 'A huge value at i makes every stretch through i positive, and i reaches furthest right.', 'The value itself never needs to be written; only the count matters.', 'Fixing an earlier index might leave a later bad stretch unfixed.', 'Interval stabbing at the right end.'),
      N(13, 'Moves start past the fixed index.', 'Only stretches entirely after i can still be bad.', 'start becomes i + 1.', 'Leaving start would let old left ends trigger false alarms.', 'Cutting the problem after a greedy choice.'),
      N(14, 'Forgets every left end before the fix.', 'They all lead to stretches through index i, which are now safe.', 'maxPre goes back to -Infinity.', 'Keeping it would count stretches the fix already covers.', 'Resetting state after a cut.'),
      N(17, 'Returns the number of overwrites.', 'Every bad stretch has been stabbed with the fewest possible fixes.', 'ops holds the count.', 'Returning the positions would describe one optimal set of fixes.', 'The end of a greedy scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass builds the prefixes and one pass does a constant amount of work per index; the prefix array holds n + 1 numbers (a running sum would make it O(1)).' },
  },
  teaching: {
    statement: 'Call an array good when every stretch of three or more neighbouring entries has a sum greater than 0 (stretches of one or two entries do not matter). In one move you may overwrite any single entry with any whole number you like, as large or as small as you want (up to 10^18 in size). Return the fewest moves that make the given array good.',
    inputFormat: 'nums: a list of whole numbers, at least three of them.',
    outputFormat: 'One number: the smallest count of entries that must be overwritten.',
    intuition: 'A move can make an entry enormous, and then every stretch through it is positive. So the question is: pick the fewest positions such that every bad stretch contains one. Walk left to right; when a bad stretch first ends at i, fixing i is best, because it also covers every later bad stretch that reaches back past i.',
    bruteForce: 'Run the greedy, but for each right end add up every stretch back to the last fix directly: O(n²).',
    optimal: 'Same greedy with prefix sums: a stretch [j, i] is bad when pre[j] ≥ pre[i + 1], so keep the largest allowed pre[j]: O(n).',
    edgeCases: ['Every stretch already positive (for example all entries positive) → 0 moves.', 'A stretch whose sum is exactly 0 is not positive and must be fixed.', 'Short stretches can all be positive while a longer one is not; checking only length three is wrong.', 'Long runs of negatives need one fix every three positions.'],
    mistakes: ['Checking only stretches of exactly three entries.', 'Fixing the left end of a bad stretch instead of the right end, which wastes moves.', 'Forgetting to reset after a fix, so stretches through the fixed entry raise false alarms.'],
    hints: ['If you overwrite an entry with a huge number, which stretches become safe?', 'When the first bad stretch ends at i, which position inside it helps the most with stretches that come later?'],
    interview: 'Reduce it to stabbing intervals: every bad stretch must contain a fixed position, and a huge value fixes all stretches through it at once. Greedy at the earliest right end is optimal; prefix sums plus a running maximum make the check O(1).',
  },
  examples: [
    { name: 'Already good', raw: { nums: '4, 1, 7, 2' }, why: 'All entries are positive, so every stretch is positive: 0 moves.' },
    { name: 'A zero-sum stretch', raw: { nums: '5, -6, 1, 3' }, why: '5 - 6 + 1 = 0 is not positive and -6 + 1 + 3 is negative; one fix at index 2 covers both.' },
    { name: 'Only a long stretch is bad', raw: { nums: '-4, 3, 3, -4, 3, 3, -4' }, why: 'Every stretch of three sums to 2, but four entries can sum to -2; the greedy finds it by walking further left.' },
    { name: 'All negative', raw: { nums: '-3, -3, -3, -3, -3, -3, -3' }, why: 'Every stretch of three is bad, so one fix is needed every three positions: 2 moves.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 10);
    const spread = rand() < 0.5 ? 5 : 20;
    const bias = randInt(rand, 0, 3);
    const nums = Array.from({ length: n }, () => Math.max(-20, Math.min(20, randInt(rand, -spread, spread) + bias)));
    return { nums: nums.join(', ') };
  },
});
