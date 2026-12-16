import { intList, intValue, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const listing = `function solve({ nums, k }) {
  let left = 0, zeros = 0, best = 0;
  for (let right = 0; right < nums.length; right++) {
    if (nums[right] === 0) zeros++;
    while (zeros > k) {
      if (nums[left] === 0) zeros--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`;

const S = String;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Try every stretch and count its zeros',
  idea: 'From every start, extend the stretch to the right while counting the zeros inside it, stop once there are more than k, and keep the longest stretch that fitted. Each start rescans cells the previous start already counted, so it costs O(n²).',
  listing: `function solve({ nums, k }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let zeros = 0;
    for (let j = i; j < nums.length; j++) {
      if (nums[j] === 0) zeros++;
      if (zeros > k) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    N(1, 'Declares solve, which returns the longest run of 1s possible after at most k flips.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so nums and k can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'Any small routine over a short list of bits.'),
    N(2, 'Starts the best length at zero.', 'With k = 0 and only zeros, no stretch qualifies and 0 is the answer.', 'A plain number that only grows.', 'Storing the stretch itself is possible but only its length is asked.', 'Seeding a maximum before a search.'),
    N(3, 'Tries every cell as the start of a stretch.', 'The best stretch starts somewhere, so trying every start cannot miss it.', 'i runs over every index of nums.', 'The sliding window reuses work between starts instead of restarting.', 'Exhaustive search over the start of a subarray.'),
    N(4, 'Starts the zero count at 0 for this start.', 'Each stretch counts its own zeros, from nothing.', 'A fresh counter for every start.', 'Prefix counts of zeros would give any stretch\'s count in one subtraction.', 'Recomputing a running total for each candidate start.'),
    N(5, 'Extends the stretch one cell at a time to the right.', 'The stretch keeps growing until it needs too many flips.', 'j runs from i to the end of nums.', 'Checking every end without stopping early would waste work.', 'Growing a range from a fixed start.'),
    N(6, 'Counts the new cell if it is a 0.', 'Every 0 inside the stretch is a flip we have to spend.', 'zeros++ adds one; a 1 costs nothing.', 'Adding 1 − nums[j] does the same without a branch, but reads less plainly.', 'Maintaining a running count over a growing range.'),
    N(7, 'Stops once the stretch needs more than k flips.', 'Any longer stretch from this start contains these zeros too, so it also needs too many.', 'break leaves the inner loop and moves to the next start.', 'Continuing would only find stretches that cannot be all 1s.', 'Cutting a search short once it can no longer succeed.'),
    N(8, 'Keeps the larger of the best so far and this stretch\'s length.', 'The stretch i..j needs at most k flips, so it can be made all 1s.', 'j − i + 1 counts both ends.', 'Writing j − i would be one short.', 'Running maximum over valid ranges.'),
    N(11, 'Returns the longest stretch found.', 'Every start has been extended as far as k flips allow.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every start may scan up to n cells before stopping; only two counters are kept.' },
  run({ nums, k }, t) {
    let best = 0;
    let bestRange: [number, number] | null = null;
    const pic = (i: number, j: number | null) =>
      arrayViz(nums, { marks: j === null ? { i } : { i, j }, highlight: j === null ? [i] : [j], range: j === null ? null : [i, j], best: bestRange });
    t.emit('best', 2, 'No stretch has been measured yet, so best = 0.', arrayViz(nums), [['best', 0]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `Start a new stretch at index ${S(i)}.`, pic(i, null), [['i', i]]);
      let zeros = 0;
      t.emit('zeros', 4, 'This stretch has no zeros counted yet.', pic(i, null), [['zeros', 0]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('extend', 5, `Extend the stretch to index ${S(j)}, which holds ${S(nums[j])}.`, pic(i, j), [['i', i], ['j', j]]);
        if (nums[j] === 0) {
          zeros++;
          t.emit('count', 6, `That is a 0, so stretch ${S(i)}..${S(j)} needs ${S(zeros)} flip(s).`, pic(i, j), [['zeros', zeros]]);
        }
        if (zeros > k) {
          t.emit('stop', 7, `${S(zeros)} flips is more than the ${S(k)} allowed, so stop extending from ${S(i)}.`, pic(i, j), [['zeros', zeros]]);
          break;
        }
        t.emit('fits', 7, `${S(zeros)} flip(s) is within the ${S(k)} allowed, so the stretch is valid.`, pic(i, j), [['zeros', zeros]]);
        const len = j - i + 1;
        if (len > best) {
          best = len;
          bestRange = [i, j];
          t.emit('max', 8, `Stretch ${S(i)}..${S(j)} is ${S(len)} long: the longest so far.`, pic(i, j), [['best', best]]);
        } else {
          t.emit('keep', 8, `Stretch ${S(i)}..${S(j)} is ${S(len)} long; best stays ${S(best)}.`, pic(i, j), [['best', best]]);
        }
      }
    }
    t.emit('return', 11, `Every start was tried; the longest run possible is ${S(best)}.`, arrayViz(nums, { best: bestRange }), [['answer', best]]);
    return best;
  },
};

export const maxOnesKFlips: AlgorithmDef<In, number> = {
  id: 'max-ones-k-flips',
  title: 'Max Consecutive Ones III',
  family: 'two-pointer',
  catalogueIds: ['t0261'],
  source: tufCredit(261, 'Max Consecutive Ones III', 270, [tufPage('max-consecutive-ones-iii', 'Max Consecutive Ones III'), leetcode('max-consecutive-ones-iii', 1004, 'Max Consecutive Ones III')]),
  optimalName: 'Sliding window that shrinks while it holds too many zeros',
  approaches: [brute],
  fields: [
    { name: 'nums', label: 'Bits', hint: '0s and 1s, separated by commas. Up to 16.' },
    { name: 'k', label: 'Flips allowed', hint: 'How many 0s may be turned into 1s.' },
  ],
  limits: '1–16 values, each 0 or 1; flips from 0 to 16.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: 0, hi: 1 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 0, 16);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  run({ nums, k }, t) {
    let left = 0;
    let zeros = 0;
    let best = 0;
    let bestRange: [number, number] | null = null;
    const pic = (right: number | null) =>
      arrayViz(nums, {
        marks: right === null ? { left } : { left, right },
        highlight: right === null ? [] : [right],
        range: right !== null && left <= right ? [left, right] : null,
        best: bestRange,
      });
    const vars = (right: number | null) => [
      ['left', left],
      ['right', right ?? '—'],
      ['zeros', zeros],
      ['best', best],
    ] as const;
    t.emit('start', 2, `The window is empty. It may hold at most ${String(k)} zero(s), because each zero inside it is one we flip.`, pic(null), vars(null));
    for (let right = 0; right < nums.length; right++) {
      t.emit('extend', 3, `Grow the window to the right: it now ends at index ${String(right)}, which holds ${String(nums[right])}.`, pic(right), vars(right));
      if (nums[right] === 0) {
        zeros++;
        t.emit('count', 4, `That is a 0, so the window now needs ${String(zeros)} flip(s).`, pic(right), vars(right));
      }
      while (zeros > k) {
        t.emit('too-many', 5, `${String(zeros)} zeros is more than the ${String(k)} flip(s) allowed, so the window must shrink from the left.`, pic(right), vars(right));
        if (nums[left] === 0) {
          zeros--;
          t.emit('drop-zero', 6, `The leftmost cell, index ${String(left)}, is a 0. Leaving it out frees one flip: ${String(zeros)} now.`, pic(right), vars(right));
        }
        left++;
        t.emit('shrink', 7, `The window now starts at index ${String(left)}.`, pic(right), vars(right));
      }
      const len = right - left + 1;
      if (len > best) {
        best = len;
        bestRange = [left, right];
        t.emit('best', 9, `This window, ${String(left)}..${String(right)}, is ${String(len)} long — the longest so far.`, pic(right), vars(right));
      } else {
        t.emit('keep', 9, `This window is ${String(len)} long; the best stays ${String(best)}.`, pic(right), vars(right));
      }
    }
    t.emit('done', 11, `Every right end was tried, and for each the window was as long as the flips allowed. The answer is ${String(best)}.`, pic(null), vars(null));
    return best;
  },
  oracle({ nums, k }) {
    let best = 0;
    for (let i = 0; i < nums.length; i++) {
      let z = 0;
      for (let j = i; j < nums.length; j++) {
        if (nums[j] === 0) z++;
        if (z <= k) best = Math.max(best, j - i + 1);
      }
    }
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [8, 10, 12],
  notes: [
    { line: 1, what: 'Declares the function and unpacks the bits and the number of flips.', why: 'The playground calls `solve` with one object, and naming its fields keeps the body short.', how: '`nums` is the array of 0s and 1s, `k` the flips allowed. Nothing is copied.', choice: 'Destructuring the argument instead of writing `input.nums` on every line — identical behaviour.', when: 'Any function with several named inputs.' },
    { line: 2, what: 'Starts an empty window and the best length found so far.', why: 'The window `[left, right]` is the run we would get by flipping every 0 inside it; `zeros` counts those flips.', how: 'All three start at 0: no cells inside, no zeros counted, nothing found yet.', choice: 'Keeping a running count of zeros rather than recounting the window each time — recounting would make each step O(n) and the whole O(n²).', when: 'Any "longest stretch that satisfies a budget" question: at most k distinct, at most k changes, sum at most S.' },
    { line: 3, what: 'Moves the right edge one cell further on every pass.', why: 'Every possible right end is tried exactly once.', how: '`right` runs from 0 to the last index; `left` only ever moves forward too, so the two together move at most 2n times.', choice: 'A sliding window rather than trying every start and end (O(n²)): when a window is too costly, extending it further can only cost more, so the left edge never needs to move back.', when: 'Problems where growing a window can only make it worse and shrinking can only make it better.' },
    { line: 4, what: 'Counts the new cell if it is a 0.', why: 'A 0 inside the window is a flip we have to spend.', how: 'Adds one to `zeros`; a 1 costs nothing and changes nothing.', choice: 'Updating the count by the one cell that entered, instead of recounting — the core of why the window is O(1) per step.', when: 'Maintaining any running total over a moving range.' },
    { line: 5, what: 'Shrinks while the window needs more flips than allowed.', why: 'Such a window cannot be all 1s, so it is not a valid answer.', how: 'Each pass removes one cell from the left. It stops as soon as the count is back within `k`.', choice: 'A `while` rather than an `if`: removing one cell may not be enough when it was a 1. (Some write a version that moves left by at most one per step and never shrinks the window; it gives the same answer but is harder to read.)', when: 'Restoring an invariant that one removal may not restore.' },
    { line: 6, what: 'If the cell leaving on the left is a 0, gives back its flip.', why: 'It is no longer inside the window, so it no longer costs anything.', how: 'Subtracts one from `zeros`; a departing 1 changes nothing.', choice: 'Mirrors line 4 exactly — whatever enters adds its cost, whatever leaves subtracts it.', when: 'The "remove" half of any running window total.' },
    { line: 7, what: 'Moves the left edge one cell to the right.', why: 'That is how the window gets smaller.', how: 'The cell at the old `left` is now outside.', choice: 'Moving one cell at a time keeps the count exact; jumping straight to the next 0 is a valid optimisation, at the cost of tracking where the 0s are.', when: 'Any two-pointer scan.' },
    { line: 9, what: 'Records the window length if it is the longest seen.', why: 'Every valid window is a run we could make all 1s, and we want the longest.', how: 'Length is `right - left + 1` because both ends are inclusive.', choice: '`Math.max` keeps one number; storing every window would cost memory for nothing the problem asks.', when: 'Any "best over all valid windows" answer.' },
    { line: 11, what: 'Returns the longest valid window.', why: 'For every right end, the window was as long as it could be, so the best of those is the best overall.', how: 'A single number; 0 when every cell is a 0 and no flips are allowed.', choice: 'Returning the length, not the window, because the problem asks for the length.', when: 'The end of any maximising scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Both `left` and `right` only move forward, each at most n times, so the loops together do O(n) work. Only three counters are kept.' },
  teaching: {
    statement: 'You are given a row of 0s and 1s and a number k. You may turn at most k of the 0s into 1s. What is the longest run of consecutive 1s you can end up with?',
    inputFormat: 'A list of 0s and 1s, and a whole number k ≥ 0.',
    outputFormat: 'One whole number: the length of the longest possible run.',
    intuition: 'Turn the question around: find the longest stretch of the row that contains at most k zeros. Flip those zeros and the whole stretch is 1s.',
    bruteForce: 'Try every start and every end, count the zeros in between, and keep the longest stretch with at most k of them: O(n²) with a running count.',
    optimal: 'Slide a window. Push the right edge forward one cell at a time; whenever the window holds more than k zeros, pull the left edge forward until it does not. Record the longest window seen. O(n) time, O(1) memory.',
    edgeCases: ['k = 0: the answer is the longest run of 1s already there.', 'k at least the number of zeros: the whole row.', 'All 0s and k = 0: the answer is 0.'],
    mistakes: ['Shrinking with `if` instead of `while`, which leaves an invalid window when the cell removed was a 1.', 'Computing the length as `right - left` and missing one cell.', 'Resetting the window to empty at each zero, which throws away valid cells on the left.'],
    hints: ['Rephrase: you want the longest stretch with at most k zeros in it.', 'If a stretch has too many zeros, can extending it to the right ever fix that?', 'Keep two edges and a count of zeros between them. When does the left edge have to move?'],
    interview: 'Name the reframing first (at most k zeros), then the window invariant, and argue the O(n) bound from the fact that each edge only moves forward.',
  },
  examples: [
    { name: 'Two flips', raw: { nums: '1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1', k: '2' }, why: 'The window has to shed a 0 from the left before it can grow past the third 0. Answer 6.' },
    { name: 'No flips', raw: { nums: '0, 0, 1, 1, 0, 1', k: '0' }, why: 'With k = 0 the answer is the longest run already present: 2.' },
    { name: 'Enough flips for everything', raw: { nums: '0, 1, 0', k: '5' }, why: 'The window never has to shrink. Answer 3.' },
    { name: 'All zeros, no flips', raw: { nums: '0, 0, 0', k: '0' }, why: 'Every window is invalid the moment it holds a cell. Answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    const nums = Array.from({ length: n }, () => (rand() < 0.55 ? 1 : 0));
    return { nums: nums.join(', '), k: String(randInt(rand, 0, 4)) };
  },
};
