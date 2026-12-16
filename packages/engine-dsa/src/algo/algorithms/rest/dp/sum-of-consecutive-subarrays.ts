import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'adds up the values of every consecutive subarray (steps all +1 or all -1) and returns the total modulo 1,000,000,007',
  'nums',
  'A plain function is enough; the work is a scan over one array.',
  'Scoring runs in a sequence: streaks of rising or falling readings, counted with their weight.',
);

const MOD = 1_000_000_007;

export const sumOfConsecutiveSubarrays = problem<In, number>({
  id: 'sum-of-consecutive-subarrays',
  title: 'Sum of Consecutive Subarrays',
  source: restCredit(910, 'Sum of Consecutive Subarrays', [
    page('TakeUForward practice page: "Sum of Consecutive Subarrays"', 'https://takeuforward.org/practice/dsa/sum-of-consecutive-subarrays'),
    doocs(3284, 'Sum of Consecutive Subarrays'),
    leetcode('sum-of-consecutive-subarrays', 3284, 'Sum of Consecutive Subarrays'),
  ]),
  family: 'dp',
  catalogueIds: ['t0910'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from 1 to 100000, separated by commas.' }],
  limits: '1–10 numbers, each 1–100000. (The original allows 100,000 numbers; ten keeps every subarray visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let total = 0;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i + 1; j <= nums.length; j++) {
        const part = nums.slice(i, j);
        const gaps = part.slice(1).map((x, k) => x - (part[k] ?? 0));
        const up = gaps.every((g) => g === 1);
        const down = gaps.every((g) => g === -1);
        if (up || down) total += part.reduce((s, x) => s + x, 0);
      }
    }
    return total % MOD;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    const range: [number, number] | null = typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < input.nums.length && v['j'] >= v['i'] ? [v['i'], v['j']] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Check every subarray from scratch',
    idea: 'List every subarray by its two ends. For each one, walk it to see whether every step is the same +1 or -1, adding its values on the way; if it is consecutive, add that sum to the total.',
    watch: ['i', 'j', 'k', 'step', 'ok', 'sum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let total = 0;
  let i = 0;
  let j = 0;
  let k = 0;
  let step = 0;
  let ok = true;
  let sum = 0;
  for (i = 0; i < nums.length; i++) {
    for (j = i; j < nums.length; j++) {
      step = j > i ? nums[i + 1] - nums[i] : 1;
      ok = step === 1 || step === -1;
      sum = nums[i];
      for (k = i + 1; k <= j; k++) {
        if (nums[k] - nums[k - 1] !== step) {
          ok = false;
        }
        sum += nums[k];
      }
      if (ok) {
        total = (total + sum) % MOD;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The problem asks for the total modulo this prime because the real total can be huge.', 'A constant holding 10^9 + 7.', 'Writing the number inline at every use invites typos.', 'Any counting problem whose answer is reported modulo a prime.'),
      N(3, 'Starts the grand total at 0.', 'Nothing has been added yet; every consecutive subarray adds its sum here.', 'A plain number that is reduced by the modulus after each addition.', 'A BigInt would avoid the modulus but is slower and not needed here.', 'Accumulating an answer over many candidates.'),
      N(4, 'Declares i, the left end of the subarray.', 'Declaring loop variables up front keeps them visible in every step.', 'let i = 0, reused by the outer for loop.', 'Declaring it in the for header hides it outside the loop.', 'Listings that watch several loop variables.'),
      N(5, 'Declares j, the right end of the subarray.', 'Together i and j name one subarray, nums[i..j].', 'let j = 0, reused by the middle for loop.', 'Storing the length instead of the end works the same.', 'Enumerating subarrays by their two ends.'),
      N(6, 'Declares k, the index that walks inside the subarray.', 'The brute force re-checks each subarray element by element.', 'let k = 0, reused by the inner for loop.', 'A slice plus every() would hide the walk from the trace.', 'A check that inspects a whole window.'),
      N(7, 'Declares step, the difference every neighbour pair must share.', 'A consecutive subarray rises by exactly 1 or falls by exactly 1 at every step.', 'It is set from the first pair of each subarray.', 'Keeping two flags (rising, falling) also works.', 'Checking that a sequence has one fixed difference.'),
      N(8, 'Declares ok, whether the current subarray is consecutive.', 'Only consecutive subarrays add to the total.', 'Starts true and is turned off by any bad pair.', 'Breaking out of the walk early would save time but hide the check.', 'A flag that one counter-example can switch off.'),
      N(9, 'Declares sum, the value of the current subarray.', 'The value of a subarray is the sum of its entries.', 'Recomputed from scratch for every subarray.', 'Prefix sums would give each sum in O(1).', 'Scoring a candidate before deciding whether it counts.'),
      N(10, 'Picks the left end i.', 'Every index can start a subarray.', 'i runs over every index from 0 to the last.', 'Starting from the right end works equally well.', 'The outer loop of an all-subarrays search.'),
      N(11, 'Picks the right end j, at or after i.', 'j = i is the one-element subarray, which always counts.', 'j runs from i to the last index.', 'Starting j at i + 1 would miss the single elements.', 'Enumerating subarrays by both ends.'),
      N(12, 'Sets the step the whole subarray must follow.', 'The first pair fixes whether this subarray should rise or fall.', 'A single element has no pair, so it gets step 1, which is harmless.', 'Checking each pair against the first pair inline needs the same value.', 'Fixing the pattern from the first pair, then checking the rest.'),
      N(13, 'Decides whether the first step is even allowed.', 'A first step other than +1 or -1 already rules the subarray out.', 'ok is true only for step 1 or -1.', 'Testing |step| === 1 is the same check.', 'Rejecting early on the first evidence.'),
      N(14, 'Starts the subarray sum with its first entry.', 'The walk below adds the rest.', 'The first entry nums[i] seeds the sum.', 'Starting at 0 and walking from i is equivalent.', 'Seeding a running sum.'),
      N(15, 'Walks the rest of the subarray, k from i + 1 to j.', 'Each new entry must follow the same step as the first pair.', 'For a single element the loop does not run at all.', 'Stopping at the first bad pair would be faster.', 'Re-checking a window element by element.'),
      N(16, 'Checks whether this pair breaks the step.', 'One pair with a different difference makes the subarray non-consecutive.', 'Compares nums[k] - nums[k - 1] with step.', 'Comparing with the first pair directly reads the same.', 'Validating a pattern pair by pair.'),
      N(17, 'Marks the subarray as not consecutive.', 'The pair just tested breaks the pattern.', 'ok becomes false and stays false for this subarray.', 'A break here would be quicker; the brute keeps walking to finish the sum.', 'Switching off a validity flag.'),
      N(19, 'Adds the entry to the subarray sum.', 'The sum is needed if the subarray turns out consecutive.', 'sum grows by nums[k].', 'A prefix-sum lookup would skip this addition.', 'Running sum over a window.'),
      N(21, 'Checks whether the subarray passed.', 'Only consecutive subarrays contribute.', 'Reads the flag the walk left behind.', 'Adding ok ? sum : 0 does the same in one line.', 'Counting only the candidates that qualify.'),
      N(22, 'Adds the subarray value to the total, under the modulus.', 'This subarray is consecutive, so its value counts.', 'Adds and reduces modulo 1,000,000,007 so the number stays small.', 'Reducing once at the end only works while the total fits exactly.', 'Accumulating a modular answer.'),
      N(26, 'Returns the total.', 'Every subarray has been checked.', 'total is already reduced by the modulus.', 'Returning without the modulus would differ for large inputs.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'There are about n²/2 subarrays and each is walked in full, up to n steps; only a few numbers are stored.' },
  },
  better: {
    name: 'Grow each subarray and stop at the first break',
    idea: 'Fix the left end and extend to the right, keeping a running sum. The first pair fixes the step; as soon as a pair breaks it, no longer subarray from this start can be consecutive, so stop. Each start costs at most one pass.',
    watch: ['i', 'j', 'step', 'sum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let total = 0;
  let i = 0;
  let j = 0;
  let step = 0;
  let sum = 0;
  for (i = 0; i < nums.length; i++) {
    sum = nums[i];
    total = (total + sum) % MOD;
    step = 0;
    for (j = i + 1; j < nums.length; j++) {
      if (step === 0) {
        step = nums[j] - nums[j - 1];
      }
      if (nums[j] - nums[j - 1] !== step || (step !== 1 && step !== -1)) {
        break;
      }
      sum += nums[j];
      total = (total + sum) % MOD;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The total is reported modulo this prime because it can be huge.', 'A constant holding 10^9 + 7.', 'Writing the literal at each use invites typos.', 'Counting problems reported modulo a prime.'),
      N(3, 'Starts the grand total at 0.', 'Each consecutive subarray adds its sum here.', 'Reduced by the modulus after each addition.', 'A BigInt total would avoid the modulus but is slower.', 'Accumulating an answer over many candidates.'),
      N(4, 'Declares i, the left end.', 'Declared before the loop so every step can show it.', 'let i = 0, reused by the outer loop.', 'Declaring it in the for header hides it after the loop.', 'Listings that watch loop variables.'),
      N(5, 'Declares j, the right end being added.', 'The subarray nums[i..j] grows one entry at a time.', 'let j = 0, reused by the inner loop.', 'A while loop with j++ reads the same.', 'Growing a window from a fixed start.'),
      N(6, 'Declares step, the shared difference for this start.', 'All pairs in a consecutive subarray rise by 1 or all fall by 1.', '0 means "not fixed yet"; a real step is never 0 here because 0 is rejected.', 'Two booleans (rising, falling) would also work.', 'Fixing a pattern from the first pair.'),
      N(7, 'Declares sum, the running value of nums[i..j].', 'Extending by one entry only needs one addition.', 'It is reset at every new start.', 'Prefix sums give the same numbers with an extra array.', 'A running sum over a growing window.'),
      N(8, 'Picks the left end i.', 'Every index starts some consecutive subarrays.', 'i runs over every index.', 'Scanning right to left works the same way.', 'The outer loop of a grow-and-stop search.'),
      N(9, 'Starts the running sum with nums[i].', 'The one-element subarray [nums[i]] is the first candidate.', 'The first entry nums[i] seeds the sum.', 'Starting at 0 and adding inside the loop needs one more pass.', 'Seeding a running sum.'),
      N(10, 'Adds the single element to the total.', 'A one-element subarray is always consecutive.', 'Adds and reduces modulo 10^9 + 7.', 'Counting singles in a separate pass works too.', 'Handling the always-valid base case first.'),
      N(11, 'Clears the step for this new start.', 'Each start fixes its own direction from its first pair.', 'step = 0 means not fixed.', 'Fixing it from nums[i + 1] - nums[i] directly needs a bounds check.', 'Resetting per-start state.'),
      N(12, 'Extends the subarray one entry to the right.', 'Every longer subarray from i is a candidate until the pattern breaks.', 'j runs from i + 1 up to the end, or until break.', 'Without the break this would be the O(n³) brute force.', 'Growing a window while a condition holds.'),
      N(13, 'Checks whether the step has been fixed yet.', 'Only the first pair for this start sets the direction.', 'step is 0 before the first pair.', 'Checking j === i + 1 says the same thing.', 'Lazy initialisation from the first data seen.'),
      N(14, 'Fixes the step from the first pair.', 'Every later pair must match this difference.', 'step = nums[j] - nums[j - 1].', 'Reading nums[i + 1] - nums[i] is the same pair.', 'Taking the pattern from the first example.'),
      N(16, 'Checks whether this pair breaks the pattern.', 'A wrong difference, or a first step that is not ±1, ends every longer subarray from i.', 'Compares the pair with step and checks step is 1 or -1.', 'Testing Math.abs(step) !== 1 is equivalent for the second part.', 'Early exit when an invariant fails.'),
      N(17, 'Stops growing from this start.', 'Any longer subarray contains the bad pair, so none can count.', 'break leaves the inner loop only.', 'continue would wrongly keep testing longer subarrays.', 'Pruning a search once it cannot succeed.'),
      N(19, 'Adds the new entry to the running sum.', 'sum is now the value of nums[i..j].', 'One addition per extension.', 'Recomputing the sum from i would cost O(n) more.', 'Incremental window sums.'),
      N(20, 'Adds this consecutive subarray to the total.', 'nums[i..j] passed the check, so its value counts.', 'Adds sum and reduces modulo 10^9 + 7.', 'Collecting sums in a list first costs memory.', 'Accumulating a modular answer.'),
      N(23, 'Returns the total.', 'Every start has grown as far as it could.', 'Already reduced by the modulus.', 'Returning the count instead would answer a different question.', 'The end of a grow-and-stop search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each start extends at most n entries, each in O(1), and stops at the first break; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Carry rising and falling runs ending here',
    idea: 'For each index keep, for the rising pattern, how many consecutive subarrays end here and the sum of their values; same for falling. If the step into i is +1, every rising subarray ending at i - 1 extends by nums[i], plus [nums[i]] itself, so upSum += upCount × nums[i]. Add both sums (minus the single counted twice) to the total.',
    watch: ['i', 'upCount', 'upSum', 'downCount', 'downSum', 'total'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let upCount = 1;
  let upSum = nums[0];
  let downCount = 1;
  let downSum = nums[0];
  let total = nums[0];
  let i = 1;
  for (i = 1; i < nums.length; i++) {
    if (nums[i] - nums[i - 1] === 1) {
      upCount += 1;
      upSum = (upSum + upCount * nums[i]) % MOD;
    } else {
      upCount = 1;
      upSum = nums[i];
    }
    if (nums[i] - nums[i - 1] === -1) {
      downCount += 1;
      downSum = (downSum + downCount * nums[i]) % MOD;
    } else {
      downCount = 1;
      downSum = nums[i];
    }
    total = (total + upSum + downSum - nums[i] + MOD) % MOD;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Sums are kept modulo this prime so every number stays exact in a double.', 'A constant holding 10^9 + 7.', 'BigInt arithmetic would avoid the modulus but costs speed.', 'Dynamic programming whose answer is asked modulo a prime.'),
      N(3, 'Starts upCount at 1: one rising subarray ends at index 0.', 'The single element [nums[0]] counts as rising.', 'upCount = how many rising subarrays end at the current index.', 'Starting at 0 and adding the single later is equivalent.', 'DP state seeded from the first element.'),
      N(4, 'Starts upSum at nums[0].', 'The total value of rising subarrays ending at index 0 is just that element.', 'upSum = sum of values of those upCount subarrays.', 'Storing every subarray would cost O(n²).', 'Carrying an aggregate instead of a list.'),
      N(5, 'Starts downCount at 1.', 'The single element also counts as falling.', 'downCount mirrors upCount for the -1 pattern.', 'One combined state cannot tell rising from falling runs.', 'Two parallel DP states for two patterns.'),
      N(6, 'Starts downSum at nums[0].', 'The falling subarrays ending at index 0 are just [nums[0]].', 'downSum mirrors upSum.', 'Sharing one sum for both would double count.', 'Two parallel DP states for two patterns.'),
      N(7, 'Starts the total with nums[0].', 'The first single element is counted once.', 'Rising and falling both contain it, so it is added only once.', 'Adding upSum + downSum here would count it twice.', 'Seeding the answer with the first position.'),
      N(8, 'Declares i before the loop.', 'Keeps i visible in every step of the trace.', 'let i = 1, reused by the for loop.', 'Declaring it in the header hides it after the loop.', 'Listings that watch a loop variable.'),
      N(9, 'Moves to the next index i.', 'Each index ends new subarrays built from the runs ending at i - 1.', 'i runs from 1 to the last index.', 'A right-to-left scan with "starting here" states works too.', 'One pass of a linear DP.'),
      N(10, 'Checks whether the step into i is +1.', 'Only then do the rising subarrays ending at i - 1 extend to i.', 'Compares nums[i] - nums[i - 1] with 1.', 'Storing the difference in a variable first reads the same.', 'Choosing between "extend the run" and "start over".'),
      N(11, 'Adds one to the number of rising subarrays ending here.', 'All old ones extend by nums[i], and [nums[i]] alone is new.', 'upCount grows by one.', 'Recounting the run length from scratch costs O(n).', 'Extending a run length.'),
      N(12, 'Updates upSum with nums[i] added to each of them.', 'Old sum plus nums[i] for each extended subarray plus nums[i] for the new single: old + upCount × nums[i].', 'upCount × nums[i] is at most 10^5 × 10^5 = 10^10, exact in a double, then reduced.', 'Adding nums[i] in a loop upCount times is the O(n²) version.', 'Aggregating contributions by multiplication.'),
      N(14, 'Restarts the rising run at i.', 'The step is not +1, so no rising subarray reaches back past i.', 'Only [nums[i]] remains.', 'Keeping the old count would count broken subarrays.', 'Resetting a run when the pattern breaks.'),
      N(15, 'Sets upSum to nums[i] alone.', 'The only rising subarray ending at i is the single element.', 'A plain assignment.', 'Setting 0 would drop the single element.', 'Resetting an aggregate with its base case.'),
      N(17, 'Checks whether the step into i is -1.', 'Only then do the falling subarrays ending at i - 1 extend to i.', 'Compares the difference with -1.', 'An else-if after the rising check would skip the falling reset.', 'Second pattern, checked independently.'),
      N(18, 'Adds one to the number of falling subarrays ending here.', 'All old ones extend and the single is new.', 'downCount grows by one.', 'Same reasoning as the rising run.', 'Extending a run length.'),
      N(19, 'Updates downSum the same way as upSum.', 'Each extended subarray gains nums[i], and the single adds nums[i].', 'downSum + downCount × nums[i], reduced.', 'A loop over the run costs O(n) more.', 'Aggregating contributions by multiplication.'),
      N(21, 'Restarts the falling run at i.', 'The step is not -1, so only the single is falling.', 'downCount goes back to 1.', 'Keeping the old count would count broken subarrays.', 'Resetting a run when the pattern breaks.'),
      N(22, 'Sets downSum to nums[i] alone.', 'The only falling subarray ending at i is the single.', 'A plain assignment.', 'Setting 0 would drop the single.', 'Resetting an aggregate with its base case.'),
      N(24, 'Adds every consecutive subarray ending at i to the total.', 'Rising and falling sets share only [nums[i]], so subtract it once.', 'Adds MOD before reducing so a reduced sum minus nums[i] never goes negative.', 'Without + MOD the % of a negative number stays negative in JavaScript.', 'Inclusion–exclusion inside a modular sum.'),
      N(26, 'Returns the total.', 'Every index has added the subarrays that end there.', 'Already reduced modulo 10^9 + 7.', 'Summing a stored per-index array at the end needs O(n) memory.', 'The end of a one-pass DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass, constant work per index; four running numbers replace the list of subarrays.' },
  },
  teaching: {
    statement: 'Call an array consecutive when each entry is exactly one more than the one before it all the way through, or exactly one less all the way through. A single entry counts as consecutive. Its value is the sum of its entries. Given an array of positive numbers, add up the values of all of its consecutive subarrays (contiguous pieces) and return the result modulo 1,000,000,007.',
    inputFormat: 'nums: a list of 1 to 10 positive whole numbers (each up to 100,000).',
    outputFormat: 'One number: the total value of all consecutive subarrays, modulo 1,000,000,007.',
    intuition: 'A consecutive subarray ending at index i is either a rising one that ended at i - 1 and grew by one more step, or a falling one, or the single entry. Knowing how many end at i - 1 and their total, the totals ending at i follow with one multiplication.',
    bruteForce: 'Check every subarray pair by pair and add the sums of those that pass: O(n³). Stopping each start at its first break gives O(n²).',
    optimal: 'Carry (count, sum) for rising and for falling subarrays ending at each index; extend or restart them per step, and add upSum + downSum - nums[i]: O(n) time, O(1) memory.',
    edgeCases: ['A single number → the answer is that number.', 'Equal neighbours (step 0) break both patterns: only singles count there.', 'A run that rises then falls (4, 5, 4): [4, 5, 4] is not consecutive, but [4, 5] and [5, 4] are.', 'Large values: counts × values reach 10^10 per step, so reduce after each update.'],
    mistakes: ['Counting single elements twice (once as rising, once as falling).', 'Treating 4, 5, 4 as consecutive because each step has size 1; the direction must stay the same.', 'Taking % of a negative number in JavaScript, which stays negative; add MOD first.'],
    hints: ['If you know the sum of all rising subarrays ending at i - 1 and how many there are, what happens to that sum when each one is extended by nums[i]?', 'Which subarray is both rising and falling?'],
    interview: 'Ask whether singles count and whether mixed directions count. Start from the O(n²) grow-and-stop scan, then show the run DP; explain the - nums[i] correction and the + MOD before %.',
  },
  examples: [
    { name: 'Rise then fall', raw: { nums: '4, 5, 6, 5, 4, 9' }, why: 'A rising run 4, 5, 6 meets a falling run 6, 5, 4; the turn 5, 6, 5 must not count, and 9 stands alone.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'The smallest input: one element, answer 7.' },
    { name: 'No steps of size one', raw: { nums: '3, 3, 8, 1' }, why: 'Every pair breaks both patterns, so only the singles count: 15.' },
    { name: 'Falling then rising', raw: { nums: '10, 9, 8, 9, 10' }, why: 'Two runs share the turning point 8; the subarrays crossing it are rejected.' },
    { name: 'Large values', raw: { nums: '99998, 99999, 100000, 99999' }, why: 'Values near the limit: the sums stay exact and the modulus is applied along the way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const big = rand() < 0.2;
    let x = big ? randInt(rand, 99980, 99990) : randInt(rand, 1, 20);
    const nums: number[] = [];
    for (let k = 0; k < n; k++) {
      nums.push(x);
      const r = rand();
      x = r < 0.35 ? x + 1 : r < 0.7 ? x - 1 : r < 0.8 ? x : randInt(rand, big ? 99980 : 1, big ? 99999 : 25);
      if (x < 1) x = 2;
      if (x > 100000) x = 99999;
    }
    return { nums: nums.join(', ') };
  },
});
