import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly coins: number[];
  readonly maxJump: number;
}

const MAX_N = 8;

const header = solveNote(
  'returns the 1-based stops of the cheapest walk from the first spot to the last, the alphabetically smallest such walk on a tie, or [] if the last spot cannot be reached',
  'coins and maxJump',
  'A plain function is enough: the price list is only read and one list of stops comes back.',
  'Cheapest route along a line with jumps of limited length and blocked spots, where the route itself must be printed.',
);

const cell = (x: unknown): string => (typeof x !== 'number' ? '·' : x === Infinity ? '∞' : S(x));

function draw(v: Vars, input: In): Viz {
  const n = input.coins.length;
  const cells: string[][] = [input.coins.map((c) => (c === -1 ? 'blocked' : S(c)))];
  const rowLabels = ['price'];
  const table = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : Array.isArray(v['memo']) ? (v['memo'] as unknown[]) : null;
  if (table !== null) {
    cells.push(table.map(cell));
    rowLabels.push(Array.isArray(v['dp']) ? 'cheapest to end' : 'memo');
  }
  if (Array.isArray(v['path'])) {
    const on = new Set((v['path'] as number[]).map((p) => p - 1));
    cells.push(input.coins.map((_, k) => (on.has(k) ? 'x' : '')));
    rowLabels.push('on path');
  }
  const i = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n ? v['i'] : -1;
  const j = typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < n ? v['j'] : -1;
  const tones = cells.map((row) => row.map((_, k) => (k === i ? ('on' as const) : k === j ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels,
    colLabels: input.coins.map((_, k) => `spot ${S(k + 1)}`),
    current: i >= 0 ? [0, i] : null,
    depsLabel: 'the spot being priced (and the spot it jumps to)',
  });
}

export const coinPath = problem<In, number[]>({
  id: 'coin-path',
  title: 'Coin Path',
  source: restCredit(524, 'Coin Path', [
    tufPage('coin-path', 'Coin Path'),
    doocs(656, 'Coin Path'),
    leetcode('coin-path', 656, 'Coin Path'),
  ]),
  family: 'dp',
  catalogueIds: ['t0524'],
  fields: [
    { name: 'coins', label: 'Prices', hint: `1 to ${S(MAX_N)} whole numbers from -1 to 100, separated by commas; -1 marks a blocked spot. The first spot may not be blocked.` },
    { name: 'maxJump', label: 'Longest jump', hint: 'A whole number from 1 to 10: how many spots forward one jump may go.' },
  ],
  limits: `1–${S(MAX_N)} spots, prices -1 to 100 (-1 = blocked, first spot open), maxJump 1–10. (The original allows 1000 spots and jumps up to 100; eight spots keep every walk of the plain search within the step budget.)`,
  parse(raw): Parsed<In> {
    const c = intList(raw['coins'], 'coins', { min: 1, max: MAX_N, lo: -1, hi: 100 });
    if (!c.ok) return c;
    if (c.input[0] === -1) return err('coins', 'The first spot is where the walk starts, so it may not be blocked (-1).');
    const m = intValue(raw['maxJump'], 'maxJump', 1, 10);
    if (!m.ok) return m;
    return { ok: true, input: { coins: c.input, maxJump: m.input } };
  },
  oracle({ coins, maxJump }) {
    const n = coins.length;
    if (n === 1) return [1];
    const inner = n - 2;
    let best: number[] = [];
    let bestCost = Infinity;
    const lexLess = (a: number[], b: number[]): boolean => {
      for (let t = 0; t < Math.min(a.length, b.length); t++) if (a[t] !== b[t]) return (a[t] ?? 0) < (b[t] ?? 0);
      return a.length < b.length;
    };
    for (let mask = 0; mask < 1 << inner; mask++) {
      const stops = [0];
      for (let t = 0; t < inner; t++) if ((mask >> t) & 1) stops.push(t + 1);
      stops.push(n - 1);
      if (stops.some((s) => coins[s] === -1)) continue;
      if (stops.some((s, t) => t > 0 && s - (stops[t - 1] ?? 0) > maxJump)) continue;
      const cost = stops.reduce((acc, s) => acc + (coins[s] ?? 0), 0);
      const named = stops.map((s) => s + 1);
      if (cost < bestCost || (cost === bestCost && lexLess(named, best))) {
        bestCost = cost;
        best = named;
      }
    }
    return best;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: draw,
  brute: {
    name: 'Walk every route, in order',
    idea: 'Depth-first, try every jump from every spot, smallest jump first, keeping the stops on a path list. Routes are finished in alphabetical order, so keeping only strictly cheaper ones leaves the alphabetically smallest of the cheapest.',
    watch: ['i', 'cost', 'j', 'path', 'best', 'bestPath'],
    listing: `function solve({ coins, maxJump }) {
  const n = coins.length;
  let best = Infinity;
  let bestPath = [];
  const path = [];
  function walk(i, cost) {
    path.push(i + 1);
    if (i === n - 1 && cost < best) {
      best = cost;
      bestPath = path.slice();
    }
    for (let j = i + 1; j <= Math.min(n - 1, i + maxJump); j++) {
      if (coins[j] !== -1) {
        walk(j, cost + coins[j]);
      }
    }
    path.pop();
  }
  walk(0, coins[0]);
  return bestPath;
}`,
    notes: [
      header,
      N(2, 'Reads n, the number of spots.', 'The walk must end on spot n (index n - 1).', 'The length of coins.', 'Using coins.length everywhere works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Starts best, the cheapest finished route, at Infinity.', 'The first route that reaches the end must replace it.', 'Infinity is larger than any real total.', 'A flag "found" plus a number does the same with more code.', 'A running minimum with a sentinel.'),
      N(4, 'Starts bestPath empty.', 'If no route ever reaches the end, the empty list is the answer.', 'An empty array literal.', 'Returning null for "none" would not match the expected output.', 'The default answer of a search.'),
      N(5, 'Makes path, the stops of the route being walked.', 'A finished route is copied out of it.', 'An array used as a stack: push on entry, pop on exit.', 'Passing a new array into every call copies more.', 'Backtracking with one shared path.'),
      N(6, 'Declares walk(i, cost): standing on index i having paid cost so far.', 'Every route is a chain of such steps.', 'Two parameters: the current spot and the total paid including it.', 'Returning costs from the calls is the next approach\'s idea.', 'Depth-first search over choices.'),
      N(7, 'Adds spot i (1-based) to the route.', 'The answer lists stops by their 1-based number.', 'push(i + 1) appends the spot number.', 'Pushing 0-based indices and converting at the end also works.', 'Entering a node in backtracking.'),
      N(8, 'Checks whether this is the last spot and the route is strictly cheaper.', 'Only finished routes count, and only a cheaper one improves the answer.', 'Both parts must hold; equal totals are not taken, so an earlier (alphabetically smaller) route stays.', 'Using <= would keep the alphabetically largest of the cheapest routes.', 'The tie rule falls out of the search order.'),
      N(9, 'Records the new cheapest total.', 'It is the best finished route so far.', 'best takes cost.', 'Keeping a list of all cheapest routes is not needed.', 'Updating a running minimum.'),
      N(10, 'Copies the current route as the best one.', 'path keeps changing as the search backtracks.', 'slice() makes an independent copy.', 'Storing path itself would leave a reference that later becomes empty.', 'Saving a snapshot in backtracking.'),
      N(12, 'Tries every jump length from 1 to maxJump, staying inside the line.', 'Each jump length starts a different route; smallest first keeps routes in alphabetical order.', 'j runs from i + 1 up to the smaller of n - 1 and i + maxJump.', 'Trying long jumps first would find routes in another order and break the tie rule.', 'Branching over the allowed moves.'),
      N(13, 'Skips blocked spots.', 'A spot priced -1 may not be landed on.', 'Only coins[j] other than -1 goes on.', 'Checking inside walk would also work, one call later.', 'Pruning a forbidden move.'),
      N(14, 'Jumps to spot j, paying its price.', 'The route continues from there with the new total.', 'walk(j, cost + coins[j]).', 'Paying on leaving instead of arriving would miss the last spot\'s price.', 'Recursing into one choice.'),
      N(17, 'Removes spot i from the route on the way back.', 'The next choice of the caller must start from the caller\'s spot.', 'pop() undoes the push on entry.', 'Copying the path per call avoids the pop but costs more.', 'Undoing a choice in backtracking.'),
      N(19, 'Starts on spot 1, paying its price.', 'Every route starts there and pays for it.', 'walk(0, coins[0]); spot 1 is never blocked.', 'Starting the cost at 0 would leave out the first price.', 'Kicking off the search.'),
      N(20, 'Returns the best route, or [] if none reached the end.', 'The search is finished.', 'bestPath is still empty when the end was unreachable.', 'Returning best too would give the total.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'With long jumps every subset of the middle spots is a route, so up to 2^(n - 2) routes are walked; the path and stack hold at most n spots.' },
  },
  better: {
    name: 'Cheapest finish from each spot, remembered',
    idea: 'cheapest(i) = price of spot i + the smallest cheapest(j) over the spots j it can jump to. Many routes pass the same spot, so store each answer, and remember the first (smallest) j that gives it: following those choices from spot 1 spells the alphabetically smallest cheapest route.',
    watch: ['i', 'j', 'rest', 'best', 'memo', 'nxt', 'total', 'path'],
    listing: `function solve({ coins, maxJump }) {
  const n = coins.length;
  const memo = new Array(n).fill(null);
  const nxt = new Array(n).fill(-1);
  const path = [];
  let total = 0;
  function cheapest(i) {
    if (i === n - 1) {
      return coins[i];
    }
    if (memo[i] !== null) {
      return memo[i];
    }
    let best = Infinity;
    let rest = 0;
    for (let j = i + 1; j <= Math.min(n - 1, i + maxJump); j++) {
      if (coins[j] !== -1) {
        rest = cheapest(j);
        if (rest < best) {
          best = rest;
          nxt[i] = j;
        }
      }
    }
    memo[i] = best + coins[i];
    return memo[i];
  }
  total = cheapest(0);
  if (total === Infinity) {
    return path;
  }
  for (let i = 0; i !== -1; i = nxt[i]) {
    path.push(i + 1);
  }
  return path;
}`,
    notes: [
      header,
      N(2, 'Reads n, the number of spots.', 'The finish is spot n, index n - 1.', 'The length of coins.', 'coins.length everywhere works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Makes memo: one slot per spot, null meaning "not worked out".', 'Each spot\'s cheapest finish is computed once.', 'null is used because Infinity is a real answer here ("cannot finish").', 'Using -1 as the marker would clash with no real value, but null reads clearer.', 'Top-down dynamic programming over positions.'),
      N(4, 'Makes nxt: for each spot, the next stop on its best route.', 'The route has to be printed, not just priced.', '-1 means "no next stop" (the finish, or a dead end).', 'Rebuilding the route by searching again would repeat work.', 'Remembering choices to reconstruct an answer.'),
      N(5, 'Makes path, the answer list.', 'It is returned empty if the finish is unreachable.', 'An empty array, filled at the end.', 'Building it inside the recursion is harder to get right.', 'Preparing the output.'),
      N(6, 'Declares total, the cheapest whole-route price.', 'It tells whether any route exists at all.', 'Starts at 0; set from cheapest(0).', 'Declaring it later would hide it from the steps while the recursion runs.', 'Holding the answer of the main call.'),
      N(7, 'Declares cheapest(i): the least price from spot i to the finish, including spot i.', 'The rest of the route only depends on where you stand, not how you got there.', 'One parameter: the spot index.', 'Carrying the cost so far (as in the search) prevents reuse.', 'Turning a search into a recurrence.'),
      N(8, 'Checks whether spot i is the finish.', 'From the finish nothing is left but its own price.', 'i equal to n - 1.', 'A sentinel spot past the end also works.', 'The base case of the recurrence.'),
      N(9, 'Returns the finish\'s own price.', 'Standing on the finish, you pay it and stop.', 'coins[i]; it is never -1 here, because blocked spots are never entered.', 'Returning 0 would leave the last price out.', 'Base value of the recurrence.'),
      N(11, 'Checks whether spot i was already worked out.', 'Many routes pass through the same spot.', 'Any non-null slot holds a finished answer, even Infinity.', 'Checking memo[i] > 0 would miss answers of 0.', 'The cache lookup of memoised recursion.'),
      N(12, 'Returns the stored answer.', 'The work for this spot was done earlier.', 'Reads the stored memo[i].', 'Recomputing gives the same value, slower.', 'A cache hit in memoised recursion.'),
      N(14, 'Starts best, the cheapest finish after spot i, at Infinity.', 'If every jump is blocked, Infinity says "cannot finish".', 'Infinity plus a price stays Infinity.', 'A separate "reachable" flag would do the same with more code.', 'A running minimum with a sentinel.'),
      N(15, 'Declares rest, the price of the finish after one jump.', 'It is compared with best for every jump.', 'Declared before the loop so the steps can show it.', 'A const inside the loop holds the same value.', 'A scratch variable for the current candidate.'),
      N(16, 'Tries every jump from 1 to maxJump that stays in the line.', 'Each landing spot may begin the cheapest finish; smallest first settles ties.', 'j runs from i + 1 to min(n - 1, i + maxJump).', 'Going from the far end would favour longer jumps on ties.', 'Branching over the allowed moves.'),
      N(17, 'Skips blocked spots.', 'A -1 spot may not be landed on.', 'Only coins[j] other than -1 goes on.', 'Letting cheapest(j) return Infinity for a blocked j also works.', 'Pruning a forbidden move.'),
      N(18, 'Works out the cheapest finish from spot j.', 'That is the rest of the route if spot i jumps to j.', 'A recursive call, often a cache hit.', 'Inlining the loop for j is not possible without recursion or a table.', 'Using a smaller subproblem.'),
      N(19, 'Checks whether jumping to j is strictly cheaper than the best so far.', 'Strictly: on a tie the smaller j, found first, is kept, which makes the route alphabetically smallest.', 'A single comparison.', 'Using <= would keep the largest j on ties.', 'Tie-breaking by scan order.'),
      N(20, 'Records the new cheapest finish after spot i.', 'It is the best jump so far.', 'best takes rest.', 'Math.min alone would lose which jump it was.', 'Updating a running minimum.'),
      N(21, 'Remembers j as spot i\'s next stop.', 'The route is printed by following these choices.', 'nxt[i] takes the landing spot j.', 'Storing whole routes per spot costs O(n²) memory.', 'Recording the argmin for reconstruction.'),
      N(25, 'Stores spot i\'s answer: its price plus the best finish after it.', 'Later calls for spot i return it at once.', 'best + coins[i]; Infinity stays Infinity.', 'Adding the price before the loop needs the same care with Infinity.', 'Filling the cache.'),
      N(26, 'Returns spot i\'s cheapest finish.', 'The caller compares it with its other jumps.', 'Reads memo[i] just written.', 'Returning best + coins[i] again is the same value.', 'Ending a memoised call.'),
      N(28, 'Prices the cheapest whole route from spot 1.', 'This fills memo and nxt for every spot the routes can reach.', 'total takes cheapest(0).', 'Starting from the finish needs the recurrence turned around — the next approach.', 'Kicking off top-down dynamic programming.'),
      N(29, 'Checks whether the finish is unreachable.', 'Then there is no route to print.', 'Infinity means every route hit a block.', 'Checking nxt[0] === -1 fails when n = 1.', 'Handling the "no answer" case.'),
      N(30, 'Returns the empty list for "no route".', 'That is the required answer when the finish cannot be reached.', 'path is still empty.', 'Returning null would not match the expected output.', 'Early exit for the impossible case.'),
      N(32, 'Follows the remembered next stops from spot 1 to the finish.', 'Each spot\'s choice leads to the next spot of the best route.', 'i starts at 0 and becomes nxt[i] until it is -1.', 'Recursing to print the route works too.', 'Reconstructing a route from stored choices.'),
      N(33, 'Adds the spot (1-based) to the route.', 'The answer lists stops by number.', 'push(i + 1) appends the spot number.', 'Collecting 0-based indices and mapping later also works.', 'Building the output while reconstructing.'),
      N(35, 'Returns the route.', 'It starts at spot 1 and ends at spot n.', 'path holds every stop in order.', 'Returning total too would also give its price.', 'Returning the reconstructed answer.'),
    ],
    complexity: { time: 'O(n · maxJump)', space: 'O(n)', reason: 'Each spot is worked out once and tries at most maxJump jumps; memo, nxt and the call stack each hold at most n entries.' },
  },
  optimal: {
    name: 'Bottom-up from the finish',
    idea: 'Fill dp[i] = cheapest price from spot i to the finish, going from right to left, so every dp[j] it needs is ready. On equal prices keep the smaller j. Then follow the stored next stops from spot 1.',
    watch: ['i', 'j', 'dp', 'nxt', 'path'],
    listing: `function solve({ coins, maxJump }) {
  const n = coins.length;
  const dp = new Array(n).fill(Infinity);
  const nxt = new Array(n).fill(-1);
  const path = [];
  let j = 0;
  if (coins[n - 1] !== -1) {
    dp[n - 1] = coins[n - 1];
  }
  for (let i = n - 2; i >= 0; i--) {
    if (coins[i] === -1) {
      continue;
    }
    for (j = i + 1; j <= Math.min(n - 1, i + maxJump); j++) {
      if (dp[j] + coins[i] < dp[i]) {
        dp[i] = dp[j] + coins[i];
        nxt[i] = j;
      }
    }
  }
  if (dp[0] === Infinity) {
    return path;
  }
  for (let i = 0; i !== -1; i = nxt[i]) {
    path.push(i + 1);
  }
  return path;
}`,
    notes: [
      header,
      N(2, 'Reads n, the number of spots.', 'The table has one entry per spot.', 'The length of coins.', 'coins.length everywhere works but reads worse.', 'Naming a size used many times.'),
      N(3, 'Makes dp, all Infinity: "cannot reach the finish from here" until shown otherwise.', 'Blocked spots and dead ends simply keep Infinity.', 'new Array(n).fill(Infinity).', 'A separate reachable flag per spot is more code for the same meaning.', 'Initialising a minimum table.'),
      N(4, 'Makes nxt, each spot\'s next stop on its best route, -1 for none.', 'The route must be printed, not just priced.', 'new Array(n).fill(-1).', 'Keeping whole routes per spot costs O(n²) memory.', 'Remembering choices for reconstruction.'),
      N(5, 'Makes path, the answer list.', 'It stays empty if the finish is unreachable.', 'An empty array literal.', 'Returning a fresh [] in each exit is the same.', 'Preparing the output.'),
      N(6, 'Declares j, the landing spot being tried.', 'It is watched on every step, so it is declared before the loops.', 'Starts at 0; the inner loop sets it.', 'let j inside the for would hide it between passes.', 'Declaring a loop variable early.'),
      N(7, 'Checks whether the finish itself is open.', 'A blocked finish can never be reached.', 'coins[n - 1] must not be -1.', 'Skipping this would store -1 as a price.', 'Seeding the table only when the base exists.'),
      N(8, 'Sets the finish\'s value to its own price.', 'From the finish you pay it and stop.', 'dp[n - 1] takes coins[n - 1].', 'Adding a sentinel spot past the end also works.', 'The base entry of a right-to-left table.'),
      N(10, 'Visits the spots from right to left.', 'dp[i] needs dp of spots to its right, already filled.', 'i runs from n - 2 down to 0.', 'Left to right would need "cheapest from the start" and reversed tie handling.', 'Bottom-up order for a suffix recurrence.'),
      N(11, 'Checks whether spot i is blocked.', 'A blocked spot can never be on a route.', 'coins[i] equal to -1.', 'Letting it compute would add -1 as if it were a price.', 'Skipping forbidden states.'),
      N(12, 'Skips the blocked spot, leaving dp[i] = Infinity.', 'Spots to its left then never choose it.', 'continue moves to the next i.', 'Wrapping the rest in an else block does the same.', 'Early skip in a loop.'),
      N(14, 'Tries every landing spot j from i + 1 to i + maxJump, inside the line.', 'Each is a possible first jump; smallest first settles ties.', 'j runs up to min(n - 1, i + maxJump).', 'Going from the far end would keep the largest j on ties.', 'Scanning the allowed moves.'),
      N(15, 'Checks whether jumping to j is strictly cheaper than the best so far.', 'Strictly, so on a tie the smaller j, tried first, stays: that gives the alphabetically smallest route.', 'Infinity + price is still Infinity, so blocked or dead-end j never wins.', 'Using <= would keep the largest j on ties.', 'Tie-breaking by scan order.'),
      N(16, 'Records the cheaper price for spot i.', 'It is the best finish found so far from spot i.', 'dp[i] takes dp[j] + coins[i].', 'Math.min alone would lose which j it came from.', 'Relaxing a table entry.'),
      N(17, 'Remembers j as spot i\'s next stop.', 'The route is printed by following these.', 'nxt[i] takes the landing spot j.', 'Searching for the right j afterwards repeats the work.', 'Recording the argmin for reconstruction.'),
      N(21, 'Checks whether spot 1 can reach the finish.', 'If not, there is no route.', 'dp[0] still Infinity means every route hit a block.', 'Checking nxt[0] fails when there is only one spot.', 'Handling the "no answer" case.'),
      N(22, 'Returns the empty list for "no route".', 'That is the required answer.', 'path is still empty.', 'Returning null would not match the expected output.', 'Early exit for the impossible case.'),
      N(24, 'Follows the next stops from spot 1 until the finish.', 'Each stored choice leads to the next spot of the best route.', 'i starts at 0 and becomes nxt[i] until it is -1.', 'A while loop over the same pointer is equivalent.', 'Reconstructing a route from stored choices.'),
      N(25, 'Adds the spot (1-based) to the route.', 'The answer lists stops by number.', 'push(i + 1) appends the spot number.', 'Collecting 0-based indices and mapping later also works.', 'Building the output while reconstructing.'),
      N(27, 'Returns the route from spot 1 to spot n.', 'It is the cheapest, and the alphabetically smallest among the cheapest.', 'path holds every stop in order.', 'Returning dp[0] too would give its price.', 'Returning the reconstructed answer.'),
    ],
    complexity: { time: 'O(n · maxJump)', space: 'O(n)', reason: 'Each spot tries at most maxJump landing spots once; dp, nxt and the route each hold at most n entries.' },
  },
  teaching: {
    statement: 'Spots 1 to n lie in a row, each with a price; a price of -1 means the spot is blocked. You start on spot 1 (never blocked) and must end on spot n. From a spot you may jump forward by 1 up to maxJump spots, but never onto a blocked spot. You pay the price of every spot you stand on, including the first and the last. Return the stops of the cheapest walk. If several walks cost the same, return the alphabetically smallest list of stops (compare stop by stop; the first difference decides). If spot n cannot be reached, return an empty list.',
    inputFormat: 'coins: the prices of spots 1..n, whole numbers from -1 to 100 (-1 = blocked). maxJump: the longest allowed jump.',
    outputFormat: 'The 1-based stops of the chosen walk in order, written like [1, 3, 4], or [] if the last spot cannot be reached.',
    intuition: 'The cheapest way to finish from a spot does not depend on how you got there. Work out "cheapest from here to the end" from right to left. For ties, prefer the nearest next stop: a smaller second stop makes a smaller list, and the rest of the list is already the smallest for that stop.',
    bruteForce: 'Walk every route depth-first, smallest jump first, and keep a route only if it is strictly cheaper; up to 2^(n - 2) routes.',
    optimal: 'Fill dp[i] = price[i] + min dp[j] over reachable j, right to left, keeping the smallest j on ties; then follow the choices from spot 1. O(n · maxJump) time, O(n) memory.',
    edgeCases: ['One spot → the walk is just [1].', 'The last spot blocked → [] whatever the other prices.', 'Free (price 0) spots make several walks cost the same, so the tie rule decides.', 'A run of blocked spots longer than maxJump cuts the line: [].'],
    mistakes: ['Filling left to right with "cheapest from the start" and breaking ties by the last stop: that does not give the alphabetically smallest route.', 'Using <= in the comparison, which keeps the largest j on ties.', 'Forgetting to pay for the first spot.'],
    hints: ['Does the cheapest way to finish from spot i depend on how you reached spot i?', 'On a tie, which next stop makes the list smaller: the nearer or the farther one?'],
    interview: 'Clarify the tie rule and that both ends are paid for. Give the suffix recurrence, explain why right-to-left with "smallest j on ties" yields the alphabetically smallest route, and mention that a sliding-window minimum is hard here because of the tie rule, so O(n · maxJump) is the usual answer.',
  },
  examples: [
    { name: 'Hop around a block', raw: { coins: '2, 5, 1, -1, 3, 4', maxJump: '2' }, why: 'Spot 4 is blocked; the cheapest walk goes 1 → 3 → 5 → 6 for 10.' },
    { name: 'Free spots make a tie', raw: { coins: '1, 0, 0, 1', maxJump: '3' }, why: 'Every walk costs 2; the alphabetically smallest is [1, 2, 3, 4].' },
    { name: 'Cut off by blocks', raw: { coins: '3, -1, -1, 2', maxJump: '2' }, why: 'Two blocked spots in a row cannot be jumped with maxJump 2, so the answer is [].' },
    { name: 'Single spot', raw: { coins: '7', maxJump: '1' }, why: 'The smallest input: the walk is just [1].' },
    { name: 'Finish blocked', raw: { coins: '4, 2, -1', maxJump: '2' }, why: 'The last spot itself is blocked, so no walk can end there: [].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 3 : 100;
    const coins = Array.from({ length: n }, (_, k) => (k > 0 && rand() < 0.2 ? -1 : randInt(rand, 0, hi)));
    const maxJump = rand() < 0.8 ? randInt(rand, 1, 4) : randInt(rand, 1, 10);
    return { coins: coins.join(', '), maxJump: S(maxJump) };
  },
});
