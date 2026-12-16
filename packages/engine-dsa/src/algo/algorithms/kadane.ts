import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let best = nums[0];
  let cur = 0;
  let start = 0;
  for (let i = 0; i < nums.length; i++) {
    if (cur <= 0) {
      cur = nums[i];
      start = i;
    } else {
      cur += nums[i];
    }
    if (cur > best) {
      best = cur;
    }
  }
  return best;
}`;

const S = String;
const showBest = (b: number) => (b === -Infinity ? '-Infinity' : S(b));

const fnNote = N(1, 'Declares solve, which returns the largest sum of any run of neighbouring numbers.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input object is destructured so the list can be used by its name, nums.', 'Returning only the sum keeps the contract small; the picture shows which run produced it.', 'Any question asked about every contiguous piece of one array.');

const bruteListing = `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i; j < nums.length; j++) {
      let sum = 0;
      for (let k = i; k <= j; k++) {
        sum += nums[k];
      }
      if (sum > best) {
        best = sum;
      }
    }
  }
  return best;
}`;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Sum every subarray from scratch',
  idea: 'List every subarray by its first index i and last index j, add its numbers up one by one, and keep the largest total. It follows the definition exactly but re-adds the same numbers again and again: about n³ / 6 additions.',
  listing: bruteListing,
  syntaxLines: [8, 11, 12, 13, 15],
  notes: [
    fnNote,
    N(2, 'Starts the best total at minus infinity.', 'Any real subarray sum must beat it, so the first one summed becomes the best.', '-Infinity is smaller than every number, including large negative ones.', 'Starting at 0 would wrongly answer 0 when every number is negative.', 'Running maximum searches where no candidate has been seen yet.'),
    N(3, 'Chooses the first index i of the subarray.', 'Every subarray starts somewhere, so every start is tried.', 'i runs from 0 to n − 1, one start per pass of the outer loop.', 'The optimal approach never fixes a start; it decides on the fly whether to keep one.', 'Enumerating every contiguous piece of a list.'),
    N(4, 'Chooses the last index j, from i to the end.', 'Together with i it names one subarray, nums[i..j].', 'j starts at i so single-element subarrays are included.', 'Starting j at i + 1 would skip one-number subarrays, which can be the answer.', 'Enumerating every (start, end) pair with start ≤ end.'),
    N(5, 'Resets the running total for this one subarray.', 'Each subarray is summed on its own, from nothing.', 'A fresh let inside the j loop starts at 0 every time.', 'Carrying the sum over from the previous j would avoid the inner loop (the better approach).', 'Summing a range when no prefix totals are kept.'),
    N(6, 'Walks k over every index from i to j.', 'Every number inside the subarray must be added.', 'k <= j makes the range inclusive at both ends.', 'This third loop is what makes the approach cubic; it repeats work done for the previous j.', 'Plain range sums with no precomputation.'),
    N(7, 'Adds the number at index k to the total.', 'After the loop, sum holds the total of nums[i..j].', 'The += operator adds and stores in one step.', 'A prefix-sum array would answer each range in O(1) after O(n) setup.', 'Accumulating values over a range.'),
    N(9, 'Compares this subarray total with the best seen so far.', 'The answer is the largest total over all subarrays.', 'Strictly greater keeps the first subarray that reached the best total.', 'Math.max(best, sum) does the same in one expression.', 'Keeping the best of many candidates.'),
    N(10, 'Records the new best total.', 'This subarray beats every one checked before it.', 'A plain assignment; best only ever grows.', 'Storing i and j too would report which subarray it is.', 'Updating a running maximum.'),
    N(14, 'Returns the largest total found.', 'Every subarray has been summed and compared once.', 'The value is a sum, never an index.', 'Returning the range as well is a small change if the caller needs it.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n² / 2 subarrays, each summed with its own loop of up to n additions; only a few numbers are stored.' },
  run({ nums }, t) {
    let best = -Infinity;
    let bestRange: [number, number] | null = null;
    t.emit('init', 2, 'best starts at -Infinity, so the first subarray summed is sure to replace it.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 3, `i = ${S(i)}: next come all subarrays that start at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], best: bestRange }), [['i', i], ['best', best]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('j', 4, `j = ${S(j)}: the subarray from index ${S(i)} to index ${S(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: bestRange }), [['i', i], ['j', j], ['best', best]]);
        let sum = 0;
        t.emit('sum', 5, `sum = 0: total up indices ${S(i)} to ${S(j)} from nothing.`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: bestRange }), [['i', i], ['j', j], ['sum', sum]]);
        t.emit('k', 6, `k will walk from index ${S(i)} to index ${S(j)}, one number at a time.`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: bestRange }), [['i', i], ['j', j], ['sum', sum]]);
        for (let k = i; k <= j; k++) {
          sum += nums[k] ?? 0;
          t.emit('add', 7, `Add nums[${S(k)}] = ${S(nums[k])}: the running total is now ${S(sum)}.`, arrayViz(nums, { marks: { i, j, k }, range: [i, j], highlight: [k], best: bestRange }), [['k', k], ['sum', sum]]);
        }
        const wins = sum > best;
        t.emit('cmp', 9, wins ? `${S(sum)} > ${showBest(best)}: this subarray is the best so far.` : `${S(sum)} does not beat ${showBest(best)}; the best stays as it is.`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: bestRange }), [['sum', sum], ['best', best]]);
        if (wins) {
          best = sum;
          bestRange = [i, j];
          t.emit('best', 10, `best = ${S(best)}, from index ${S(i)} to index ${S(j)}.`, arrayViz(nums, { marks: { i, j }, best: bestRange }), [['sum', sum], ['best', best]]);
        }
      }
    }
    t.emit('return', 14, `Every subarray has been summed. The largest total is ${S(best)}.`, arrayViz(nums, { best: bestRange }), [['answer', best]]);
    return best;
  },
};

const betterListing = `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum > best) {
        best = sum;
      }
    }
  }
  return best;
}`;

const better: Approach<In, number> = {
  key: 'better',
  name: 'Extend each start one number at a time',
  idea: 'Fix a start i and grow the subarray to the right, adding just the one new number each time instead of re-adding the whole range. That removes the innermost loop, leaving about n² / 2 additions.',
  listing: betterListing,
  syntaxLines: [9, 10, 11, 13],
  notes: [
    fnNote,
    N(2, 'Starts the best total at minus infinity.', 'The first subarray total must replace it, whatever its sign.', '-Infinity is below every possible total.', 'Seeding with nums[0] also works and avoids the special value.', 'Running maximum searches with nothing seen yet.'),
    N(3, 'Chooses the first index i of the subarrays to try.', 'Every subarray starts at some index, so each start is tried once.', 'i runs from 0 to n − 1.', 'The optimal approach drops the fixed start and decides restart-or-extend per index.', 'Enumerating every start of a contiguous piece.'),
    N(4, 'Resets the running total for this start.', 'Subarrays with a new start share nothing with the previous start.', 'A fresh let at the top of each outer pass.', 'Prefix sums would also give each total in O(1), at the cost of an extra array.', 'Growing a window from a fixed left end.'),
    N(5, 'Moves the end j one step further right.', 'Each j names the subarray nums[i..j].', 'j starts at i so one-number subarrays count.', 'Going right lets each total reuse the one before it.', 'Extending a range one element at a time.'),
    N(6, 'Adds only the new number to the running total.', 'The total of nums[i..j] is the total of nums[i..j−1] plus nums[j].', 'One addition per (i, j) pair instead of a whole loop.', 'This reuse is exactly what the brute force lacked.', 'Incremental computation over growing ranges.'),
    N(7, 'Compares this total with the best seen so far.', 'Any subarray could be the answer, so every one is offered.', 'Strictly greater keeps the first subarray that reached the best.', 'Math.max(best, sum) says the same in one expression.', 'Keeping the best of many candidates.'),
    N(8, 'Records the new best total.', 'This subarray beats every one checked before it.', 'A plain assignment; best never decreases.', 'Saving i and j as well would report which subarray it is.', 'Updating a running maximum.'),
    N(12, 'Returns the largest total found.', 'Every (start, end) pair has been offered once.', 'The value is a sum, not an index.', 'Return the range too if the caller needs the subarray itself.', 'The end of a quadratic scan.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops over start and end with one addition each, about n² / 2 steps; only a few numbers are stored.' },
  run({ nums }, t) {
    let best = -Infinity;
    let bestRange: [number, number] | null = null;
    t.emit('init', 2, 'best starts at -Infinity, so the first subarray total is sure to replace it.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 3, `i = ${S(i)}: grow subarrays that start at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], best: bestRange }), [['i', i], ['best', best]]);
      let sum = 0;
      t.emit('sum', 4, `sum = 0: nothing added yet for start ${S(i)}.`, arrayViz(nums, { marks: { i }, best: bestRange }), [['i', i], ['sum', sum]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('j', 5, `j = ${S(j)}: the subarray now runs from index ${S(i)} to index ${S(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j], best: bestRange }), [['i', i], ['j', j], ['sum', sum]]);
        sum += nums[j] ?? 0;
        t.emit('add', 6, `Add only the new number ${S(nums[j])}: the total of indices ${S(i)}–${S(j)} is ${S(sum)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j], best: bestRange }), [['i', i], ['j', j], ['sum', sum]]);
        const wins = sum > best;
        t.emit('cmp', 7, wins ? `${S(sum)} > ${showBest(best)}: a new best.` : `${S(sum)} does not beat ${showBest(best)}; the best stays as it is.`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: bestRange }), [['sum', sum], ['best', best]]);
        if (wins) {
          best = sum;
          bestRange = [i, j];
          t.emit('best', 8, `best = ${S(best)}, from index ${S(i)} to index ${S(j)}.`, arrayViz(nums, { marks: { i, j }, best: bestRange }), [['sum', sum], ['best', best]]);
        }
      }
    }
    t.emit('return', 12, `Every subarray has been offered. The largest total is ${S(best)}.`, arrayViz(nums, { best: bestRange }), [['answer', best]]);
    return best;
  },
};

