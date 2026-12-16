import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let first = -1;
  let second = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] > first) {
      second = first;
      first = nums[i];
    } else if (nums[i] < first && nums[i] > second) {
      second = nums[i];
    }
  }
  return second;
}`;

const fnNote = N(1, 'Declares the function; the input is one array of non-negative numbers.', 'The playground and the tests call solve with the parsed list.', 'The caller\'s array is only read; any reordering happens on a copy.', 'Answering −1 for "none" works because every allowed value is at least 0.', 'Any ranking question about a list.');

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Sort, then step left past the repeats',
  idea: 'Sort a copy ascending, take the last element as the largest, then walk left until a different value appears: that is the second largest. Clear, but sorting costs O(n log n) and a copy of the list.',
  listing: `function solve({ nums }) {
  const sorted = nums.slice().sort((a, b) => a - b);
  const largest = sorted[sorted.length - 1];
  for (let i = sorted.length - 2; i >= 0; i--) {
    if (sorted[i] !== largest) {
      return sorted[i];
    }
  }
  return -1;
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    fnNote,
    N(2, 'Makes a sorted copy, smallest first.', 'In sorted order the largest values sit together at the right end.', 'slice() copies; the comparator a − b sorts by numeric value.', 'Sorting descending and walking right is the mirror image.', 'Ranking questions where the full order helps.'),
    N(3, 'Reads the largest value from the end of the sorted copy.', 'The second largest is the first value, walking left, that differs from it.', 'sorted.length − 1 is the last index.', 'Math.max(...nums) finds the same value without sorting.', 'Reading an extreme from sorted data.'),
    N(4, 'Walks left from the second-to-last element.', 'Repeats of the largest sit just left of the end and must be skipped.', 'i starts at length − 2 and goes down to 0.', 'Removing duplicates first (with a Set) makes the answer sit at a fixed index.', 'Scanning sorted data from the top.'),
    N(5, 'Checks whether this value differs from the largest.', 'A repeat of the largest is not a second largest.', 'Strict inequality; in sorted order a different value must be smaller.', 'Comparing with < largest says the same thing here.', 'Skipping duplicates in sorted data.'),
    N(6, 'Returns the first value smaller than the largest.', 'Sorted order guarantees nothing between it and the largest.', 'The early return ends the walk.', 'Collecting all distinct values first would answer the k-th largest too.', 'Stopping at the first qualifying element.'),
    N(9, 'Returns −1 when every value equals the largest.', 'No distinct second value exists, so the agreed "none" answer is given.', 'Also reached with one element, where the loop never runs.', 'Throwing an error is an option where −1 could be a real value.', 'Signalling "no answer" with a sentinel.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort dominates with O(n log n) comparisons, and the sorted copy holds n numbers.' },
  run({ nums }, t) {
    const sorted = nums.slice().sort((a, b) => a - b);
    const all = sorted.map((_, k) => k);
    t.emit('sort', 2, `Sorted copy: [${sorted.join(', ')}]. The largest values are at the right end.`, arrayViz(sorted, { settled: all }), [['sorted', [...sorted]]]);
    const last = sorted.length - 1;
    const largest = sorted[last] ?? 0;
    t.emit('largest', 3, `largest = ${String(largest)}, the last element of the sorted copy.`, arrayViz(sorted, { marks: { largest: last }, highlight: [last] }), [['largest', largest]]);
    for (let i = sorted.length - 2; i >= 0; i--) {
      const x = sorted[i] ?? 0;
      t.emit('step', 4, `i = ${String(i)}: step left to ${String(x)}.`, arrayViz(sorted, { marks: { i, largest: last }, highlight: [i] }), [['i', i], ['largest', largest]]);
      const differs = x !== largest;
      t.emit('compare', 5, differs ? `${String(x)} differs from ${String(largest)}: it is the next smaller value.` : `${String(x)} equals the largest: a repeat, keep stepping left.`, arrayViz(sorted, { marks: { i, largest: last }, highlight: [i, last] }), [['i', i], ['largest', largest]]);
      if (differs) {
        t.emit('return', 6, `Return ${String(x)}: the second largest distinct value.`, arrayViz(sorted, { marks: { i, largest: last }, best: [i, i] }), [['answer', x]]);
        return x;
      }
    }
    t.emit('none', 9, 'No value differs from the largest: return −1.', arrayViz(sorted, { marks: { largest: last } }), [['answer', -1]]);
    return -1;
  },
};

