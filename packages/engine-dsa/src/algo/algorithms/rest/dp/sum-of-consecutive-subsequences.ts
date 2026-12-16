import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX = 8;
const MOD = 1_000_000_007;

const header = solveNote(
  'adds up the values of every consecutive subsequence (picked elements step by +1 every time, or by -1 every time) and returns the total modulo 1,000,000,007',
  'nums',
  'A plain function; the brute force adds one nested helper for the recursion.',
  'Scoring runs hidden in a sequence that need not be adjacent: rising or falling streaks of readings, levels or ranks.',
);

export const sumOfConsecutiveSubsequences = problem<In, number>({
  id: 'sum-of-consecutive-subsequences',
  title: 'Sum of Consecutive Subsequences',
  source: restCredit(913, 'Sum of Consecutive Subsequences', [
    page('TakeUForward practice page: "Sum of Consecutive Subsequences"', 'https://takeuforward.org/practice/dsa/sum-of-consecutive-subsequences'),
    doocs(3299, 'Sum of Consecutive Subsequences'),
    leetcode('sum-of-consecutive-subsequences', 3299, 'Sum of Consecutive Subsequences'),
  ]),
  family: 'dp',
  catalogueIds: ['t0913'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 100000, separated by commas.` }],
  limits: `1–${String(MAX)} numbers, each 1–100000. (The original allows 100,000 numbers; eight keeps every subsequence the brute force builds on screen.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let total = 0;
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const picked = nums.filter((_, i) => (mask >> i) & 1);
      const gaps = picked.slice(1).map((x, k) => x - (picked[k] ?? 0));
      if (gaps.every((g) => g === 1) || gaps.every((g) => g === -1)) total += picked.reduce((s, x) => s + x, 0);
    }
    return total % MOD;
  },
  format: (o) => S(o),
  pic(v, input) {
    const up = v['upCount'];
    if (up instanceof Map) {
      const rows: [string, string][] = [];
      const upSum = v['upSum'] instanceof Map ? (v['upSum'] as Map<number, number>) : new Map<number, number>();
      const downCount = v['downCount'] instanceof Map ? (v['downCount'] as Map<number, number>) : new Map<number, number>();
      const downSum = v['downSum'] instanceof Map ? (v['downSum'] as Map<number, number>) : new Map<number, number>();
      for (const [key, c] of up as Map<number, number>) rows.push([`rising, ends at ${S(key)}`, `${S(c)} found, sum ${S(upSum.get(key) ?? 0)}`]);
      for (const [key, c] of downCount) rows.push([`falling, ends at ${S(key)}`, `${S(c)} found, sum ${S(downSum.get(key) ?? 0)}`]);
      const x = v['x'];
      return hashViz(input.nums, rows, null, typeof x === 'number' && v['c'] !== undefined ? S(x) : null);
    }
    const marks: Record<string, number> = {};
    for (const name of ['s', 'j', 't', 'i']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Build every consecutive subsequence by recursion',
    idea: 'Start a subsequence at each index. From its last picked element, try every later element that keeps the pattern: the first step may be +1 or -1, and every later step must repeat it. Each subsequence built this way is consecutive, so add its sum to the total as soon as it exists.',
    watch: ['s', 'j', 't', 'dir', 'step', 'sum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let total = 0;
  let s = 0;
  function extend(j, dir, sum) {
    total = (total + sum) % MOD;
    let t = 0;
    let step = 0;
    for (t = j + 1; t < nums.length; t++) {
      step = nums[t] - nums[j];
      if ((dir !== 0 && step === dir) || (dir === 0 && (step === 1 || step === -1))) {
        extend(t, step, sum + nums[t]);
      }
    }
  }
  for (s = 0; s < nums.length; s++) {
    extend(s, 0, nums[s]);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The total is reported modulo this prime because the real sum can be huge.', 'A constant holding 10^9 + 7.', 'Writing the number at every use invites typos.', 'Counting problems answered modulo a prime.'),
      N(3, 'Starts the grand total at 0.', 'Every consecutive subsequence adds its sum here.', 'Reduced by the modulus after each addition.', 'Collecting the subsequences in a list first would use far more memory.', 'Accumulating an answer during a search.'),
      N(4, 'Declares s, the index where a subsequence starts.', 'Declaring it before the loop keeps it visible in every step.', 'Reused by the loop at the bottom.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(5, 'Enters extend: the subsequence ends at index j, moves by dir, and adds up to sum.', 'These three values are all the next choice depends on.', 'dir is 0 while only one element is picked, then +1 or -1.', 'Passing the whole picked list would work but carries more.', 'Backtracking that grows a sequence.'),
      N(6, 'Adds this subsequence\'s sum to the total.', 'Every call stands for one consecutive subsequence, counted exactly once.', 'Adds and reduces modulo 1,000,000,007.', 'Adding only at leaves would miss subsequences that can still grow.', 'Counting every node of a search tree.'),
      N(7, 'Declares t, the index of the next element to try.', 'Each call keeps its own t while deeper calls run.', 'A local let, reused by the loop.', 'A let in the loop header behaves the same but hides it.', 'Local loop counters in recursion.'),
      N(8, 'Declares step, the difference to the candidate element.', 'The step decides whether the candidate keeps the pattern.', 'Set inside the loop for each t.', 'Computing it inside the condition would hide it from the trace.', 'Naming the value a condition tests.'),
      N(9, 'Tries every later index t as the next pick.', 'A subsequence may skip any elements in between.', 't runs from j + 1 to the end.', 'Only looking at t = j + 1 would count subarrays, not subsequences.', 'Choosing the next element of a subsequence.'),
      N(10, 'Measures the step from nums[j] to nums[t].', 'A consecutive subsequence steps by exactly +1 or exactly -1 throughout.', 'A plain subtraction.', 'Comparing values directly with nums[j] + dir is the same test.', 'Checking a pattern one step at a time.'),
      N(11, 'Checks whether this step keeps the pattern.', 'With one element picked any +1 or -1 step is fine; after that it must equal dir.', 'dir === 0 marks a single-element subsequence; a step of 0 never passes.', 'Keeping two separate recursions for rising and falling also works.', 'Pruning a search to valid extensions only.'),
      N(12, 'Extends the subsequence with nums[t].', 'The longer subsequence is consecutive too and is counted in its own call.', 'Recurses with the new end, the fixed step and the bigger sum.', 'Building the list and checking it at the end is the slower plain enumeration.', 'Backtracking into a valid extension.'),
      N(16, 'Starts a subsequence at every index s.', 'Every element can be the first one picked.', 's runs from 0 to the end.', 'Starting from the right gives the same total.', 'Roots of a search forest.'),
      N(17, 'Builds all consecutive subsequences that start at s.', 'The single element nums[s] counts, and extend grows it further.', 'Calls extend with no direction yet.', 'Counting singles separately would also work.', 'Launching a search from one root.'),
      N(19, 'Returns the total.', 'Every consecutive subsequence has been counted once.', 'total is already reduced by the modulus.', 'Returning without the modulus would differ on large inputs.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · C)', space: 'O(n)', reason: 'Each of the C consecutive subsequences is one call that scans up to n later indices; C can grow exponentially in n (many equal values), and the recursion is at most n deep.' },
  },
  better: {
    name: 'Count chains ending at each index (scan all earlier indices)',
    idea: 'For each index i, count the rising subsequences that end at i and add up their values: each one is either nums[i] alone or a rising one ending at an earlier element equal to nums[i] - 1, extended by nums[i]. Do the same for falling ones with nums[i] + 1. A single element is both rising and falling, so subtract it once.',
    watch: ['i', 'j', 'upCount', 'upSum', 'downCount', 'downSum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  const n = nums.length;
  const upCount = new Array(n).fill(0);
  const upSum = new Array(n).fill(0);
  const downCount = new Array(n).fill(0);
  const downSum = new Array(n).fill(0);
  let total = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < n; i++) {
    upCount[i] = 1;
    downCount[i] = 1;
    for (j = 0; j < i; j++) {
      if (nums[j] === nums[i] - 1) {
        upCount[i] = (upCount[i] + upCount[j]) % MOD;
        upSum[i] = (upSum[i] + upSum[j]) % MOD;
      }
      if (nums[j] === nums[i] + 1) {
        downCount[i] = (downCount[i] + downCount[j]) % MOD;
        downSum[i] = (downSum[i] + downSum[j]) % MOD;
      }
    }
    upSum[i] = (upSum[i] + nums[i] * upCount[i]) % MOD;
    downSum[i] = (downSum[i] + nums[i] * downCount[i]) % MOD;
    total = (total + upSum[i] + downSum[i] - nums[i] + MOD) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts and sums are kept modulo this prime so they stay exact.', 'A constant holding 10^9 + 7.', 'Writing the number inline at every use invites typos.', 'Counting problems answered modulo a prime.'),
      N(3, 'Stores n, the number of elements.', 'Four tables of length n are needed.', 'Reads nums.length once.', 'Reading the length inline each time is the same.', 'Sizing DP tables.'),
      N(4, 'Builds upCount: how many rising subsequences end at each index.', 'A rising one ending at i extends rising ones ending at earlier copies of nums[i] - 1.', 'Filled left to right.', 'Storing per value instead of per index is the optimal version.', 'A DP over "ends here" states.'),
      N(5, 'Builds upSum: the total value of those rising subsequences.', 'The answer needs sums, not just counts.', 'Each extension adds nums[i] once per subsequence extended.', 'Recomputing sums from the subsequences themselves is the brute force.', 'Carrying a weighted count alongside a count.'),
      N(6, 'Builds downCount: how many falling subsequences end at each index.', 'Falling ones extend earlier copies of nums[i] + 1.', 'Filled in the same pass as upCount.', 'Reversing the array and reusing the rising logic also works.', 'A second DP for the mirror pattern.'),
      N(7, 'Builds downSum: the total value of those falling subsequences.', 'Their values also belong in the answer.', 'Updated like upSum.', 'A combined table of pairs would be harder to read.', 'Carrying a weighted count alongside a count.'),
      N(8, 'Starts the grand total at 0.', 'Each index adds the subsequences that end there.', 'Reduced by the modulus after each addition.', 'Summing the tables at the end works the same.', 'Accumulating an answer.'),
      N(9, 'Declares i, the index being finished.', 'Declaring it before the loop keeps it visible in every step.', 'Reused by the outer loop.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(10, 'Declares j, an earlier index that might be extended.', 'Every earlier element is checked as a possible previous pick.', 'Reused by the inner loop.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(11, 'Finishes index i, left to right.', 'All subsequences ending earlier must be counted before extending them.', 'i runs over every index.', 'Right to left would count subsequences starting at i instead.', 'Filling a DP in order.'),
      N(12, 'Counts nums[i] alone as one rising subsequence.', 'A single element is consecutive by definition.', 'Its value is added later through nums[i] × upCount[i].', 'Adding singles separately at the end also works.', 'Seeding a count with the empty extension.'),
      N(13, 'Counts nums[i] alone as one falling subsequence too.', 'The mirror table needs the same start.', 'This counts the single twice overall, fixed when the total is updated.', 'Leaving it out of one table avoids the subtraction.', 'Seeding the mirror count.'),
      N(14, 'Looks at every earlier index j.', 'Any earlier element can be the one picked just before nums[i].', 'j runs from 0 to i - 1.', 'A map from value to totals avoids this scan: that is the optimal version.', 'The inner scan of an O(n²) DP.'),
      N(15, 'Checks whether nums[j] is exactly one less than nums[i].', 'Then every rising subsequence ending at j can be extended by nums[i].', 'An equality test on values.', 'Checking the difference equals 1 is the same.', 'Finding valid predecessors.'),
      N(16, 'Adds the rising subsequences ending at j to those ending at i.', 'Each one, extended by nums[i], is a new rising subsequence.', 'Count added modulo 1,000,000,007.', 'Recursing back through j would recount shared work.', 'Summing counts from predecessors.'),
      N(17, 'Adds their total value too (before nums[i] is added).', 'The extended ones keep their old values and gain nums[i] each, added below.', 'Sum added modulo 1,000,000,007.', 'Adding nums[i] here per predecessor would need the count anyway.', 'Summing weights from predecessors.'),
      N(19, 'Checks whether nums[j] is exactly one more than nums[i].', 'Then every falling subsequence ending at j can be extended by nums[i].', 'An equality test on values.', 'Checking the difference equals -1 is the same.', 'Finding valid predecessors for the mirror pattern.'),
      N(20, 'Adds the falling subsequences ending at j to those ending at i.', 'Each one extended by nums[i] is a new falling subsequence.', 'Count added modulo 1,000,000,007.', 'Recursing back through j would recount shared work.', 'Summing counts from predecessors.'),
      N(21, 'Adds their total value too.', 'The values of the extended subsequences are needed for the answer.', 'Sum added modulo 1,000,000,007.', 'Recomputing each sum separately is the brute force.', 'Summing weights from predecessors.'),
      N(24, 'Adds nums[i] once for every rising subsequence ending at i.', 'Each of them contains nums[i] as its last element.', 'nums[i] × upCount[i] stays exact: at most 10^5 × 10^9.', 'Adding nums[i] inside the inner loop would miss the single element.', 'Turning counts into sums.'),
      N(25, 'Does the same for the falling subsequences ending at i.', 'Each of them also ends with nums[i].', 'nums[i] × downCount[i] added modulo the prime.', 'Same reasoning as the rising table.', 'Turning counts into sums.'),
      N(26, 'Adds both sums to the total and removes nums[i] once.', 'The single element [nums[i]] was counted as rising and as falling.', 'Adding MOD before the final % keeps the result non-negative.', 'Seeding only one table with the single avoids the subtraction.', 'Correcting a double count.'),
      N(28, 'Returns the total.', 'Every consecutive subsequence ends at exactly one index and was counted there.', 'Already reduced modulo 1,000,000,007.', 'Summing the tables at the end would give the same.', 'Reading off an accumulated answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each index scans all earlier indices once for both patterns; four arrays of length n are kept.' },
  },
  optimal: {
    name: 'Totals per ending value in hash maps',
    idea: 'The scan over earlier indices only ever adds up the entries whose value is nums[i] - 1 (or + 1). Keep those totals in maps keyed by the ending value: how many rising subsequences end with value v so far, and their total value. Each element then reads one entry, builds its own, and adds it back, in O(1).',
    watch: ['x', 'c', 's', 'upCount', 'upSum', 'downCount', 'downSum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  const upCount = new Map();
  const upSum = new Map();
  const downCount = new Map();
  const downSum = new Map();
  let total = 0;
  let x = 0;
  let c = 0;
  let s = 0;
  for (x of nums) {
    c = ((upCount.get(x - 1) ?? 0) + 1) % MOD;
    s = ((upSum.get(x - 1) ?? 0) + x * c) % MOD;
    upCount.set(x, ((upCount.get(x) ?? 0) + c) % MOD);
    upSum.set(x, ((upSum.get(x) ?? 0) + s) % MOD);
    total = (total + s) % MOD;
    c = ((downCount.get(x + 1) ?? 0) + 1) % MOD;
    s = ((downSum.get(x + 1) ?? 0) + x * c) % MOD;
    downCount.set(x, ((downCount.get(x) ?? 0) + c) % MOD);
    downSum.set(x, ((downSum.get(x) ?? 0) + s) % MOD);
    total = (total + s - x + MOD) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts and sums are kept modulo this prime so every number stays exact.', 'A constant holding 10^9 + 7.', 'Writing the number inline at every use invites typos.', 'Counting problems answered modulo a prime.'),
      N(3, 'Creates upCount: ending value → number of rising subsequences seen so far.', 'A new element x extends exactly the rising ones that end with x - 1.', 'A Map, filled as the scan goes.', 'An array indexed by value works too but needs room for 100,000 values.', 'Hash-map DP keyed by value instead of index.'),
      N(4, 'Creates upSum: ending value → total value of those rising subsequences.', 'The answer adds values, so the sums must travel with the counts.', 'A Map updated together with upCount.', 'Storing pairs in one map is equivalent.', 'A weighted count next to a plain count.'),
      N(5, 'Creates downCount: ending value → number of falling subsequences.', 'A new element x extends the falling ones that end with x + 1.', 'A Map, filled as the scan goes.', 'Running the rising logic on the reversed array also works.', 'The mirror map for the falling pattern.'),
      N(6, 'Creates downSum: ending value → total value of those falling subsequences.', 'Their values belong in the answer too.', 'A Map updated together with downCount.', 'Storing pairs in one map is equivalent.', 'A weighted count next to a plain count.'),
      N(7, 'Starts the grand total at 0.', 'Each element adds the subsequences that end with it.', 'Reduced by the modulus after each addition.', 'Summing the maps at the end gives the same total.', 'Accumulating an answer.'),
      N(8, 'Declares x, the element being processed.', 'Declaring it before the loop keeps it visible in every step.', 'The for…of loop assigns into it.', 'A const in the loop header would hide it between passes.', 'Listings with watched loop variables.'),
      N(9, 'Declares c, the count of subsequences ending at this x.', 'It is computed once for rising and once for falling.', 'Reused for both patterns.', 'Two separate variables would also work.', 'Naming an intermediate value.'),
      N(10, 'Declares s, the total value of those subsequences.', 'It is what this element adds to the answer.', 'Reused for both patterns.', 'Two separate variables would also work.', 'Naming an intermediate value.'),
      N(11, 'Visits the elements from left to right.', 'A subsequence keeps the original order, so only earlier elements can come before x.', 'for…of hands each value to x in order.', 'An index loop works the same; the index is not needed here.', 'A single pass with a running state.'),
      N(12, 'Counts the rising subsequences that end at this x.', 'x alone (the + 1) plus every rising one ending with value x - 1, extended by x.', 'One map lookup; a missing value counts as 0.', 'Scanning earlier indices is the O(n²) version.', 'O(1) DP transition through a map.'),
      N(13, 'Adds up their values.', 'The extended ones keep their old sums and each gains x; there are c of them including x alone.', 'Old sum for x - 1 plus x × c, modulo the prime.', 'Tracking every subsequence\'s sum separately is the brute force.', 'Turning a count into a weighted sum.'),
      N(14, 'Adds these rising subsequences to the map entry for value x.', 'Later elements equal to x + 1 will extend them.', 'Adds c to whatever was already stored for x.', 'Overwriting instead of adding would lose earlier copies of x.', 'Updating a map-based DP state.'),
      N(15, 'Adds their total value to upSum for value x.', 'The sums must stay in step with the counts.', 'Adds s to the stored sum for x.', 'Overwriting would lose earlier copies of x.', 'Updating a map-based DP state.'),
      N(16, 'Adds the rising total to the answer.', 'Every rising subsequence ending at this element is new and counted here once.', 'Adds s modulo the prime.', 'Waiting to sum the maps at the end works too.', 'Accumulating the answer.'),
      N(17, 'Counts the falling subsequences that end at this x.', 'x alone plus every falling one ending with value x + 1, extended by x.', 'One map lookup; missing counts as 0.', 'Scanning earlier indices is the O(n²) version.', 'O(1) DP transition through a map.'),
      N(18, 'Adds up their values.', 'Each extended one gains x; c of them in all.', 'Old sum for x + 1 plus x × c, modulo the prime.', 'x × c stays exact: below 10^5 × 10^9.', 'Turning a count into a weighted sum.'),
      N(19, 'Adds these falling subsequences to the map entry for value x.', 'Later elements equal to x - 1 will extend them.', 'Adds c to the stored count for x.', 'Overwriting would lose earlier copies of x.', 'Updating a map-based DP state.'),
      N(20, 'Adds their total value to downSum for value x.', 'Keeps the sums in step with the counts.', 'Adds s to the stored sum for x.', 'Overwriting would lose earlier copies of x.', 'Updating a map-based DP state.'),
      N(21, 'Adds the falling total and removes x once.', 'The single element [x] was counted as rising and again as falling.', 'Adding MOD before the % keeps the value non-negative.', 'Leaving the + 1 out of the falling count avoids the subtraction.', 'Correcting a double count.'),
      N(23, 'Returns the total.', 'Every consecutive subsequence ends at exactly one element and was counted there.', 'Already reduced modulo 1,000,000,007.', 'Summing the four maps at the end gives the same.', 'Reading off an accumulated answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each element does a fixed number of map reads and writes; the maps hold at most one entry per distinct value.' },
  },
  teaching: {
    statement: 'Pick any elements of a list, keeping their order (a subsequence). Call it consecutive if each picked element is exactly 1 more than the one before it, or each is exactly 1 less (a single element counts). Its value is the sum of its elements. Add up the values of all consecutive subsequences, counting different index choices separately, and return the result modulo 1,000,000,007.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One whole number: the total value of all consecutive subsequences, modulo 1,000,000,007.',
    intuition: 'Look at where a consecutive subsequence ends. A rising one ending with value x is x alone, or a rising one ending with x - 1 (at any earlier position) followed by x. So keep, for every value, how many rising subsequences end with it and their total value; each new element reads the entry for x - 1 and adds its own. Falling works the same with x + 1.',
    bruteForce: 'Build every consecutive subsequence by recursion from each start, adding each one\'s sum: as slow as the number of such subsequences, which can be exponential.',
    optimal: 'Count and sum per ending value in hash maps for the rising and falling patterns, subtracting singles counted twice: O(n) time and memory.',
    edgeCases: ['A single element: the answer is that element.', 'No two values differ by 1: only the singles count, so the answer is the plain sum.', 'Repeated values: each copy is a different index, so subsequences using different copies count separately.', 'Equal neighbours (step 0) never form a consecutive pair.'],
    mistakes: ['Counting single elements twice (once as rising, once as falling).', 'Treating it like subarrays and only extending from the very next index.', 'Overwriting a map entry instead of adding to it when a value repeats.'],
    hints: ['Group the consecutive subsequences by their last element. How does a rising one ending at value x relate to ones ending at x - 1?', 'Besides how many there are, what else must you carry to get their total value?'],
    interview: 'Clarify that single elements count and that copies at different positions are different subsequences. Then go from "ends at index i" O(n²) DP to "ends with value v" in a hash map for O(n), and point out the double-counted singles.',
  },
  examples: [
    { name: 'Rising and falling mixed', raw: { nums: '2, 3, 2, 1' }, why: 'Both patterns appear: 2,3 rises, 3,2,1 and 2,1 fall, and the two 2s give separate subsequences.' },
    { name: 'Single element', raw: { nums: '7' }, why: 'The smallest input: only [7] itself, so the answer is 7.' },
    { name: 'No neighbours by value', raw: { nums: '1, 3, 5, 3' }, why: 'No two values differ by 1, so only the singles count.' },
    { name: 'Repeated values, long chain', raw: { nums: '5, 4, 4, 3, 5, 6' }, why: 'Copies of 4 and 5 each start or extend their own subsequences; 4, 5, 6 rises and 5, 4, 3 falls.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 2 : MAX);
    const big = rand() < 0.2;
    const base = big ? randInt(rand, 1, 99990) : 1;
    const nums = Array.from({ length: n }, () => base + randInt(rand, 0, big ? 6 : 4));
    return { nums: nums.join(', ') };
  },
});