export const kadane: AlgorithmDef<In, number> = {
  id: 'kadane',
  title: "Kadane's Algorithm — largest subarray sum",
  source: credit(12, "Kadane's Algorithm", 115, "kadane's-algorithm"),
  family: 'array',
  catalogueIds: ['t0012'],
  optimalName: "Kadane's restart-or-extend scan",
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Negatives welcome. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    let best = nums[0] ?? 0;
    let bestRange: [number, number] = [0, 0];
    let cur = 0;
    let start = 0;
    t.emit('init', 2, `best starts as nums[0] = ${String(best)}, so an all-negative input still has an answer.`, arrayViz(nums, { best: bestRange }), [['best', best]]);
    t.emit('cur', 3, `cur — the best sum of a run ending at the current index — starts at 0: no run yet.`, arrayViz(nums, { best: bestRange }), [['best', best], ['cur', cur]]);
    t.emit('start', 4, `start records where the current run began. Nothing has begun, so it is 0 for now.`, arrayViz(nums, { best: bestRange }), [['best', best], ['cur', cur], ['start', start]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 5, `i = ${String(i)}: decide what to do with ${String(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], range: i > 0 && cur > 0 ? [start, i - 1] : null, best: bestRange }), [['i', i], ['cur', cur], ['best', best]]);
      t.emit('decide', 6, cur <= 0 ? `cur is ${String(cur)}, not positive: it cannot help whatever comes next.` : `cur is ${String(cur)}, positive: it helps whatever comes next.`, arrayViz(nums, { marks: { i }, highlight: [i], range: i > 0 && cur > 0 ? [start, i - 1] : null, best: bestRange }), [['i', i], ['cur', cur], ['best', best]]);
      if (cur <= 0) {
        cur = x;
        start = i;
        t.emit('restart', 7, `The running sum before this was ${i === 0 ? 'nothing yet' : 'not positive'}, so carrying it would only lower anything that follows. Start fresh at index ${String(i)}: cur = ${String(x)}.`, arrayViz(nums, { marks: { i, start }, highlight: [i], range: [start, i], best: bestRange }), [['i', i], ['cur', cur], ['start', start], ['best', best]]);
        t.emit('mark', 8, `The run now begins at index ${String(start)}.`, arrayViz(nums, { marks: { i, start }, range: [start, i], best: bestRange }), [['i', i], ['cur', cur], ['start', start], ['best', best]]);
      } else {
        cur += x;
        t.emit('extend', 10, `The running sum was positive, so extending beats restarting: cur = ${String(cur - x)} + ${String(x)} = ${String(cur)}.`, arrayViz(nums, { marks: { i, start }, highlight: [i], range: [start, i], best: bestRange }), [['i', i], ['cur', cur], ['start', start], ['best', best]]);
      }
      if (cur > best) {
        best = cur;
        bestRange = [start, i];
        t.emit('best', 13, `${String(cur)} beats the best so far. New best: indices ${String(start)}–${String(i)}, sum ${String(best)}.`, arrayViz(nums, { marks: { i, start }, range: [start, i], best: bestRange }), [['i', i], ['cur', cur], ['start', start], ['best', best]]);
      } else {
        t.emit('keep', 12, `${String(cur)} does not beat ${String(best)}; the best stays where it is.`, arrayViz(nums, { marks: { i, start }, range: [start, i], best: bestRange }), [['i', i], ['cur', cur], ['start', start], ['best', best]]);
      }
    }
    t.emit('done', 16, `Every index has been the end of a candidate once. The largest sum is ${String(best)}, from index ${String(bestRange[0])} to ${String(bestRange[1])}.`, arrayViz(nums, { best: bestRange }), [['best', best]]);
    return best;
  },
  oracle({ nums }) {
    let best = -Infinity;
    for (let i = 0; i < nums.length; i++) {
      let s = 0;
      for (let j = i; j < nums.length; j++) {
        s += nums[j] ?? 0;
        if (s > best) best = s;
      }
    }
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [9, 11, 14, 15, 17],
  notes: [
    { line: 1, what: 'Declares the function; the input is one array.', why: 'The playground calls `solve({ nums })`.', how: 'Nothing is copied; the array is only read.', choice: 'Returning only the sum keeps the contract simple; the picture tracks the indices as well.', when: 'Any single-array scan.' },
    { line: 2, what: 'Seeds the best sum with the first element.', why: 'A subarray must contain at least one element, so the answer can be negative.', how: 'With `[-3, -1]` the answer is −1; seeding with 0 would wrongly answer 0.', choice: 'Seeding with `-Infinity` also works; `nums[0]` avoids a special value and is always a real candidate.', when: 'Maximum searches where "empty" is not allowed.' },
    { line: 3, what: 'Starts the running sum of the subarray that ends at the current index.', why: 'This is the one number the algorithm carries forward — the best sum ending right here.', how: 'Zero means "no useful prefix yet", so the first element starts fresh.', choice: 'One running value instead of a table of every prefix sum turns O(n) extra memory into O(1).', when: 'Dynamic programming where each state depends only on the previous one.' },
    { line: 4, what: 'Remembers where the current run began.', why: 'Not needed for the sum; it is what lets you report — and see — which subarray it is.', how: 'Updated only when the run restarts.', choice: 'Tracking the start costs one variable; recovering it afterwards would need a second pass.', when: 'Whenever the caller will ask "which one", not just "how much".' },
    { line: 5, what: 'Visits each index once, as the possible right end of a subarray.', why: 'Every subarray ends somewhere, so considering each end once covers them all.', how: 'n iterations, constant work each.', choice: 'One pass instead of trying every start and end — the O(n³) brute force and the O(n²) better approach shown before this one.', when: 'Problems with optimal substructure over prefixes.' },
    { line: 6, what: 'Asks whether the run carried so far helps or hurts.', why: 'A non-positive prefix can only make any extension smaller, so it should be dropped.', how: 'If cur ≤ 0, then cur + nums[i] ≤ nums[i].', choice: '`<= 0` rather than `< 0`: dropping a zero-sum prefix gives the same sum with a shorter subarray. Both are correct for the sum.', when: 'The restart-or-extend decision appears in every Kadane variant: maximum product, circular arrays, 2D.' },
    { line: 7, what: 'Starts a new run at this element.', why: 'Following line 6, the best run ending here is this element alone.', how: 'cur becomes nums[i].', choice: 'Equivalent to `cur = Math.max(nums[i], cur + nums[i])`; the explicit branch makes the decision visible.', when: 'When a prefix stops paying for itself.' },
    { line: 8, what: 'Records where the new run begins.', why: 'Keeps the reported subarray in step with the sum.', how: 'start takes the current index; the old start is forgotten.', choice: 'Updated only on a restart — an extension keeps the old start.', when: 'Tracking the window of a running computation.' },
    { line: 10, what: 'Extends the current run by this element.', why: 'A positive prefix makes any continuation larger than starting over.', how: 'cur grows, or shrinks if nums[i] is negative — but stays the best sum ending here.', choice: 'Extending through a negative number is right when the prefix can absorb it; a greedy "drop every negative" rule gets [5, −1, 5] wrong.', when: 'Accumulating while it is still profitable.' },
    { line: 12, what: 'Compares the best run ending here with the best seen anywhere.', why: 'The answer can end at any index, so each one must be offered.', how: 'One comparison per index.', choice: 'Strictly greater keeps the earliest best; ties do not change the sum.', when: 'Every "best over all positions" scan.' },
    { line: 13, what: 'Records a new best.', why: 'cur may fall later; best must not.', how: 'best only ever increases.', choice: 'Storing only the value; storing the range too is one more assignment when the subarray is needed.', when: 'Any running maximum or minimum over a stream.' },
    { line: 16, what: 'Returns the largest subarray sum.', why: 'After the loop every possible right end has been considered.', how: 'The value is a sum, not an index.', choice: 'Returning a number matches what was asked; return `{ best, start, end }` if the subarray itself is needed.', when: 'At the end of a single-pass scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One loop over n elements with constant work in each, and three numbers carried forward — no table and no copy.' },
  teaching: {
    statement: 'Given a list of whole numbers, some possibly negative, find the largest sum you can get by adding up a run of one or more consecutive numbers.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'One number: the largest sum.',
    intuition: 'Walk left to right keeping the best sum of a run that ends exactly here. If what you are carrying is not positive, it can only drag the next number down — drop it and start again.',
    bruteForce: 'Try every start and every end and add each subarray up from scratch: O(n³) time. Reusing the running total while the end moves right cuts it to O(n²).',
    optimal: 'Keep the best sum ending at the current index; it is either this number alone or this number plus the best ending one step earlier. Track the largest such value. O(n) time, O(1) memory.',
    edgeCases: ['All numbers negative → the largest single number.', 'One number → that number.', 'Zeros between positives do not break a run.'],
    mistakes: ['Starting `best` at 0, which answers 0 for an all-negative list.', 'Resetting the run whenever a negative number appears, which misses [5, −1, 5] = 9.', 'Updating `best` before deciding restart versus extend.'],
    hints: ['What is the best sum of a run that ends exactly at index i?', 'How does that relate to the best run ending at i − 1?', 'When is the run you are carrying worth throwing away?'],
    interview: 'Name it as dynamic programming with a one-number state: best-ending-here. Show the brute force, then why a non-positive prefix can be discarded. Raise the all-negative case unprompted.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '-3, 2, -4, 5, -2, 3, 1, -6, 2' }, why: 'The best run, 5 −2 3 1 = 7, survives a negative in its middle.' },
    { name: 'All negative', raw: { nums: '-8, -3, -6, -2, -5, -4' }, why: 'The answer is the single largest number, −2.' },
    { name: 'Extend through a dip', raw: { nums: '5, -1, 5' }, why: 'Dropping the −1 would lose; extending through it gives 9.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -20, 20)).join(', ') };
  },
};
