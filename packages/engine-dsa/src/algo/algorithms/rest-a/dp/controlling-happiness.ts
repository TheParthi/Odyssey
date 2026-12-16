import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly days: number[][];
}

const header = solveNote(
  'returns the largest total happiness over the vacation when each day picks one of three activities and no activity is picked two days in a row',
  'days, where days[d] holds the happiness of activities A, B and C on day d',
  'A plain function is enough; the brute-force helper reads days from the outer scope.',
  'Scheduling with a "not the same as yesterday" rule: shift rotations, crop rotation, workout plans.',
);

const MAX = 6;
const ACT = ['A', 'B', 'C'];

function parseDays(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('days', 'Enter at least one day: three whole numbers per line (A, B and C).');
  const lines = text.split(/[\n;]+/).map((l) => l.trim()).filter((l) => l !== '');
  if (lines.length > MAX) return err('days', `At most ${String(MAX)} days here; found ${String(lines.length)}.`);
  const out: number[][] = [];
  for (const [d, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p !== '');
    if (parts.length !== 3) return err('days', `Day ${String(d + 1)} needs exactly three numbers (A, B and C); "${line}" has ${String(parts.length)}.`);
    const row: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return err('days', `Day ${String(d + 1)}: "${p}" is not a whole number.`);
      const x = Number(p);
      if (x < 1 || x > 100) return err('days', `Day ${String(d + 1)}: ${String(x)} is outside 1 to 100.`);
      row.push(x);
    }
    out.push(row);
  }
  return { ok: true, input: out };
}

