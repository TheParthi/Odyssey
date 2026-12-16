import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly cost: number[];
}

const MAXN = 8;
const LIM = 99;

const header = solveNote(
  'returns the least total fee needed to climb past the last step, starting on step 0 or step 1',
  'cost, the fee of each step',
  'A plain function is enough: cost is only read and one number comes back.',
  'Cheapest-route questions where each move goes one or two places forward and every landing has a price.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function picture(v: Vars, input: In) {
  const n = input.cost.length;
  const i = at(v['i']);
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]).map((x): number => (typeof x === 'number' ? x : 0)) : null;
  const marks: Record<string, number> = {};
  if (dp !== null) {
    if (i !== null && i <= n) marks['i'] = i;
    const highlight: number[] = i !== null && i >= 2 && i <= n ? [i - 1, i - 2] : [];
    return arrayViz(dp, { marks, highlight, settled: i === null ? [] : Array.from({ length: Math.min(i, n + 1) }, (_, k): number => k) });
  }
  if (i !== null && i < n) marks['i'] = i;
  const highlight: number[] = v['back1'] !== undefined && i !== null && i >= 2 && i <= n ? [i - 1, i - 2] : [];
  return arrayViz(input.cost, { marks, highlight });
}

export const minCostClimbingStairs = problem<In, number>({
  id: 'min-cost-climbing-stairs',
  title: 'Min Cost Climbing Stairs',
  source: xCredit('x032', 'Min Cost Climbing Stairs', [
    page('TakeUForward article: "Min Cost Climbing Stairs"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/min-cost-climbing-stairs'),
    doocs(746, 'Min Cost Climbing Stairs'),
    leetcode('min-cost-climbing-stairs', 746, 'Min Cost Climbing Stairs'),
  ]),
  family: 'dp',
  catalogueIds: ['x032'],
  fields: [
    { name: 'cost', label: 'Step fees', hint: `2 to ${S(MAXN)} whole numbers from 0 to ${S(LIM)}, separated by commas: the fee paid when leaving each step.` },
  ],
  limits: `2–${S(MAXN)} steps, each fee from 0 to ${S(LIM)}. (The original allows 1,000 steps with fees up to 999; eight keeps the plain recursion, whose call count grows like the Fibonacci numbers, short enough to step through.)`,
  parse(raw): Parsed<In> {
    const c = intList(raw['cost'], 'cost', { min: 2, max: MAXN, lo: 0, hi: LIM });
    if (!c.ok) return c;
    return { ok: true, input: { cost: c.input } };
  },
  oracle({ cost }) {
    const n = cost.length;
    let best = Number.POSITIVE_INFINITY;
    for (let mask = 1; mask < 1 << n; mask++) {
      const picked: number[] = [];
      for (let k = 0; k < n; k++) if ((mask >> k) & 1) picked.push(k);
      const first = picked[0] ?? n;
      const lastOne = picked[picked.length - 1] ?? -1;
      if (first > 1 || lastOne < n - 2) continue;
      let ok = true;
      for (let k = 1; k < picked.length; k++) if ((picked[k] ?? 0) - (picked[k - 1] ?? 0) > 2) ok = false;
      if (!ok) continue;
      const total = picked.reduce((s, k) => s + (cost[k] ?? 0), 0);
      if (total < best) best = total;
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try both moves from every step (plain recursion)',
    idea: 'pay(i) is the cheapest way to get from step i to the top: pay the fee of step i, then take the cheaper of continuing from i + 1 or from i + 2. Past the last step the price is 0. The answer is the cheaper of starting at 0 or at 1. The same steps are re-solved over and over, so the number of calls grows like the Fibonacci numbers, O(2^n).',
    watch: ['n', 'i', 'one', 'two'],
    listing: `function solve({ cost }) {
  const n = cost.length;
  function pay(i) {
    if (i >= n) {
      return 0;
    }
    const one = pay(i + 1);
    const two = pay(i + 2);
    return cost[i] + Math.min(one, two);
  }
  return Math.min(pay(0), pay(1));
}`,
    notes: [
      header,
      N(2, 'Stores the number of steps, n.', 'The recursion stops once a position reaches n, the top.', 'cost has one fee per step, so its length is the step count.', 'Reading cost.length inside pay works but repeats itself on every call.', 'Caching the size of the input before a recursion.'),
      N(3, 'Defines pay(i): the least total fee from standing on step i to reaching the top.', 'The whole problem is the same question asked from different starting steps.', 'pay calls itself for the two places one move can land on.', 'A nested function can read cost and n without passing them along.', 'Writing a recurrence straight from its definition before speeding it up.'),
      N(4, 'Checks whether position i is already at or past the top.', 'A two-step move from the second-to-last step jumps over n, and that also counts as finished.', 'i >= n catches both i = n and i = n + 1.', 'Testing only i === n would recurse forever on n + 1.', 'The base case of a recurrence that can overshoot.'),
      N(5, 'Returns 0: nothing more has to be paid.', 'Standing on the top costs no fee.', 'The value 0 is added to the fees of the steps above it in the recursion.', 'Returning cost[i] here would read past the end of the array.', 'The empty-cost base case of a minimum-cost recurrence.'),
      N(7, 'Finds one, the cheapest finish after a one-step move.', 'From step i the next landing can be i + 1.', 'A recursive call that solves the rest from i + 1.', 'Both choices must be priced before the cheaper can be picked.', 'Exploring the first branch of a two-way choice.'),
      N(8, 'Finds two, the cheapest finish after a two-step move.', 'From step i the next landing can also be i + 2.', 'A second recursive call; it re-solves many steps already solved by the first.', 'Remembering answers (memoization) would stop that repeated work.', 'Exploring the second branch of a two-way choice.'),
      N(9, 'Returns the fee of step i plus the cheaper of the two finishes.', 'Leaving step i always costs cost[i], whichever move follows.', 'Math.min picks the cheaper continuation.', 'Adding the fee after the min (rather than to each branch) keeps one addition.', 'The choice step of a minimum-cost recurrence.'),
      N(11, 'Returns the cheaper of starting on step 0 or on step 1.', 'The climb may begin on either of the first two steps for free.', 'Two top-level calls of pay, compared with Math.min.', 'Treating the floor as a step -1 with fee 0 would fold this into one call.', 'Problems where the start position is also a choice.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call makes two more, and nothing is remembered, so the number of calls grows like the Fibonacci numbers (about 1.6^n). The call stack is at most n + 1 frames deep.' },
  },
  better: {
    name: 'Table of cheapest arrivals, filled left to right',
    idea: 'Let dp[i] be the least fee paid to arrive on position i (position n is the top). Positions 0 and 1 are free starts, so dp[0] = dp[1] = 0. Position i is reached from i - 1 (paying cost[i - 1]) or from i - 2 (paying cost[i - 2]), so dp[i] is the cheaper of the two. Each position is solved once: O(n) time and O(n) memory.',
    watch: ['n', 'dp', 'i'],
    listing: `function solve({ cost }) {
  const n = cost.length;
  const dp = new Array(n + 1).fill(0);
  for (let i = 2; i <= n; i++) {
    dp[i] = Math.min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2]);
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Stores the number of steps, n.', 'The top is position n, one past the last step.', 'cost has one fee per step, so its length is the step count.', 'Using cost.length directly in the loop works just as well.', 'Caching the size of the input before filling a table.'),
      N(3, 'Makes the table dp with n + 1 zeros.', 'dp[0] and dp[1] must be 0 (free starts), and positions 0 to n all need a slot.', 'new Array(n + 1).fill(0) creates the slots already holding 0.', 'Filling with Infinity and setting two zeros says the same in more lines.', 'Bottom-up tables for one-dimensional recurrences.'),
      N(4, 'Visits every position i from 2 up to the top n.', 'Each position depends only on the two before it, which are already filled.', 'i starts at 2 because 0 and 1 are the free starting places.', 'Going right to left would need a different meaning for dp.', 'Filling a table in dependency order.'),
      N(5, 'Sets dp[i] to the cheaper way of arriving on position i.', 'The last move into i came from i - 1 or from i - 2, paying that step\'s fee.', 'Each option is the cost of arriving there plus the fee of leaving it.', 'Using the brute recurrence (fees ahead) with a table filled right to left also works.', 'The transition of a minimum-cost table.'),
      N(7, 'Returns dp[n], the cheapest arrival on the top.', 'The top is the position just past the last step.', 'dp has n + 1 slots, so dp[n] is the last one.', 'Returning dp[n - 1] would stop one place short of the top.', 'Reading the answer from the end of a table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass fills n - 1 slots with a constant amount of work each. The table holds n + 1 numbers.' },
  },
  optimal: {
    name: 'Keep only the last two arrivals',
    idea: 'The table only ever reads its last two entries, so two variables are enough: back2 for position i - 2 and back1 for position i - 1. Each pass works out the cost of arriving on i, then slides the pair one place forward. O(n) time and O(1) memory.',
    watch: ['back2', 'back1', 'i', 'here'],
    listing: `function solve({ cost }) {
  let back2 = 0;
  let back1 = 0;
  for (let i = 2; i <= cost.length; i++) {
    const here = Math.min(back1 + cost[i - 1], back2 + cost[i - 2]);
    back2 = back1;
    back1 = here;
  }
  return back1;
}`,
    notes: [
      header,
      N(2, 'Starts back2, the cheapest arrival two positions back, at 0.', 'Position 0 is a free starting place.', 'It plays the role of dp[i - 2] in the table version.', 'A whole table would also work but uses n + 1 numbers.', 'Rolling variables in one-dimensional dynamic programming.'),
      N(3, 'Starts back1, the cheapest arrival one position back, at 0.', 'Position 1 is also a free starting place.', 'It plays the role of dp[i - 1] in the table version.', 'Naming them back1 and back2 keeps their meaning clear as they slide.', 'Rolling variables in one-dimensional dynamic programming.'),
      N(4, 'Visits every position i from 2 up to the top.', 'Each position needs only the two before it.', 'The top is position cost.length, one past the last step.', 'Stopping at cost.length - 1 would leave out the final move onto the top.', 'Scanning in dependency order.'),
      N(5, 'Works out here, the cheapest arrival on position i.', 'The last move came from i - 1 (paying its fee) or from i - 2 (paying its fee).', 'back1 + cost[i - 1] against back2 + cost[i - 2], keeping the smaller.', 'Overwriting back2 first would lose a value this line still needs.', 'The transition of a rolling minimum-cost recurrence.'),
      N(6, 'Slides back2 forward to the old back1.', 'For the next position, today\'s "one back" becomes "two back".', 'A plain copy, done before back1 changes.', 'Doing this after the next line would copy the new value by mistake.', 'Shifting a two-value window.'),
      N(7, 'Slides back1 forward to here.', 'For the next position, position i becomes "one back".', 'A plain copy of the value just computed.', 'Destructuring [back2, back1] = [back1, here] does both shifts in one line.', 'Shifting a two-value window.'),
      N(9, 'Returns back1, the cheapest arrival on the top.', 'After the last pass, "one back" is the top itself.', 'With two steps the loop runs once and back1 is the cheaper first fee.', 'Returning here would fail when it is out of scope after the loop.', 'Reading the answer from rolling variables.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the positions with a constant amount of work each, and only two numbers are kept no matter how many steps there are.' },
  },
  teaching: {
    statement: 'A staircase has n steps, and cost[i] is the fee you pay when you leave step i. You may begin on step 0 or on step 1 without paying anything. From a step you move up by one or by two steps. The top is the place just past the last step. Return the smallest total fee needed to reach the top.',
    inputFormat: 'cost: the fee of each step, from the bottom step (index 0) upwards.',
    outputFormat: 'One whole number: the least total fee.',
    intuition: 'Think about the very last move onto any place: it came either from one step below or from two below, and you paid that step\'s fee. So the cheapest way to arrive somewhere is the cheaper of "arrive one below, pay its fee" and "arrive two below, pay its fee". Solve places from the bottom up and every answer is ready when it is needed.',
    bruteForce: 'Recursion that tries both moves from every step: correct, but it re-solves the same steps again and again, O(2^n).',
    optimal: 'A table dp of cheapest arrivals, filled from position 2 up to the top, takes O(n) time and O(n) memory. The table reads only its last two entries, so keep two variables and slide them: O(n) time, O(1) memory.',
    edgeCases: ['Exactly two steps: the answer is the smaller of the two fees.', 'Fees of 0: some routes cost nothing at all.', 'One huge fee in the middle: the route jumps over it.', 'Every fee the same: the route takes as many two-step moves as possible.'],
    mistakes: ['Treating the last step as the top: the top is one place past it, so the last fee may still be paid or skipped.', 'Forgetting that the start can be step 1 for free, not just step 0.', 'Updating back1 before back2 in the rolling version, which loses the value two places back.'],
    hints: ['Where could the final move onto the top have started?', 'If you know the cheapest arrival on the two places below, what is the cheapest arrival here?', 'How many earlier answers does each new one actually read?'],
    interview: 'State the recurrence first (cheapest arrival = min of the two arrivals below plus their fees), say the plain recursion is exponential, then show the table and shrink it to two variables. Be explicit about where the top is and that both of the first two steps are free starts; that off-by-one is what interviewers listen for.',
  },
  examples: [
    { name: 'Jump over the dear step', raw: { cost: '4, 9, 2' }, why: 'Start on step 0 (fee 4), jump two to step 2 (fee 2), then step to the top: 6. Starting on step 1 costs 9 at once.' },
    { name: 'Only two steps', raw: { cost: '7, 3' }, why: 'The smallest staircase: start on step 1 and jump straight to the top, paying 3.' },
    { name: 'Hop between the cheap ones', raw: { cost: '1, 50, 1, 1, 50, 1, 50, 1' }, why: 'The route must land only on fee-1 steps, mixing one- and two-step moves: 0, 2, 3, 5, 7, total 5.' },
    { name: 'Free route', raw: { cost: '0, 0, 5, 0' }, why: 'Fees of 0 are allowed: start on step 1, jump to step 3 and then to the top, paying nothing.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 2, 3) : randInt(rand, 2, MAXN);
    const top = rand() < 0.5 ? 9 : LIM;
    const cost = Array.from({ length: n }, (): number => (rand() < 0.15 ? 0 : randInt(rand, 0, top)));
    return { cost: cost.join(', ') };
  },
});
