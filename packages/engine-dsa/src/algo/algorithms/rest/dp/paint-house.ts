import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly costs: number[][];
}

const MAX_HOUSES = 6;
const COLOURS = ['red', 'green', 'blue'];

const header = solveNote(
  'returns the cheapest total for painting every house so that no two neighbours share a colour',
  'costs, one row of three prices per house',
  'A plain function is enough: the price table is only read, and one number comes back.',
  'Any row-by-row choice where each pick only has to differ from the pick just before it.',
);

function parseCosts(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('costs', 'Enter at least one house: three prices separated by commas, houses separated by semicolons or new lines.');
  const rows = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
  if (rows.length > MAX_HOUSES) return err('costs', `${S(rows.length)} houses is over the limit of ${S(MAX_HOUSES)}.`);
  const out: number[][] = [];
  for (const [k, r] of rows.entries()) {
    const row = intList(r, 'costs', { min: 3, max: 3, lo: 1, hi: 20 });
    if (!row.ok) return err('costs', `House ${S(k)}: ${row.errors[0]?.message ?? 'needs three prices'} Each house needs exactly three prices from 1 to 20.`);
    out.push(row.input);
  }
  return { ok: true, input: out };
}

function draw(v: Vars, input: In): Viz {
  const cells = input.costs.map((r) => r.map(S));
  const rowLabels = input.costs.map((_, k) => `house ${S(k)}`);
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  if (typeof v['r'] === 'number' && typeof v['g'] === 'number' && typeof v['b'] === 'number') {
    cells.push([S(v['r']), S(v['g']), S(v['b'])]);
    rowLabels.push('best ending');
  }
  const tones = cells.map((row, k) => row.map((_, j) => (k === i && (c === -1 || c === j) ? ('on' as const) : k === cells.length - 1 && rowLabels[k] === 'best ending' ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels,
    colLabels: COLOURS,
    current: i >= 0 && i < input.costs.length && c >= 0 ? [i, c] : null,
    depsLabel: 'the house (and colour) being priced',
  });
}

export const paintHouse = problem<In, number>({
  id: 'paint-house',
  title: 'Paint House',
  source: restCredit(334, 'Paint House', [
    tufPage('paint-house', 'Paint House'),
    doocs(256, 'Paint House'),
    leetcode('paint-house', 256, 'Paint House'),
  ]),
  family: 'dp',
  catalogueIds: ['t0334'],
  fields: [{ name: 'costs', label: 'Prices per house', hint: `One house per line (or separated by ;), three prices each for red, green, blue, from 1 to 20. 1 to ${S(MAX_HOUSES)} houses.` }],
  limits: `1–${S(MAX_HOUSES)} houses, each with 3 prices from 1 to 20. (The original allows 100 houses; six keeps the plain recursion's call tree within the step budget.)`,
  parse(raw): Parsed<In> {
    const c = parseCosts(raw['costs']);
    return c.ok ? { ok: true, input: { costs: c.input } } : c;
  },
  oracle({ costs }) {
    const n = costs.length;
    let best = Infinity;
    const total = 3 ** n;
    for (let code = 0; code < total; code++) {
      let x = code;
      let prev = -1;
      let sum = 0;
      let ok = true;
      for (let h = 0; h < n; h++) {
        const col = x % 3;
        x = Math.floor(x / 3);
        if (col === prev) ok = false;
        prev = col;
        sum += costs[h]?.[col] ?? 0;
      }
      if (ok && sum < best) best = sum;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every colour for every house',
    idea: 'Paint house i with each colour that differs from the previous house, recurse on the rest, and keep the cheapest total. Every valid colouring is tried, so the work grows like 3 · 2^(n-1).',
    watch: ['i', 'prev', 'c', 'best'],
    listing: `function solve({ costs }) {
  function paint(i, prev) {
    if (i === costs.length) {
      return 0;
    }
    let best = Infinity;
    for (let c = 0; c < 3; c++) {
      if (c !== prev) {
        best = Math.min(best, costs[i][c] + paint(i + 1, c));
      }
    }
    return best;
  }
  return paint(0, -1);
}`,
    notes: [
      header,
      N(2, 'Declares paint(i, prev): the cheapest cost for houses i onward when house i - 1 has colour prev.', 'The only thing a later house needs to know about the past is the colour of its left neighbour.', 'Two parameters: the house index and the colour used just before it (-1 for "none").', 'Passing the whole colouring so far would work but carries far more than is needed.', 'The usual shape of a "choose for each position" recursion.'),
      N(3, 'Checks whether every house has been painted.', 'Past the last house there is nothing left to pay for.', 'i equal to the number of houses means the row is finished.', 'Stopping at the last house instead would need its three colours handled separately.', 'The base case of any recursion over positions.'),
      N(4, 'Returns 0: no houses left costs nothing.', 'The caller adds its own house price on top of this.', 'A plain zero, so sums along the path stay correct.', 'Returning Infinity here would make every path look impossible.', 'The neutral value of a sum at the end of a path.'),
      N(6, 'Starts best at Infinity before trying colours.', 'Any real total is smaller, so the first colour tried replaces it.', 'Infinity loses every Math.min comparison.', 'Starting at 0 would make the minimum stuck at 0.', 'A running minimum with a sentinel.'),
      N(7, 'Tries the three colours 0, 1, 2 for house i.', 'Each colour may lead to the cheapest finish.', 'c runs from 0 (red) to 2 (blue).', 'Writing three separate calls would repeat the same code three times.', 'Branching over a small fixed set of choices.'),
      N(8, 'Skips the colour the previous house used.', 'Neighbouring houses may not share a colour.', 'Only c different from prev goes on; prev is -1 for the first house, which matches nothing.', 'Filtering after the recursion would waste whole subtrees.', 'Pruning a choice that breaks the rule before exploring it.'),
      N(9, 'Prices this colour plus the cheapest finish after it, and keeps the smaller total.', 'House i in colour c costs costs[i][c], and the rest must avoid c next door.', 'paint(i + 1, c) solves the remaining houses; Math.min keeps the best so far.', 'Collecting all totals in a list and taking the minimum later uses more memory.', 'The core step of a minimum-cost recursion.'),
      N(12, 'Returns the cheapest total found for houses i onward.', 'Both allowed colours have been tried, so best is the true minimum.', 'best now holds the smaller of the two allowed options (three for the first house).', 'Returning the colours too would let the caller print the painting.', 'Ending a recursive step with its best value.'),
      N(14, 'Starts at house 0 with no previous colour.', 'The whole row is the problem being asked.', 'prev = -1 lets the first house take any of the three colours.', 'Calling paint three times by hand for the first house would also work.', 'Kicking off a recursion from the first position.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'The first house has 3 choices and every later one has 2, so about 3 · 2^(n-1) colourings are explored; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (house, previous colour)',
    idea: 'paint(i, prev) only depends on i and prev, so there are just n · 4 different calls. Store each answer the first time it is worked out and hand it back on every later call.',
    watch: ['i', 'prev', 'c', 'best', 'memo'],
    listing: `function solve({ costs }) {
  const memo = costs.map(() => [-1, -1, -1, -1]);
  function paint(i, prev) {
    if (i === costs.length) {
      return 0;
    }
    if (memo[i][prev + 1] !== -1) {
      return memo[i][prev + 1];
    }
    let best = Infinity;
    for (let c = 0; c < 3; c++) {
      if (c !== prev) {
        best = Math.min(best, costs[i][c] + paint(i + 1, c));
      }
    }
    memo[i][prev + 1] = best;
    return best;
  }
  return paint(0, -1);
}`,
    notes: [
      header,
      N(2, 'Makes a memo table: one row per house, four slots for prev = -1, 0, 1, 2.', 'Each (house, previous colour) pair needs a place to keep its answer.', 'Slot prev + 1 shifts -1 to index 0; -1 in a slot means "not worked out yet".', 'A Map keyed by "i,prev" would also work but is slower to read.', 'Top-down dynamic programming over a small state space.'),
      N(3, 'Declares paint(i, prev), the cheapest cost for houses i onward after colour prev.', 'The state is the same as in the plain recursion; only the caching is new.', 'Two parameters: the house index and the colour just before it.', 'Changing the state would change the meaning of the memo table.', 'Any recursion whose calls repeat with the same arguments.'),
      N(4, 'Checks whether every house has been painted.', 'Past the last house nothing more is owed.', 'i equal to the number of houses ends the path.', 'Storing the base case in the memo too would be harmless but unnecessary.', 'The base case of the recursion.'),
      N(5, 'Returns 0 for "no houses left".', 'The caller adds its own house price on top.', 'A plain zero keeps the sums correct.', 'Infinity here would make every path impossible.', 'The neutral value at the end of a path.'),
      N(7, 'Checks whether this (house, previous colour) was already solved.', 'Different paths reach the same state; the second visit can reuse the answer.', 'Any value other than -1 is a finished answer, since real totals are positive.', 'Using undefined as the marker works too; -1 keeps the table numeric.', 'The cache lookup of memoised recursion.'),
      N(8, 'Returns the stored answer without recomputing it.', 'The whole subtree under this state was already explored once.', 'Reads memo[i][prev + 1] straight back.', 'Recomputing would give the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(10, 'Starts best at Infinity.', 'Any real total beats it, so the first allowed colour replaces it.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(11, 'Tries colours 0, 1 and 2 for house i.', 'Any of them might start the cheapest finish.', 'c runs from 0 to 2.', 'Three hand-written branches would repeat code.', 'Branching over a small fixed set of choices.'),
      N(12, 'Skips the colour of the previous house.', 'Neighbours must differ.', 'c must not equal prev; prev = -1 lets every colour through.', 'Checking afterwards would waste a whole subtree.', 'Pruning a forbidden choice early.'),
      N(13, 'Prices colour c plus the best finish after it, keeping the smaller total.', 'This is the same choice as before; the recursive call may now be a cache hit.', 'costs[i][c] + paint(i + 1, c), folded into best with Math.min.', 'Storing all candidates first would use extra memory for nothing.', 'The core step of a minimum-cost recursion.'),
      N(16, 'Saves the answer for this state in the memo table.', 'Every later call with the same (i, prev) can now return at once.', 'Writes best into memo[i][prev + 1].', 'Saving before the loop finishes would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(17, 'Returns the cheapest total for houses i onward.', 'The caller adds it to its own price.', 'best holds the minimum over the allowed colours.', 'Returning memo[i][prev + 1] is the same value.', 'Ending a memoised call.'),
      N(19, 'Starts at house 0 with no previous colour.', 'The full row is the question.', 'prev = -1 maps to slot 0 of the memo row.', 'Starting from the last house would need the recursion turned around.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are n · 4 states and each tries 3 colours once, so the work is linear in n; the memo table and call stack are O(n).' },
  },
  optimal: {
    name: 'Bottom-up, three running totals',
    idea: 'Keep r, g, b: the cheapest cost so far if the latest house is red, green or blue. The next house in red adds its red price to the smaller of g and b, and the same for the others. Only three numbers are ever kept.',
    watch: ['i', 'nr', 'ng', 'nb', 'r', 'g', 'b'],
    listing: `function solve({ costs }) {
  let r = costs[0][0];
  let g = costs[0][1];
  let b = costs[0][2];
  for (let i = 1; i < costs.length; i++) {
    const nr = costs[i][0] + Math.min(g, b);
    const ng = costs[i][1] + Math.min(r, b);
    const nb = costs[i][2] + Math.min(r, g);
    r = nr;
    g = ng;
    b = nb;
  }
  return Math.min(r, g, b);
}`,
    notes: [
      header,
      N(2, 'Sets r to the cost of painting house 0 red.', 'With one house the cheapest "ends in red" total is just its red price.', 'Reads costs[0][0].', 'Starting all three at 0 and looping from house 0 also works.', 'Seeding a row-by-row dynamic program with its first row.'),
      N(3, 'Sets g to the cost of painting house 0 green.', 'The same start for the green ending.', 'Reads costs[0][1].', 'An array of three would hold the same numbers.', 'Seeding the second running total.'),
      N(4, 'Sets b to the cost of painting house 0 blue.', 'The same start for the blue ending.', 'Reads costs[0][2].', 'A full n × 3 table would keep every row, which is not needed.', 'Seeding the third running total.'),
      N(5, 'Moves to each next house in turn.', 'Each house only depends on the totals of the house before it.', 'i runs from 1 to the last house.', 'Recursion from the end gives the same numbers in reverse order.', 'Bottom-up dynamic programming along a row.'),
      N(6, 'Works out the best total if house i is red.', 'A red house must follow a green or blue one, whichever was cheaper.', 'Red price plus Math.min(g, b).', 'Updating r in place would spoil the value g and b still need.', 'One transition of the state machine "colour of the last house".'),
      N(7, 'Works out the best total if house i is green.', 'A green house must follow a red or blue one.', 'Green price plus Math.min(r, b), using the old r.', 'Writing it as a loop over colours would be more general but harder to read.', 'The second transition.'),
      N(8, 'Works out the best total if house i is blue.', 'A blue house must follow a red or green one.', 'Blue price plus Math.min(r, g), using the old r and g.', 'Any order works because the new values go into separate names.', 'The third transition.'),
      N(9, 'Replaces r with the new red total.', 'The old value is no longer needed once all three new ones exist.', 'A plain assignment from nr.', 'Swapping two arrays of three is the array version of the same idea.', 'Rolling the state forward.'),
      N(10, 'Replaces g with the new green total.', 'Same roll-forward for green.', 'A plain assignment from ng.', 'Destructuring [r, g, b] = [nr, ng, nb] does all three in one line.', 'Rolling the state forward.'),
      N(11, 'Replaces b with the new blue total.', 'Same roll-forward for blue.', 'A plain assignment from nb.', 'Keeping every row would allow printing the colours but costs O(n) memory.', 'Rolling the state forward.'),
      N(13, 'Returns the cheapest of the three endings.', 'The last house can be any colour; the answer is the best of them.', 'Math.min over r, g and b.', 'Returning only r would wrongly force the last house red.', 'Reading the answer off the last row of a dynamic program.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the houses with three additions each; only six numbers are kept at any time.' },
  },
  teaching: {
    statement: 'A row of houses must each be painted red, green or blue. Each house has its own price for each colour. Two houses next to each other may not have the same colour. Find the smallest total price for painting the whole row.',
    inputFormat: 'costs: one row per house, each row holding three whole numbers — the price of red, green and blue for that house.',
    outputFormat: 'One whole number: the cheapest total price for painting every house with no two neighbours alike.',
    intuition: 'For the next house, all that matters about the past is the colour of the house just before it and the cheapest way to have got there. Keep the best total for each of the three possible "last colours" and update them house by house.',
    bruteForce: 'Recursively choose a colour for each house that differs from the previous one and keep the cheapest total: about 3 · 2^(n-1) colourings.',
    optimal: 'Keep three running totals (ending in red, green, blue); each new house adds its price to the cheaper of the other two totals. O(n) time and O(1) memory.',
    edgeCases: ['A single house → the answer is its cheapest colour.', 'All prices equal → any valid colouring costs n times that price.', 'The cheapest colour of two neighbours is the same → one of them must take its second choice.'],
    mistakes: ['Greedily picking each house\'s cheapest colour that differs from the last one — an early cheap pick can force an expensive one later.', 'Updating r before computing g and b from the old r.', 'Returning one of the three totals instead of the minimum of all three.'],
    hints: ['What is the only fact about earlier houses that the next house needs?', 'If you knew the cheapest cost to paint houses 0..i with house i ending green, how would you get house i + 1 ending red?'],
    interview: 'State the recurrence first: best[i][c] = costs[i][c] + min of best[i - 1] over the other two colours. Then mention rolling it into three variables. Follow-ups: k colours (Paint House II) — keep the smallest and second smallest of the previous row.',
  },
  examples: [
    { name: 'Greedy would go wrong', raw: { costs: '1, 2, 9\n1, 9, 9\n9, 9, 3' }, why: 'Taking red (1) for house 0 forces 9 on house 1, total 13; giving house 0 green (2) lets house 1 take red (1), total 6.' },
    { name: 'Single house', raw: { costs: '7, 3, 9' }, why: 'The smallest row: the answer is the cheapest colour, 3.' },
    { name: 'Five houses', raw: { costs: '4, 12, 6; 10, 3, 8; 5, 7, 2; 6, 1, 11; 3, 9, 4' }, why: 'Longer row where the same states are reached many times, so the memo saves real work.' },
    { name: 'All prices equal', raw: { costs: '5, 5, 5; 5, 5, 5' }, why: 'Every valid colouring costs the same: 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_HOUSES);
    const hi = rand() < 0.3 ? 4 : 20;
    const rows = Array.from({ length: n }, () => [randInt(rand, 1, hi), randInt(rand, 1, hi), randInt(rand, 1, hi)].join(', '));
    return { costs: rows.join('; ') };
  },
});
