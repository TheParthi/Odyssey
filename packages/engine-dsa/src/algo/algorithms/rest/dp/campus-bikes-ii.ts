import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly workers: number[][];
  readonly bikes: number[][];
}

const MAX_BIKES = 4;

const header = solveNote(
  'returns the smallest total walking distance when every worker gets a different bike',
  'workers and bikes, each a list of [x, y] grid points',
  'A plain function is enough: the points are only read and one number comes back.',
  'Matching a few people to a few resources (drivers to riders, staff to desks) at the lowest total cost.',
);

function parsePoints(raw: string | undefined, field: string, label: string, max: number): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, `Enter at least one ${label}: "x, y" pairs separated by semicolons or new lines.`);
  const parts = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
  if (parts.length > max) return err(field, `${S(parts.length)} ${label}s is over the limit of ${S(max)}.`);
  const out: number[][] = [];
  for (const [k, r] of parts.entries()) {
    const p = intList(r, field, { min: 2, max: 2, lo: 0, hi: 9 });
    if (!p.ok) return err(field, `${label} ${S(k)}: ${p.errors[0]?.message ?? 'needs two numbers'} Each ${label} is "x, y" with both from 0 to 9.`);
    out.push(p.input);
  }
  return { ok: true, input: out };
}

const dist = (a: ReadonlyArray<number>, b: ReadonlyArray<number>): number => Math.abs((a[0] ?? 0) - (b[0] ?? 0)) + Math.abs((a[1] ?? 0) - (b[1] ?? 0));

