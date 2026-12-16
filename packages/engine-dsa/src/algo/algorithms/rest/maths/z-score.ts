import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly marks: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest x such that at least x subjects have marks of x · k or more',
  'marks and k',
  'A plain function: the answer comes from counting, nothing needs a class.',
  'Index-style scores such as the h-index, where a number must be backed by that many items.',
);

export const zScore = problem<In, number>({
  id: 'z-score',
  title: 'Z-Score',
  source: restCredit(715, 'Z-Score', [page('TakeUForward practice page: "Z-Score"', 'https://takeuforward.org/practice/dsa/z-score')]),
  family: 'math',
  catalogueIds: ['t0715'],
  fields: [
    { name: 'marks', label: 'Marks per subject', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Step k', hint: 'A whole number from 1 to 100. Score x needs x subjects at x · k or more.' },
  ],
  limits: '1–10 subjects, marks 0–100, k from 1 to 100. (The original allows up to 100,000 subjects; ten keeps the brute force readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['marks'], 'marks', { min: 1, max: 10, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 100);
    if (!k.ok) return k;
    return { ok: true, input: { marks: a.input, k: k.input } };
  },
  oracle({ marks, k }) {
    for (let x = marks.length; x > 0; x--) {
      if (marks.filter((m) => m >= x * k).length >= x) return x;
    }
    return 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['bucket'])) {
      const marks: Record<string, number> = {};
      if (typeof v['x'] === 'number' && v['x'] < v['bucket'].length) marks['x'] = v['x'];
      if (typeof v['level'] === 'number' && v['x'] === undefined) marks['level'] = v['level'];
      return arrayViz(v['bucket'] as number[], { marks, highlight: Object.values(marks) });
    }
    if (Array.isArray(v['sorted'])) {
      const x = typeof v['x'] === 'number' ? v['x'] : 0;
      const marks: Record<string, number> = {};
      if (x < v['sorted'].length) marks['x'] = x;
      return arrayViz(v['sorted'] as number[], { marks, highlight: Object.values(marks), settled: Array.from({ length: x }, (_, i) => i) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] < input.marks.length) marks['j'] = v['j'];
    return arrayViz(input.marks, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every x and count',
    idea: 'For each candidate x from 1 to n, count the subjects scoring at least x · k, and remember x whenever that count reaches x. No x above n can work, since there are only n subjects. Simple, but each candidate rescans all marks: n² work.',
    watch: ['x', 'j', 'count', 'best'],
    listing: `function solve({ marks, k }) {
  const n = marks.length;
  let best = 0;
  let count = 0;
  for (let x = 1; x <= n; x++) {
    count = 0;
    for (let j = 0; j < n; j++) {
      if (marks[j] >= x * k) {
        count += 1;
      }
    }
    if (count >= x) {
      best = x;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of subjects n.', 'No score above n is possible: it would need more subjects than exist.', 'marks.length, at least 1.', 'Trying x up to 100 would waste passes that always fail.', 'Bounding a search by a counting argument.'),
      N(3, 'Starts the answer at 0.', 'x = 0 always qualifies: zero subjects are needed.', 'Raised whenever a larger x qualifies.', 'Starting at -1 would need a special case; 0 is the true floor.', 'A running best with a safe default.'),
      N(4, 'Declares count, the number of subjects passing the current bar.', 'Kept outside the loop so each step shows it.', 'Reset at the start of each candidate.', 'A const inside the loop would hide it from the trace.', 'Counters reused across passes.'),
      N(5, 'Tries each candidate score x from 1 to n.', 'Every possible score is checked directly.', 'x grows by one each pass.', 'Because the test is monotone, a binary search over x would also work.', 'Exhaustive search over a small range.'),
      N(6, 'Resets the count for this x.', 'Each candidate has its own bar x · k.', 'count is set back to 0.', 'Forgetting it adds counts from the previous candidate.', 'Resetting per-pass state.'),
      N(7, 'Looks at every subject j.', 'Each subject either clears the bar or not.', 'j runs over all n marks.', 'Sorting first would let the scan stop early.', 'A full scan per candidate.'),
      N(8, 'Checks whether subject j clears the bar x · k.', 'Only those subjects support score x.', 'Marks equal to the bar count ("at least").', 'Using > would wrongly drop marks exactly on the bar.', 'Filtering by a threshold.'),
      N(9, 'Counts subject j.', 'One more subject supports x.', 'count grows by one.', 'Collecting the subjects in a list is unnecessary.', 'Counting matches.'),
      N(12, 'Checks whether enough subjects clear the bar.', 'Score x needs at least x of them.', 'count >= x, with ties allowed.', 'Requiring exactly x would miss scores with extra support.', 'Testing the defining condition.'),
      N(13, 'Records x as the best score so far.', 'Candidates rise, so the last one that passes is the largest.', 'A plain assignment.', 'Math.max is equivalent here.', 'Updating a running maximum.'),
      N(16, 'Returns the largest qualifying x.', 'All candidates from 1 to n have been tried.', 'best is 0 when none passed.', 'Returning -1 would contradict x = 0 always qualifying.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n candidate scores, each recounting all n subjects; only a counter and the best score are stored.' },
  },
  better: {
    name: 'Sort high to low, then walk',
    idea: 'Sort the marks from highest to lowest. Score x + 1 works exactly when the (x + 1)-th highest mark is at least (x + 1) · k, because then the top x + 1 subjects all clear the bar. Walk down the sorted list while that holds; where it stops is the answer.',
    watch: ['sorted', 'x'],
    listing: `function solve({ marks, k }) {
  const sorted = [...marks].sort((a, b) => b - a);
  let x = 0;
  while (x < sorted.length && sorted[x] >= (x + 1) * k) {
    x += 1;
  }
  return x;
}`,
    notes: [
      header,
      N(2, 'Copies the marks and sorts them from highest to lowest.', 'Then the top x subjects are simply the first x entries.', 'The comparator b - a sorts numbers in descending order.', 'The default sort compares text, putting 100 before 45 but 9 after 80.', 'Sorting to turn a count into a position.'),
      N(3, 'Starts x at 0, the score that always holds.', 'x counts how many top subjects have cleared their bar so far.', 'It rises by one per passing subject.', 'Starting at 1 would skip checking the first subject.', 'A pointer that doubles as the answer.'),
      N(4, 'Continues while the next subject clears the bar for score x + 1.', 'If the (x + 1)-th best mark reaches (x + 1) · k, so do all the marks above it.', 'Stops at the end of the list or at the first failure.', 'Scanning on after a failure is useless: later marks are smaller and bars higher.', 'Walking a monotone condition.'),
      N(5, 'Raises the score by one.', 'Score x + 1 is now proven.', 'x grows by one after each success.', 'Storing a separate answer variable is unnecessary.', 'Advancing while a condition holds.'),
      N(7, 'Returns x, the largest proven score.', 'The next score failed or every subject passed.', 'x is between 0 and n.', 'Returning x - 1 would be an off-by-one.', 'Ending a monotone walk.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the walk then visits each subject at most once. The sorted copy takes n slots.' },
  },
  optimal: {
    name: 'Count subjects per level',
    idea: 'A mark m clears the bar for every x up to floor(m / k). Put each subject in the bucket of that level (capped at n, since no score exceeds n). Then sweep x from n down, adding bucket counts: the running total is exactly the number of subjects at level x or more. The first x where that total reaches x is the answer.',
    watch: ['level', 'bucket', 'x', 'atLeast'],
    listing: `function solve({ marks, k }) {
  const n = marks.length;
  const bucket = new Array(n + 1).fill(0);
  let level = 0;
  for (const m of marks) {
    level = Math.min(n, Math.floor(m / k));
    bucket[level] += 1;
  }
  let atLeast = 0;
  for (let x = n; x >= 1; x--) {
    atLeast += bucket[x];
    if (atLeast >= x) {
      return x;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Stores the number of subjects n.', 'Scores above n are impossible, so n bounds the buckets.', 'marks.length, at least 1.', 'Using 100 buckets would also work since marks are at most 100.', 'Bounding a counting array.'),
      N(3, 'Makes n + 1 empty buckets, levels 0 to n.', 'bucket[x] will count subjects whose best supported score is x.', 'An array of zeros.', 'A Map would work but an array indexed by level is simpler.', 'Counting sort style buckets.'),
      N(4, 'Declares level, the bucket of the current subject.', 'Kept outside the loop so each step shows it.', 'Set once per subject.', 'Computing it inline in the next line hides the value.', 'Loop variables shown in a trace.'),
      N(5, 'Visits each subject\'s mark m.', 'Every subject goes into exactly one bucket.', 'A for-of loop over the marks.', 'An index loop works equally well.', 'One pass to build counts.'),
      N(6, 'Computes the highest score this mark supports, capped at n.', 'm ≥ x · k exactly when x ≤ floor(m / k).', 'Math.floor of the division, then Math.min with n.', 'Without the cap a mark of 100 with k = 1 would index past the array.', 'Mapping a value to a level.'),
      N(7, 'Counts the subject in its bucket.', 'Buckets add up to "how many subjects reach each level".', 'bucket[level] grows by one.', 'Storing the marks themselves is unnecessary.', 'Building a histogram.'),
      N(9, 'Starts the running total of subjects at the current level or above.', 'Sweeping from the top, it grows as levels are added.', 'atLeast starts at 0 before any level.', 'A suffix-sum array would store every total; one number is enough.', 'Running suffix sums.'),
      N(10, 'Sweeps x from n down to 1.', 'The first x that works from the top is the largest one.', 'x shrinks by one each pass.', 'Sweeping upward would need to remember the last success.', 'Searching from the high end for a maximum.'),
      N(11, 'Adds the subjects whose level is exactly x.', 'Now atLeast counts subjects with level x or more, i.e. marks ≥ x · k.', 'atLeast grows by bucket[x].', 'Recounting from scratch would cost O(n) per x.', 'Accumulating a suffix sum.'),
      N(12, 'Checks whether at least x subjects reach level x.', 'That is the definition of score x.', 'atLeast >= x, with ties allowed.', 'Using > would miss scores backed by exactly x subjects.', 'Testing the defining condition.'),
      N(13, 'Returns x, the largest score that holds.', 'Every larger x was already checked and failed.', 'Stops the sweep at once.', 'Continuing down would only find smaller scores.', 'Early exit from a top-down search.'),
      N(16, 'Returns 0: no positive score is supported.', 'Every subject is below even the first bar k.', 'Reached only when all marks are below k.', 'Returning -1 would ignore that x = 0 always holds.', 'The default after a failed search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass fills n + 1 buckets and one sweep reads them; the buckets take n + 1 slots.' },
  },
  teaching: {
    statement: 'A student has marks in n subjects and a step value k. Their Z-score is the largest whole number x such that at least x subjects have a mark of x · k or more. (x = 0 always qualifies.) Return the Z-score.',
    inputFormat: 'marks: the marks per subject, whole numbers 0 to 100. k: a whole number from 1 to 100.',
    outputFormat: 'One whole number: the largest qualifying x, from 0 to n. The answer is an integer, so no rounding or decimal formatting is involved.',
    intuition: 'Raising x raises the bar x · k and so can only lower the number of subjects clearing it, while the number needed, x, goes up. Once x fails, every larger x fails too, so the answer is the point where the two cross.',
    bruteForce: 'For each x from 1 to n, count the marks at least x · k and keep the largest x whose count reaches x: O(n²).',
    optimal: 'Bucket each subject by floor(mark / k), capped at n; sweep levels from n down keeping a running count, and return the first level whose count reaches it: O(n) time, O(n) memory. Sorting and walking is the O(n log n) middle step.',
    edgeCases: ['A single subject (n = 1): the answer is 1 if its mark is at least k, else 0.', 'k = 1: the bar for x is just x, so it behaves like an h-index.', 'All marks below k: the answer is 0.', 'Marks far above the bars are capped at level n, since the score can never exceed n.'],
    mistakes: ['Using "greater than" instead of "at least" for the mark or for the count.', 'Letting x go past n, or forgetting to cap the bucket index at n.', 'Sorting numbers with the default text sort.', 'Returning -1 when nothing positive works, instead of 0.'],
    hints: ['If score x fails, can score x + 1 succeed?', 'For a given mark m, which scores does it help? Can you describe them with one number?'],
    interview: 'Notice the h-index shape: the condition is monotone in x. Give the n² count, then sort-and-walk, then the bucket count with the cap at n for linear time.',
  },
  examples: [
    { name: 'Score three', raw: { marks: '70, 45, 90, 30, 60', k: '20' }, why: 'Three marks reach 60 (score 3), but only one reaches 80, so 4 fails: the answer is 3.' },
    { name: 'Nothing clears the first bar', raw: { marks: '3, 5, 8', k: '10' }, why: 'Every mark is below k, so only x = 0 holds.' },
    { name: 'One subject, k = 1', raw: { marks: '100', k: '1' }, why: 'The smallest case: one subject at 100 supports score 1, the most n = 1 allows.' },
    { name: 'High marks capped at n', raw: { marks: '100, 0, 100, 40', k: '1' }, why: 'Levels 100 and 40 are capped at 4; three subjects reach 3 but only three reach 4, so the answer is 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const k = rand() < 0.3 ? 1 : randInt(rand, 1, rand() < 0.5 ? 30 : 100);
    const marks = Array.from({ length: n }, () => randInt(rand, 0, 100));
    return { marks: marks.join(', '), k: S(k) };
  },
});
