import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly goodNumbers: number[];
}

const header = solveNote(
  'returns the length of the longest run of neighbouring entries that are all good numbers',
  'nums and goodNumbers',
  'A plain function fits: two lists go in and one length comes out.',
  'Longest-streak questions: most days in a row on target, longest stretch of valid readings.',
);

export const maximumConsecutiveGoodNumbers = problem<In, number>({
  id: 'maximum-consecutive-good-numbers',
  title: 'Maximum Consecutive Good Numbers',
  source: restCredit(826, 'Maximum Consecutive Good Numbers', [tufPage('maximum-consecutive-good-numbers', 'Maximum Consecutive Good Numbers')]),
  family: 'hashing',
  catalogueIds: ['t0826'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 10 of them.' },
    { name: 'goodNumbers', label: 'Good numbers', hint: 'Whole numbers from -20 to 20, separated by commas. 1 to 6 of them.' },
  ],
  limits: '1–10 numbers and 1–6 good numbers, all from -20 to 20. (The original allows 100,000 of each, from -10,000 to 10,000; ten keep every run visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -20, hi: 20 });
    if (!a.ok) return a;
    const g = intList(raw['goodNumbers'], 'goodNumbers', { min: 1, max: 6, lo: -20, hi: 20 });
    if (!g.ok) return g;
    return { ok: true, input: { nums: a.input, goodNumbers: g.input } };
  },
  oracle({ nums, goodNumbers }) {
    const marks = nums.map((x) => (goodNumbers.indexOf(x) >= 0 ? 'g' : 'b')).join('');
    return Math.max(0, ...marks.split('b').map((part) => part.length));
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    const n = input.nums.length;
    const i = v['i'];
    if (typeof i === 'number' && i < n) {
      marks['i'] = i;
      const j = v['j'];
      if (typeof j === 'number') {
        if (j < n) marks['j'] = j;
        if (j > i) range = [i, j - 1];
      }
      const run = v['run'];
      if (typeof run === 'number' && run > 0 && typeof j !== 'number') range = [i - run + 1, i];
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Walk a run from every start',
    idea: 'For each start i, walk j forward while nums[j] is in the good list, checking the list by scanning it. The length of that walk is the run starting at i; keep the longest. Up to n starts, each walking up to n entries and scanning m good numbers.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ nums, goodNumbers }) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j < nums.length && goodNumbers.includes(nums[j])) {
      j++;
    }
    best = Math.max(best, j - i);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the longest run found so far at 0.', 'If no entry is good, the answer stays 0.', 'It only grows through Math.max below.', 'Starting at -1 would report "no run" with the wrong value.', 'Keeping the largest value found while scanning.'),
      N(3, 'Picks every possible start index i of a run.', 'The longest run could start anywhere.', 'i runs over every index from 0 to n - 1.', 'Starting only after a bad entry is the faster idea used later.', 'Enumerating runs by their first index.'),
      N(4, 'Starts the walking index j at the run\'s start.', 'The run from i is measured by how far j gets.', 'j - i will be the run\'s length when the walk stops.', 'A separate length counter would work but duplicates j.', 'A second pointer that measures a stretch.'),
      N(5, 'Repeats while j is inside the array and nums[j] is good.', 'The run continues exactly as long as entries are good.', 'includes scans the good list; the bounds test comes first.', 'A Set would make each lookup O(1) instead of O(m).', 'Walking forward while a condition holds.'),
      N(6, 'Moves j one entry further along the run.', 'nums[j] was good, so the run is one longer.', 'j grows by one with the increment operator.', 'Counting a separate length would duplicate what j already says.', 'Advancing a scanning pointer.'),
      N(8, 'Keeps the larger of the best so far and this run\'s length.', 'The answer is the longest run from any start.', 'The run from i covers j - i entries; 0 if nums[i] is bad.', 'Writing j - i + 1 would be one too long.', 'Tracking a running maximum over candidates.'),
      N(10, 'Returns the longest run of good entries.', 'Every start has had its run measured.', 'best holds the answer, or 0 when nothing is good.', 'Returning j - i would give only the last run.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²·m)', space: 'O(1)', reason: 'Each of n starts may walk n entries, and each step scans m good numbers; only counters are kept.' },
  },
  optimal: {
    name: 'One pass with a set and a run counter',
    idea: 'Put the good numbers in a set so each lookup is O(1). Walk the array once: a good entry makes the current run one longer, a bad entry resets it to 0. The longest run seen along the way is the answer.',
    watch: ['good', 'i', 'run', 'best'],
    listing: `function solve({ nums, goodNumbers }) {
  const good = new Set(goodNumbers);
  let run = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    if (good.has(nums[i])) {
      run++;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts the good numbers into a set.', 'Every entry of nums is looked up once, so lookups must be fast.', 'new Set gives O(1) has() and drops repeated good numbers.', 'Scanning the list each time costs O(m) per entry.', 'Turning a list into a lookup table.'),
      N(3, 'Starts the current run length at 0.', 'No good entry has been seen yet.', 'It counts good entries in a row ending at the current index.', 'Storing run start indexes works but needs a subtraction.', 'The running length of a streak.'),
      N(4, 'Starts the longest run found so far at 0.', 'If nothing is good, the answer stays 0.', 'It only grows through Math.max inside the loop.', 'Taking a max over a list of all runs stores more.', 'Keeping the largest value found while scanning.'),
      N(5, 'Visits every entry once, by index i.', 'Each entry either extends the streak or breaks it.', 'i runs from 0 to n - 1.', 'Restarting a scan at every index is the brute force.', 'A single pass over an array.'),
      N(6, 'Checks whether nums[i] is a good number.', 'Good entries extend the run, others end it.', 'good.has looks the value up in O(1) time.', 'goodNumbers.includes would scan the list every time.', 'Membership tests against a set.'),
      N(7, 'Makes the current run one longer.', 'nums[i] is good and continues the streak.', 'run grows by one with the increment operator.', 'Recounting the run backwards from i repeats work.', 'Extending a streak.'),
      N(8, 'Keeps the larger of the best so far and the current run.', 'The longest run may end right here.', 'Math.max compares the two lengths and keeps the bigger one.', 'Updating only when a run breaks misses a run at the very end.', 'Tracking a running maximum over candidates.'),
      N(10, 'Resets the current run to 0.', 'A bad entry breaks the streak; the next run starts after it.', 'Plain assignment wipes the old length.', 'Leaving run alone would join runs across a bad entry.', 'Resetting a streak counter.'),
      N(13, 'Returns the longest run of good entries.', 'Every entry has been visited once.', 'best holds the answer, or 0 when nothing is good.', 'Returning run would give only the streak at the end.', 'The end of a single-pass scan.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Building the set reads m good numbers once, then one pass reads n entries; the set holds up to m values.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers nums and a list goodNumbers. An entry of nums is good when its value appears anywhere in goodNumbers. Return the length of the longest stretch of neighbouring entries of nums that are all good, or 0 if no entry is good.',
    inputFormat: 'nums: the list of whole numbers. goodNumbers: the list of good values (repeats are allowed and change nothing).',
    outputFormat: 'One number: the length of the longest run of good entries.',
    intuition: 'This is "longest streak": walk once, grow a counter on good entries, reset it on bad ones. The only trap is the lookup, which must be a set so each check is O(1).',
    bruteForce: 'From each start, walk forward while entries are in the good list (scanning the list each time): O(n²·m) time, O(1) memory.',
    optimal: 'A set of good numbers and one pass with a run counter: O(n + m) time, O(m) memory.',
    edgeCases: ['A single entry → 1 if it is good, else 0.', 'No entry is good → 0.', 'Every entry is good → the whole length.', 'With 100,000 numbers in each list, scanning goodNumbers for every entry is too slow.'],
    mistakes: ['Looking up goodNumbers with a list scan inside the loop, making it O(n·m).', 'Updating best only when a run breaks, which misses a run that reaches the end.', 'Forgetting to reset the run after a bad entry.'],
    hints: ['If you know the current streak length, what happens to it on a good entry, and on a bad one?', 'How can you check "is this value good?" in constant time?'],
    interview: 'Name the streak pattern and the set lookup together; say why best is updated on every good entry rather than when a run ends.',
  },
  examples: [
    { name: 'Three in a row', raw: { nums: '7, -1, 3, 7, 3, 0, 7', goodNumbers: '3, 7' }, why: 'Runs of good entries have lengths 1, 3 and 1; the middle run 3, 7, 3 wins: answer 3.' },
    { name: 'Nothing is good', raw: { nums: '1, 2', goodNumbers: '5' }, why: 'Neither entry is in the good list, so every run is empty: answer 0.' },
    { name: 'One number', raw: { nums: '4', goodNumbers: '4' }, why: 'The smallest case: the single entry is good, so the answer is 1.' },
    { name: 'All good, negatives', raw: { nums: '-2, -2, 5', goodNumbers: '5, -2, 9' }, why: 'Every entry is good, so the run reaches the end of the array: answer 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, -4, 4));
    const m = randInt(rand, 1, 6);
    const good = Array.from({ length: m }, () => randInt(rand, -4, 4));
    return { nums: nums.join(', '), goodNumbers: good.join(', ') };
  },
});
