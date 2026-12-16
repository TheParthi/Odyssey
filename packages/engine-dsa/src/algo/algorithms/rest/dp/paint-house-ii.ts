import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly costs: number[][];
}

const MAX_HOUSES = 4;
const MAX_COLOURS = 4;

const header = solveNote(
  'returns the cheapest total for painting every house with one of k colours so that no two neighbours match',
  'costs, one row of k prices per house',
  'A plain function is enough: the price table is only read and one number comes back.',
  'Any row-by-row choice from k options where each pick only has to differ from the pick just before it.',
);

function parseCosts(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('costs', 'Enter at least one house: its k prices separated by commas, houses separated by semicolons or new lines.');
  const rows = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
  if (rows.length > MAX_HOUSES) return err('costs', `${S(rows.length)} houses is over the limit of ${S(MAX_HOUSES)}.`);
  const out: number[][] = [];
  for (const [k, r] of rows.entries()) {
    const row = intList(r, 'costs', { min: 2, max: MAX_COLOURS, lo: 1, hi: 20 });
    if (!row.ok) return err('costs', `House ${S(k)}: ${row.errors[0]?.message ?? 'needs 2 to 4 prices'} Each house needs 2 to ${S(MAX_COLOURS)} prices from 1 to 20.`);
    if (out.length > 0 && row.input.length !== out[0]?.length) return err('costs', `House ${S(k)} has ${S(row.input.length)} prices but house 0 has ${S(out[0]?.length ?? 0)}; every house needs the same number of colours.`);
    out.push(row.input);
  }
  return { ok: true, input: out };
}

