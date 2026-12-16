import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly regular: number[];
  readonly express: number[];
  readonly expressCost: number;
}

const MAX_N = 6;
const MAX_V = 20;

const header = solveNote(
  'returns, for every stop after the first, the cheapest fare from stop 0 to it using two parallel lines',
  'regular, express and expressCost',
  'A plain function is enough; two running totals carry all the state.',
  'Choosing between a cheap slow mode and a fast mode with an entry fee, stage by stage.',
);

function draw(v: Vars, input: In): Viz {
  const n = input.regular.length;
  const ans = Array.isArray(v['best']) ? (v['best'] as number[]) : Array.isArray(v['costs']) ? (v['costs'] as number[]) : [];
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  const cells = [input.regular.map(S), input.express.map(S), Array.from({ length: n }, (_, c) => (typeof ans[c] === 'number' && ans[c] >= 0 ? S(ans[c]) : ''))];
  return gridViz(cells, {
    rowLabels: ['regular fare', 'express fare', 'cheapest so far'],
    colLabels: Array.from({ length: n }, (_, c) => `to stop ${S(c + 1)}`),
    current: i === null ? null : [2, i],
    deps: i === null ? [] : [[0, i], [1, i]],
    depsLabel: 'the two fares of the segment being ridden',
  });
}

