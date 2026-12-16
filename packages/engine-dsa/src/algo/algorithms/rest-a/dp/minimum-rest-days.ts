import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const MAX = 6;

const header = solveNote(
  'returns the fewest rest days in a plan where no activity is done two days running',
  'arr, one code per day: 0 nothing open, 1 coding only, 2 workout only, 3 either',
  'A plain function; the bits of each day\'s code (1 = coding, 2 = workout) say which activity is open.',
  'Scheduling with a "not twice in a row" rule: alternating shifts, crop rotation, rotating on-call duties.',
);

export const minimumRestDays = problem<In, number>({
  id: 'minimum-rest-days',
  title: 'Minimum Rest Days',
  source: restCredit(1200, 'Minimum Rest Days', [tufPage('minimum-rest-days', 'Minimum Rest Days')]),
  family: 'dp',
  catalogueIds: ['t1200'],
  fields: [{ name: 'arr', label: 'Day codes', hint: `1 to ${String(MAX)} codes 0–3 separated by commas: 0 nothing open, 1 coding only, 2 workout only, 3 either. The count is n.` }],
  limits: `1–${String(MAX)} days, each code 0, 1, 2 or 3. (The original allows 100,000 days, so only a linear pass is fast enough there; ${String(MAX)} keeps the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX, lo: 0, hi: 3 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const n = arr.length;
    let best = n;
    for (let plan = 0; plan < 3 ** n; plan++) {
      let code = plan;
      let prev = 0;
      let rests = 0;
      let ok = true;
      for (let d = 0; d < n; d++) {
        const act = code % 3;
        code = Math.floor(code / 3);
        if (act === 0) rests++;
        else if (act === prev || ((arr[d] ?? 0) & act) === 0) ok = false;
        prev = act;
      }
      if (ok) best = Math.min(best, rests);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const d = v['d'];
    const marks: Record<string, number> = {};
    if (typeof d === 'number' && d < input.arr.length) marks['d'] = d;
    const settled = typeof d === 'number' ? input.arr.map((_, k): number => k).filter((k) => k < d) : [];
    return arrayViz(input.arr, { marks, settled });
  },
  brute: {
    name: 'Try every activity on every day',
    idea: 'Walk the days in order, remembering yesterday\'s activity. On each day try resting (one more rest day), coding if it is open and was not done yesterday, and working out under the same rule. Every possible plan is explored, so the smallest count found is the answer.',
    watch: ['d', 'last', 'best'],
    listing: `function solve({ arr }) {
  function fewest(d, last) {
    if (d === arr.length) return 0;
    let best = 1 + fewest(d + 1, 0);
    if ((arr[d] & 1) && last !== 1) best = Math.min(best, fewest(d + 1, 1));
    if ((arr[d] & 2) && last !== 2) best = Math.min(best, fewest(d + 1, 2));
    return best;
  }
  return fewest(0, 0);
}`,
    notes: [
      header,
      N(2, 'Defines fewest(d, last): the fewest rests from day d on, given yesterday\'s activity.', 'Only yesterday\'s activity limits today, so these two numbers are the whole state.', 'last is 0 for rest, 1 for coding, 2 for workout; the function calls itself for day d + 1.', 'Remembering the whole plan so far would carry information the rule never uses.', 'Writing a day-by-day choice recursion with a "previous choice" state.'),
      N(3, 'Stops after the last day.', 'No days remain, so no more rests are needed.', 'Returns 0 when d reaches the number of days.', 'Returning Infinity would mark every finished plan as impossible.', 'The base case of a scheduling recursion.'),
      N(4, 'Scores resting today.', 'Resting is always allowed, so this is a safe starting answer.', 'Adds 1 to the best plan from tomorrow with last = 0.', 'Starting best at Infinity and treating rest like the others adds a line.', 'Taking the always-legal option as the baseline.'),
      N(5, 'Tries coding today when it is open and was not done yesterday.', 'Coding avoids a rest, but the rule forbids it two days running.', 'Bit 1 of the code says coding is open; then takes the min with fewest(d + 1, 1).', 'Testing arr[d] === 1 would miss days with code 3.', 'A guarded transition in a choice recursion.'),
      N(6, 'Tries working out today when it is open and was not done yesterday.', 'Same rule for the second activity.', 'Bit 2 of the code says workout is open; then takes the min with fewest(d + 1, 2).', 'Merging both activities into one branch would lose the "not twice in a row" rule.', 'The second guarded transition.'),
      N(7, 'Returns the fewest rests from day d on.', 'The caller combines it with its own choice.', 'Returns the smallest of the tried options.', 'Returning the first legal option would ignore better plans.', 'Finishing a minimising recursion.'),
      N(9, 'Starts on day 0 as if yesterday was a rest.', 'Before the first day nothing has been done, so both activities are allowed.', 'Calls fewest(0, 0) and returns it.', 'Starting with last = 1 would wrongly forbid coding on day 0.', 'Launching a recursion from a neutral start state.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(n)', reason: 'Each day can branch three ways and nothing is remembered, so the calls grow exponentially (about 2.4^n); the recursion is n deep.' },
  },
  optimal: {
    name: 'Three running minimums',
    idea: 'After each day keep three numbers: the fewest rests so far if today was a rest (r), coding (c) or a workout (g). Tomorrow\'s values follow from today\'s alone, so one pass with three variables solves it.',
    watch: ['d', 'r', 'c', 'g', 'nr', 'nc', 'ng'],
    listing: `function solve({ arr }) {
  const big = arr.length + 1;
  let r = 0;
  let c = big;
  let g = big;
  for (let d = 0; d < arr.length; d++) {
    const nr = 1 + Math.min(r, c, g);
    const nc = (arr[d] & 1) ? Math.min(r, g) : big;
    const ng = (arr[d] & 2) ? Math.min(r, c) : big;
    r = nr;
    c = nc;
    g = ng;
  }
  return Math.min(r, c, g);
}`,
    notes: [
      header,
      N(2, 'Picks a value larger than any real answer.', 'It marks an ending that is impossible, and it prints more clearly than Infinity.', 'n + 1, since at most n rests are ever needed.', 'Infinity works in the maths but shows as null in the variables panel.', 'Choosing a safe "impossible" sentinel for a minimum.'),
      N(3, 'Before day 0, the plan "ended with a rest" with zero rests.', 'An empty plan behaves like a rest: both activities may come next.', 'Sets r to 0, no rests used yet.', 'Setting all three to 0 would allow coding twice in a row across day 0.', 'Seeding a state DP with its start state.'),
      N(4, 'No plan has ended with coding yet.', 'Day 0 must not count as "coded yesterday".', 'Sets c to the sentinel.', 'Setting it to 0 would hide a real rule violation on some inputs.', 'Marking an unreachable start state.'),
      N(5, 'No plan has ended with a workout yet.', 'Same reason as for coding.', 'Sets g to the sentinel.', 'Using -1 as "none" would win every minimum by mistake.', 'Marking a second unreachable start state.'),
      N(6, 'Visits the days in order.', 'Each day\'s values depend only on the day before.', 'd runs from 0 to n - 1.', 'Any other order breaks the "yesterday" rule.', 'The single pass of a rolling DP.'),
      N(7, 'Best plan ending today with a rest.', 'Resting is always allowed after anything, and costs one rest day.', 'One plus the smallest of r, c and g.', 'Forgetting the + 1 would make resting free.', 'A transition open from every state.'),
      N(8, 'Best plan ending today with coding.', 'Coding needs today\'s code to allow it and yesterday not to be coding.', 'If bit 1 is set, min(r, g); otherwise the sentinel.', 'Including c in the min would allow coding twice running.', 'A transition that excludes its own previous state.'),
      N(9, 'Best plan ending today with a workout.', 'Same rule: allowed today, not done yesterday.', 'If bit 2 is set, min(r, c); otherwise the sentinel.', 'Testing arr[d] === 2 would miss code 3, where both are open.', 'The symmetric transition for the second activity.'),
      N(10, 'Moves the rest value to today.', 'Tomorrow reads today\'s values as its "yesterday".', 'Copies nr into r.', 'Updating r before computing nc and ng would mix two days.', 'Rolling a DP forward with temporaries.'),
      N(11, 'Moves the coding value to today.', 'All three must change together after all three are computed.', 'Copies nc into c.', 'Writing c directly on line 8 would corrupt ng on line 9.', 'Rolling the second state forward.'),
      N(12, 'Moves the workout value to today.', 'Completes the day\'s update.', 'Copies ng into g.', 'Keeping a full n × 3 table works too, at O(n) memory.', 'Rolling the third state forward.'),
      N(14, 'Returns the fewest rests over the three ways to end.', 'The last day may end with any of the three activities.', 'Math.min of r, c and g.', 'Returning r alone would force a rest on the last day.', 'Reading the answer from the final row of a state DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day does a constant amount of work, and only three values (plus three temporaries) are kept.' },
  },
  teaching: {
    statement: 'Over n days, each day offers coding, a workout, both or neither: the day\'s code is 0 (nothing), 1 (coding only), 2 (workout only) or 3 (either). Each day you do one open activity or rest. The same activity may not be done on two days in a row; resting has no such rule. Return the smallest number of rest days in a valid plan.',
    inputFormat: 'arr: 1 to 6 codes from 0 to 3, separated by commas (n is the count).',
    outputFormat: 'One number: the fewest rest days.',
    intuition: 'Whether today\'s activity is allowed depends only on yesterday\'s. So for each day keep the best count for each way the day can end (rest, coding, workout) and build the next day from those three numbers.',
    bruteForce: 'Recurse day by day with yesterday\'s activity, trying rest, coding and workout where allowed: exponential in n.',
    optimal: 'Keep r, c, g = fewest rests if today ends with rest, coding, workout; update all three per day: O(n) time, O(1) space.',
    edgeCases: ['n = 1: the answer is 0 unless the code is 0.', 'Days with code 0 always force a rest.', 'A run of 1s (coding only) forces a rest on every second day.', 'n up to 100,000 in the original: quadratic or exponential work is too slow.'],
    mistakes: ['Greedily picking coding whenever possible on a code-3 day, which can force a rest later.', 'Treating code 3 as "do both" instead of "choose one".', 'Updating r, c, g in place so one day\'s new value leaks into another\'s formula.'],
    hints: ['What is the only thing about the past that matters for today\'s choice?', 'How many different "endings" can a plan for the first d days have?'],
    interview: 'Present the three-state DP, explain why the start state is "rested", and show the in-place update bug with temporaries as the fix. Mention that the bit test (code & 1, code & 2) handles code 3 for free.',
  },
  examples: [
    { name: 'A forced rest', raw: { arr: '1, 3, 2, 2, 0' }, why: 'Two workout-only days in a row force a rest, and the 0 day forces another.' },
    { name: 'Perfect alternation', raw: { arr: '1, 3, 3, 2, 1' }, why: 'Coding and workouts can alternate every day, so no rest is needed.' },
    { name: 'Coding only', raw: { arr: '1, 1, 1' }, why: 'Coding cannot be repeated, so the middle day must be a rest.' },
    { name: 'One closed day', raw: { arr: '0' }, why: 'The smallest input, with nothing open: one rest.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    return { arr: Array.from({ length: n }, (): number => randInt(rand, 0, 3)).join(', ') };
  },
});