function draw(v: Vars, input: In): Viz {
  const cells = input.workers.map((w) => input.bikes.map((b) => S(dist(w, b))));
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : null;
  const mask = typeof v['mask'] === 'number' ? v['mask'] : null;
  const taken = (c: number): boolean => (used !== null ? used[c] === true : mask !== null ? ((mask >> c) & 1) === 1 : false);
  const tones = cells.map((row, r) => row.map((_, c) => (r === i && c === j ? ('on' as const) : taken(c) ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels: input.workers.map((w, k) => `worker ${S(k)} (${S(w[0])},${S(w[1])})`),
    colLabels: input.bikes.map((b, k) => `bike ${S(k)} (${S(b[0])},${S(b[1])})`),
    current: i >= 0 && i < input.workers.length && j >= 0 && j < input.bikes.length ? [i, j] : null,
    depsLabel: 'walking distance of the worker–bike pair being tried (taken bikes shaded)',
  });
}

export const campusBikesIi = problem<In, number>({
  id: 'campus-bikes-ii',
  title: 'Campus Bikes II',
  source: restCredit(514, 'Campus Bikes II', [
    tufPage('campus-bikes-ii', 'Campus Bikes II'),
    doocs(1066, 'Campus Bikes II'),
    leetcode('campus-bikes-ii', 1066, 'Campus Bikes II'),
  ]),
  family: 'dp',
  catalogueIds: ['t0514'],
  fields: [
    { name: 'workers', label: 'Workers', hint: `"x, y" points from 0 to 9, separated by semicolons. 1 to ${S(MAX_BIKES)} workers, no more than bikes.` },
    { name: 'bikes', label: 'Bikes', hint: `"x, y" points from 0 to 9, separated by semicolons. At least as many as workers, at most ${S(MAX_BIKES)}.` },
  ],
  limits: `1 ≤ workers ≤ bikes ≤ ${S(MAX_BIKES)}, coordinates 0–9, every point different. (The original allows 10 bikes and coordinates below 1000; four bikes keep the plain backtracking inside the step budget.)`,
  parse(raw): Parsed<In> {
    const w = parsePoints(raw['workers'], 'workers', 'worker', MAX_BIKES);
    if (!w.ok) return w;
    const b = parsePoints(raw['bikes'], 'bikes', 'bike', MAX_BIKES);
    if (!b.ok) return b;
    if (b.input.length < w.input.length) return err('bikes', `There are ${S(w.input.length)} workers but only ${S(b.input.length)} bikes; every worker needs a bike.`);
    const seen = new Set<string>();
    for (const p of [...w.input, ...b.input]) {
      const key = `${S(p[0])},${S(p[1])}`;
      if (seen.has(key)) return err('bikes', `The point (${key}) appears twice; every worker and bike must be at a different place.`);
      seen.add(key);
    }
    return { ok: true, input: { workers: w.input, bikes: b.input } };
  },
  oracle({ workers, bikes }) {
    const n = workers.length;
    const m = bikes.length;
    let best = Infinity;
    for (let code = 0; code < m ** n; code++) {
      const pick: number[] = [];
      let x = code;
      for (let t = 0; t < n; t++) {
        pick.push(x % m);
        x = Math.floor(x / m);
      }
      if (new Set(pick).size !== n) continue;
      const total = pick.reduce((s, bk, t) => s + dist(workers[t] ?? [], bikes[bk] ?? []), 0);
      if (total < best) best = total;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Backtracking: give each worker every free bike in turn',
    idea: 'Worker 0 tries every bike; for each, worker 1 tries every bike still free, and so on. When every worker has a bike, the total distance is compared with the best. All m!/(m-n)! assignments are visited.',
    watch: ['i', 'j', 'd', 'used', 'best'],
    listing: `function solve({ workers, bikes }) {
  const used = bikes.map(() => false);
  function assign(i) {
    if (i === workers.length) {
      return 0;
    }
    let best = Infinity;
    for (let j = 0; j < bikes.length; j++) {
      if (!used[j]) {
        const d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
        used[j] = true;
        best = Math.min(best, d + assign(i + 1));
        used[j] = false;
      }
    }
    return best;
  }
  return assign(0);
}`,
    notes: [
      header,
      N(2, 'Marks every bike as free.', 'A bike can go to only one worker, so the search must remember which are taken.', 'One true/false flag per bike, all false at the start.', 'A Set of taken bike indices would work the same way.', 'The "visited" flags of any backtracking search.'),
      N(3, 'Declares assign(i): the smallest total distance for workers i onward, given the bikes already taken.', 'Workers are handled one at a time in order, so only the remaining ones matter.', 'One parameter i; the taken bikes live in used.', 'Passing a copy of used into every call is safer but slower.', 'A "one decision per level" backtracking recursion.'),
      N(4, 'Checks whether every worker already has a bike.', 'With nobody left there is nothing more to walk.', 'i equal to the number of workers ends the path.', 'Checking inside the loop instead would repeat the test.', 'The base case of the backtracking.'),
      N(5, 'Returns 0 extra distance.', 'The callers add their own walks on top.', 'A plain zero keeps the sums right.', 'Returning Infinity would make every assignment look impossible.', 'The neutral value at the end of a path.'),
      N(7, 'Starts best at Infinity for worker i.', 'The first free bike tried replaces it.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(8, 'Tries each bike j for worker i.', 'Any free bike might be part of the best assignment.', 'j runs over every bike index.', 'Sorting bikes by distance first only helps with pruning, not correctness.', 'Branching over every choice.'),
      N(9, 'Skips bikes another worker already holds.', 'Two workers may not share a bike.', 'used[j] is true for taken bikes.', 'Removing bikes from a list and putting them back is clumsier.', 'Pruning forbidden choices.'),
      N(10, 'Works out how far worker i walks to bike j.', 'The cost of a pair is the grid (Manhattan) distance.', '|x difference| + |y difference|.', 'Straight-line distance would answer a different question.', 'Scoring one pair before choosing it.'),
      N(11, 'Takes bike j for worker i.', 'Later workers must not pick it.', 'Sets used[j] to true before going deeper.', 'Copying used for the recursive call avoids undoing but costs memory.', 'The "choose" step of backtracking.'),
      N(12, 'Adds this walk to the best total for the later workers, keeping the smaller.', 'Worker i on bike j costs d, and the rest is solved recursively.', 'd + assign(i + 1), folded into best with Math.min.', 'Passing the running total down and comparing at the leaves also works.', 'The "explore" step of backtracking.'),
      N(13, 'Gives bike j back.', 'The next choice for worker i must see bike j as free again.', 'Sets used[j] to false after the call returns.', 'Forgetting this leaves bikes taken forever and misses assignments.', 'The "un-choose" step of backtracking.'),
      N(16, 'Returns the smallest total for workers i onward.', 'Every free bike has been tried for worker i.', 'best holds the minimum.', 'Returning the bike choices too would let them be printed.', 'Ending one level of backtracking.'),
      N(18, 'Starts with worker 0 and every bike free.', 'The whole assignment is the question.', 'assign(0) returns the minimum total.', 'Starting from the last worker would need the recursion reversed.', 'Kicking off a backtracking search.'),
    ],
    complexity: { time: 'O(m! / (m - n)!)', space: 'O(n + m)', reason: 'Every ordered choice of n different bikes out of m is visited; the call stack is n deep and the used flags take m.' },
  },
  better: {
    name: 'Same search, remembering each set of taken bikes',
    idea: 'Which bikes are taken (a bitmask) already tells how many workers are done, so the best finish depends only on the mask. Store it the first time; there are just 2^m masks instead of m!/(m-n)! paths.',
    watch: ['i', 'mask', 'j', 'd', 'best', 'memo'],
    listing: `function solve({ workers, bikes }) {
  const memo = new Array(1 << bikes.length).fill(null);
  function assign(i, mask) {
    if (i === workers.length) {
      return 0;
    }
    if (memo[mask] !== null) {
      return memo[mask];
    }
    let best = Infinity;
    for (let j = 0; j < bikes.length; j++) {
      if ((mask & (1 << j)) === 0) {
        const d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
        best = Math.min(best, d + assign(i + 1, mask | (1 << j)));
      }
    }
    memo[mask] = best;
    return best;
  }
  return assign(0, 0);
}`,
    notes: [
      header,
      N(2, 'Makes one memo slot per possible set of taken bikes, all empty.', 'Each set of taken bikes has one best finish, worth storing once.', '1 << m is 2^m slots; null means "not solved yet".', 'A Map keyed by the mask also works.', 'Top-down dynamic programming over subsets (bitmask DP).'),
      N(3, 'Declares assign(i, mask): the smallest total for workers i onward when the bikes in mask are taken.', 'The bits of mask replace the used flags, so the state can be stored.', 'Bit j of mask is 1 when bike j is taken; i equals the number of 1 bits.', 'Keeping the used array makes the state impossible to cache.', 'Encoding a set as an integer to memoise on it.'),
      N(4, 'Checks whether every worker has a bike.', 'Nothing more to walk once all are served.', 'i equal to the number of workers ends the path.', 'Counting the bits of mask would give the same test.', 'The base case of the recursion.'),
      N(5, 'Returns 0 extra distance.', 'The callers add their own walks.', 'A plain zero keeps the sums right.', 'Infinity here would make every path impossible.', 'The neutral value at the end of a path.'),
      N(7, 'Checks whether this set of taken bikes was already solved.', 'Taking bikes 0 then 1, or 1 then 0, leaves the same set and the same problem.', 'Any non-null slot is a finished answer.', 'Using -1 as the marker works too, since distances are never negative.', 'The cache lookup of memoised recursion.'),
      N(8, 'Returns the stored answer without searching again.', 'The whole subtree for this mask was explored already.', 'Reads memo[mask] straight back.', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(10, 'Starts best at Infinity for worker i.', 'The first free bike replaces it.', 'Infinity loses every Math.min.', 'Starting at 0 would freeze the minimum at 0.', 'A running minimum with a sentinel.'),
      N(11, 'Tries each bike j for worker i.', 'Any free bike might be in the best assignment.', 'j runs over every bike index.', 'Iterating only the zero bits with bit tricks is faster but harder to read.', 'Branching over every choice.'),
      N(12, 'Checks that bike j is not in the taken set.', 'Two workers may not share a bike.', 'mask & (1 << j) is 0 exactly when bit j is off.', 'A separate array lookup would undo the point of the mask.', 'Testing membership of a bitmask set.'),
      N(13, 'Works out how far worker i walks to bike j.', 'The cost of a pair is its grid (Manhattan) distance.', '|x difference| + |y difference|.', 'Precomputing every distance in a table saves repeated work.', 'Scoring one pair before choosing it.'),
      N(14, 'Adds this walk to the best finish with bike j taken, keeping the smaller.', 'mask | (1 << j) is the new taken set; that call may be a cache hit.', 'd + assign(i + 1, mask | (1 << j)), folded into best.', 'No undo step is needed: the mask is passed by value.', 'The core step of bitmask DP.'),
      N(17, 'Saves the answer for this mask.', 'Every later visit to the same set of taken bikes returns at once.', 'Writes best into memo[mask].', 'Saving before the loop ends would store a half-finished minimum.', 'Filling the cache after a state is solved.'),
      N(18, 'Returns the smallest total for workers i onward.', 'The caller adds its own walk.', 'best holds the minimum.', 'Returning memo[mask] is the same value.', 'Ending a memoised call.'),
      N(20, 'Starts with worker 0 and no bikes taken.', 'The whole assignment is the question.', 'mask = 0 is the empty set.', 'Starting with all bikes taken would need the recursion reversed.', 'Kicking off top-down bitmask DP.'),
    ],
    complexity: { time: 'O(2^m · m)', space: 'O(2^m)', reason: 'Each of the 2^m masks is solved at most once and tries m bikes; the memo table holds 2^m answers and the stack is n deep.' },
  },
  optimal: {
    name: 'Bottom-up over masks of taken bikes',
    idea: 'dp[mask] is the smallest total when the first popcount(mask) workers hold exactly the bikes in mask. Go through masks in increasing order (every mask is bigger than the masks it came from) and push each one forward by giving the next worker every free bike.',
    watch: ['mask', 'i', 'j', 'd', 'dp', 'best'],
    listing: `function solve({ workers, bikes }) {
  const n = workers.length;
  const m = bikes.length;
  const dp = new Array(1 << m).fill(Infinity);
  dp[0] = 0;
  let best = Infinity;
  for (let mask = 0; mask < (1 << m); mask++) {
    if (dp[mask] === Infinity) {
      continue;
    }
    const i = mask.toString(2).split('1').length - 1;
    if (i === n) {
      best = Math.min(best, dp[mask]);
      continue;
    }
    for (let j = 0; j < m; j++) {
      if ((mask & (1 << j)) === 0) {
        const d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
        dp[mask | (1 << j)] = Math.min(dp[mask | (1 << j)], dp[mask] + d);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of workers in n.', 'A mask with n taken bikes means everyone is served.', 'Reads workers.length once.', 'Reading workers.length each time also works.', 'Naming a size used in several places.'),
      N(3, 'Stores the number of bikes in m.', 'Masks have one bit per bike.', 'Reads bikes.length once.', 'Reading bikes.length each time also works.', 'Naming a size used in several places.'),
      N(4, 'Makes a table with one entry per set of taken bikes, all unreachable.', 'Each set of taken bikes gets the cheapest way to reach it.', '2^m entries filled with Infinity.', 'A Map of only the reached masks saves memory but is slower.', 'Bottom-up dynamic programming over subsets.'),
      N(5, 'Sets the empty set\'s cost to 0.', 'Before anyone takes a bike, nobody has walked.', 'dp[0] = 0 seeds the table.', 'Seeding every single-bike mask instead needs more lines.', 'Seeding the base case.'),
      N(6, 'Starts best at Infinity.', 'It will hold the cheapest full assignment.', 'Infinity loses every Math.min.', 'Reading the minimum over all n-bit masks at the end is the alternative.', 'A running minimum with a sentinel.'),
      N(7, 'Goes through every mask in increasing order.', 'A mask is only reached from masks with one bit fewer, which are smaller numbers, so they are final already.', 'mask runs from 0 to 2^m - 1.', 'Grouping masks by number of bits also works.', 'Filling a subset table in a valid order.'),
      N(8, 'Checks whether this mask was never reached.', 'Masks with more bikes than workers can never happen.', 'Infinity means no assignment leads here.', 'Skipping masks by counting bits first does the same.', 'Skipping impossible states.'),
      N(9, 'Skips the unreachable mask.', 'Pushing an impossible state forward would only spread Infinity.', 'continue jumps to the next mask.', 'Letting it run is harmless but wastes steps.', 'An early skip in a loop.'),
      N(11, 'Counts the taken bikes: that is the index of the next worker.', 'Workers take bikes in order 0, 1, 2…, so i workers are done.', 'Counts the 1s in the binary form of mask.', 'A loop over the bits, or a precomputed table, gives the same count.', 'Deriving a state value from a bitmask.'),
      N(12, 'Checks whether every worker already has a bike in this mask.', 'Then this mask is a complete assignment.', 'i equal to n, the number of workers.', 'Checking only at the end over all masks also works.', 'Recognising a finished state.'),
      N(13, 'Keeps the cheaper of best and this complete assignment.', 'Different sets of n bikes give different totals; the smallest wins.', 'Math.min(best, dp[mask]).', 'Returning the first full mask found would be wrong.', 'Collecting the answer from final states.'),
      N(14, 'Moves on: a complete mask has nobody left to place.', 'Pushing it forward would hand a bike to a worker who does not exist.', 'continue jumps to the next mask.', 'An else around the inner loop does the same.', 'Stopping the expansion of a final state.'),
      N(16, 'Tries each bike j for the next worker i.', 'Worker i may take any free bike.', 'j runs over every bike.', 'Looping only over zero bits with bit tricks is faster but less readable.', 'Expanding a state by one choice.'),
      N(17, 'Checks that bike j is free in this mask.', 'Two workers may not share a bike.', 'mask & (1 << j) is 0 when bit j is off.', 'A separate used array cannot be stored per mask cheaply.', 'Testing membership of a bitmask set.'),
      N(18, 'Works out how far worker i walks to bike j.', 'The pair\'s cost is its grid (Manhattan) distance.', '|x difference| + |y difference|.', 'A precomputed distance table avoids recomputing it.', 'Scoring one transition.'),
      N(19, 'Offers the mask with bike j added a cheaper way in, if this one is cheaper.', 'Reaching mask then giving worker i bike j costs dp[mask] + d.', 'Math.min keeps the cheapest way to reach mask | (1 << j).', 'Pulling from smaller masks instead of pushing gives the same table.', 'Relaxing one cell of a subset table.'),
      N(23, 'Returns the cheapest complete assignment.', 'Every mask has been processed, so best is final.', 'best is the minimum over all masks with n bikes taken.', 'Returning dp[(1 << m) - 1] only works when n equals m.', 'Reading the answer off a finished table.'),
    ],
    complexity: { time: 'O(2^m · m)', space: 'O(2^m)', reason: 'Each of the 2^m masks is visited once and tries m bikes (plus a bit count); the table holds 2^m totals.' },
  },
  teaching: {
    statement: 'Workers and bikes stand on a grid. Give every worker their own bike (some bikes may stay unused) so that the total walking distance is as small as possible. Walking distance between two points is |x1 - x2| + |y1 - y2|, since people walk along grid streets.',
    inputFormat: 'workers: a list of [x, y] points. bikes: a list of [x, y] points, at least as many as workers. All points are different.',
    outputFormat: 'One whole number: the smallest possible total walking distance over all workers.',
    intuition: 'Hand out bikes worker by worker. What matters for the rest of the job is only which bikes are already gone, and a set of at most 10 bikes fits in a bitmask, so there are only 2^m situations to solve.',
    bruteForce: 'Backtrack: give worker 0 every bike, worker 1 every remaining bike, and so on. That is m!/(m - n)! assignments, about 3.6 million for 10 bikes.',
    optimal: 'Dynamic programming over bitmasks of taken bikes: dp[mask] = cheapest way for the first popcount(mask) workers to take exactly those bikes. O(2^m · m) time and O(2^m) memory, about 10,000 steps for 10 bikes.',
    edgeCases: ['One worker: the answer is the distance to the nearest bike.', 'More bikes than workers: some bikes stay unused, so the answer is not dp of the full mask.', 'Every point is different, so no distance is 0.', 'Two workers wanting the same nearest bike: one of them must take a worse bike.'],
    mistakes: ['Greedily giving each worker their nearest free bike: an early worker can steal the bike a later worker needs badly.', 'Forgetting to free the bike again after backtracking.', 'Reading the answer from the all-ones mask when there are more bikes than workers.'],
    hints: ['Once some bikes are taken, does it matter which worker took which?', 'How can a set of at most 10 bikes be stored as a single number?', 'Why can masks be processed in plain increasing numeric order?'],
    interview: 'Start with backtracking and note that the remaining problem depends only on the set of taken bikes. Switch to bitmask DP (top-down or bottom-up) at O(2^m · m). Mention that greedy nearest-bike fails and that this is a small assignment problem (the Hungarian algorithm solves the general case in polynomial time).',
  },
  examples: [
    { name: 'Greedy would go wrong', raw: { workers: '2, 0; 5, 0', bikes: '3, 0; 0, 0' }, why: 'Worker 0 is nearest to bike 0 (1 step), but then worker 1 walks 5; giving worker 0 bike 1 instead totals 2 + 2 = 4.' },
    { name: 'Three workers, four bikes', raw: { workers: '1, 1; 4, 2; 2, 5', bikes: '0, 3; 5, 5; 3, 0; 8, 1' }, why: 'Several orders lead to the same set of taken bikes, so the memo is reused, and one bike stays unused.' },
    { name: 'One worker', raw: { workers: '5, 5', bikes: '1, 1; 6, 4; 9, 9' }, why: 'The smallest case: the answer is simply the nearest bike (distance 2).' },
    { name: 'As many bikes as workers', raw: { workers: '0, 0; 0, 2; 9, 9', bikes: '1, 0; 0, 3; 8, 8' }, why: 'Every bike must be used, so the answer is a perfect matching.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_BIKES);
    const n = randInt(rand, 1, m);
    const seen = new Set<string>();
    const pts: string[] = [];
    while (pts.length < n + m) {
      const p = `${S(randInt(rand, 0, 9))}, ${S(randInt(rand, 0, 9))}`;
      if (!seen.has(p)) {
        seen.add(p);
        pts.push(p);
      }
    }
    return { workers: pts.slice(0, n).join('; '), bikes: pts.slice(n).join('; ') };
  },
});
