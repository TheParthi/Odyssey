import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX_LEN = 8;
const MAX_VAL = 20;

const header = solveNote(
  'repeats the daily smoothing rule on arr until a day changes nothing, then returns the final array',
  'arr',
  'A plain function fits: one array goes in and its settled form comes out.',
  'Simulations that run until a steady state: smoothing a signal, settling a terrain, cellular automata.',
);

export const arrayTransformation = problem<In, number[]>({
  id: 'array-transformation',
  title: 'Array Transformation',
  source: restCredit(508, 'Array Transformation', [
    tufPage('array-transformation', 'Array Transformation'),
    doocs(1243, 'Array Transformation'),
    leetcode('array-transformation', 1243, 'Array Transformation'),
  ]),
  family: 'array',
  catalogueIds: ['t0508'],
  fields: [{ name: 'arr', label: 'Starting array', hint: '3 to 8 whole numbers from 1 to 20, separated by commas.' }],
  limits: '3–8 numbers, each 1–20. (The original allows 100 numbers up to 100; small values keep the number of days short enough to watch.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 3, max: MAX_LEN, lo: 1, hi: MAX_VAL });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    let state = [...arr];
    for (;;) {
      const next = state.map((x, idx) => {
        if (idx === 0 || idx === state.length - 1) return x;
        const l = state[idx - 1] ?? x;
        const r = state[idx + 1] ?? x;
        return x < l && x < r ? x + 1 : x > l && x > r ? x - 1 : x;
      });
      if (next.every((x, idx) => x === state[idx])) return state;
      state = next;
    }
  },
  format: (o) => o.join(', '),
  pic(v) {
    const values = Array.isArray(v['a']) ? (v['a'] as number[]) : Array.isArray(v['cur']) ? (v['cur'] as number[]) : [];
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < values.length - 1) marks['i'] = v['i'];
    const i = marks['i'];
    return arrayViz(values, { marks, highlight: i === undefined ? [] : [i], range: i === undefined ? null : [i - 1, i + 1], settled: values.length > 0 ? [0, values.length - 1] : [] });
  },
  brute: {
    name: 'Build each new day in a fresh copy',
    idea: 'Each day, copy the array, apply the rule to the copy while reading the unchanged old array, then compare the two as text. If nothing differs, the old array is the answer; otherwise the copy becomes the current array and another day begins.',
    watch: ['cur', 'next', 'i'],
    listing: `function solve({ arr }) {
  let cur = arr.slice();
  while (true) {
    const next = cur.slice();
    for (let i = 1; i < cur.length - 1; i++) {
      if (cur[i] < cur[i - 1] && cur[i] < cur[i + 1]) {
        next[i]++;
      } else if (cur[i] > cur[i - 1] && cur[i] > cur[i + 1]) {
        next[i]--;
      }
    }
    if (next.join(',') === cur.join(',')) {
      return cur;
    }
    cur = next;
  }
}`,
    notes: [
      header,
      N(2, 'Copies the input into cur, the array as it stands today.', 'The days change values, and the caller\'s array should stay as it was.', 'slice with no arguments copies the whole array.', 'Working on arr directly would change the caller\'s data.', 'Taking a working copy before a simulation.'),
      N(3, 'Starts a new day, again and again until the return below.', 'The number of days is not known in advance; the loop ends from inside.', 'while (true) loops until return leaves the function.', 'A changed flag in the condition is what the optimal version uses.', 'A simulation loop that stops on a steady state.'),
      N(4, 'Makes tomorrow\'s array, next, as a copy of today.', 'Every change must be decided from today\'s values, not from values already changed today.', 'slice copies cur; changes go into next only.', 'Changing cur in place without care would let one change affect its neighbour the same day.', 'Double buffering: read the old state, write the new one.'),
      N(5, 'Visits every inner position i.', 'The first and last values never change, so they are skipped.', 'i runs from 1 to length - 2.', 'Visiting the ends too would need special cases for missing neighbours.', 'A pass over the interior of an array.'),
      N(6, 'Checks whether today\'s value is smaller than both neighbours.', 'A valley rises by one the next day.', 'Both neighbours are read from cur, today\'s array.', 'Reading the neighbours from next would mix today and tomorrow.', 'Spotting a local minimum.'),
      N(7, 'Raises tomorrow\'s value at i by one.', 'The valley rule says it grows by one.', 'next[i] grows; cur[i] stays for the other comparisons.', 'Changing cur[i] here would mislead the check at i + 1.', 'Writing into the next state of a simulation.'),
      N(8, 'Otherwise checks whether today\'s value is larger than both neighbours.', 'A peak sinks by one the next day.', 'Taken only when the valley test failed; neighbours read from cur.', 'Two independent ifs work too, since a value cannot be both a peak and a valley.', 'Spotting a local maximum.'),
      N(9, 'Lowers tomorrow\'s value at i by one.', 'The peak rule says it shrinks by one.', 'next[i] shrinks; cur[i] stays as it was.', 'Changing cur[i] here would mislead the check at i + 1.', 'Writing into the next state of a simulation.'),
      N(12, 'Checks whether tomorrow is exactly the same as today.', 'If a whole day changes nothing, no later day will either.', 'Both arrays are joined into text and compared.', 'A changed flag set on lines 7 and 9 saves this full comparison.', 'Detecting a fixed point.'),
      N(13, 'Returns today\'s array as the final answer.', 'It is stable: applying the rule leaves it unchanged.', 'cur and next are equal here; either could be returned.', 'Returning next is the same values in a different array.', 'The end of a simulation at a steady state.'),
      N(15, 'Moves on: tomorrow becomes today.', 'The next day must start from the changed values.', 'cur now points at the next array.', 'Copying next into cur element by element does the same with more work.', 'Swapping buffers between simulation steps.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n)', reason: 'Each of the m days costs O(n) for the pass, the copy and the comparison; one extra array of n values is kept per day.' },
  },
  optimal: {
    name: 'Update in place, remembering the old left value',
    idea: 'Change the array in place. The only problem is that when position i is decided, position i - 1 may already have changed today, so keep its old value in prev before overwriting. A changed flag records whether anything moved, so no comparison of whole arrays is needed.',
    watch: ['a', 'changed', 'prev', 'i', 'old'],
    listing: `function solve({ arr }) {
  const a = arr.slice();
  let changed = true;
  while (changed) {
    changed = false;
    let prev = a[0];
    for (let i = 1; i < a.length - 1; i++) {
      const old = a[i];
      if (old < prev && old < a[i + 1]) {
        a[i]++;
        changed = true;
      } else if (old > prev && old > a[i + 1]) {
        a[i]--;
        changed = true;
      }
      prev = old;
    }
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Copies the input into a, which is changed in place.', 'The caller\'s array should stay as it was.', 'slice with no arguments copies the whole array.', 'Changing arr itself would save the copy but surprise the caller.', 'Taking a working copy before a simulation.'),
      N(3, 'Sets changed to true so the first day runs.', 'Nothing is known about the array yet, so at least one day must be tried.', 'The flag is reset at the start of every day.', 'A do-while would say this directly; the listing rules forbid it.', 'Priming a loop that must run once.'),
      N(4, 'Runs another day while the last day changed something.', 'A day with no change means the array has settled.', 'The flag is the whole condition.', 'Comparing copies of the array (the brute force) costs a copy per day.', 'Repeating until a fixed point.'),
      N(5, 'Clears the flag at the start of the day.', 'It turns true only if this day changes a value.', 'A plain assignment.', 'Counting changes would also work; only "any or none" matters.', 'Resetting a per-round change flag.'),
      N(6, 'Remembers the first value as the left neighbour, prev.', 'prev must always hold today\'s old value of position i - 1.', 'The first value never changes, so a[0] is already right.', 'Reading a[i - 1] directly would see the value already changed today.', 'Keeping the old value of a cell about to be overwritten.'),
      N(7, 'Visits every inner position i.', 'The first and last values never change.', 'i runs from 1 to length - 2.', 'Visiting the ends would need special cases for missing neighbours.', 'A pass over the interior of an array.'),
      N(8, 'Saves today\'s value at i in old.', 'After a[i] changes, the next position still needs today\'s value as its left neighbour.', 'old is copied before any change to a[i].', 'A full copy of the array per day is the brute force way to keep it.', 'Saving a value before overwriting it in place.'),
      N(9, 'Checks whether old is smaller than both neighbours.', 'A valley rises by one.', 'prev is today\'s left value; a[i + 1] has not been touched yet today.', 'Using a[i - 1] here could read a value changed one step ago.', 'Spotting a local minimum during an in-place pass.'),
      N(10, 'Raises the value at i by one.', 'The valley rule says it grows by one.', 'a[i] changes in place; old keeps today\'s value.', 'Writing to a second array is the brute force.', 'Applying a change in place.'),
      N(11, 'Notes that this day changed something.', 'Another day must run to see whether more changes follow.', 'changed becomes true.', 'Counting changes is not needed; one is enough.', 'Recording that a round made progress.'),
      N(12, 'Otherwise checks whether old is larger than both neighbours.', 'A peak sinks by one.', 'Taken only when the valley test failed; prev and a[i + 1] are today\'s values.', 'Two independent ifs work too, since no value is both a peak and a valley.', 'Spotting a local maximum during an in-place pass.'),
      N(13, 'Lowers the value at i by one.', 'The peak rule says it shrinks by one.', 'a[i] changes in place; old keeps today\'s value.', 'Writing to a second array is the brute force.', 'Applying a change in place.'),
      N(14, 'Notes that this day changed something.', 'Another day must run to see whether more changes follow.', 'changed becomes true.', 'Counting changes is not needed; one is enough.', 'Recording that a round made progress.'),
      N(16, 'Passes today\'s value at i on as the next left neighbour.', 'Position i + 1 must compare with the value i had before today\'s change.', 'prev takes old, not a[i].', 'prev = a[i] would hand on the changed value: the classic bug.', 'Carrying the old value along an in-place scan.'),
      N(19, 'Returns the settled array.', 'A whole day passed with no change, so the rule leaves it as it is.', 'a holds the final values.', 'Returning the number of days would answer a different question.', 'The end of a simulation at a steady state.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'Each of the m days is one O(n) pass; besides the result copy only prev, old and the flag are kept.' },
  },
  teaching: {
    statement: 'Start with an array of whole numbers. Each day, every value except the first and the last is updated from the previous day\'s array: a value smaller than both of its neighbours goes up by one, and a value larger than both goes down by one; all other values stay. Repeat day after day until a day changes nothing, and return the array at that point.',
    inputFormat: 'arr: at least three positive whole numbers.',
    outputFormat: 'The final array, values separated by commas.',
    intuition: 'Valleys fill up and peaks wear down one step per day, so the array settles. The only care needed is that every change on a day is decided from that day\'s starting values, not from values already changed earlier in the same day.',
    bruteForce: 'Write each day into a fresh copy and compare it with the old array: O(n·m) time for m days, O(n) extra memory.',
    optimal: 'Change values in place, carrying the previous position\'s old value in a variable, and stop when a day changes nothing: O(n·m) time, O(1) extra memory.',
    edgeCases: ['An array that is already stable (for example all equal, or always increasing) → returned after one day with no change.', 'Exactly three values → only the middle one can change.', 'The first and last values never change, whatever their neighbours are.', 'Equal neighbours are neither a peak nor a valley: the comparison is strict.'],
    mistakes: ['Updating in place and then comparing with the neighbour that was already changed today.', 'Changing the first or last value.', 'Using <= or >= so plateaus keep changing and the loop never ends.'],
    hints: ['When you decide position i, which value of position i - 1 should you compare with: today\'s start, or the one you may have just written?', 'How do you know the array has settled?'],
    interview: 'State the "decide from yesterday\'s array" rule out loud, then show the in-place version with a saved previous value. Note that the number of days is bounded by the value range, so the loop always ends.',
  },
  examples: [
    { name: 'A valley fills up', raw: { arr: '6, 2, 3, 4' }, why: 'Day 1: 2 is a valley and rises to 3; nothing else moves on day 2, giving 6, 3, 3, 4.' },
    { name: 'Neighbours change the same day', raw: { arr: '1, 6, 3, 4, 3, 5' }, why: 'The peak 6 and the valley 3 next to it both move on day 1; each must be judged from the old values. The answer is 1, 4, 4, 4, 4, 5.' },
    { name: 'Already stable', raw: { arr: '2, 2, 2' }, why: 'Equal neighbours form no peak or valley, so the first day changes nothing.' },
    { name: 'Long slide down', raw: { arr: '1, 9, 1, 5' }, why: 'The peak 9 sinks one per day while the valley at index 2 rises, over several days.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, MAX_LEN);
    const hi = rand() < 0.5 ? 6 : MAX_VAL;
    return { arr: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
