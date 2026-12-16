import { edgeList } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly roads: number[][];
  readonly names: string[];
  readonly target: string[];
}

const MAX_N = 5;
const MAX_ROADS = 7;
const MAX_M = 4;
const LETTERS = 'ABC';

const header = solveNote(
  'returns the walk through the road network whose city names differ from the target list in the fewest places (smallest city numbers first on ties)',
  'n, roads, names and target',
  'A plain function is enough; the road list is turned into neighbour lists first.',
  'Matching a noisy observed sequence to the closest route a map allows, like snapping GPS readings to roads.',
);

function nameList(raw: string | undefined, field: string, min: number, max: number): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length < min) return err(field, `Enter at least ${S(min)} name(s), separated by spaces or commas.`);
  if (parts.length > max) return err(field, `${S(parts.length)} names is over the limit of ${S(max)}.`);
  for (const p of parts) if (!/^[A-Z]{3}$/.test(p)) return err(field, `"${p}" is not exactly three capital letters.`);
  return { ok: true, input: parts };
}

function graphPic(v: Vars, input: In): Viz {
  const path = Array.isArray(v['path']) ? (v['path'] as number[]) : [];
  const tree: Array<readonly [number, number]> = [];
  for (let k = 1; k < path.length; k++) tree.push([path[k - 1] ?? 0, path[k] ?? 0]);
  const best = Array.isArray(v['bestPath']) ? (v['bestPath'] as number[]) : [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.roads.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: path.length > 0 ? (path[path.length - 1] ?? null) : null,
    settled: [...new Set(path)],
    frontier: [`walk: ${path.map((c) => `${S(c)}(${input.names[c] ?? '?'})`).join(' → ') || 'empty'}`, `best: ${best.join(' → ') || 'none yet'}`],
    frontierLabel: 'the walk being built and the best walk found so far',
    dist: input.names.map(() => null),
    edge: tree.length > 0 ? (tree[tree.length - 1] ?? null) : null,
    treeEdges: tree,
  };
}

function draw(v: Vars, input: In): Viz {
  if (!Array.isArray(v['dp'])) return graphPic(v, input);
  const dp = v['dp'] as number[][];
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const c = typeof v['v'] === 'number' ? v['v'] : -1;
  const ok = i >= 0 && i < dp.length && c >= 0 && c < input.n;
  return gridViz(
    dp.map((row) => row.map((x) => S(x))),
    {
      rowLabels: input.target.map((t, r) => `step ${S(r)} wants ${t}`),
      colLabels: input.names.map((nm, k) => `${S(k)} ${nm}`),
      current: ok ? [i, c] : null,
      deps: [],
      depsLabel: 'fewest mismatches from this step to the end, starting in this city (0 = not filled yet in rows not reached)',
    },
  );
}

function connected(n: number, roads: number[][]): boolean {
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length > 0) {
    const x = stack.pop() ?? 0;
    for (const [a, b] of roads) {
      const y = a === x ? b : b === x ? a : -1;
      if (y !== undefined && y >= 0 && !seen.has(y)) {
        seen.add(y);
        stack.push(y);
      }
    }
  }
  return seen.size === n;
}