function draw(v: Vars, input: In): Viz {
  const k = input.costs[0]?.length ?? 0;
  const cells = input.costs.map((r) => r.map(S));
  const rowLabels = input.costs.map((_, h) => `house ${S(h)}`);
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const tones = cells.map((row, h) => row.map((_, j) => (h === i && (c === -1 || c === j) ? ('on' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels,
    colLabels: Array.from({ length: k }, (_, j) => `colour ${S(j)}`),
    current: i >= 0 && i < input.costs.length && c >= 0 && c < k ? [i, c] : null,
    depsLabel: 'the house (and colour) being priced',
  });
}

export const paintHouseIi = problem<In, number>({
  id: 'paint-house-ii',
  title: 'Paint House II',
  source: restCredit(431, 'Paint House II', [
    tufPage('paint-house-ii', 'Paint House II'),
    doocs(265, 'Paint House II'),
    leetcode('paint-house-ii', 265, 'Paint House II'),
  ]),
  family: 'dp',
  catalogueIds: ['t0431'],
  fields: [{ name: 'costs', label: 'Prices per house', hint: `One house per line (or separated by ;), each with the same number k of prices (2 to ${S(MAX_COLOURS)}), each from 1 to 20. 1 to ${S(MAX_HOUSES)} houses.` }],
  limits: `1–${S(MAX_HOUSES)} houses, 2–${S(MAX_COLOURS)} colours, prices 1–20. (The original allows 100 houses and 20 colours; these sizes keep the plain recursion's call tree within the step budget.)`,
  parse(raw): Parsed<In> {
    const c = parseCosts(raw['costs']);
    return c.ok ? { ok: true, input: { costs: c.input } } : c;
  },
  oracle({ costs }) {
    const n = costs.length;
    const k = costs[0]?.length ?? 0;
    let best = Infinity;
    const total = k ** n;
    for (let code = 0; code < total; code++) {
      let x = code;
      let prev = -1;
      let sum = 0;
      let ok = true;
      for (let h = 0; h < n; h++) {
        const col = x % k;
        x = Math.floor(x / k);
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
    name: 'Try every allowed colour for every house',
    idea: 'Give house i each colour that differs from the previous house, recurse on the houses after it, and keep the cheapest total. Every valid colouring is explored: k · (k - 1)^(n - 1) of them.',
    watch: ['i', 'prev', 'c', 'best'],
    listing: `function solve({ costs }) {
  const k = costs[0].length;
  function paint(i, prev) {
    if (i === costs.length) {
      return 0;
    }
    let best = Infinity;
    for (let c = 0; c < k; c++) {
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
      N(2, 'Reads k, the number of colours, from the first house.', 'Every house has the same number of prices, so one row tells the colour count.', 'The length of row 0 of the price table.', 'Passing k as a separate input would allow it to disagree with the table.', 'Reading a dimension off a rectangular table.'),
      N(3, 'Declares paint(i, prev): the cheapest cost for houses i onward when house i - 1 has colour prev.', 'The only fact a later house needs about the past is its left neighbour\'s colour.', 'Two parameters: the house index and the previous colour (-1 for "none").', 'Passing the whole colouring so far carries far more than is needed.', 'The usual shape of a "choose for each position" recursion.'),
      N(4, 'Checks whether every house has been painted.', 'Past the last house there is nothing left to pay for.', 'i equal to the number of houses means the row is finished.', 'Stopping at the last house would need its colours handled separately.', 'The base case of a recursion over positions.'),
      N(5, 'Returns 0: no houses left costs nothing.', 'The caller adds its own house price on top of this.', 'A plain zero keeps the sums along the path correct.', 'Returning Infinity here would make every path look impossible.', 'The neutral value of a sum at the end of a path.'),
      N(7, 'Starts best at Infinity before trying colours.', 'Any real total is smaller, so the first allowed colour replaces it.', 'Infinity loses every Math.min comparison.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(8, 'Tries every colour c for house i.', 'Any colour might start the cheapest finish.', 'c runs from 0 to k - 1.', 'Only the cheapest few colours could be tried, but that needs proof first.', 'Branching over a fixed set of choices.'),
      N(9, 'Skips the colour the previous house used.', 'Neighbouring houses may not share a colour.', 'Only c different from prev goes on; prev = -1 matches no colour.', 'Filtering after the recursion would waste whole subtrees.', 'Pruning a choice that breaks the rule before exploring it.'),
      N(10, 'Prices colour c plus the cheapest finish after it, and keeps the smaller total.', 'House i in colour c costs costs[i][c], and the rest must avoid c next door.', 'paint(i + 1, c) solves the remaining houses; Math.min keeps the best so far.', 'Collecting all totals in a list first uses more memory for nothing.', 'The core step of a minimum-cost recursion.'),
      N(13, 'Returns the cheapest total found for houses i onward.', 'Every allowed colour has been tried, so best is the true minimum.', 'best holds the smallest of the allowed options.', 'Returning the colours too would let the caller print the painting.', 'Ending a recursive step with its best value.'),
      N(15, 'Starts at house 0 with no previous colour.', 'The whole row is the question being asked.', 'prev = -1 lets the first house take any colour.', 'Looping over the first house\'s colours by hand would also work.', 'Kicking off a recursion from the first position.'),
    ],
    complexity: { time: 'O(k · (k-1)^(n-1))', space: 'O(n)', reason: 'The first house has k choices and every later one k - 1, so that many colourings are explored; the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (house, previous colour)',
    idea: 'paint(i, prev) depends only on i and prev, so there are just n · (k + 1) different calls. Store each answer the first time it is worked out and hand it back on every later call with the same pair.',
    watch: ['i', 'prev', 'c', 'best', 'memo'],
    listing: `function solve({ costs }) {
  const k = costs[0].length;
  const memo = costs.map(() => new Array(k + 1).fill(-1));
  function paint(i, prev) {
    if (i === costs.length) {
      return 0;
    }
    if (memo[i][prev + 1] !== -1) {
      return memo[i][prev + 1];
    }
    let best = Infinity;
    for (let c = 0; c < k; c++) {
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
      N(2, 'Reads k, the number of colours, from the first house.', 'The memo rows and the colour loop both need it.', 'The length of row 0 of the price table.', 'Reading costs[i].length every time gives the same number more slowly.', 'Reading a dimension off a rectangular table.'),
      N(3, 'Makes the memo table: one row per house, k + 1 slots for prev = -1 … k - 1.', 'Each (house, previous colour) pair needs one place to keep its answer.', 'Slot prev + 1 shifts -1 to index 0; -1 in a slot means "not worked out yet".', 'A Map keyed by "i,prev" also works but is slower to read and harder to draw.', 'Top-down dynamic programming over a small state space.'),
      N(4, 'Declares paint(i, prev), the cheapest cost for houses i onward after colour prev.', 'The state is the same as in the plain recursion; only the caching is new.', 'Two parameters: the house index and the colour just before it.', 'Changing the state would change what each memo slot means.', 'Any recursion whose calls repeat with the same arguments.'),
      N(5, 'Checks whether every house has been painted.', 'Past the last house nothing more is owed.', 'i equal to the number of houses ends the path.', 'Storing the base case in the memo would be harmless but unnecessary.', 'The base case of the recursion.'),
      N(6, 'Returns 0 for "no houses left".', 'The caller adds its own house price on top.', 'A plain zero keeps the sums correct.', 'Infinity here would make every path impossible.', 'The neutral value at the end of a path.'),
      N(8, 'Checks whether this (house, previous colour) was already solved.', 'Different paths reach the same state; the second visit can reuse the answer.', 'Any value other than -1 is a finished answer, since real totals are positive.', 'undefined could mark "unknown" too; -1 keeps the table numeric.', 'The cache lookup of memoised recursion.'),
      N(9, 'Returns the stored answer without recomputing it.', 'The whole subtree under this state was already explored once.', 'Reads memo[i][prev + 1] straight back.', 'Recomputing would give the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(11, 'Starts best at Infinity.', 'Any real total beats it, so the first allowed colour replaces it.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(12, 'Tries every colour c for house i.', 'Any of them might start the cheapest finish.', 'c runs from 0 to k - 1.', 'Hand-written branches cannot cover a k chosen at run time.', 'Branching over a set of choices.'),
      N(13, 'Skips the colour of the previous house.', 'Neighbours must differ.', 'c must not equal prev; prev = -1 lets every colour through.', 'Checking afterwards would waste a whole subtree.', 'Pruning a forbidden choice early.'),
      N(14, 'Prices colour c plus the best finish after it, keeping the smaller total.', 'Same choice as before; the recursive call may now be a cache hit.', 'costs[i][c] + paint(i + 1, c), folded into best with Math.min.', 'Storing all candidates first would use extra memory for nothing.', 'The core step of a minimum-cost recursion.'),
      N(17, 'Saves the answer for this state in the memo table.', 'Every later call with the same (i, prev) can now return at once.', 'Writes best into memo[i][prev + 1].', 'Saving before the loop finishes would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(18, 'Returns the cheapest total for houses i onward.', 'The caller adds it to its own price.', 'best holds the minimum over the allowed colours.', 'Returning memo[i][prev + 1] is the same value.', 'Ending a memoised call.'),
      N(20, 'Starts at house 0 with no previous colour.', 'The full row is the question.', 'prev = -1 maps to slot 0 of the memo row.', 'Starting from the last house would need the recursion turned around.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n · k²)', space: 'O(n · k)', reason: 'There are n · (k + 1) states and each tries k colours once; the memo table holds n · (k + 1) numbers and the stack is n deep.' },
  },
  optimal: {
    name: 'Bottom-up, keeping only the two cheapest totals',
    idea: 'After each house, the next house only needs the cheapest total so far (min1, ending in colour idx) and the second cheapest (min2). Colour c adds its price to min1, unless c is idx, in which case it must use min2.',
    watch: ['i', 'c', 'cost', 'a', 'b', 'at', 'min1', 'min2', 'idx'],
    listing: `function solve({ costs }) {
  const k = costs[0].length;
  let min1 = 0;
  let min2 = 0;
  let idx = -1;
  let a = 0;
  let b = 0;
  let at = -1;
  let cost = 0;
  for (let i = 0; i < costs.length; i++) {
    a = Infinity;
    b = Infinity;
    at = -1;
    for (let c = 0; c < k; c++) {
      cost = costs[i][c] + (c === idx ? min2 : min1);
      if (cost < a) {
        b = a;
        a = cost;
        at = c;
      } else if (cost < b) {
        b = cost;
      }
    }
    min1 = a;
    min2 = b;
    idx = at;
  }
  return min1;
}`,
    notes: [
      header,
      N(2, 'Reads k, the number of colours.', 'The inner loop runs over every colour of each house.', 'The length of row 0 of the price table.', 'A separate k input could disagree with the table.', 'Reading a dimension off a rectangular table.'),
      N(3, 'Starts min1, the cheapest total so far, at 0.', 'Before any house is painted nothing has been spent.', 'A plain zero; it is the "previous row" for house 0.', 'Seeding from house 0\'s prices also works but needs a separate first pass.', 'Seeding a row-by-row dynamic program.'),
      N(4, 'Starts min2, the second cheapest total so far, at 0.', 'House 0 has no left neighbour, so every colour may use a zero start.', 'Also 0, so the colour that matches idx loses nothing.', 'Infinity here would wrongly forbid a colour for house 0.', 'Seeding the runner-up of a top-two pair.'),
      N(5, 'Starts idx, the colour of the cheapest total, at -1.', 'No colour is forbidden for house 0.', '-1 matches no real colour index.', 'A separate "first house" branch would do the same with more code.', 'A sentinel for "no previous choice".'),
      N(6, 'Declares a, the smallest total for the current house.', 'It is filled colour by colour and becomes min1 at the end of the row.', 'Declared before the loops so every step can show it.', 'Declaring it inside the loop works too but hides it between rows.', 'A running minimum for one row.'),
      N(7, 'Declares b, the second smallest total for the current house.', 'The next house needs it when its colour clashes with the cheapest one.', 'Declared before the loops like a.', 'Sorting all k totals would find it too, at O(k log k) per row.', 'The runner-up of a running top-two.'),
      N(8, 'Declares at, the colour that gave a.', 'The next house must know which colour it cannot pair with min1.', 'Starts at -1 for "none yet".', 'Storing the whole row of totals would also tell, using O(k) memory.', 'Remembering the argmin with the min.'),
      N(9, 'Declares cost, the total for the colour being priced.', 'Each colour\'s total is compared with a and b.', 'Declared once and reused for every colour.', 'A const inside the loop would be the same value.', 'A scratch variable for the current candidate.'),
      N(10, 'Moves to each house in turn.', 'Each house only depends on the top-two totals of the house before it.', 'i runs from 0 to the last house.', 'Recursion from the end gives the same numbers in reverse.', 'Bottom-up dynamic programming along a row.'),
      N(11, 'Resets a to Infinity for this house.', 'The first colour priced must replace it.', 'Infinity is larger than any real total.', 'Starting from the first colour\'s total needs a special case.', 'Resetting a running minimum per row.'),
      N(12, 'Resets b to Infinity for this house.', 'No runner-up is known yet for this row.', 'Infinity, the same reset as a gets.', 'Leaving the old b would mix two rows.', 'Resetting the runner-up per row.'),
      N(13, 'Resets at to -1 for this house.', 'No colour has won this row yet.', '-1 stands for "no colour yet".', 'Leaving the old value would be overwritten anyway, but -1 is clearer.', 'Resetting the argmin per row.'),
      N(14, 'Tries every colour c for house i.', 'Each colour gets its own best total.', 'c runs from 0 to k - 1.', 'There is no way to skip a colour without pricing it.', 'The inner loop of an O(n · k) table walk.'),
      N(15, 'Prices colour c: its own cost plus the best allowed total before it.', 'If c is the colour of the cheapest previous total, the neighbour rule forces the runner-up.', 'A conditional picks min2 when c === idx, otherwise min1.', 'Scanning all k previous totals for each colour costs O(k²) per house.', 'The top-two trick for "differ from the previous choice".'),
      N(16, 'Checks whether this total beats the best of the row.', 'A new smallest total pushes the old smallest down to second place.', 'A single comparison with a.', 'Using <= would also work; ties do not change the answer.', 'Maintaining a running top-two.'),
      N(17, 'Moves the old smallest into second place.', 'It is now the runner-up.', 'b takes a\'s value before a changes.', 'Writing a first would lose the old smallest.', 'Shifting a top-two pair.'),
      N(18, 'Records this total as the smallest of the row.', 'It is the cheapest seen so far for house i.', 'a takes the value of cost.', 'Math.min alone would lose the runner-up.', 'Updating the running minimum.'),
      N(19, 'Records the colour of the new smallest.', 'The next house must avoid pairing this colour with a.', 'at takes the colour index c.', 'Keeping only values would leave the clash unknown.', 'Tracking the argmin.'),
      N(20, 'Otherwise checks whether this total beats the runner-up.', 'A total between a and b becomes the new second smallest.', 'Runs only when cost is not below a.', 'Ignoring this case would leave b too large.', 'The second half of a running top-two.'),
      N(21, 'Records this total as the new runner-up.', 'It is the second cheapest for house i so far.', 'b takes the value of cost.', 'Keeping a sorted list of all totals is more than needed.', 'Updating the runner-up.'),
      N(24, 'Hands the row\'s smallest total to the next house as min1.', 'The next house only needs this row\'s top two.', 'min1 takes the row minimum a.', 'Keeping every row would allow printing the colours, at O(n · k) memory.', 'Rolling the state forward.'),
      N(25, 'Hands the row\'s second smallest total on as min2.', 'It is the fallback for the colour that clashes.', 'min2 takes the row runner-up b.', 'Recomputing it later would need the whole row.', 'Rolling the state forward.'),
      N(26, 'Hands the colour of the smallest total on as idx.', 'The next house compares its colours with it.', 'idx takes the winning colour at.', 'Without it the clash could not be detected.', 'Rolling the argmin forward.'),
      N(28, 'Returns the cheapest total after the last house.', 'The last house may end in any colour; min1 is the best of them.', 'min1 holds the smallest final total.', 'Returning min2 would give the runner-up.', 'Reading the answer off the last row.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(1)', reason: 'Each house prices each of its k colours once with O(1) work; only a handful of numbers are kept between houses.' },
  },
  teaching: {
    statement: 'A row of n houses must each be painted in one of k colours. Every house has its own price for every colour. Two houses next to each other may not share a colour. Find the smallest total price for painting the whole row.',
    inputFormat: 'costs: one row per house, each holding k whole numbers — the price of each colour for that house. All rows have the same k (at least 2).',
    outputFormat: 'One whole number: the cheapest total price for painting every house with no two neighbours alike.',
    intuition: 'For house i in colour c, the best total is its price plus the best total of house i - 1 in any other colour. "The best of all colours but one" is either the overall best or, if c is the best\'s colour, the second best. So two numbers and one colour per row are enough.',
    bruteForce: 'Recursively choose a colour for each house that differs from the previous one and keep the cheapest total: k · (k - 1)^(n - 1) colourings.',
    optimal: 'Walk the houses once, keeping the cheapest and second cheapest totals and the cheapest one\'s colour; each colour adds its price to the cheapest total it is allowed to follow. O(n · k) time, O(1) memory.',
    edgeCases: ['A single house → the answer is its cheapest colour.', 'Two colours → the colours must alternate, so only two colourings exist.', 'The cheapest colour is the same for two neighbours → one of them must use its runner-up.'],
    mistakes: ['Scanning all k previous totals for each colour, which costs O(n · k²).', 'Forgetting the second minimum, so a colour that clashes with the best previous colour has nothing to fall back on.', 'Updating a before moving its old value into b.'],
    hints: ['For house i in colour c, which previous totals is it allowed to build on?', 'Do you need all k previous totals, or only the smallest two?'],
    interview: 'Start from Paint House (k = 3) and its O(n · k²) table; then point out that "min over all colours except c" only needs the two smallest values and the colour of the smallest, giving O(n · k) time and O(1) extra memory.',
  },
  examples: [
    { name: 'Same favourite colour next door', raw: { costs: '2, 9, 4\n1, 8, 7\n6, 3, 5' }, why: 'Houses 0 and 1 both like colour 0 best; house 0 settles for colour 2 (4) so house 1 can take colour 0 (1), then house 2 takes colour 1 (3): total 8, using the second minimum.' },
    { name: 'Single house', raw: { costs: '6, 2, 5, 3' }, why: 'The smallest row: the answer is the cheapest colour, 2.' },
    { name: 'Two colours, four houses', raw: { costs: '3, 1; 2, 4; 5, 2; 1, 6' }, why: 'With two colours the row must alternate; the memo saves work when the same state is reached again (answer 6).' },
    { name: 'Four colours', raw: { costs: '7, 3, 9, 4; 2, 8, 5, 3; 6, 6, 1, 9' }, why: 'More colours than in Paint House; each row keeps only its top two totals (answer 6).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_HOUSES);
    const k = randInt(rand, 2, MAX_COLOURS);
    const hi = rand() < 0.3 ? 4 : 20;
    const rows = Array.from({ length: n }, () => Array.from({ length: k }, () => randInt(rand, 1, hi)).join(', '));
    return { costs: rows.join('; ') };
  },
});