const better: Approach<In, number> = {
  key: 'better',
  name: 'Two passes: the maximum, then the best below it',
  idea: 'First pass: find the largest value. Second pass: find the largest value that is not equal to it. O(n) and no copy, but it reads the list twice where one pass is enough.',
  listing: `function solve({ nums }) {
  let largest = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] > largest) largest = nums[i];
  }
  let second = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== largest && nums[i] > second) {
      second = nums[i];
    }
  }
  return second;
}`,
  syntaxLines: [5, 10, 11, 13],
  notes: [
    fnNote,
    N(2, 'Starts the largest below every allowed value.', 'The first element must always replace it.', '−1 is below 0, the smallest allowed value.', 'Seeding with nums[0] works too and does not need a bound on the values.', 'Running maximum with a known lower bound.'),
    N(3, 'First pass: visits every index.', 'The largest could be anywhere in the list.', 'n iterations of constant work.', 'This pass alone is the Largest Element problem.', 'Finding an extreme before using it.'),
    N(4, 'Keeps the larger of the current value and the largest so far.', 'After the pass, largest is the maximum of the whole list.', 'A one-line if with the assignment as its body.', 'Math.max(largest, nums[i]) is the same in one call.', 'Running maximum.'),
    N(6, 'Starts the second largest as "none".', 'If every value equals the largest, −1 must survive to the end.', 'Only a value below the largest and above second can replace it.', 'A separate found flag is clearer when no safe sentinel exists.', 'Expressing "no answer yet".'),
    N(7, 'Second pass: visits every index again.', 'Now that the largest is known, the best value below it can be found.', 'Another n iterations; 2n in total.', 'Doing both jobs in one pass is the optimal approach.', 'Two-phase scans: measure, then use.'),
    N(8, 'Asks whether this value is not the largest and beats second.', 'Repeats of the largest must be ignored; anything else may be the runner-up.', 'Both conditions must hold; the !== test filters repeats.', 'Using < largest instead of !== largest is equivalent here.', 'Maximum over a filtered set.'),
    N(9, 'Records the new second largest.', 'It is the biggest value below the largest seen in this pass.', 'One assignment; largest is not touched.', 'Keeping its index as well would report the position.', 'Updating a filtered running maximum.'),
    N(12, 'Returns the second largest, or −1.', 'After the second pass every value has been considered.', '−1 survives only if every value equalled the largest.', 'Returning null is an option when negatives are allowed.', 'The end of a two-pass scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes of n steps each (2n, still linear), with two numbers of state.' },
  run({ nums }, t) {
    let largest = -1;
    let lAt = -1;
    t.emit('largest', 2, 'largest = −1: below every allowed value (0 to 99).', arrayViz(nums), [['largest', largest]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 3, `First pass, i = ${String(i)}: look at ${String(x)}.`, arrayViz(nums, { marks: { i, ...(lAt >= 0 ? { largest: lAt } : {}) }, highlight: [i] }), [['i', i], ['largest', largest]]);
      const prev = largest;
      if (x > largest) {
        largest = x;
        lAt = i;
      }
      t.emit('max', 4, x > prev ? `${String(x)} > ${String(prev)}: largest = ${String(x)}.` : `${String(x)} is not above ${String(largest)}; largest stays.`, arrayViz(nums, { marks: { i, largest: lAt }, highlight: [i] }), [['i', i], ['largest', largest]]);
    }
    let second = -1;
    let sAt = -1;
    const marks = (i: number | null): Record<string, number> => ({ ...(i === null ? {} : { i }), largest: lAt, ...(sAt >= 0 ? { second: sAt } : {}) });
    t.emit('second', 6, `The largest is ${String(largest)}. second = −1: no runner-up found yet.`, arrayViz(nums, { marks: marks(null) }), [['largest', largest], ['second', second]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit2', 7, `Second pass, i = ${String(i)}: look at ${String(x)}.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), [['i', i], ['second', second]]);
      const takes = x !== largest && x > second;
      t.emit('test', 8, takes ? `${String(x)} is not the largest and beats second (${String(second)}).` : x === largest ? `${String(x)} is the largest itself; skip it.` : `${String(x)} does not beat second (${String(second)}).`, arrayViz(nums, { marks: marks(i), highlight: [i] }), [['i', i], ['second', second]]);
      if (takes) {
        second = x;
        sAt = i;
        t.emit('take', 9, `second = ${String(x)}, the best below the largest so far.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), [['i', i], ['second', second]]);
      }
    }
    t.emit('done', 12, second === -1 ? 'Nothing differs from the largest: return −1.' : `Return ${String(second)}, the second largest distinct value.`, arrayViz(nums, { marks: marks(null) }), [['answer', second]]);
    return second;
  },
};

export const secondLargest: AlgorithmDef<In, number> = {
  id: 'second-largest',
  title: 'Second largest element in an array',
  source: tufCredit(695, 'Second Largest Element', 70),
  family: 'array',
  catalogueIds: ['t0695'],
  optimalName: 'One pass keeping first and second',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 99, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from 0 to 99 (non-negative, so −1 can mean "none").',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: 0, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    let first = -1;
    let second = -1;
    let fAt = -1;
    let sAt = -1;
    const marks = (i: number | null): Record<string, number> => ({
      ...(i === null ? {} : { i }),
      ...(fAt >= 0 ? { '1st': fAt } : {}),
      ...(sAt >= 0 ? { '2nd': sAt } : {}),
    });
    const vars = (i: number | null): Array<[string, unknown]> => [...(i === null ? [] : [['i', i] as [string, unknown]]), ['first', first], ['second', second]];
    t.emit('first', 2, 'first = −1: no largest yet. Every input value is at least 0, so −1 is safely "nothing".', arrayViz(nums), [['first', first]]);
    t.emit('second', 3, 'second = −1: no second largest yet either.', arrayViz(nums), vars(null));
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${String(i)}: look at ${String(x)}.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
      t.emit('vs-first', 5, x > first ? `${String(x)} > first (${String(first)}): a new largest.` : `${String(x)} is not above first (${String(first)}).`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
      if (x > first) {
        second = first;
        sAt = fAt;
        t.emit('demote', 6, `The old largest, ${String(first)}, is now the second largest.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
        first = x;
        fAt = i;
        t.emit('promote', 7, `first = ${String(x)}, the new largest.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
      } else {
        const takes = x < first && x > second;
        t.emit('vs-second', 8, takes ? `${String(x)} is below first and above second (${String(second)}): it is the new second.` : x === first ? `${String(x)} equals first — a repeat of the largest is not a second largest.` : `${String(x)} is not above second (${String(second)}).`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
        if (takes) {
          second = x;
          sAt = i;
          t.emit('take-second', 9, `second = ${String(x)}.`, arrayViz(nums, { marks: marks(i), highlight: [i] }), vars(i));
        }
      }
    }
    t.emit('done', 12, second === -1 ? 'Every value equals the largest, so there is no second largest: −1.' : `The second largest distinct value is ${String(second)}.`, arrayViz(nums, { marks: marks(null) }), vars(null));
    return second;
  },
  oracle({ nums }) {
    const distinct = [...new Set(nums)].sort((a, b) => b - a);
    return distinct[1] ?? -1;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [10, 11, 13],
  notes: [
    { line: 1, what: 'Declares the function; the input is one array of non-negative numbers.', why: 'The playground and the tests call `solve({ nums })`.', how: 'The array is only read.', choice: 'Answering −1 for "no second largest" works because inputs are non-negative; with negatives you would return `null` instead.', when: 'Any single-pass ranking question.' },
    { line: 2, what: 'Starts the largest-so-far below every possible value.', why: 'The first number must always become `first`.', how: '−1 is smaller than every allowed value (0 to 99).', choice: 'Seeding from `nums[0]` also works but makes the loop start at 1 and complicates the second-largest seed.', when: 'Top-k tracking with a known lower bound on the values.' },
    { line: 3, what: 'Starts the second largest as "none".', why: 'If every value is equal there is no second largest, and −1 must survive to the end.', how: 'Only a value strictly between second and first can replace it.', choice: 'A sentinel keeps the code branch-light; a separate "found" flag is clearer when no sentinel is safe.', when: 'Whenever "no answer" must be expressible.' },
    { line: 4, what: 'Visits every index once.', why: 'Both answers could be anywhere, so every value must be seen.', how: 'n iterations, constant work each.', choice: 'One pass with two variables instead of sorting (O(n log n)) or two passes (find max, then the max below it) — both also correct.', when: 'Single-pass statistics on a stream.' },
    { line: 5, what: 'Asks whether this value beats the largest.', why: 'A new largest pushes the old largest down to second place.', how: 'Strict `>`: an equal value is a repeat, not a new maximum.', choice: 'Checking `first` before `second` keeps the two in order: first ≥ second always.', when: 'Maintaining a top-2 (or top-k) in order.' },
    { line: 6, what: 'Moves the old largest into second place.', why: 'It is larger than everything else seen, apart from the new value.', how: 'Must happen before `first` is overwritten, or the old value is lost.', choice: 'The order of lines 6 and 7 is the whole trick; swapping them is a classic bug.', when: 'Shifting a ranked list down by one slot.' },
    { line: 7, what: 'Stores the new largest.', why: 'This value beat every value seen so far.', how: 'One assignment, after line 6 saved the old value.', choice: 'A tuple assignment `[second, first] = [first, x]` does both at once; two lines show the order explicitly.', when: 'Updating the top of a running ranking.' },
    { line: 8, what: 'Otherwise, asks whether this value fits strictly between second and first.', why: 'Values equal to first are repeats, and values not above second change nothing.', how: '`nums[i] < first` rules out repeats of the largest.', choice: 'Without `< first`, [5, 5] would answer 5 — a duplicate, not a second largest.', when: 'Ranking by distinct value rather than by position.' },
    { line: 9, what: 'Records the new second largest.', why: 'It is below the largest and above every other candidate seen.', how: 'One assignment; `first` is untouched.', choice: 'Tracking the index too is one more variable if the position is wanted.', when: 'Filling the lower slot of a top-2.' },
    { line: 12, what: 'Returns the second largest, or −1.', why: 'After the loop both variables cover the whole list.', how: '−1 survives only when no distinct second value exists.', choice: 'Returning −1 rather than throwing keeps the caller simple; document the sentinel.', when: 'End of a ranking scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One loop over n values; two numbers (first and second) are all the state.' },
  teaching: {
    statement: 'Given a list of non-negative whole numbers, return the second largest distinct value — the largest value that is strictly smaller than the maximum. If there is none (all values equal, or only one value), return −1.',
    inputFormat: 'A non-empty list of whole numbers from 0 to 99.',
    outputFormat: 'One number: the second largest distinct value, or −1.',
    intuition: 'Carry two slots, first and second. A new champion pushes the old champion into second; a value that only beats the runner-up replaces the runner-up; repeats of the champion change nothing.',
    bruteForce: 'Sort, remove duplicates, read the second from the top: O(n log n). Or two passes: find the maximum, then the maximum among values below it — O(n), but two scans.',
    optimal: 'One pass keeping first and second, updated in the right order: O(n) time, O(1) memory.',
    edgeCases: ['All values equal → −1.', 'One value → −1.', 'The maximum appears twice: [7, 7, 3] → 3, not 7.', 'Second largest appears before the largest: [4, 9] → 4.'],
    mistakes: ['Overwriting `first` before copying it to `second`.', 'Treating a repeat of the maximum as the second largest.', 'Forgetting to update `second` when a value is between second and first.'],
    hints: ['What two things must you remember while scanning?', 'When a new largest arrives, what happens to the old one?', 'What should happen when you see the largest value again?'],
    interview: 'Clarify "distinct" and what to return when there is no answer. Show the one-pass two-variable update and walk [7, 7, 3] and [4, 9] aloud.',
  },
  examples: [
    { name: 'Repeated maximum', raw: { nums: '27, 50, 3, 14, 49, 50' }, why: 'The second 50 is a repeat; the answer is 49.' },
    { name: 'All equal', raw: { nums: '6, 6, 6' }, why: 'No distinct second value: −1.' },
    { name: 'Rising values', raw: { nums: '2, 5, 9' }, why: 'Each new value demotes the previous largest.' },
    { name: 'Second after first', raw: { nums: '9, 3, 7' }, why: 'Values below the largest but above the runner-up replace the runner-up.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const hi = randInt(rand, 0, 20);
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
};