export const theMostSimilarPathInAGraph = problem<In, number[]>({
  id: 'the-most-similar-path-in-a-graph',
  title: 'The Most Similar Path in a Graph',
  source: restCredit(568, 'The Most Similar Path in a Graph', [
    tufPage('the-most-similar-path-in-a-graph', 'The Most Similar Path in a Graph'),
    doocs(1548, 'The Most Similar Path in a Graph'),
    leetcode('the-most-similar-path-in-a-graph', 1548, 'The Most Similar Path in a Graph'),
  ]),
  family: 'dp',
  catalogueIds: ['t0568'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 2 to ${S(MAX_N)}. Cities are numbered 0 to n - 1.` },
    { name: 'roads', label: 'Roads', hint: `One road per line as "a b" (two different city numbers). At most ${S(MAX_ROADS)} roads; every city must be reachable.` },
    { name: 'names', label: 'City names', hint: 'n names of exactly three capital letters, in city order. Names may repeat.' },
    { name: 'target', label: 'Target path', hint: `1 to ${S(MAX_M)} names of three capital letters.` },
  ],
  limits: `2–${S(MAX_N)} cities, at most ${S(MAX_ROADS)} roads, a target of 1–${S(MAX_M)} names. (The original allows 100 cities and a target of 100 names; these sizes keep the walk-by-walk search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['roads'], 'roads', n.input, { weighted: false, maxEdges: MAX_ROADS, maxW: 1 });
    if (!e.ok) return e;
    const roads = e.input.map((x) => [x.u, x.v]);
    const seen = new Set<string>();
    for (const [a, b] of roads) {
      if (a === b) return err('roads', `A road from city ${S(a)} to itself is not allowed.`);
      const key = `${S(Math.min(a ?? 0, b ?? 0))}-${S(Math.max(a ?? 0, b ?? 0))}`;
      if (seen.has(key)) return err('roads', `The road between ${S(a)} and ${S(b)} is listed twice.`);
      seen.add(key);
    }
    if (!connected(n.input, roads)) return err('roads', 'Every city must be reachable from every other one along the roads.');
    const names = nameList(raw['names'], 'names', n.input, n.input);
    if (!names.ok) return err('names', names.errors[0]?.message.includes('limit') ? `Give exactly ${S(n.input)} names, one per city.` : (names.errors[0]?.message ?? 'Bad names.'));
    const target = nameList(raw['target'], 'target', 1, MAX_M);
    if (!target.ok) return target;
    return { ok: true, input: { n: n.input, roads, names: names.input, target: target.input } };
  },
  oracle({ n, roads, names, target }) {
    const m = target.length;
    const near = new Set(roads.map(([a, b]) => `${S(a)}-${S(b)}`));
    let best: number[] = [];
    let bestCost = Infinity;
    const total = n ** m;
    for (let code = 0; code < total; code++) {
      const seq: number[] = [];
      let x = code;
      for (let p = 0; p < m; p++) {
        seq.unshift(x % n);
        x = Math.floor(x / n);
      }
      let valid = true;
      for (let p = 1; p < m; p++) {
        const a = seq[p - 1] ?? 0;
        const b = seq[p] ?? 0;
        if (!near.has(`${S(a)}-${S(b)}`) && !near.has(`${S(b)}-${S(a)}`)) valid = false;
      }
      if (!valid) continue;
      const cost = seq.filter((c, p) => names[c] !== target[p]).length;
      if (cost < bestCost) {
        bestCost = cost;
        best = seq;
      }
    }
    return best;
  },
  format: (o) => o.join(' → '),
  pic: draw,
  brute: {
    name: 'Try every walk of the right length',
    idea: 'Build walks city by city: any city may start, and each next city must be a neighbour of the last. When a walk has as many cities as the target, count its mismatches and keep it if it beats the best. Neighbours are tried in increasing order, and only a strictly better walk replaces the best, so ties keep the smallest city numbers.',
    watch: ['path', 'cost', 'best', 'bestPath'],
    listing: `function solve({ n, roads, names, target }) {
  const m = target.length;
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    adj[a].push(b);
    adj[b].push(a);
  }
  for (const list of adj) {
    list.sort((x, y) => x - y);
  }
  const cities = Array.from({ length: n }, (_, c) => c);
  let best = m + 1;
  let bestPath = [];
  const path = [];
  function walk(cost) {
    if (path.length === m) {
      if (cost < best) {
        best = cost;
        bestPath = path.slice();
      }
      return;
    }
    const choices = path.length === 0 ? cities : adj[path[path.length - 1]];
    for (const c of choices) {
      path.push(c);
      walk(cost + (names[c] === target[path.length - 1] ? 0 : 1));
      path.pop();
    }
  }
  walk(0);
  return bestPath;
}`,
    notes: [
      header,
      N(2, 'Stores the target length in m.', 'Every walk must have exactly m cities.', 'Reads target.length once.', 'Repeating target.length is longer to read.', 'Naming a size used several times.'),
      N(3, 'Makes adj, one empty neighbour list per city.', 'Walks move along roads, so each city needs its neighbours at hand.', 'Array.from builds n separate empty lists.', 'Scanning the road list at every step would cost more.', 'Turning an edge list into adjacency lists.'),
      N(4, 'Goes through every road (a, b).', 'Each road must be recorded at both of its ends.', 'Destructures each pair into a and b.', 'An index loop over roads does the same.', 'Building an undirected graph.'),
      N(5, 'Adds b to the neighbours of a.', 'Roads can be travelled from a to b.', 'push appends to the list.', 'A Set per city would also work.', 'Recording one direction of an undirected edge.'),
      N(6, 'Adds a to the neighbours of b.', 'Roads are two-way, so b reaches a too.', 'push appends to the list.', 'Forgetting this makes the graph one-way.', 'Recording the other direction of an undirected edge.'),
      N(8, 'Goes through every neighbour list.', 'The tie rule needs neighbours in increasing order.', 'One list per city.', 'Sorting the roads first would also order the lists.', 'Preparing lists for an ordered search.'),
      N(9, 'Sorts the list by city number.', 'Trying small numbers first makes the first best walk found the smallest one.', 'sort with x - y orders numbers by value.', 'The default sort compares text, which breaks for 10 and above.', 'Ordering choices so ties break the same way every time.'),
      N(11, 'Lists every city number as a possible start.', 'The walk may begin anywhere.', 'Array.from with the index gives 0 to n - 1.', 'A separate loop for the first city would duplicate the walk code.', 'Giving the first step its own list of choices.'),
      N(12, 'Starts best above any possible mismatch count.', 'A walk of m cities has at most m mismatches, so the first finished walk beats m + 1.', 'm + 1 is a safe sentinel that stays a plain number.', 'Infinity also works but is not plain data in the trace.', 'A running minimum with a sentinel.'),
      N(13, 'Starts with no best walk.', 'It is filled when the first complete walk is scored.', 'An empty list until a walk is saved.', 'null would need a check before returning.', 'Holding the best candidate found so far.'),
      N(14, 'Makes path, the walk being built.', 'Cities are pushed on the way down and popped on the way back.', 'One shared list, changed in place.', 'Copying the walk into every call costs more memory.', 'Backtracking with one shared buffer.'),
      N(15, 'Declares walk(cost): extend the current walk, cost mismatches so far.', 'Each call adds one more city until the walk is complete.', 'cost is passed down; path is shared.', 'Passing the path as an argument works too but copies.', 'A depth-first search over sequences.'),
      N(16, 'Checks whether the walk already has m cities.', 'A complete walk is scored instead of extended.', 'Compares path.length with m.', 'Checking inside the loop would score walks one step late.', 'The base case of a backtracking search.'),
      N(17, 'Checks whether this walk has fewer mismatches than the best.', 'Only a strictly better walk replaces the best, so the earlier (smaller-numbered) walk wins ties.', 'A strict less-than comparison.', 'Using <= would keep the last tied walk instead of the first.', 'Keeping the first optimum met in a fixed search order.'),
      N(18, 'Records the new smallest mismatch count.', 'Later walks must beat it.', 'Plain assignment.', 'Storing only the walk and recounting would repeat work.', 'Updating a running minimum.'),
      N(19, 'Saves a copy of the walk.', 'path keeps changing, so a copy is needed.', 'slice makes a new list with the same cities.', 'Saving path itself would later show a half-built walk.', 'Snapshotting a backtracking buffer.'),
      N(21, 'Stops extending this walk.', 'It already has m cities.', 'A bare return ends the call.', 'An else around the rest does the same.', 'Leaving a finished branch.'),
      N(23, 'Picks the cities that may come next.', 'The first city can be any; later cities must neighbour the last one.', 'cities for an empty walk, otherwise the last city\'s neighbour list.', 'Two separate loops would repeat the recursive call.', 'Choosing the moves allowed from the current state.'),
      N(24, 'Tries each allowed next city, smallest number first.', 'Every walk is some choice at each step.', 'for...of over the sorted choices.', 'Any order finds the same count, but not the same tie winner.', 'The branching loop of a backtracking search.'),
      N(25, 'Adds city c to the walk.', 'The walk now has one more city.', 'push onto the shared path.', 'Building a new array would avoid the pop but copy every time.', 'The "choose" step of backtracking.'),
      N(26, 'Extends the walk, adding 1 if c\'s name differs from the target at this position.', 'Mismatches are counted position by position.', 'Compares names[c] with target at index path.length - 1.', 'Counting at the end would rescan the whole walk.', 'Carrying a running score down the recursion.'),
      N(27, 'Removes c again.', 'The next choice must start from the same shorter walk.', 'pop takes the last city off.', 'Without it the walk keeps growing past m.', 'The "un-choose" step of backtracking.'),
      N(30, 'Starts the search with an empty walk and no mismatches.', 'Every walk grows from nothing.', 'One call to walk(0).', 'Starting a loop over first cities here also works.', 'Kicking off a depth-first search.'),
      N(31, 'Returns the best walk found.', 'Every walk of length m has been tried.', 'bestPath holds the city numbers.', 'Returning best would give only the count.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n·d^m)', space: 'O(m)', reason: 'Every walk of m cities is enumerated: n starts and up to d neighbours per step; the recursion and the walk hold m cities.' },
  },
  optimal: {
    name: 'Table from the end, then walk it forwards',
    idea: 'dp[i][v] is the fewest mismatches for positions i..m-1 when position i is city v: its own mismatch plus the best dp[i + 1][u] over its neighbours u. Fill it from the last position back to the first. Then rebuild the walk from the front, always taking the smallest-numbered city that still reaches the optimum, which gives the tie rule.',
    watch: ['i', 'v', 'u', 'rest', 'need', 'path', 'dp'],
    listing: `function solve({ n, roads, names, target }) {
  const m = target.length;
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const dp = Array.from({ length: m }, () => new Array(n).fill(0));
  let i = 0;
  let v = 0;
  let u = 0;
  let rest = 0;
  for (v = 0; v < n; v++) {
    dp[m - 1][v] = names[v] === target[m - 1] ? 0 : 1;
  }
  for (i = m - 2; i >= 0; i--) {
    for (v = 0; v < n; v++) {
      rest = m;
      for (u of adj[v]) {
        rest = Math.min(rest, dp[i + 1][u]);
      }
      dp[i][v] = (names[v] === target[i] ? 0 : 1) + rest;
    }
  }
  const path = [];
  let need = m + 1;
  for (v = 0; v < n; v++) {
    if (dp[0][v] < need) {
      need = dp[0][v];
      u = v;
    }
  }
  path.push(u);
  for (i = 1; i < m; i++) {
    v = path[i - 1];
    need = dp[i - 1][v] - (names[v] === target[i - 1] ? 0 : 1);
    for (u = 0; u < n; u++) {
      if (adj[v].includes(u) && dp[i][u] === need) {
        break;
      }
    }
    path.push(u);
  }
  return path;
}`,
    notes: [
      header,
      N(2, 'Stores the target length in m.', 'The table has one row per target position.', 'Reads target.length once.', 'Repeating target.length is longer to read.', 'Naming a size used several times.'),
      N(3, 'Makes adj, one empty neighbour list per city.', 'Each cell looks at the neighbours of its city.', 'Array.from builds n separate empty lists.', 'An n × n yes/no matrix also works and makes lookups O(1).', 'Turning an edge list into adjacency lists.'),
      N(4, 'Goes through every road (a, b).', 'Each road is recorded at both ends.', 'Destructures each pair into a and b.', 'An index loop over roads does the same.', 'Building an undirected graph.'),
      N(5, 'Adds b to the neighbours of a.', 'Roads can be travelled from a to b.', 'push appends to the list.', 'A Set per city would also work.', 'Recording one direction of an undirected edge.'),
      N(6, 'Adds a to the neighbours of b.', 'Roads are two-way.', 'push appends to the list.', 'Forgetting this makes the graph one-way.', 'Recording the other direction of an undirected edge.'),
      N(8, 'Makes dp, an m × n table of zeros.', 'dp[i][v] will hold the fewest mismatches from position i to the end, standing in city v.', 'Array.from builds m separate rows of n numbers.', 'Keeping only two rows saves memory but loses what the rebuild needs.', 'Allocating a position-by-state DP table.'),
      N(9, 'Declares i, the target position, before the loops.', 'Declaring it once keeps it readable at every step.', 'Starts at 0; the loops set it.', 'Declaring it in each for header also works.', 'Keeping loop variables visible to the tracer.'),
      N(10, 'Declares v, the city at position i.', 'Each cell of a row belongs to one city.', 'Starts at 0; the loops set it.', 'Declaring it in each for header also works.', 'Keeping loop variables visible to the tracer.'),
      N(11, 'Declares u, a neighbouring city.', 'Cells read the next row at the neighbours of v.', 'Starts at 0; the loops set it.', 'Declaring it in each for header also works.', 'Keeping loop variables visible to the tracer.'),
      N(12, 'Declares rest, the best cost of the remaining positions.', 'It collects the minimum over the neighbours.', 'Starts at 0; reset before each cell.', 'Math.min over a mapped array is shorter but hides the steps.', 'A running minimum per cell.'),
      N(13, 'Goes through every city for the last position.', 'The last row has nothing after it.', 'v runs from 0 to n - 1.', 'Padding the table with an extra zero row would merge this into the main loop.', 'Filling the base row of a DP table.'),
      N(14, 'Sets the last row: 0 if the city\'s name matches the last target name, else 1.', 'Only this one position is left to compare.', 'A conditional expression picks 0 or 1.', 'Number(names[v] !== target[m - 1]) gives the same value.', 'The base case of a sequence DP.'),
      N(16, 'Moves the position i from the second-to-last back to the first.', 'Row i reads row i + 1, which must be done first.', 'i counts down from m - 2.', 'Filling forwards with "best walk ending here" also works but rebuilds from the back.', 'Ordering a DP so dependencies are ready.'),
      N(17, 'Goes through every city v for position i.', 'Each city gets its own best continuation.', 'v runs from 0 to n - 1.', 'Skipping cities would lose possible starts.', 'Filling one row of the table.'),
      N(18, 'Resets rest to m, above any real cost.', 'A suffix of at most m - 1 positions has at most m - 1 mismatches.', 'm is a plain number larger than any answer.', 'Infinity also works but is not plain data.', 'Restarting a minimum for a new cell.'),
      N(19, 'Goes through every neighbour u of v.', 'The next city must share a road with v.', 'for...of over adj[v], with u declared outside.', 'Checking all n cities against a matrix costs O(n) per cell.', 'Scanning the transitions out of a state.'),
      N(20, 'Keeps the smaller of rest and the neighbour\'s cost.', 'The best walk continues to the neighbour with the cheapest remainder.', 'Math.min with dp[i + 1][u].', 'An if with a strict comparison is the same.', 'Updating a running minimum.'),
      N(22, 'Fills dp[i][v]: this position\'s mismatch plus the best continuation.', 'The cost splits into "here" and "after here".', 'Adds 0 or 1 to rest.', 'Adding the mismatch inside the loop would add it once per neighbour.', 'The main transition of the table.'),
      N(25, 'Makes path, the walk to be rebuilt.', 'The table holds costs; the walk is read from it step by step.', 'An empty list that grows one city per position.', 'Storing a parent pointer per cell also works but needs another table.', 'Rebuilding a solution from a DP table.'),
      N(26, 'Starts need above any possible cost.', 'It finds the smallest first-row value.', 'm + 1 is a safe plain sentinel.', 'Math.min over the row loses which city gave it.', 'A running minimum with a sentinel.'),
      N(27, 'Looks at every city as a possible start.', 'The walk may begin anywhere.', 'v runs from 0 to n - 1 in increasing order.', 'Any order finds the same cost but not the same tie winner.', 'Choosing the best starting state.'),
      N(28, 'Checks whether starting at v is strictly cheaper.', 'Strict comparison keeps the smallest city number on ties.', 'Compares dp[0][v] with need.', 'Using <= would pick the largest tied city.', 'Applying the tie rule.'),
      N(29, 'Records the cheaper total.', 'Later cities must beat it strictly.', 'Plain assignment.', 'Storing only the city and re-reading the table is the same.', 'Updating a running minimum.'),
      N(30, 'Records v as the start city.', 'It is the best start found so far.', 'u is reused as "chosen city".', 'A separate variable would be clearer but adds another name.', 'Remembering where a minimum was found.'),
      N(33, 'Puts the start city on the walk.', 'Every later city follows from it.', 'push puts u at index 0 of path.', 'Pre-sizing the array and assigning would also work.', 'Starting the rebuild.'),
      N(34, 'Moves to the next position i.', 'Each step picks one more city.', 'i counts up from 1 to m - 1.', 'A while loop on path.length is the same.', 'Walking a DP table forwards.'),
      N(35, 'Takes the previous city v from the walk.', 'The next city must neighbour it.', 'Reads path[i - 1].', 'Keeping a separate "last" variable is the same.', 'Reading the state the rebuild stands in.'),
      N(36, 'Works out the cost the rest of the walk must have.', 'dp[i - 1][v] minus v\'s own mismatch is what the best continuation costs.', 'Subtracts 0 or 1 from the previous cell.', 'Storing the chosen rest per cell avoids this subtraction.', 'Reversing a transition to follow an optimum.'),
      N(37, 'Tries cities u in increasing order.', 'The first one that fits is the smallest, which is the tie rule.', 'u runs from 0 to n - 1.', 'Looping over adj[v] would need it sorted first.', 'Scanning choices in a fixed order.'),
      N(38, 'Checks that u is a neighbour of v and reaches exactly the needed cost.', 'Only such a city continues an optimal walk.', 'includes tests the road; the cost must equal need.', 'Checking only the cost could pick a city with no road from v.', 'Following an optimal transition.'),
      N(39, 'Stops at the first fitting city.', 'Smaller numbers come first, so this is the tie winner.', 'break leaves the inner loop with u set.', 'Continuing would pick a larger city.', 'Taking the first match.'),
      N(42, 'Adds the chosen city to the walk.', 'The walk now covers positions 0..i.', 'push puts u at index i of path.', 'Assigning path[i] = u is the same.', 'Growing the rebuilt solution.'),
      N(44, 'Returns the rebuilt walk.', 'It has m cities and the fewest mismatches, smallest numbers first on ties.', 'path holds city numbers.', 'Returning dp[0] minimum would give only the count.', 'Returning a reconstructed path.'),
    ],
    complexity: { time: 'O(m·(n + E))', space: 'O(m·n)', reason: 'Each of the m rows visits every city and every road end once (O(n²) per row on a dense graph, the O(m·n²) of the usual bound); the table holds m·n numbers.' },
  },
  teaching: {
    statement: 'A country has n cities joined by two-way roads, and every city has a three-letter name (names may repeat). You are given a target list of names. Find a walk through the road network with exactly as many cities as the target list, where each next city shares a road with the previous one (cities may be revisited), so that the number of positions where the city\'s name differs from the target name is as small as possible. If several walks tie, return the one whose list of city numbers is smallest when compared position by position.',
    inputFormat: 'n: the number of cities. roads: one "a b" pair per line. names: n three-letter names in city order. target: the list of names to match.',
    outputFormat: 'The walk as city numbers separated by arrows, the smallest-numbered of the walks with the fewest mismatches.',
    intuition: 'What a walk costs from position i onward depends only on the city at position i, not on how the walk got there. So for every (position, city) pair, the best remainder can be computed once from the next position\'s answers.',
    bruteForce: 'Enumerate every walk of m cities by backtracking along the roads and score each: about n·d^(m-1) walks.',
    optimal: 'Fill dp[i][v] from the last position back, each cell taking the cheapest neighbour in the next row; then rebuild from the front, picking the smallest city that keeps the optimum. O(m·(n + E)) time, O(m·n) memory.',
    edgeCases: ['A target of one name → any single city; pick the smallest whose name matches, or city 0 if none matches.', 'No name ever matches → every walk costs m, so the smallest walk wins (0, then its smallest neighbour, and so on).', 'Two cities share a name → either can match; the tie rule picks the smaller number.', 'The best walk revisits a city.'],
    mistakes: ['Forbidding repeated cities: walks may come back.', 'Comparing city numbers with names instead of the names of the cities.', 'Rebuilding with a neighbour that has the right cost but no road from the previous city.'],
    hints: ['Does the cost of the remainder of a walk depend on the cities before the current one?', 'If you know, for every city, the cheapest way to finish from the next position, how do you finish from this one?'],
    interview: 'Ask whether cities may repeat (they may) and how ties are judged. Present the walk enumeration, spot the state (position, city), fill the table backwards, and explain the forward rebuild with the tie rule.',
  },
  examples: [
    { name: 'Step back to match', raw: { n: '5', roads: '0 1\n1 2\n2 3\n3 4\n0 4', names: 'AAA, BBB, CCC, AAA, BBB', target: 'AAA, BBB, CCC, BBB' }, why: 'A ring of five cities: going forward 0 → 1 → 2 → 3 misses the last name, but stepping back 0 → 1 → 2 → 1 matches all four (cost 0).' },
    { name: 'Nothing matches', raw: { n: '3', roads: '0 1\n1 2', names: 'AAA, AAA, AAA', target: 'CCC, CCC, CCC' }, why: 'Every walk costs 3, so the tie rule decides: 0 → 1 → 0.' },
    { name: 'One target name', raw: { n: '4', roads: '0 1\n0 2\n0 3', names: 'BBB, CCC, AAA, CCC', target: 'CCC' }, why: 'The smallest case: cities 1 and 3 both match, and the smaller number, 1, is returned.' },
    { name: 'Exact match exists', raw: { n: '4', roads: '0 1\n1 2\n2 3\n0 2', names: 'ABC, BCA, CAB, ABC', target: 'CAB, ABC, BCA' }, why: 'The walk 2 → 0 → 1 spells the target exactly, cost 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let c = 1; c < n; c++) pairs.push([randInt(rand, 0, c - 1), c]);
    const extra = randInt(rand, 0, MAX_ROADS - (n - 1));
    for (let t = 0; t < extra; t++) {
      const a = randInt(rand, 0, n - 1);
      const b = randInt(rand, 0, n - 1);
      if (a !== b && !pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) pairs.push([a, b]);
    }
    const word = (): string => Array.from({ length: 3 }, () => LETTERS[randInt(rand, 0, 1)] ?? 'A').join('');
    const names = Array.from({ length: n }, word);
    const m = randInt(rand, 1, MAX_M);
    const target = Array.from({ length: m }, () => (rand() < 0.6 ? (names[randInt(rand, 0, n - 1)] ?? 'AAA') : word()));
    return { n: S(n), roads: pairs.map(([a, b]) => `${S(a)} ${S(b)}`).join('\n'), names: names.join(', '), target: target.join(', ') };
  },
});
