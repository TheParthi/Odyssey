import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let best = 0;
  let run = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === 1) {
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}`;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Count forward from every start',
  idea: 'For every index, count how many ones follow it without a break, and keep the longest count. Correct, but a long run is counted again from each of its positions, so it is O(n²).',
  listing: `function solve({ nums }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let len = 0;
    while (i + len < nums.length && nums[i + len] === 1) {
      len++;
    }
    if (len > best) best = len;
  }
  return best;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares the function; the input is an array of 0s and 1s.', 'The playground and the tests call solve with the parsed bits.', 'The array is only read, never changed.', 'Returning the length only; the picture also shows where the run is.', 'Streak questions: logins, uptime, wins in a row.'),
    N(2, 'Starts the answer at 0.', 'A list with no ones has a longest run of length 0.', 'It only grows when some start gives a longer run.', 'Lengths are never negative, so 0 is a safe floor.', 'Longest-streak searches.'),
    N(3, 'Tries every index as the start of a run.', 'The longest run starts somewhere, so trying every start cannot miss it.', 'i runs from 0 to n − 1.', 'Starting only right after a zero would skip the repeats (the optimal idea).', 'Enumerating every candidate start.'),
    N(4, 'Starts the length of the run from i at 0.', 'Each start is measured on its own.', 'A fresh counter per start.', 'Reusing the previous count is what the optimal approach does.', 'Measuring something from a fixed start.'),
    N(5, 'Continues while the next position is inside the list and holds a one.', 'The run from i ends at the first zero or at the end of the list.', 'The bounds check comes first, so nums is never read past its end.', 'A for loop with a break on zero does the same.', 'Extending a run until it breaks.'),
    N(6, 'Counts one more one in the run from i.', 'nums[i + len] was a one, so the run is one longer.', 'len grows by one per one seen.', 'Storing the end index instead of a length gives the same information.', 'Growing a count while a condition holds.'),
    N(8, 'Keeps the longest length seen from any start.', 'The answer is the best over all starts.', 'A one-line if with the assignment as its body.', 'best = Math.max(best, len) is the same in one call.', 'Running maximum over candidates.'),
    N(10, 'Returns the longest run found.', 'Every start has been measured, so best covers every run.', 'A count, not a position.', 'Return the start index as well when the position matters.', 'The end of an all-starts search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts may count up to n ones forward (an all-ones list costs about n² / 2 steps); only two counters are stored.' },
  run({ nums }, t) {
    let best = 0;
    let bestRange: [number, number] | null = null;
    t.emit('best', 2, 'best = 0: no run of ones measured yet.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `Start a fresh count at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], best: bestRange }), [['i', i], ['best', best]]);
      let len = 0;
      t.emit('len', 4, `len = 0: count the ones starting at index ${String(i)}.`, arrayViz(nums, { marks: { i }, best: bestRange }), [['i', i], ['len', len], ['best', best]]);
      for (;;) {
        const at = i + len;
        const go = at < nums.length && nums[at] === 1;
        const range: [number, number] | null = len > 0 ? [i, i + len - 1] : null;
        t.emit(
          'check',
          5,
          go
            ? `nums[${String(at)}] is 1: the run from ${String(i)} continues.`
            : at >= nums.length
              ? `Reached the end of the list: the run from ${String(i)} has length ${String(len)}.`
              : `nums[${String(at)}] is 0: the run from ${String(i)} stops at length ${String(len)}.`,
          arrayViz(nums, { marks: at < nums.length ? { i, at } : { i }, highlight: at < nums.length ? [at] : [], range, best: bestRange }),
          [['i', i], ['len', len], ['best', best]],
        );
        if (!go) break;
        len++;
        t.emit('grow', 6, `len = ${String(len)}: one more one counted.`, arrayViz(nums, { marks: { i }, range: [i, i + len - 1], best: bestRange }), [['i', i], ['len', len], ['best', best]]);
      }
      const old = best;
      if (len > best) {
        best = len;
        bestRange = [i, i + len - 1];
      }
      t.emit('best?', 8, len > old ? `${String(len)} beats ${String(old)}: best = ${String(best)}.` : `${String(len)} does not beat best (${String(best)}).`, arrayViz(nums, { marks: { i }, range: len > 0 ? [i, i + len - 1] : null, best: bestRange }), [['i', i], ['len', len], ['best', best]]);
    }
    t.emit('done', 10, `The longest run found from any start has length ${String(best)}.`, arrayViz(nums, { best: bestRange }), [['best', best]]);
    return best;
  },
};

