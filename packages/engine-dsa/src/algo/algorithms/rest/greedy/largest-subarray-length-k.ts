import { err } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 10;

const header = solveNote(
  'returns the length-k run of neighbouring entries that is largest when runs are compared entry by entry from the left',
  'nums and k',
  'A plain function is enough: the array is only read and one slice of it comes back.',
  'Picking the best fixed-size window, such as the k consecutive days that rank highest in dictionary order.',
);

export const largestSubarrayLengthK = problem<In, number[]>({
  id: 'largest-subarray-length-k',
  title: 'Largest Subarray Length K',
  source: restCredit(546, 'Largest Subarray Length K', [
    tufPage('largest-subarray-length-k', 'Largest Subarray Length K'),
    doocs(1708, 'Largest Subarray Length K'),
    leetcode('largest-subarray-length-k', 1708, 'Largest Subarray Length K'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0546'],
  fields: [
    { name: 'nums', label: 'Values', hint: `Different whole numbers from 1 to 1000, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'k', label: 'Length k', hint: 'A whole number from 1 up to how many values there are.' },
  ],
  limits: `1–${S(MAX_N)} different values, each 1–1000; k from 1 to the number of values. (The original allows 100,000 values up to 10^9; ten keep every window visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    if (new Set(a.input).size !== a.input.length) return err('nums', 'The values must all be different.');
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const windows: number[][] = [];
    for (let st = 0; st + k <= nums.length; st++) windows.push(nums.slice(st, st + k));
    windows.sort((x, y) => {
      for (let q = 0; q < k; q++) if ((x[q] ?? 0) !== (y[q] ?? 0)) return (x[q] ?? 0) - (y[q] ?? 0);
      return 0;
    });
    return windows[windows.length - 1] ?? [];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.nums.length;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['s'] === 'number' && v['s'] < n) marks['s'] = v['s'];
    if (typeof v['s'] === 'number' && typeof v['t'] === 'number' && v['s'] + v['t'] < n) marks['s + t'] = v['s'] + v['t'];
    const best = typeof v['best'] === 'number' ? v['best'] : 0;
    const cur = typeof v['s'] === 'number' ? v['s'] : null;
    const range: [number, number] | null = cur !== null && cur + input.k <= n ? [cur, cur + input.k - 1] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range, best: [best, Math.min(n - 1, best + input.k - 1)] });
  },
  brute: {
    name: 'Compare every window with the best one, entry by entry',
    idea: 'Line up each window of length k against the best window so far and walk both from the left until they differ; the window with the larger entry at that spot wins. This is the plain dictionary-order comparison and does not use the fact that the values are all different.',
    watch: ['s', 't', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let s = 1; s + k <= nums.length; s++) {
    for (let t = 0; t < k; t++) {
      if (nums[s + t] !== nums[best + t]) {
        if (nums[s + t] > nums[best + t]) best = s;
        break;
      }
    }
  }
  return nums.slice(best, best + k);
}`,
    notes: [
      header,
      N(2, 'Starts best, the start of the best window so far, at 0.', 'The first window is the best one seen before any comparison.', 'Only the start index is stored; the window is nums[best .. best + k - 1].', 'Copying the window each time costs O(k) per change.', 'A running best kept as an index.'),
      N(3, 'Tries every other window start s.', 'Every window of length k is a candidate; the last start is n - k.', 's + k <= n keeps the window inside the array.', 'Using s < n would run windows off the end.', 'Enumerating fixed-size windows.'),
      N(4, 'Walks the two windows side by side, offset t.', 'Dictionary order is decided at the first offset where they differ.', 't runs from 0 to k - 1.', 'Building both windows as arrays first would copy for nothing.', 'Comparing two sequences entry by entry.'),
      N(5, 'Checks whether the entries at offset t differ.', 'Equal entries say nothing; the first different pair decides.', 'Compares nums[s + t] with nums[best + t].', 'Comparing joined strings would order numbers as text (9 after 10).', 'Finding the first difference.'),
      N(6, 'Makes s the best start if its entry is the larger one.', 'At the first difference, the larger entry means the larger window.', 'A single comparison; best moves only on a win.', 'Using >= has no effect here since the entries differ.', 'Deciding a dictionary-order comparison.'),
      N(7, 'Stops comparing these two windows.', 'The first difference has settled the comparison; later entries do not matter.', 'break leaves the offset loop.', 'Carrying on could wrongly overrule the result.', 'Ending a comparison at its first difference.'),
      N(11, 'Returns the best window.', 'Every window has been compared with the running best.', 'slice copies k entries starting at best.', 'Returning best alone would give an index, not the array asked for.', 'Reading off a result kept as an index.'),
    ],
    complexity: { time: 'O((n - k + 1) · k)', space: 'O(k)', reason: 'In general each of the n - k + 1 windows may need up to k entry comparisons; only the returned slice takes extra memory.' },
  },
  optimal: {
    name: 'Largest first entry among the valid starts',
    idea: 'Because all values are different, two windows always differ at their very first entry, so the window that starts with the largest value wins. Only starts 0 to n - k leave room for k entries, so find the largest value in that range and return the window starting there.',
    watch: ['i', 'best'],
    listing: `function solve({ nums, k }) {
  let best = 0;
  for (let i = 1; i <= nums.length - k; i++) {
    if (nums[i] > nums[best]) best = i;
  }
  return nums.slice(best, best + k);
}`,
    notes: [
      header,
      N(2, 'Starts best, the index of the largest valid start, at 0.', 'Index 0 is always a valid start, since k is at most n.', 'Only an index is kept.', 'Starting at -1 would need a special first comparison.', 'A running maximum kept as an index.'),
      N(3, 'Scans the other valid starts i, from 1 to n - k.', 'A start after n - k would leave fewer than k entries, so it is not a window.', 'i <= n - k is the last start with room for k entries.', 'Scanning the whole array would pick a start too near the end.', 'Arg-max over a restricted range.'),
      N(4, 'Moves best to i if nums[i] is larger.', 'With distinct values, the larger first entry decides the comparison of the two windows.', 'One comparison per start.', 'Comparing whole windows is only needed when values can repeat.', 'Updating a running maximum.'),
      N(6, 'Returns the window that starts at best.', 'Its first entry beats every other valid start\'s first entry.', 'slice copies k entries.', 'Returning the index would not be the array asked for.', 'Reading off a result kept as an index.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over at most n - k + 1 starts with a single comparison each; apart from the k-entry answer, only one index is stored.' },
  },
  teaching: {
    statement: 'Given a list of different whole numbers and a length k, look at every run of k neighbouring entries. Compare two runs the way a dictionary compares words: at the first position where they differ, the run with the larger entry is larger. Return the largest run.',
    inputFormat: 'nums: a list of different positive whole numbers. k: a whole number from 1 to the length of nums.',
    outputFormat: 'A list of k numbers: the largest run of k neighbouring entries, in the order they appear.',
    intuition: 'Since no two values repeat, any two runs already differ at their first entry. So the whole comparison collapses to "which run starts with the biggest value", restricted to starts that leave room for k entries.',
    bruteForce: 'Compare every window with the best one entry by entry and keep the winner: O((n - k + 1) · k) in general.',
    optimal: 'Find the largest value among nums[0 .. n - k] and return the k entries starting there: O(n) time, O(1) extra space.',
    edgeCases: ['k = n: there is only one window, the whole list.', 'k = 1: the answer is the largest single value.', 'The overall maximum sits too close to the end to start a window, so a smaller start must be used.', 'Values up to 10^9 fit easily; nothing is added, so there is no overflow.'],
    mistakes: ['Searching for the maximum over the whole array, including starts with fewer than k entries after them.', 'Comparing windows by their sums instead of entry by entry.', 'Returning the start index instead of the window.'],
    hints: ['Two windows with all-different values: at which position do they first differ?', 'Which starting positions can actually hold k entries?'],
    interview: 'Point out that distinctness is what reduces the comparison to the first entry; ask what changes if values may repeat (then compare windows in full, or use a suffix-array-style approach).',
  },
  examples: [
    { name: 'Maximum too near the end', raw: { nums: '14, 3, 27, 8, 41, 6', k: '3' }, why: '41 cannot start a window of three, so the best start is 27.' },
    { name: 'Whole list', raw: { nums: '5, 9, 2', k: '3' }, why: 'k equals the length, so the only window is the whole list.' },
    { name: 'k = 1', raw: { nums: '60, 13, 77, 25', k: '1' }, why: 'Each window is one value, so the answer is the largest value.' },
    { name: 'Later start wins', raw: { nums: '2, 11, 7, 30, 19', k: '2' }, why: 'The best start moves twice as larger first entries turn up.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pool = Array.from({ length: rand() < 0.5 ? 20 : 1000 }, (_, q) => q + 1);
    const nums: number[] = [];
    for (let q = 0; q < n; q++) nums.push(...pool.splice(randInt(rand, 0, pool.length - 1), 1));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
