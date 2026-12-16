import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly h: number[];
}

const header = solveNote(
  'returns the smallest possible "worst single jump" on a route from the first stone to the last, moving one or two stones at a time',
  'h, the stone heights in order',
  'A plain function is enough; the helper inside it (brute force) only needs h from the outer scope.',
  'Route planning where only the hardest step matters: the steepest climb on a hike, the weakest link on a path.',
);

const MAX = 10;

export const frogJump2 = problem<In, number>({
  id: 'frog-jump-2',
  title: 'Frog Jump 2',
  source: restCredit(1112, 'Frog Jump 2', [tufPage('frog-jump-2', 'Frog Jump 2')]),
  family: 'dp',
  catalogueIds: ['t1112'],
  fields: [{ name: 'h', label: 'Stone heights', hint: `2 to ${String(MAX)} whole numbers from 1 to 1000, separated by commas. The count is n.` }],
  limits: `2–${String(MAX)} stones, each height 1–1000. (The original allows up to 100,000 stones with heights up to 10^9; ten keeps the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const h = intList(raw['h'], 'h', { min: 2, max: MAX, lo: 1, hi: 1000 });
    if (!h.ok) return h;
    return { ok: true, input: { h: h.input } };
  },
  oracle({ h }) {
    const limits = [0, ...h.flatMap((x, i) => [h[i + 1], h[i + 2]].filter((y): y is number => y !== undefined).map((y) => Math.abs(x - y)))].sort((x, y) => x - y);
    for (const cap of limits) {
      const reach = h.map((_, i) => i === 0);
      for (let i = 0; i < h.length; i++) {
        if (!reach[i]) continue;
        for (const step of [1, 2]) {
          const j = i + step;
          if (j < h.length && Math.abs((h[j] ?? 0) - (h[i] ?? 0)) <= cap) reach[j] = true;
        }
      }
      if (reach[h.length - 1] === true) return cap;
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.h.length) marks['i'] = v['i'];
    const highlight = typeof v['i'] === 'number' ? [v['i'] - 1, v['i'] - 2].filter((x) => x >= 0) : [];
    const done = Array.isArray(v['best']) ? (v['best'] as unknown[]).map((_, k) => k) : [];
    return arrayViz(input.h, { marks, highlight, settled: done });
  },
  brute: {
    name: 'Try every route by recursion',
    idea: 'The best route to stone i arrives either from stone i - 1 or from stone i - 2. Ask the same question for those stones recursively and take the better of the two arrivals; without remembering answers the same stones are solved again and again.',
    watch: ['i', 'one', 'two'],
    listing: `function solve({ h }) {
  function worst(i) {
    if (i === 0) return 0;
    const one = Math.max(worst(i - 1), Math.abs(h[i] - h[i - 1]));
    if (i === 1) return one;
    const two = Math.max(worst(i - 2), Math.abs(h[i] - h[i - 2]));
    return Math.min(one, two);
  }
  return worst(h.length - 1);
}`,
    notes: [
      header,
      N(2, 'Defines worst(i): the smallest worst jump on any route from stone 0 to stone i.', 'The answer for the last stone is built from the answers for the stones before it.', 'It reads h from solve and calls itself for i - 1 and i - 2.', 'A loop with a table (the optimal approach) gives the same answers without repeats.', 'Writing a recurrence down directly before optimising it.'),
      N(3, 'Stops at the first stone: reaching it costs nothing.', 'The frog starts on stone 0, so no jump has been made yet.', 'Returns 0 at once when i is 0, before any recursion.', 'Returning -1 or Infinity here would poison every route built on it.', 'The base case of every "reach the start" recursion.'),
      N(4, 'Scores arriving from the previous stone: the worse of that route and this last jump.', 'A route\'s cost is its single largest jump, so adding a jump takes a maximum, not a sum.', 'Math.max of worst(i - 1) and the height difference between stones i - 1 and i.', 'Adding the jump (as in the classic frog problem) answers a different question: total effort.', 'Extending a bottleneck path by one edge.'),
      N(5, 'Stone 1 can only be reached from stone 0, so that one arrival is the answer.', 'There is no stone i - 2 when i is 1.', 'Returns one straight away when i is 1.', 'Checking i - 2 >= 0 inside a single expression would hide the special case.', 'Guarding an index that would fall off the front of the array.'),
      N(6, 'Scores arriving from two stones back: the worse of that route and the long jump.', 'Skipping a stone can avoid a single steep step, so this arrival may be better.', 'Math.max of worst(i - 2) and the height difference between stones i - 2 and i.', 'Only one and two-stone jumps are allowed, so no other arrival exists.', 'The second branch of a two-choice recurrence.'),
      N(7, 'Keeps the better of the two arrivals.', 'Either arrival is a valid route; the smaller worst jump wins.', 'Math.min of one and two.', 'Taking the max would find the worst route instead of the best one.', 'Choosing the best option in a minimise-the-maximum recurrence.'),
      N(9, 'Asks for the best worst jump to the last stone and returns it.', 'The last stone is where the frog must finish.', 'Calls worst with index h.length - 1.', 'Starting the recursion from stone 0 forwards works too, with the base case at the end.', 'Launching a top-down recursion from the goal.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call makes up to two more calls and nothing is remembered, so the call count grows like the Fibonacci numbers; the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Fill a table left to right',
    idea: 'best[i] is the smallest worst jump to reach stone i. It depends only on best[i - 1] and best[i - 2], so filling the table from left to right computes every stone once.',
    watch: ['i', 'cost', 'best'],
    listing: `function solve({ h }) {
  const best = [0];
  for (let i = 1; i < h.length; i++) {
    let cost = Math.max(best[i - 1], Math.abs(h[i] - h[i - 1]));
    if (i >= 2) {
      cost = Math.min(cost, Math.max(best[i - 2], Math.abs(h[i] - h[i - 2])));
    }
    best.push(cost);
  }
  return best[h.length - 1];
}`,
    notes: [
      header,
      N(2, 'Starts the table with best[0] = 0.', 'Standing on the first stone needs no jump at all.', 'An array holding the one known answer; later answers are pushed onto it.', 'A fixed-size array filled with Infinity would work as well.', 'Seeding a bottom-up DP table with its base case.'),
      N(3, 'Visits each later stone in order.', 'best[i] needs best[i - 1] and best[i - 2], which are already filled when i grows.', 'i runs from 1 to the last index.', 'Going right to left would read values not computed yet.', 'Ordering a DP so dependencies come first.'),
      N(4, 'Scores arriving from the previous stone.', 'The route to i - 1 plus one more jump has a worst jump of the larger of the two.', 'Math.max of best[i - 1] and the height difference to stone i - 1.', 'A sum instead of a max would solve the classic total-cost frog problem.', 'Extending a bottleneck path by one step.'),
      N(5, 'Checks that a stone two back exists.', 'Stone 1 has only one way in; reading best[-1] would give undefined.', 'A plain comparison on i.', 'Starting the loop at 2 after handling stone 1 separately does the same.', 'Guarding a look-back that would fall off the array.'),
      N(6, 'Keeps the better of the one-stone arrival and the two-stone arrival.', 'The smaller worst jump is the route the frog should take.', 'Math.min of cost and the max of best[i - 2] and the long jump.', 'Keeping both arrivals and comparing later only adds variables.', 'Taking the best of two transitions in a DP.'),
      N(8, 'Records the answer for stone i.', 'Later stones read it as best[i - 1] or best[i - 2].', 'push appends at index i, because the table already has i entries.', 'Two rolling variables would save memory but hide the table in the picture.', 'Storing a finished DP cell.'),
      N(10, 'Returns the answer for the last stone.', 'The frog must finish on stone n - 1.', 'Reads the final table entry.', 'Returning cost works too, but best[h.length - 1] states the meaning.', 'Reading the goal cell of a DP table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each stone is computed once from two earlier entries; the table holds one number per stone (two rolling variables would make it O(1)).' },
  },
  teaching: {
    statement: 'A frog stands on the first of n stones in a row; stone i has height h[i]. From stone i it may jump to stone i + 1 or stone i + 2. A jump costs the absolute height difference of its two stones. Unlike the classic version, the frog does not care about the total: it wants the route whose single most expensive jump is as cheap as possible. Return that smallest possible largest jump for reaching the last stone.',
    inputFormat: 'h: the stone heights in order, n = 2 to 10 whole numbers (n is the count).',
    outputFormat: 'One number: the minimum, over all routes, of the largest jump cost on the route.',
    intuition: 'Any route to stone i ends with a jump from i - 1 or from i - 2. If the best route to those stones is known, the route to i through them has a worst jump of max(that route, the last jump). Take the smaller of the two.',
    bruteForce: 'Recurse on worst(i) = min(max(worst(i - 1), jump), max(worst(i - 2), long jump)) without memory: exponential calls.',
    optimal: 'Fill best[0..n-1] left to right with the same rule: O(n) time, O(n) table (or O(1) with two variables).',
    edgeCases: ['Two stones → one jump, so the answer is their height difference.', 'All heights equal → every jump costs 0.', 'A single tall stone in the middle can be skipped by a two-stone jump.', 'n up to 100,000 in the original: quadratic or exponential work is too slow there.'],
    mistakes: ['Adding jump costs instead of taking the maximum.', 'Reading best[i - 2] when i is 1.', 'Taking max instead of min when choosing between the two arrivals.'],
    hints: ['What does a route\'s cost change to when one more jump is added to it?', 'From which two stones can the frog arrive at stone i?'],
    interview: 'Point out that this is the classic frog DP with (+, min) replaced by (max, min): the same table works for any "path cost" that only grows as the path grows. Mention the O(1)-memory version.',
  },
  examples: [
    { name: 'Skipping a spike', raw: { h: '1, 100, 2, 3' }, why: 'Jumping from stone 0 straight to stone 2 avoids the tall stone; the answer is 1.' },
    { name: 'Mixed route', raw: { h: '10, 30, 20, 50, 40' }, why: 'Every route has a jump of at least 20; both arrivals at the end tie on 20.' },
    { name: 'Two stones', raw: { h: '5, 9' }, why: 'The smallest input: one jump of 4.' },
    { name: 'Flat row', raw: { h: '7, 7, 7, 7' }, why: 'Equal heights make every jump free, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX);
    const top = rand() < 0.5 ? 20 : 1000;
    return { h: Array.from({ length: n }, () => randInt(rand, 1, top)).join(', ') };
  },
});
