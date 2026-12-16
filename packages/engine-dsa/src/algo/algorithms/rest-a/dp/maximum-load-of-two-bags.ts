import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gridViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly weights: number[];
  readonly w1: number;
  readonly w2: number;
}

const header = solveNote(
  'returns the largest total weight two bags with capacities w1 and w2 can carry, each item used at most once',
  'weights, w1 and w2',
  'A plain function is enough; the state is just the two loads.',
  'Packing items into two trucks, two containers or two servers with fixed capacities.',
);

function canPic(can: unknown, x: unknown): Viz {
  const rows = Array.isArray(can) ? (can as boolean[][]) : [];
  const cells = rows.map((r) => r.map((b) => (b ? 'T' : '·')));
  const row = typeof x === 'number' && x < cells.length ? x : null;
  return gridViz(cells, {
    tones: rows.map((r, i) => r.map((b) => (row === i ? ('on' as const) : b ? ('done' as const) : ('plain' as const)))),
    rowLabels: rows.map((_, i) => `bag1=${String(i)}`),
    colLabels: (rows[0] ?? []).map((_, j) => `bag2=${String(j)}`),
    current: null,
    depsLabel: 'T = these two loads are reachable with the items so far; the highlighted row is the one just built',
  });
}

export const maximumLoadOfTwoBags = problem<In, number>({
  id: 'maximum-load-of-two-bags',
  title: 'Maximum Load Of Two Bags',
  source: restCredit(1083, 'Maximum Load Of Two Bags', [tufPage('maximum-load-of-two-bags', 'Maximum Load Of Two Bags')]),
  family: 'dp',
  catalogueIds: ['t1083'],
  fields: [
    { name: 'weights', label: 'Item weights', hint: 'Whole numbers from 1 to 10, separated by commas. 1 to 5 of them.' },
    { name: 'w1', label: 'Bag 1 capacity', hint: 'A whole number from 1 to 10.' },
    { name: 'w2', label: 'Bag 2 capacity', hint: 'A whole number from 1 to 10.' },
  ],
  limits: '1–5 items, each weighing 1–10; capacities w1 and w2 from 1 to 10. (The original allows 100 items of up to 100 and capacities up to 300; these sizes keep the three-way brute force and the whole table visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['weights'], 'weights', { min: 1, max: 5, lo: 1, hi: 10 });
    if (!a.ok) return a;
    const w1 = intValue(raw['w1'], 'w1', 1, 10);
    if (!w1.ok) return w1;
    const w2 = intValue(raw['w2'], 'w2', 1, 10);
    if (!w2.ok) return w2;
    return { ok: true, input: { weights: a.input, w1: w1.input, w2: w2.input } };
  },
  oracle({ weights, w1, w2 }) {
    let best = 0;
    const total = 3 ** weights.length;
    for (let code = 0; code < total; code++) {
      let c = code;
      let b1 = 0;
      let b2 = 0;
      for (const w of weights) {
        const where = c % 3;
        c = Math.floor(c / 3);
        if (where === 1) b1 += w;
        if (where === 2) b2 += w;
      }
      if (b1 <= w1 && b2 <= w2) best = Math.max(best, b1 + b2);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v) {
    return canPic(v['can'], v['x']);
  },
  brute: {
    name: 'Try all three choices for every item',
    idea: 'Each item either stays out, goes into bag 1 if it fits, or goes into bag 2 if it fits. Recursively try every choice and keep the heaviest total. Correct by exhaustion, but n items give up to 3ⁿ branches.',
    watch: ['i', 'r1', 'r2', 'res'],
    pic(v, input) {
      const i = v['i'];
      return typeof i === 'number' && i < input.weights.length ? arrayViz(input.weights, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, p) => p) }) : arrayViz(input.weights, { settled: input.weights.map((_, p) => p) });
    },
    listing: `function solve({ weights, w1, w2 }) {
  function best(i, r1, r2) {
    if (i === weights.length) {
      return 0;
    }
    let res = best(i + 1, r1, r2);
    if (weights[i] <= r1) {
      res = Math.max(res, weights[i] + best(i + 1, r1 - weights[i], r2));
    }
    if (weights[i] <= r2) {
      res = Math.max(res, weights[i] + best(i + 1, r1, r2 - weights[i]));
    }
    return res;
  }
  return best(0, w1, w2);
}`,
    notes: [
      header,
      N(2, 'Enters best(i, r1, r2): the most weight items i onwards can add with r1 and r2 room left.', 'The choices for later items depend only on which item comes next and how much room is left.', 'i is the next item; r1 and r2 are the remaining capacities.', 'Passing the loads used so far instead of room left works the same way.', 'Recursion over items with capacity state.'),
      N(3, 'Checks whether every item has been decided.', 'With no items left, nothing more can be added.', 'i equal to the number of items means the list is exhausted.', 'Checking i > weights.length - 1 says the same less clearly.', 'The base case of an include/exclude recursion.'),
      N(4, 'Returns 0: no remaining items, no extra weight.', 'The totals are built up on the way back from the calls.', 'A plain return of zero.', 'Returning -Infinity for impossible states is needed only when a choice can be invalid.', 'Ending a recursive branch.'),
      N(6, 'Tries leaving item i out of both bags.', 'Skipping is always allowed, so it is the starting answer.', 'Recurses to the next item with the same room left.', 'Starting res at 0 and recursing in the if branches only would forget this choice.', 'The exclude branch of a choice.'),
      N(7, 'Checks whether item i fits in bag 1.', 'An item may only go into a bag with enough room left.', 'Compares the weight with the room r1.', 'Letting r1 go negative and rejecting later costs extra calls.', 'Guarding an include branch by capacity.'),
      N(8, 'Tries putting item i into bag 1 and keeps the better total.', 'This choice adds the item\'s weight and shrinks bag 1\'s room.', 'Math.max compares with the best choice found so far.', 'Storing each option in its own variable then comparing is equivalent.', 'The include branch of a choice.'),
      N(10, 'Checks whether item i fits in bag 2.', 'The second bag is an independent option for the same item.', 'Compares the weight with the room r2.', 'Using else if here would wrongly forbid bag 2 whenever bag 1 fits.', 'Guarding an include branch by capacity.'),
      N(11, 'Tries putting item i into bag 2 and keeps the better total.', 'Sometimes bag 2 is the better home for this item.', 'Recurses with r2 reduced by the item\'s weight.', 'Swapping the bags\' roles does not change the result.', 'The third branch of a three-way choice.'),
      N(13, 'Returns the best of the choices tried for item i.', 'The caller adds its own choices on top of this value.', 'res holds the maximum over skip, bag 1 and bag 2.', 'Memoising on (i, r1, r2) here would turn this into the DP.', 'Combining branch results.'),
      N(15, 'Starts the search with item 0 and both bags empty.', 'The full rooms w1 and w2 are available at the start.', 'Calls best(0, w1, w2) and returns its answer.', 'Starting from the last item and moving backwards works just as well.', 'The entry call of a recursion.'),
    ],
    complexity: { time: 'O(3ⁿ)', space: 'O(n)', reason: 'Every item branches up to three ways, so there are up to 3ⁿ calls; the recursion is n deep.' },
  },
  optimal: {
    name: 'Reachable-loads table, one row at a time',
    idea: 'Keep a table can[x][y]: true when some choice of the items seen so far puts exactly x in bag 1 and y in bag 2. For each new item, rebuild the table row by row: a pair (x, y) is reachable if it already was, or if taking the item out of bag 1 (x - wt, y) or out of bag 2 (x, y - wt) lands on a pair that was reachable before. At the end, the largest x + y that is reachable is the answer.',
    watch: ['can', 'prev', 'wt', 'x', 'ans'],
    listing: `function solve({ weights, w1, w2 }) {
  let can = Array.from({ length: w1 + 1 }, () => Array(w2 + 1).fill(false));
  can[0][0] = true;
  for (const wt of weights) {
    const prev = can;
    can = [];
    for (let x = 0; x <= w1; x++) {
      can.push(prev[x].map((ok, y) => ok || (x >= wt && prev[x - wt][y]) || (y >= wt && prev[x][y - wt])));
    }
  }
  let ans = 0;
  for (let x = 0; x <= w1; x++) {
    ans = Math.max(ans, ...can[x].map((ok, y) => (ok ? x + y : 0)));
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates the table can, (w1 + 1) rows by (w2 + 1) columns, all false.', 'Row x and column y stand for exact loads in bag 1 and bag 2.', 'Array.from builds a fresh row array for each x, so rows are not shared.', 'Array(w1 + 1).fill(row) would share one row everywhere — a classic bug.', 'Allocating a two-dimensional DP table.'),
      N(3, 'Marks the empty packing (0, 0) as reachable.', 'Before any item, both bags are empty.', 'Sets one cell to true.', 'Starting with the first item\'s states directly needs a special case.', 'Seeding a reachability DP.'),
      N(4, 'Takes the next item, weight wt.', 'Items are added one at a time, each used at most once.', 'for...of over the weights.', 'Indexing by position would read the same with more noise.', 'The outer loop of a 0/1 knapsack.'),
      N(5, 'Keeps the table from before this item as prev.', 'Every new cell must be decided from the old table only, so the item is used at most once.', 'prev points at the old table; nothing is copied.', 'Updating one table in place works only if x and y are scanned downwards, a subtler argument.', 'Double buffering a DP layer.'),
      N(6, 'Starts the new table empty.', 'Its rows are built one by one below.', 'An empty array that the loop pushes rows into.', 'Preallocating all rows and filling them works the same.', 'Building the next DP layer.'),
      N(7, 'Visits every bag-1 load x.', 'Each row of the new table is built in one go.', 'x runs from 0 to w1.', 'A second loop over y would decide one cell per step instead of a whole row.', 'Scanning a DP table row by row.'),
      N(8, 'Builds row x: cell y is reachable if it was, or if the item could have gone into bag 1 or bag 2 to get there.', 'Putting the item into bag 1 moves a packing from (x - wt, y) to (x, y); into bag 2, from (x, y - wt). Leaving it out keeps (x, y).', 'map over the old row; the x >= wt and y >= wt checks keep the indexes inside the table.', 'Pushing forward from each reachable cell (marking (x + wt, y) and (x, y + wt)) gives the same table.', 'A 0/1 knapsack transition written as a pull from the previous layer.'),
      N(11, 'Starts the answer ans at 0.', 'Carrying nothing is always possible, so 0 is the floor.', 'let, because the scan below may raise it.', 'Starting at -1 would only matter if (0, 0) could be unreachable, which it never is.', 'A running maximum.'),
      N(12, 'Visits every bag-1 load x again.', 'The best reachable pair can be in any row.', 'x runs from 0 to w1.', 'Scanning from the largest loads down could stop early.', 'Reading the answer from a DP table.'),
      N(13, 'Raises ans to the heaviest reachable total in row x.', 'A reachable cell (x, y) means the bags carry x + y together; unreachable cells count as 0.', 'map turns each cell into x + y or 0, and Math.max takes the largest with ans.', 'Two nested loops with an if do the same, one cell per step.', 'Maximising over a filtered row.'),
      N(15, 'Returns the heaviest total the two bags can carry.', 'Every reachable packing has been checked.', 'ans is at least 0, for leaving every item out.', 'Returning the two loads separately is a different output.', 'The end of a reachability DP.'),
    ],
    complexity: { time: 'O(n·w1·w2)', space: 'O(w1·w2)', reason: 'Each of the n items rebuilds the whole (w1 + 1) × (w2 + 1) table once; two tables of that size exist at a time.' },
  },
  teaching: {
    statement: 'You have items with given weights and two bags: bag 1 can hold at most w1 in total, bag 2 at most w2. Each item can go into one bag or be left out. Return the largest total weight the two bags can carry together.',
    inputFormat: 'weights: a list of positive whole numbers. w1, w2: positive whole numbers, the bag capacities.',
    outputFormat: 'One whole number: the maximum combined load of both bags.',
    intuition: 'With one bag this is subset sum: which loads are reachable? With two bags the state is a pair of loads (x, y). Each item either changes nothing, adds to x, or adds to y. Track every reachable pair, then pick the heaviest.',
    bruteForce: 'Recursively give each item three choices (out, bag 1, bag 2), respecting the capacities: O(3ⁿ) time.',
    optimal: 'A 2D reachability table over (load of bag 1, load of bag 2), updated item by item: O(n·w1·w2) time, O(w1·w2) memory.',
    edgeCases: ['A single item → it goes into whichever bag can hold it; if neither can, the answer is 0.', 'An item heavier than both bags → it can only be left out.', 'Everything fits → the answer is the sum of all weights.', 'Filling the bigger bag greedily first can be wrong; the split matters.'],
    mistakes: ['Updating the table in place in increasing order, which lets one item be used twice.', 'Using else if for the second bag, so an item that fits bag 1 is never tried in bag 2.', 'Solving bag 1 optimally first and then bag 2 with the rest — a greedy split that can lose.'],
    hints: ['With one bag, what table would you keep? What changes when there are two?', 'For each item there are exactly three choices. How does each one move the state (x, y)?'],
    interview: 'Point out that two separate knapsacks in sequence are not optimal. Give the three-way recursion, then memoise on (item, room1, room2) or build the 2D reachability table; mention bitsets for speed.',
  },
  examples: [
    { name: 'The split matters', raw: { weights: '2, 3, 5', w1: '4', w2: '6' }, why: 'Bag 1 takes 3 and bag 2 takes 5: 8. All three items (10) cannot fit together.' },
    { name: 'One item, too heavy', raw: { weights: '9', w1: '3', w2: '4' }, why: 'The smallest input, where the only item fits in neither bag: 0.' },
    { name: 'Everything fits', raw: { weights: '1, 2, 3', w1: '5', w2: '2' }, why: 'Bag 1 takes 1 and 3 (or 2 and 3), bag 2 the rest: all 6 units travel.' },
    { name: 'One item, fits one bag', raw: { weights: '4', w1: '4', w2: '1' }, why: 'The single item only fits bag 1, exactly filling it: 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const weights = Array.from({ length: n }, () => randInt(rand, 1, 10));
    return { weights: weights.join(', '), w1: S(randInt(rand, 1, 10)), w2: S(randInt(rand, 1, 10)) };
  },
});