export const minimumCostsUsingTheTrainLine = problem<In, number[]>({
  id: 'minimum-costs-using-the-train-line',
  title: 'Minimum Costs Using the Train Line',
  source: restCredit(641, 'Minimum Costs Using the Train Line', [
    tufPage('minimum-cost-using-the-train-line', 'Minimum Cost Using the Train Line'),
    doocs(2361, 'Minimum Costs Using the Train Line'),
    leetcode('minimum-costs-using-the-train-line', 2361, 'Minimum Costs Using the Train Line'),
  ]),
  family: 'dp',
  catalogueIds: ['t0641'],
  fields: [
    { name: 'regular', label: 'Regular fares', hint: `Fare of each segment on the regular line, 1 to ${S(MAX_V)}. 1 to ${S(MAX_N)} segments.` },
    { name: 'express', label: 'Express fares', hint: `Fare of each segment on the express line, 1 to ${S(MAX_V)}, as many as the regular fares.` },
    { name: 'expressCost', label: 'Switch fee', hint: `What it costs to move from the regular line onto the express line, 1 to ${S(MAX_V)}.` },
  ],
  limits: `1–${S(MAX_N)} segments, every fare and the switch fee 1–${S(MAX_V)}. (The original allows 100,000 segments and fares up to 100,000; ${S(MAX_N)} keeps the try-every-line search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const r = intList(raw['regular'], 'regular', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!r.ok) return r;
    const e = intList(raw['express'], 'express', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!e.ok) return e;
    if (e.input.length !== r.input.length) return err('express', `There are ${S(e.input.length)} express fares; give ${S(r.input.length)}, one per segment, like the regular fares.`);
    const c = intValue(raw['expressCost'], 'expressCost', 1, MAX_V);
    if (!c.ok) return c;
    return { ok: true, input: { regular: r.input, express: e.input, expressCost: c.input } };
  },
  oracle({ regular, express, expressCost }) {
    const out: number[] = [];
    for (let k = 1; k <= regular.length; k++) {
      let best = Number.MAX_SAFE_INTEGER;
      for (let mask = 0; mask < 1 << k; mask++) {
        let cost = 0;
        let onExpress = false;
        for (let s = 0; s < k; s++) {
          const useExpress = ((mask >> s) & 1) === 1;
          if (useExpress && !onExpress) cost += expressCost;
          cost += useExpress ? (express[s] ?? 0) : (regular[s] ?? 0);
          onExpress = useExpress;
        }
        best = Math.min(best, cost);
      }
      out.push(best);
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic: draw,
  brute: {
    name: 'Try both lines on every segment',
    idea: 'Ride from stop 0 segment by segment, branching each time: take the regular line (always free to join), or the express line (paying the switch fee if not already on it). Every prefix of every branch reaches some stop, so record the cheapest cost seen at each stop. There are 2^n line patterns.',
    watch: ['i', 'onExpress', 'cost', 'viaRegular', 'viaExpress', 'best'],
    listing: `function solve({ regular, express, expressCost }) {
  const n = regular.length;
  const best = new Array(n).fill(-1);
  function go(i, onExpress, cost) {
    if (i === n) {
      return;
    }
    const viaRegular = cost + regular[i];
    if (best[i] === -1 || viaRegular < best[i]) {
      best[i] = viaRegular;
    }
    go(i + 1, false, viaRegular);
    const viaExpress = cost + (onExpress ? 0 : expressCost) + express[i];
    if (viaExpress < best[i]) {
      best[i] = viaExpress;
    }
    go(i + 1, true, viaExpress);
  }
  go(0, false, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of segments in n.', 'The ride ends after the last segment.', 'Reads regular.length once.', 'Repeating regular.length is longer to read.', 'Naming a size used several times.'),
      N(3, 'Makes best, the cheapest cost found for each stop, all -1.', '-1 marks a stop not reached yet; real costs are positive.', 'One slot per stop 1..n, filled with -1.', 'Infinity is a natural start but not plain data in the trace.', 'A running minimum per answer slot.'),
      N(4, 'Declares go(i, onExpress, cost): ride segment i from stop i.', 'The line you are on and what you paid are all that matter next.', 'i is the segment, onExpress the current line, cost the fare so far.', 'Passing the whole list of lines taken works too but is not needed.', 'A depth-first search over choices.'),
      N(5, 'Checks whether all segments have been ridden.', 'There is no stop after the last one.', 'i equal to n ends the branch.', 'Checking at the call sites would repeat the test.', 'The base case of a branching search.'),
      N(6, 'Stops this branch.', 'Every stop on the way was already recorded.', 'A bare return ends the call.', 'Returning a value is not needed with the shared best list.', 'Leaving a finished branch.'),
      N(8, 'Works out the cost of riding segment i on the regular line.', 'Moving to the regular line is always free.', 'cost plus regular[i].', 'Charging a fee for leaving the express line would break the rules.', 'Scoring one branch.'),
      N(9, 'Checks whether this beats the best known cost for stop i + 1.', 'Each stop wants the cheapest of all ways to reach it.', '-1 means "nothing yet", so any cost wins then.', 'Starting best with the first branch\'s costs would need another loop.', 'Keeping a minimum with a sentinel.'),
      N(10, 'Records the regular-line cost as the best for this stop.', 'It is the cheapest seen so far.', 'Plain assignment into best[i].', 'Math.min cannot be used directly with the -1 sentinel.', 'Updating a running minimum.'),
      N(12, 'Continues from the next stop on the regular line.', 'Later stops can be reached through this branch.', 'Calls go(i + 1, false, viaRegular).', 'Stopping here would only score one segment.', 'Recursing into one choice.'),
      N(13, 'Works out the cost of riding segment i on the express line.', 'Joining the express line costs the switch fee unless you are already on it.', 'cost plus the fee (or 0) plus express[i].', 'Charging the fee on every express segment overcounts.', 'Scoring the other branch.'),
      N(14, 'Checks whether the express ride beats the best for this stop.', 'The cheaper way to reach the stop is kept.', 'Compares with best[i], already set by the regular branch.', 'No -1 check is needed: the regular branch filled the slot.', 'Keeping a running minimum.'),
      N(15, 'Records the express-line cost as the best for this stop.', 'It is now the cheapest seen.', 'Plain assignment into best[i].', 'Math.min(best[i], viaExpress) is the same.', 'Updating a running minimum.'),
      N(17, 'Continues from the next stop on the express line.', 'Later stops can be reached this way too.', 'Calls go(i + 1, true, viaExpress).', 'Skipping it would never try two express segments in a row.', 'Recursing into the other choice.'),
      N(19, 'Starts at stop 0 on the regular line with nothing paid.', 'That is where every trip begins.', 'Calls go(0, false, 0).', 'Starting on express would skip the first switch fee.', 'Kicking off a search from the start state.'),
      N(20, 'Returns the cheapest cost for each stop.', 'Every line pattern has been tried.', 'best holds one number per stop.', 'Returning only the last stop answers a smaller question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each segment doubles the number of line patterns, so about 2^(n+1) calls run; the recursion and the answer list hold n entries.' },
  },
  optimal: {
    name: 'Two running costs, one per line',
    idea: 'After each stop keep reg (cheapest arrival on the regular line) and exp (cheapest arrival on the express line). The next regular arrival is min(reg, exp) + regular fare, since leaving express is free; the next express arrival is min(reg + fee, exp) + express fare. The answer for the stop is the smaller of the two.',
    watch: ['i', 'reg', 'exp', 'nextReg', 'nextExp', 'costs'],
    listing: `function solve({ regular, express, expressCost }) {
  const n = regular.length;
  const costs = [];
  let reg = 0;
  let exp = expressCost;
  let nextReg = 0;
  let nextExp = 0;
  for (let i = 0; i < n; i++) {
    nextReg = Math.min(reg, exp) + regular[i];
    nextExp = Math.min(reg + expressCost, exp) + express[i];
    reg = nextReg;
    exp = nextExp;
    costs.push(Math.min(reg, exp));
  }
  return costs;
}`,
    notes: [
      header,
      N(2, 'Stores the number of segments in n.', 'The loop rides each segment once.', 'Reads regular.length once.', 'Repeating regular.length is longer to read.', 'Naming a size used several times.'),
      N(3, 'Makes costs, the answer list.', 'One cheapest cost per stop 1..n is pushed as it is found.', 'An empty list that grows by one per stop.', 'Pre-filling n slots and assigning by index is the same.', 'Collecting per-step answers.'),
      N(4, 'Sets reg = 0: standing at stop 0 on the regular line costs nothing.', 'Every trip starts there.', 'A plain number, the cost so far.', 'Two arrays of length n + 1 hold the same values for every stop.', 'The start state of a two-state DP.'),
      N(5, 'Sets exp = expressCost: being on the express line at stop 0 means having paid the fee.', 'You start on the regular line, so reaching express there costs the switch.', 'A plain number instead of "unreachable".', 'Infinity as the start also works, since the switch is re-priced in the loop.', 'Seeding the second state.'),
      N(6, 'Declares nextReg, the regular arrival at the next stop.', 'The new values must use the old ones, so they are held apart first.', 'Starts at 0; set each pass.', 'Updating reg in place would feed the new reg into exp\'s formula.', 'Double-buffering a rolling DP.'),
      N(7, 'Declares nextExp, the express arrival at the next stop.', 'Same reason: both use the old reg and exp.', 'Starts at 0; set each pass.', 'A temporary for the old reg only also works.', 'Double-buffering a rolling DP.'),
      N(8, 'Rides each segment i from stop i to stop i + 1.', 'Each stop depends only on the one before.', 'i runs from 0 to n - 1.', 'Recursion with memo on (stop, line) gives the same values.', 'The loop of a linear DP.'),
      N(9, 'Cheapest arrival on the regular line: best of either line, plus the regular fare.', 'Moving onto the regular line is free from either line.', 'Math.min(reg, exp) + regular[i].', 'Charging a fee to leave express would break the rules.', 'A transition that merges both states.'),
      N(10, 'Cheapest arrival on the express line: switch from regular (pay the fee) or stay on express, plus the express fare.', 'Only joining the express line costs the fee.', 'Math.min(reg + expressCost, exp) + express[i].', 'Charging the fee on every express ride overcounts.', 'A transition with an entry cost.'),
      N(11, 'Makes the new regular arrival current.', 'The next segment starts from it.', 'Plain assignment.', 'A destructuring swap [reg, exp] = [...] is the same.', 'Rolling a DP forward.'),
      N(12, 'Makes the new express arrival current.', 'The next segment starts from it too.', 'Plain assignment.', 'Assigning before computing nextReg would use the wrong values.', 'Rolling a DP forward.'),
      N(13, 'Records the cheapest way to reach stop i + 1 on either line.', 'The question asks for the stop, whichever line you end on.', 'Pushes Math.min(reg, exp).', 'Pushing reg alone ignores trips that end on express.', 'Reading the answer at every step.'),
      N(15, 'Returns the cheapest cost for every stop.', 'All stops have been reached.', 'costs has n numbers, stop 1 first.', 'Returning only the last stop answers a smaller question.', 'Returning per-step answers.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with constant work per segment; the answer list holds n numbers and the rest is four running values.' },
  },
  teaching: {
    statement: 'A train line has stops 0 to n served by two parallel lines. regular[i] and express[i] are the fares for the segment from stop i to stop i + 1 on each line. You start at stop 0 on the regular line. Moving from the regular line onto the express line costs expressCost each time; moving back to the regular line is free. For every stop 1..n, find the cheapest total cost to reach it from stop 0, on either line.',
    inputFormat: 'regular: n segment fares on the regular line. express: n segment fares on the express line. expressCost: the fee for switching onto the express line.',
    outputFormat: 'n numbers separated by commas: the cheapest cost to reach stop 1, stop 2, …, stop n.',
    intuition: 'At any stop, what matters for the future is only which line you are on and what you paid. Keep the cheapest cost for each of the two lines, and update both after every segment.',
    bruteForce: 'Branch on the line for every segment and record the cheapest cost at each stop: 2^n patterns.',
    optimal: 'Two running values reg and exp, each updated from both old values per segment, with the answer min(reg, exp) at each stop: O(n) time.',
    edgeCases: ['One segment → the answer is min(regular[0], expressCost + express[0]).', 'A huge switch fee → the regular line all the way.', 'Express much cheaper → switch once and stay.', 'Leaving express to ride one cheap regular segment and coming back costs the fee again.'],
    mistakes: ['Charging the fee on every express segment instead of on each switch onto it.', 'Forgetting that you start on the regular line (no free express start).', 'Updating reg before computing the new exp from the old reg.', 'Reporting only the regular-line cost per stop.'],
    hints: ['At a stop, what two numbers tell you everything about the past?', 'From which line(s) can you arrive on the regular line, and at what extra cost?'],
    interview: 'Model it as a two-state DP over stops (on regular / on express), state the transitions with the one-way fee, and point out that only the previous stop is needed, so the extra memory is constant.',
  },
  examples: [
    { name: 'Switch once and stay', raw: { regular: '9, 8, 9, 7', express: '2, 3, 2, 3', expressCost: '4' }, why: 'Paying the fee once makes every later segment cheap: 6, 9, 11, 14.' },
    { name: 'Hop off and back on', raw: { regular: '5, 1, 6', express: '1, 9, 1', expressCost: '2' }, why: 'Riding express, dropping to the regular line for the cheap middle segment and paying the fee again later can win: 3, 4, 7 (express, regular, express again).' },
    { name: 'Fee too high', raw: { regular: '2, 2', express: '1, 1', expressCost: '20' }, why: 'The express line never pays off: 2, 4.' },
    { name: 'One segment', raw: { regular: '7', express: '3', expressCost: '3' }, why: 'The smallest case: 3 + 3 = 6 beats 7.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 6 : MAX_V;
    const list = (): string => Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ');
    return { regular: list(), express: list(), expressCost: S(randInt(rand, 1, hi)) };
  },
});