export const controllingHappiness = problem<In, number>({
  id: 'controlling-happiness',
  title: 'Controlling Happiness',
  source: restCredit(1115, 'Controlling Happiness', [tufPage('controlling-happiness', 'Controlling Happiness')]),
  family: 'dp',
  catalogueIds: ['t1115'],
  fields: [{ name: 'days', label: 'Happiness per day', hint: `1 to ${String(MAX)} lines, one per day, each with three whole numbers from 1 to 100 (activities A, B, C). Lines may also be separated by ";".` }],
  limits: `1–${String(MAX)} days, each value 1–100. (The original allows 100,000 days with values up to 10,000; six days keep the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const d = parseDays(raw['days']);
    if (!d.ok) return d;
    return { ok: true, input: { days: d.input } };
  },
  oracle({ days }) {
    const n = days.length;
    let best = 0;
    for (let code = 0; code < 3 ** n; code++) {
      const pick: number[] = [];
      let c = code;
      for (let d = 0; d < n; d++) {
        pick.push(c % 3);
        c = Math.floor(c / 3);
      }
      if (pick.some((x, d) => d > 0 && x === pick[d - 1])) continue;
      best = Math.max(best, pick.reduce((sum, x, d) => sum + (days[d]?.[x] ?? 0), 0));
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const d = typeof v['d'] === 'number' ? v['d'] : -1;
    const act = typeof v['act'] === 'number' ? v['act'] : -1;
    const cells = input.days.map((row) => row.map((x) => S(x)));
    const tones = input.days.map((row, r) => row.map((_, c): 'plain' | 'on' | 'off' | 'muted' => (r !== d ? 'plain' : c === v['last'] ? 'off' : c === act ? 'on' : 'muted')));
    const current: [number, number] | null = d >= 0 && d < input.days.length ? [d, act >= 0 && act < 3 ? act : 0] : null;
    const deps: Array<readonly [number, number]> = d > 0 && d < input.days.length && typeof v['a'] === 'number' ? [[d - 1, 0], [d - 1, 1], [d - 1, 2]] : [];
    const totals = typeof v['a'] === 'number' ? ` · best ending A ${S(v['a'])}, B ${S(v['b'])}, C ${S(v['c'])}` : '';
    return gridViz(cells, {
      rowLabels: input.days.map((_, r) => `day ${S(r + 1)}${r === d ? totals : ''}`),
      colLabels: ACT,
      tones,
      current,
      deps,
      depsLabel: 'yesterday\'s best totals',
    });
  },
  brute: {
    name: 'Try every schedule by recursion',
    idea: 'Choose today\'s activity among the ones that differ from yesterday\'s, then solve the rest of the vacation the same way, and keep the best total. This explores every valid schedule, 3·2^(n-1) of them, recomputing the same (day, last activity) states again and again.',
    watch: ['d', 'last', 'act', 'best'],
    listing: `function solve({ days }) {
  function go(d, last) {
    if (d === days.length) return 0;
    let best = 0;
    for (let act = 0; act < 3; act++) {
      if (act === last) continue;
      best = Math.max(best, days[d][act] + go(d + 1, act));
    }
    return best;
  }
  return go(0, -1);
}`,
    notes: [
      header,
      N(2, 'Defines go(d, last): the best happiness from day d to the end, given yesterday\'s activity.', 'Only yesterday\'s choice limits today, so (day, last activity) is all the state needed.', 'It loops over today\'s allowed activities and calls itself for the next day.', 'A table over (day, activity), filled forwards, removes the repeats (the optimal approach).', 'Recursion over choices with a "previous choice" parameter.'),
      N(3, 'Stops after the last day: no days left means no more happiness.', 'Every schedule ends here, adding nothing further.', 'Returns 0 at once when d reaches the number of days.', 'Stopping at the last day instead needs its own copy of the choice loop.', 'The base case of a day-by-day recursion.'),
      N(4, 'Starts the best total for this state at 0.', 'All happiness values are positive, so any real choice beats 0.', 'A running maximum for this call.', 'Starting at -Infinity would also work if values could be zero or negative.', 'Seeding a running maximum.'),
      N(5, 'Tries each of the three activities for day d.', 'Any activity except yesterday\'s may be picked today.', 'act runs over 0, 1, 2 (A, B, C).', 'Listing the two allowed activities directly needs index arithmetic that hides the rule.', 'Enumerating choices at one step of a decision process.'),
      N(6, 'Skips the activity done yesterday.', 'The rule forbids the same activity on two consecutive days.', 'continue jumps to the next act when it equals last; on day 0, last is -1 so nothing is skipped.', 'Filtering inside the max with a ternary hides the rule in arithmetic.', 'Enforcing a constraint between neighbouring choices.'),
      N(7, 'Scores picking act today plus the best of the remaining days, and keeps the larger.', 'Today\'s value is fixed once act is chosen; the rest is the same question one day later.', 'Adds days[d][act] to go(d + 1, act) and takes Math.max with best.', 'Returning all schedules and summing them later would cost far more memory.', 'Choice plus optimal remainder: the core of a DP recurrence.'),
      N(9, 'Returns the best total for this day and yesterday\'s activity.', 'All allowed activities for day d have been tried.', 'best holds the largest of them.', 'Returning the chosen activity too would let the schedule be printed.', 'Finishing a maximum-over-choices recursion.'),
      N(11, 'Starts on day 0 with no previous activity and returns the result.', 'On the first day every activity is allowed.', 'last = -1 matches none of 0, 1, 2.', 'Calling go three times, once per first activity, is the same thing spelled out.', 'Launching a recursion with a "nothing yet" sentinel.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'After the first day each call branches into two, so there are about 3·2^(n-1) schedules; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'Three running totals, one per activity',
    idea: 'Keep, for the days so far, the best total that ends with A, with B and with C. Tomorrow\'s best ending with A is tomorrow\'s A value plus the better of today\'s B and C totals, and likewise for B and C. One pass, three numbers.',
    watch: ['d', 'a', 'b', 'c', 'na', 'nb', 'nc'],
    listing: `function solve({ days }) {
  let a = days[0][0];
  let b = days[0][1];
  let c = days[0][2];
  for (let d = 1; d < days.length; d++) {
    const na = days[d][0] + Math.max(b, c);
    const nb = days[d][1] + Math.max(a, c);
    const nc = days[d][2] + Math.max(a, b);
    a = na;
    b = nb;
    c = nc;
  }
  return Math.max(a, b, c);
}`,
    notes: [
      header,
      N(2, 'Sets a: the best total for day 1 when it ends with activity A.', 'On the first day there is no yesterday, so it is just A\'s value.', 'Reads days[0][0].', 'A full n×3 table would store every day; only the last day is ever read.', 'Seeding a DP that keeps only the last row.'),
      N(3, 'Sets b: the best total for day 1 ending with activity B.', 'Same reason: day 1 has no restriction.', 'Reads days[0][1].', 'An array best = [..] would work but named totals read more clearly.', 'Seeding one DP state per choice.'),
      N(4, 'Sets c: the best total for day 1 ending with activity C.', 'Same reason: day 1 has no restriction.', 'Reads days[0][2].', 'Looping over the three activities would hide which is which.', 'Seeding one DP state per choice.'),
      N(5, 'Moves through the remaining days in order.', 'Each day\'s totals depend only on the previous day\'s totals.', 'd runs from 1 to the last day.', 'Going backwards from the last day works too, with the same rule mirrored.', 'Rolling a DP row forward one step at a time.'),
      N(6, 'Best total ending with A today: A\'s value plus the better of yesterday\'s B and C endings.', 'Yesterday must not be A, so only the B and C totals may lead here.', 'days[d][0] + Math.max(b, c).', 'Taking max(a, b, c) would allow A twice in a row.', 'A transition that excludes the same choice.'),
      N(7, 'Best total ending with B today: B\'s value plus the better of yesterday\'s A and C endings.', 'Yesterday must not be B.', 'days[d][1] + Math.max(a, c).', 'Writing into b directly would spoil b before nc reads it.', 'A transition that excludes the same choice.'),
      N(8, 'Best total ending with C today: C\'s value plus the better of yesterday\'s A and B endings.', 'Yesterday must not be C.', 'days[d][2] + Math.max(a, b).', 'Updating a and b first would make this read today\'s values by mistake.', 'A transition that excludes the same choice.'),
      N(9, 'Replaces yesterday\'s A total with today\'s.', 'All three new totals are computed, so the old ones are no longer needed.', 'A plain assignment from na.', 'Swapping whole arrays does the same for longer rows.', 'Rolling a DP row forward.'),
      N(10, 'Replaces yesterday\'s B total with today\'s.', 'The next day must read today\'s totals.', 'A plain assignment from nb.', 'Assigning before all three new totals exist would mix days.', 'Rolling a DP row forward.'),
      N(11, 'Replaces yesterday\'s C total with today\'s.', 'The next day must read today\'s totals.', 'A plain assignment from nc.', 'Destructuring [a, b, c] = [na, nb, nc] does all three in one line.', 'Rolling a DP row forward.'),
      N(13, 'Returns the best of the three endings on the last day.', 'The vacation may end with any activity.', 'Math.max over a, b and c.', 'Returning only a would assume the last day is A.', 'Reading the answer from the last DP row.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day does three additions and three comparisons; only three running totals are kept, whatever the number of days.' },
  },
  teaching: {
    statement: 'A vacation lasts n days. Each day you do exactly one of three activities, A, B or C, and day d\'s activity gives a known amount of happiness. You get bored doing the same activity on two days in a row, so that is not allowed. Return the largest total happiness you can collect over the whole vacation.',
    inputFormat: 'days: n lines (1 to 6 here), each with three whole numbers: the happiness of A, B and C on that day.',
    outputFormat: 'One number: the maximum total happiness.',
    intuition: 'The only thing today\'s choice needs to know about the past is what yesterday\'s activity was. So keep the best total for each possible "last activity"; each new day combines them with today\'s values.',
    bruteForce: 'Recursively try every allowed activity each day, carrying yesterday\'s choice: about 3·2^(n-1) schedules.',
    optimal: 'Keep three totals (best ending in A, B, C) and update them day by day: O(n) time, O(1) memory.',
    edgeCases: ['A single day → just take the largest of its three values.', 'A day where one activity is far better → it may still be wrong to take it if it blocks a bigger win the next day.', 'Equal values everywhere → any alternating schedule is optimal.', 'Up to 100,000 days in the original: exponential search is far too slow.'],
    mistakes: ['Greedily taking each day\'s largest value, which can break the rule or miss a better plan.', 'Updating a, b, c in place one by one, so the later ones read today\'s values instead of yesterday\'s.', 'Taking the max over all three of yesterday\'s totals, which allows repeats.'],
    hints: ['What is the only fact about earlier days that matters when choosing today?', 'If you knew the best total ending in each activity yesterday, how would you get today\'s?'],
    interview: 'Show the greedy counterexample first, then the 3-state DP. Mention that it generalises to k activities in O(n·k) by keeping the best and second-best totals of the previous day.',
  },
  examples: [
    { name: 'Greedy fails', raw: { days: '10 1 1\n10 1 1\n1 1 50' }, why: 'Taking the 10 every day is not allowed; A, then B, then C gives 61 by giving up the second 10.' },
    { name: 'Alternating plan', raw: { days: '5 8 3\n9 2 7\n4 6 1\n3 3 9' }, why: 'Several days; the best plan B, A, B, C collects 32.' },
    { name: 'One day', raw: { days: '4 9 6' }, why: 'The smallest input: no rule applies, so the answer is the largest value, 9.' },
    { name: 'All equal', raw: { days: '2 2 2; 2 2 2' }, why: 'Any two different activities give the same 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const top = rand() < 0.5 ? 10 : 100;
    const lines = Array.from({ length: n }, () => [randInt(rand, 1, top), randInt(rand, 1, top), randInt(rand, 1, top)].join(' '));
    return { days: lines.join('\n') };
  },
});