export const maxConsecutiveOnes: AlgorithmDef<In, number> = {
  id: 'max-consecutive-ones',
  title: 'Maximum consecutive ones',
  source: tufCredit(213, 'Maximum Consecutive Ones', 71, [leetcode('max-consecutive-ones', 485, 'Max Consecutive Ones')]),
  family: 'array',
  catalogueIds: ['t0213'],
  optimalName: 'One pass with a running count',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Bits', hint: 'Only 0 and 1, commas between. Up to 20.' }],
  limits: '1–20 values, each 0 or 1.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 20, lo: 0, hi: 1 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    let best = 0;
    let run = 0;
    let bestRange: [number, number] | null = null;
    t.emit('best', 2, 'best = 0: no run of ones seen yet.', arrayViz(nums), [['best', best]]);
    t.emit('run', 3, 'run = 0: the length of the run of ones ending at the current index.', arrayViz(nums), [['best', best], ['run', run]]);
    for (let i = 0; i < nums.length; i++) {
      const cur: [number, number] | null = run > 0 ? [i - run, i - 1] : null;
      t.emit('visit', 4, `i = ${String(i)}: read ${String(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i], range: cur, best: bestRange }), [['i', i], ['run', run], ['best', best]]);
      t.emit('test', 5, nums[i] === 1 ? 'A one: the current run grows.' : 'A zero: the current run is broken.', arrayViz(nums, { marks: { i }, highlight: [i], range: cur, best: bestRange }), [['i', i], ['run', run], ['best', best]]);
      if (nums[i] === 1) {
        run++;
        t.emit('extend', 6, `run = ${String(run)}: the streak grew.`, arrayViz(nums, { marks: { i }, range: [i - run + 1, i], best: bestRange }), [['i', i], ['run', run], ['best', best]]);
        if (run > best) {
          best = run;
          bestRange = [i - run + 1, i];
        }
        t.emit('best?', 7, best === run && bestRange !== null && bestRange[1] === i ? `run (${String(run)}) is the longest so far: best = ${String(best)}.` : `run (${String(run)}) does not beat best (${String(best)}).`, arrayViz(nums, { marks: { i }, range: [i - run + 1, i], best: bestRange }), [['i', i], ['run', run], ['best', best]]);
      } else {
        run = 0;
        t.emit('reset', 9, 'run = 0: a new run can only start after this zero.', arrayViz(nums, { marks: { i }, best: bestRange }), [['i', i], ['run', run], ['best', best]]);
      }
    }
    t.emit('done', 12, `The longest run of ones has length ${String(best)}.`, arrayViz(nums, { best: bestRange }), [['best', best]]);
    return best;
  },
  oracle({ nums }) {
    // Independent: split the bit string on zeros and measure the pieces.
    return Math.max(0, ...nums.join('').split('0').map((s) => s.length));
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    { line: 1, what: 'Declares the function; the input is an array of 0s and 1s.', why: 'The playground and the tests call `solve({ nums })`.', how: 'The array is only read, never changed.', choice: 'Returning only the length; the picture also shows where the run is.', when: 'Streak counting: logins, uptime, wins.' },
    { line: 2, what: 'Starts the answer at 0.', why: 'An array with no ones has a longest run of 0.', how: 'Grows only when a run beats it.', choice: 'Unlike a maximum over values, 0 is a correct floor here because lengths are never negative.', when: 'Longest-streak problems.' },
    { line: 3, what: 'Starts the current run at 0.', why: 'It counts ones ending at the current index.', how: 'Reset by every zero.', choice: 'One counter instead of recording every run and taking the maximum afterwards.', when: 'Run-length counting in one pass.' },
    { line: 4, what: 'Visits each index once.', why: 'Every bit either extends or breaks the run.', how: 'n iterations, constant work each.', choice: 'A single pass suffices; no window has to shrink, so no second pointer is needed.', when: 'Any streak scan.' },
    { line: 5, what: 'Checks whether the bit is a one.', why: 'Ones extend the run; zeros end it.', how: 'Strict equality with 1.', choice: 'Testing the one first keeps the common path short; either order works.', when: 'Branching on a stream element.' },
    { line: 6, what: 'Extends the current run.', why: 'This one continues whatever run ended at the previous index.', how: 'run grows by one for each 1.', choice: 'Counting rather than storing start indices keeps the state to one number.', when: 'Growing a streak.' },
    { line: 7, what: 'Updates the best if the run now beats it.', why: 'The longest run could end here.', how: 'Checked on every one, so a run ending at the last index is counted.', choice: 'Checking inside the loop avoids the classic bug of forgetting the final run when checking only at zeros.', when: 'Keeping a running maximum of a growing quantity.' },
    { line: 9, what: 'Resets the run at a zero.', why: 'A zero breaks consecutiveness.', how: 'Assignment to 0.', choice: 'Max Consecutive Ones III instead allows k zeros, which needs a sliding window.', when: 'Ending a streak.' },
    { line: 12, what: 'Returns the longest run.', why: 'Every run has been measured at each of its ends.', how: 'A count, not an index.', choice: 'Return the range too when the position matters.', when: 'End of a streak scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n bits; two counters.' },
  teaching: {
    statement: 'Given a list of 0s and 1s, return the length of the longest stretch of consecutive 1s.',
    inputFormat: 'A non-empty list containing only 0 and 1.',
    outputFormat: 'One number: the length of the longest run of ones (0 if there are no ones).',
    intuition: 'Count the current streak; reset it at every zero; remember the longest streak you ever reached.',
    bruteForce: 'From every index, count ones forward until a zero: O(n²).',
    optimal: 'One pass with a running count and a best count: O(n) time, O(1) memory.',
    edgeCases: ['No ones → 0.', 'All ones → the length.', 'Longest run at the very end → must still be counted.'],
    mistakes: ['Updating best only when a zero is seen, which misses a run at the end.', 'Forgetting to reset the run at a zero.'],
    hints: ['What do you need to know about the streak that ends right here?', 'When should the best be updated so the last run is not missed?'],
    interview: 'Mention the last-run bug and how updating on every one avoids it; then mention the k-flips extension.',
  },
  examples: [
    { name: 'Two runs', raw: { nums: '1, 0, 1, 1, 0, 1, 1, 1' }, why: 'The longest run is the last one.' },
    { name: 'No ones', raw: { nums: '0, 0, 0' }, why: 'The answer is 0.' },
    { name: 'Runs of equal length', raw: { nums: '1, 0, 1, 1, 0, 1, 1' }, why: 'A tie does not change best.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 18);
    return { nums: Array.from({ length: n }, () => (rand() < 0.6 ? 1 : 0)).join(', ') };
  },
};
