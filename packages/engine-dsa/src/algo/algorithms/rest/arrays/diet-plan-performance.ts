import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly calories: number[];
  readonly k: number;
  readonly lower: number;
  readonly upper: number;
}

const header = solveNote(
  'returns the diet score: -1 for every k-day stretch eaten under lower, +1 for every one over upper',
  'calories, k, lower and upper',
  'A plain function is enough; the whole state is a running total and a score.',
  'Scoring every fixed-length period of a log: weekly spending, rolling averages, moving sums.',
);

export const dietPlanPerformance = problem<In, number>({
  id: 'diet-plan-performance',
  title: 'Diet Plan Performance',
  source: restCredit(536, 'Diet Plan Performance', [
    tufPage('diet-plan-performance', 'Diet Plan Performance'),
    doocs(1176, 'Diet Plan Performance'),
    leetcode('diet-plan-performance', 1176, 'Diet Plan Performance'),
  ]),
  family: 'array',
  catalogueIds: ['t0536'],
  fields: [
    { name: 'calories', label: 'Calories per day', hint: 'Whole numbers from 0 to 20000, separated by commas. 1 to 12 days.' },
    { name: 'k', label: 'Days per stretch k', hint: 'A whole number from 1 up to the number of days.' },
    { name: 'lower', label: 'Lower limit', hint: 'A whole number from 0 to 300000. A stretch totalling less than this loses a point.' },
    { name: 'upper', label: 'Upper limit', hint: 'A whole number from lower to 300000. A stretch totalling more than this gains a point.' },
  ],
  limits: '1–12 days, each 0–20000 calories; 1 ≤ k ≤ number of days; 0 ≤ lower ≤ upper ≤ 300000. (The original allows up to 100,000 days; twelve keeps every stretch visible.)',
  parse(raw): Parsed<In> {
    const c = intList(raw['calories'], 'calories', { min: 1, max: 12, lo: 0, hi: 20000 });
    if (!c.ok) return c;
    const k = intValue(raw['k'], 'k', 1, 12);
    if (!k.ok) return k;
    if (k.input > c.input.length) return err('k', `k = ${S(k.input)} is more than the ${S(c.input.length)} days given.`);
    const lo = intValue(raw['lower'], 'lower', 0, 300000);
    if (!lo.ok) return lo;
    const hi = intValue(raw['upper'], 'upper', 0, 300000);
    if (!hi.ok) return hi;
    if (hi.input < lo.input) return err('upper', `upper (${S(hi.input)}) must not be below lower (${S(lo.input)}).`);
    return { ok: true, input: { calories: c.input, k: k.input, lower: lo.input, upper: hi.input } };
  },
  oracle({ calories, k, lower, upper }) {
    let score = 0;
    for (let s = 0; s + k <= calories.length; s++) {
      const t = calories.slice(s, s + k).reduce((a, b) => a + b, 0);
      score += t < lower ? -1 : t > upper ? 1 : 0;
    }
    return score;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.calories.length;
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const marks: Record<string, number> = {};
    if (i !== null && i < n) marks['i'] = i;
    const range: readonly [number, number] | null = i !== null && i < n ? [Math.max(0, i - input.k + 1), i] : null;
    return arrayViz(input.calories, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Add up every stretch from scratch',
    idea: 'For each possible first day, add up the k days that follow it, then compare that total with lower and upper and adjust the score. Each stretch is summed on its own, so the work is about (n - k + 1) · k additions.',
    watch: ['i', 'j', 'total', 'points'],
    listing: `function solve({ calories, k, lower, upper }) {
  let points = 0;
  for (let i = 0; i + k <= calories.length; i++) {
    let total = 0;
    for (let j = i; j < i + k; j++) {
      total += calories[j];
    }
    if (total < lower) {
      points--;
    } else if (total > upper) {
      points++;
    }
  }
  return points;
}`,
    pic(v, input) {
      const n = input.calories.length;
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      const marks: Record<string, number> = {};
      if (i !== null && i < n) marks['i'] = i;
      if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
      const range: readonly [number, number] | null = i !== null && i + input.k <= n ? [i, i + input.k - 1] : null;
      return arrayViz(input.calories, { marks, highlight: Object.values(marks), range });
    },
    notes: [
      header,
      N(2, 'Starts the score at 0.', 'No stretch has been judged yet, so nothing has been won or lost.', 'A plain counter that may go up or down, even below zero.', 'Counting wins and losses separately and subtracting at the end gives the same answer.', 'Keeping a running tally of +1 and -1 events.'),
      N(3, 'Picks the first day of the next stretch, i.', 'Every block of k neighbouring days is judged, and each one starts at a different day.', 'i runs while a full stretch i … i + k - 1 still fits inside the list.', 'Looping i to the end would start stretches that run off the list.', 'Enumerating every fixed-length window by its start.'),
      N(4, 'Resets the total for this stretch to 0.', 'Each stretch is added up on its own, from nothing.', 'A fresh variable declared inside the outer loop.', 'Reusing the previous total is exactly the trick the faster method uses.', 'Per-window state in a nested search.'),
      N(5, 'Walks over the k days of this stretch, j.', 'All k days of the stretch belong in its total.', 'j runs from i up to, but not including, i + k.', 'calories.slice(i, i + k) with a reduce hides the same inner loop.', 'Summing a fixed-length block element by element.'),
      N(6, 'Adds day j to the stretch total.', 'The total is what gets compared with the two limits.', 'total grows by calories[j].', 'A prefix-sum array would give any block total in one subtraction.', 'Accumulating a sum inside a loop.'),
      N(8, 'Checks whether the stretch was eaten under the lower limit.', 'Falling strictly below lower costs one point.', 'A strict < comparison with lower.', 'Using <= would also punish a stretch that lands exactly on lower.', 'Judging a value against the bottom of a band.'),
      N(9, 'Takes one point away.', 'This stretch was below the lower limit.', 'points shrinks by one and may become negative.', 'Adding -1 to a separate losses counter is equivalent.', 'Recording a penalty in a running score.'),
      N(10, 'Otherwise checks whether the stretch went over the upper limit.', 'Going strictly above upper earns one point; in between earns nothing.', 'else if is only reached when the total was not below lower.', 'Two separate ifs also work, because lower ≤ upper means both cannot hold.', 'Judging a value against the top of a band.'),
      N(11, 'Adds one point to the score.', 'This stretch was above the upper limit.', 'points grows by one.', 'A wins counter subtracted from a losses counter later would do the same.', 'Recording a reward in a running score.'),
      N(14, 'Returns the final score.', 'Every stretch of k days has been judged exactly once.', 'points holds the sum of all +1 and -1 results.', 'Returning the list of per-stretch results would answer a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(1)', reason: 'There are n - k + 1 stretches and each is summed with k additions; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Slide a k-day window, keeping its total',
    idea: 'Walk the days once. Add the day that enters the window and, once the window is longer than k, take away the day that left it. From day k - 1 on, the running total is exactly the current stretch, so judge it straight away.',
    watch: ['i', 'total', 'points'],
    listing: `function solve({ calories, k, lower, upper }) {
  let points = 0;
  let total = 0;
  for (let i = 0; i < calories.length; i++) {
    total += calories[i];
    if (i >= k) {
      total -= calories[i - k];
    }
    if (i < k - 1) {
      continue;
    }
    if (total < lower) {
      points--;
    } else if (total > upper) {
      points++;
    }
  }
  return points;
}`,
    notes: [
      header,
      N(2, 'Starts the score at 0.', 'No stretch has been judged yet, so nothing has been won or lost.', 'A plain counter that may go up or down, even below zero.', 'Separate win and loss counters would give the same final number.', 'Keeping a running tally of +1 and -1 events.'),
      N(3, 'Starts the window total at 0.', 'The window is empty before the first day joins it.', 'This one number is kept equal to the sum of the days inside the window.', 'Re-adding the window every day would bring back the O(n · k) method.', 'Opening a fixed-size sliding window.'),
      N(4, 'Moves the right edge of the window to day i.', 'Each day joins the window exactly once, in order.', 'i walks from 0 to the last day.', 'A while loop with a manual i++ is the same thing.', 'Driving a sliding window from its right edge.'),
      N(5, 'Adds the day that just joined.', 'The window total must include its newest day.', 'total grows by calories[i].', 'Nothing cheaper keeps the total in step with the window.', 'Growing a sliding window by one element.'),
      N(6, 'Checks whether the window now holds more than k days.', 'Once i reaches k, the day k places back has fallen out of the stretch.', 'Compares i with k; the window holds days i - k + 1 … i once full.', 'Checking i - k >= 0 says the same thing in a longer way.', 'Deciding when a fixed window must drop its oldest element.'),
      N(7, 'Takes away the day that left the window.', 'Day i - k is no longer part of the k-day stretch ending at day i.', 'total shrinks by calories[i - k].', 'A prefix-sum array gives the same total as prefix[i + 1] - prefix[i + 1 - k].', 'Shrinking a sliding window by one element.'),
      N(9, 'Checks whether fewer than k days have been seen so far.', 'A stretch only counts once it is a full k days long.', 'Before day k - 1 the window is still filling up.', 'Starting a second loop at k - 1 after filling the window first avoids this check.', 'Skipping the warm-up of a fixed-size window.'),
      N(10, 'Skips judging this partial window.', 'A stretch shorter than k days must not change the score.', 'continue jumps straight to the next day.', 'Wrapping the judging lines in an if block does the same.', 'Leaving a loop pass early.'),
      N(12, 'Checks whether the stretch was eaten under the lower limit.', 'Falling strictly below lower costs one point.', 'A strict < comparison with lower.', 'Using <= would also punish a stretch that lands exactly on lower.', 'Judging a value against the bottom of a band.'),
      N(13, 'Takes one point away.', 'The stretch ending today was below the lower limit.', 'points shrinks by one and may become negative.', 'Adding -1 to a losses counter is equivalent.', 'Recording a penalty in a running score.'),
      N(14, 'Otherwise checks whether the stretch went over the upper limit.', 'Going strictly above upper earns one point; in between earns nothing.', 'else if is only reached when the total was not below lower.', 'Two separate ifs also work, because lower ≤ upper means both cannot hold.', 'Judging a value against the top of a band.'),
      N(15, 'Adds one point to the score.', 'The stretch ending today was above the upper limit.', 'points grows by one.', 'A wins counter subtracted from a losses counter later would do the same.', 'Recording a reward in a running score.'),
      N(18, 'Returns the final score.', 'Every full k-day stretch has been judged exactly once.', 'points holds the sum of all +1 and -1 results.', 'Returning per-stretch results would answer a different question.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day is added once and removed at most once, so there are at most 2n updates; only the total and the score are stored.' },
  },
  teaching: {
    statement: 'Someone logs how many calories they ate on each of n days. Every block of k days in a row is judged: if that block\'s total is below lower, the score drops by 1; if it is above upper, the score rises by 1; otherwise nothing happens. Blocks overlap, so a list of n days has n - k + 1 of them. Return the final score (it may be negative).',
    inputFormat: 'calories: a list of n whole numbers (0 or more). k: the block length, 1 ≤ k ≤ n. lower and upper: whole numbers with lower ≤ upper.',
    outputFormat: 'One whole number: the total score, which can be negative.',
    intuition: 'Two neighbouring blocks share k - 1 days. Moving one day to the right only adds the new day and removes the oldest one, so the block total can be updated in two steps instead of being added up again.',
    bruteForce: 'For each of the n - k + 1 starts, add up its k days and judge the total: O(n · k) time, O(1) memory.',
    optimal: 'Keep one running total for a window of k days, add the entering day and subtract the leaving one, and judge each full window: O(n) time, O(1) memory.',
    edgeCases: ['k = 1: every single day is its own block.', 'k = n: there is exactly one block, the whole list.', 'A total equal to lower or to upper scores nothing; only strictly outside counts.', 'With 100,000 days and k near half of that, re-adding each block is far too slow.'],
    mistakes: ['Judging the window before it holds k days, which scores partial blocks.', 'Using <= or >= at the limits, which scores blocks that sit exactly on a limit.', 'Subtracting the wrong day: the day leaving the window ending at i is day i - k.'],
    hints: ['How many days do two neighbouring blocks have in common?', 'When the block moves one day to the right, which day enters and which day leaves?'],
    interview: 'Restate it as a fixed-size sliding window sum. Give the O(n · k) re-add first, then the O(n) window. Mention that a prefix-sum array also works in O(n) time but needs O(n) extra memory.',
  },
  examples: [
    { name: 'One-day blocks, both limits hit', raw: { calories: '1, 2, 3, 4, 5', k: '1', lower: '3', upper: '3' }, why: 'With k = 1 each day is judged alone: two days are under, one is level, two are over, so the score is 0.' },
    { name: 'Window slides and drops days', raw: { calories: '6, 5, 0, 0', k: '2', lower: '1', upper: '5' }, why: 'Blocks total 11 (+1), 5 (level, no change) and 0 (-1); the window must drop the oldest day each time. Score 0.' },
    { name: 'One block covering every day', raw: { calories: '3, 2', k: '2', lower: '0', upper: '1' }, why: 'k = n leaves a single block; its total 5 is over 1, so the score is 1.' },
    { name: 'Mostly too little', raw: { calories: '2, 1, 4, 0, 1, 3, 0', k: '3', lower: '5', upper: '6' }, why: 'Block totals 7, 5, 5, 4, 4: one over (+1), two level, two under (-2), so the score is -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const k = randInt(rand, 1, n);
    const hi = rand() < 0.6 ? 10 : 20000;
    const calories = Array.from({ length: n }, () => randInt(rand, 0, hi));
    const lower = randInt(rand, 0, k * hi);
    const upper = randInt(rand, lower, Math.min(300000, lower + k * hi));
    return { calories: calories.join(', '), k: S(k), lower: S(lower), upper: S(upper) };
  },
});
