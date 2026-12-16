import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly strength: number[];
}

const MAX_N = 4;
const MAX_S = 30;

const header = solveNote(
  'returns the fewest minutes needed to break every lock when the k-th lock broken is worked on with factor k',
  'strength, the energy each lock needs',
  'A plain function is enough; the state is a few arrays.',
  'Scheduling jobs when each job\'s cost depends on the slot it gets: an assignment problem.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const minutes = (s: number, slot: number): number => Math.ceil(s / (slot + 1));

/** The cost table: row = lock, column = the order it is broken in (factor 1, 2, …). */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.strength.length;
  const p = Array.isArray(v['p']) ? (v['p'] as number[]) : null;
  const taken = Array.isArray(v['taken']) ? (v['taken'] as unknown[]) : null;
  const assigned = new Set<string>();
  if (p !== null) p.forEach((row, col) => { if (col > 0 && row > 0) assigned.add(`${S(row - 1)},${S(col - 1)}`); });
  const i0 = num(v['i0']);
  const j = num(v['j']);
  const i = num(v['i']);
  const placed = num(v['placed']);
  let current: readonly [number, number] | null = null;
  if (p !== null && i0 !== null && i0 >= 1 && j !== null && j >= 1 && j <= n) current = [i0 - 1, j - 1];
  if (taken !== null && i !== null && i < n && placed !== null && placed < n) current = [i, placed];
  return gridViz(
    input.strength.map((s) => Array.from({ length: n }, (_, k) => S(minutes(s, k)))),
    {
      rowLabels: input.strength.map((s, r) => `lock ${S(r)} (${S(s)})`),
      colLabels: Array.from({ length: n }, (_, k) => `×${S(k + 1)}`),
      tones: input.strength.map((_, r) => Array.from({ length: n }, (__, k) => (assigned.has(`${S(r)},${S(k)}`) ? 'done' : taken !== null && taken[r] === true ? 'on' : 'plain'))),
      current,
      deps: [],
      depsLabel: 'minutes if this lock is broken with this factor',
    },
  );
}

function dpPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : Array.from({ length: 1 << input.strength.length }, () => null);
  const mask = num(v['mask']);
  return arrayViz(dp.map((x) => (typeof x === 'number' && Number.isFinite(x) ? x : -1)), {
    marks: mask === null ? {} : { mask },
    highlight: mask === null ? [] : [mask],
    settled: mask === null ? [] : Array.from({ length: mask }, (_, k) => k),
  });
}

export const minimumTimeToBreakLocksIi = problem<In, number>({
  id: 'minimum-time-to-break-locks-ii',
  title: 'Minimum Time to Break Locks II',
  source: restCredit(681, 'Minimum Time to Break Locks II', [
    tufPage('minimum-time-to-break-locks-ii', 'Minimum Time to Break Locks II'),
    doocs(3385, 'Minimum Time to Break Locks II'),
    leetcode('minimum-time-to-break-locks-ii', 3385, 'Minimum Time to Break Locks II'),
  ]),
  family: 'graph',
  catalogueIds: ['t0681'],
  fields: [
    { name: 'strength', label: 'Lock strengths', hint: `1 to ${S(MAX_N)} whole numbers from 1 to ${S(MAX_S)}: the energy each lock needs.` },
  ],
  limits: `1–${S(MAX_N)} locks, strengths 1–${S(MAX_S)}. (The original allows 80 locks and strengths up to 1,000,000; this size keeps the try-every-order search short enough to watch.)`,
  parse(raw): Parsed<In> {
    const s = intList(raw['strength'], 'strength', { min: 1, max: MAX_N, lo: 1, hi: MAX_S });
    if (!s.ok) return s;
    return { ok: true, input: { strength: s.input } };
  },
  oracle({ strength }) {
    const a = [...strength];
    const n = a.length;
    const price = (o: ReadonlyArray<number>): number => o.reduce((sum, x, k) => sum + minutes(x, k), 0);
    let best = price(a);
    const c = new Array<number>(n).fill(0);
    let k = 1;
    while (k < n) {
      if ((c[k] as number) < k) {
        const other = k % 2 === 0 ? 0 : (c[k] as number);
        const t = a[other] as number;
        a[other] = a[k] as number;
        a[k] = t;
        best = Math.min(best, price(a));
        c[k] = (c[k] as number) + 1;
        k = 1;
      } else {
        c[k] = 0;
        k += 1;
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every order',
    idea: 'The only choice is the order in which the locks are broken. Try every order with backtracking: the lock placed k-th (counting from 1) takes ceil(strength / k) minutes. Keep the smallest total over all orders.',
    watch: ['taken', 'placed', 'time', 'i', 'best'],
    listing: `function solve({ strength }) {
  const n = strength.length;
  const taken = new Array(n).fill(false);
  let best = Infinity;
  function tryOrder(placed, time) {
    if (placed === n) {
      if (time < best) {
        best = time;
      }
      return;
    }
    for (let i = 0; i < n; i++) {
      if (!taken[i]) {
        taken[i] = true;
        tryOrder(placed + 1, time + Math.ceil(strength[i] / (placed + 1)));
        taken[i] = false;
      }
    }
  }
  tryOrder(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of locks.', 'An order is complete once n locks are placed.', 'Reads the length once.', 'Reading strength.length each time gives the same number.', 'Sizing a permutation search.'),
      N(3, 'Marks every lock as not yet broken.', 'Each lock must be broken exactly once in an order.', 'One false flag per lock.', 'A bitmask would work too; flags are easier to watch.', 'Building permutations by backtracking.'),
      N(4, 'Starts best at Infinity: no order timed yet.', 'The first complete order must replace it.', 'Every real total is smaller than Infinity.', 'Starting from the given order\'s time would also work.', 'Running minimum.'),
      N(5, 'Defines tryOrder: placed locks are already in the order and took time minutes.', 'Recursion picks the next lock, then undoes the pick.', 'placed also tells the factor of the next lock: placed + 1.', 'Generating all permutations first would use far more memory.', 'Backtracking over orders.'),
      N(6, 'Checks whether every lock is placed.', 'A complete order can be compared with the best.', 'Compares placed with n.', 'Checking the flags would say the same more slowly.', 'Base case of a permutation search.'),
      N(7, 'Checks whether this order is faster than the best so far.', 'Only a faster order should replace the answer.', 'A plain comparison.', 'Math.min would hide when the answer changed.', 'Running minimum.'),
      N(8, 'Records the faster time.', 'It is the best order found so far.', 'best becomes time.', 'Saving the order too would let you show it.', 'Updating a running minimum.'),
      N(10, 'Goes back to try other choices.', 'This order is finished.', 'A bare return to the caller.', 'Nothing else to do at a full order.', 'Leaving a recursive call.'),
      N(12, 'Tries each lock as the next one to break.', 'Any unbroken lock could come next.', 'i runs over every lock.', 'Trying only the weakest lock next is a greedy guess that can fail.', 'Branching in backtracking.'),
      N(13, 'Skips locks already in the order.', 'A lock is broken only once.', 'Reads the lock\'s flag.', 'Nothing simpler.', 'Building permutations.'),
      N(14, 'Puts lock i in the order.', 'Deeper calls must not use it again.', 'Sets its flag to true.', 'Nothing simpler.', 'Making a choice in backtracking.'),
      N(15, 'Continues with lock i broken next, at factor placed + 1.', 'With factor X the energy reaches the strength after ceil(strength / X) minutes.', 'Adds that many minutes and places one more lock.', 'Simulating minute by minute gives the same count, much more slowly.', 'The recursive step of a permutation search.'),
      N(16, 'Takes lock i out of the order again.', 'The next choice at this level must be free to use it later.', 'Resets its flag.', 'Copying the flags per call would avoid undoing at extra cost.', 'Undoing a choice in backtracking.'),
      N(20, 'Starts with no locks placed and no time spent.', 'Every order begins empty.', 'One call explores every order.', 'Nothing simpler.', 'Launching a backtracking search.'),
      N(21, 'Returns the fastest order\'s time.', 'Every order has been timed.', 'best holds the minimum.', 'Returning the order itself would answer a different question.', 'End of an exhaustive search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'There are n! orders and each level of the search scans all n locks; the flags and the recursion depth take O(n).' },
  },
  better: {
    name: 'DP over sets of broken locks',
    idea: 'The time a lock costs depends only on how many locks were broken before it, not on which ones. So the best time for a set of broken locks is enough to know: dp[set] = fewest minutes to break exactly that set first. Extend each set by one more lock at factor size + 1.',
    watch: ['dp', 'mask', 'placed', 'i'],
    pic: dpPic,
    listing: `function solve({ strength }) {
  const n = strength.length;
  const dp = new Array(1 << n).fill(Infinity);
  dp[0] = 0;
  let mask = 0;
  let placed = 0;
  let i = 0;
  for (mask = 0; mask < (1 << n); mask++) {
    placed = strength.filter((_, x) => ((mask >> x) & 1) === 1).length;
    for (i = 0; i < n; i++) {
      if (((mask >> i) & 1) === 0) {
        dp[mask | (1 << i)] = Math.min(dp[mask | (1 << i)], dp[mask] + Math.ceil(strength[i] / (placed + 1)));
      }
    }
  }
  return dp[(1 << n) - 1];
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of locks.', 'There are 2^n sets of locks.', 'Reads the length once.', 'Nothing simpler.', 'Sizing a bitmask DP.'),
      N(3, 'Makes one entry per set of locks, all Infinity.', 'dp[set] will hold the fewest minutes to break exactly that set first.', 'Bit i of the index set means lock i is in the set.', 'A Map keyed by sorted lists would be much slower.', 'Bitmask dynamic programming.'),
      N(4, 'Breaking no locks takes no time.', 'Every set is built from the empty set.', 'Writes 0 into dp[0].', 'Nothing simpler.', 'Base case of a DP.'),
      N(5, 'Declares mask, the set being extended.', 'Declared before the loop so the trace can show it.', 'Counts from 0 to 2^n - 1.', 'let in the for header also works.', 'Loop variables in a trace.'),
      N(6, 'Declares placed, the size of the set.', 'The next lock gets factor placed + 1.', 'Set from the mask each pass.', 'A popcount table would avoid recounting.', 'Loop variables in a trace.'),
      N(7, 'Declares i, the lock being added.', 'Declared before the loop so the trace can show it.', 'Counts the locks.', 'let in the for header also works.', 'Loop variables in a trace.'),
      N(8, 'Visits every set in increasing number order.', 'A set\'s number is always bigger than any of its subsets, so they are finished first.', 'mask counts up through every bit pattern.', 'Ordering by set size works too but needs sorting.', 'Forward DP over subsets.'),
      N(9, 'Counts the locks in the set.', 'That count fixes the factor for the next lock.', 'filter keeps strengths whose bit is set; length counts them.', 'A bit-counting trick is faster but harder to read.', 'Popcount of a mask.'),
      N(10, 'Tries each lock as the next one.', 'Any lock not yet in the set could be broken next.', 'i runs over every lock.', 'Nothing simpler.', 'Transitions of a subset DP.'),
      N(11, 'Checks that lock i is not in the set yet.', 'A lock is broken only once.', 'Reads bit i of mask.', 'Iterating only the zero bits is faster but harder to read.', 'Testing one bit of a mask.'),
      N(12, 'Offers "set, then lock i" as a way to break the bigger set.', 'Lock i takes ceil(strength / (placed + 1)) minutes at this point.', 'Math.min keeps the better of the old and new times.', 'Pulling from smaller sets instead (backward DP) gives the same table.', 'Relaxing a DP transition.'),
      N(16, 'Returns the time for the set of all locks.', 'That set means every lock is broken.', '(1 << n) - 1 has all n bits set.', 'Nothing simpler.', 'Reading the DP answer.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n)', reason: 'Each of the 2^n sets tries n next locks; the table holds one number per set. Fine up to about 20 locks, far too much for 80.' },
  },
  optimal: {
    name: 'Assignment by the Hungarian method',
    idea: 'Breaking the locks in some order is the same as giving each lock a different factor 1 to n, and lock i with factor j costs ceil(strength[i] / j) minutes on its own. That is a minimum-cost assignment (a perfect matching in a bipartite graph of locks and factors), solved in O(n³) by the Hungarian method with potentials.',
    watch: ['cost', 'u', 'v', 'p', 'way', 'minv', 'used', 'i', 'j', 'i0', 'j0', 'j1', 'delta', 'cur'],
    listing: `function solve({ strength }) {
  const n = strength.length;
  const cost = strength.map((s) => Array.from({ length: n }, (_, j) => Math.ceil(s / (j + 1))));
  const u = new Array(n + 1).fill(0);
  const v = new Array(n + 1).fill(0);
  const p = new Array(n + 1).fill(0);
  const way = new Array(n + 1).fill(0);
  let minv = [];
  let used = [];
  let i = 0;
  let j = 0;
  let i0 = 0;
  let j0 = 0;
  let j1 = 0;
  let delta = 0;
  let cur = 0;
  for (i = 1; i <= n; i++) {
    p[0] = i;
    j0 = 0;
    minv = new Array(n + 1).fill(Infinity);
    used = new Array(n + 1).fill(false);
    while (p[j0] !== 0) {
      used[j0] = true;
      i0 = p[j0];
      delta = Infinity;
      for (j = 1; j <= n; j++) {
        if (!used[j]) {
          cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
      }
      for (j = 0; j <= n; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    }
    while (j0 !== 0) {
      j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    }
  }
  return p.reduce((sum, row, col) => (col === 0 ? sum : sum + cost[row - 1][col - 1]), 0);
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of locks (and of factors).', 'The assignment is square: n locks, n positions.', 'Reads the length once.', 'Nothing simpler.', 'Sizing an assignment problem.'),
      N(3, 'Builds the cost table: cost[i][j] = minutes for lock i at factor j + 1.', 'Each lock\'s time depends only on its own factor, so the table holds everything.', 'ceil(s / factor) minutes reach the needed energy.', 'Computing costs on the fly works but repeats the division.', 'Turning a scheduling problem into an assignment matrix.'),
      N(4, 'Starts the lock potentials u at 0.', 'Potentials let the method treat reduced costs as non-negative distances.', 'Slot 0 is unused; locks are 1 to n here.', 'Starting from row minima is an optional speed-up.', 'Dual variables of the assignment problem.'),
      N(5, 'Starts the factor potentials v at 0.', 'They pair with u: cost - u - v is never negative for any pair.', 'Slot 0 is a helper column for the lock being added.', 'Same reasoning as for u above.', 'Dual variables of the assignment problem.'),
      N(6, 'Starts p: p[j] is the lock given factor j, 0 meaning none.', 'This is the matching being built.', 'All zero: nothing assigned.', 'A second array lock → factor is optional.', 'Storing a bipartite matching.'),
      N(7, 'Starts way: the previous column on the best path to each factor.', 'When a free factor is reached, the path is walked back through way.', 'Filled during each search.', 'Storing whole paths would cost more.', 'Path recovery in shortest-path searches.'),
      N(8, 'Declares minv, the cheapest reduced cost found to reach each factor.', 'Like a distance array in Dijkstra.', 'Reset for each new lock.', 'Recomputing minima from scratch each round costs O(n) more.', 'Distances in the Hungarian method.'),
      N(9, 'Declares used, the factors already on the search tree.', 'Like the settled set in Dijkstra.', 'Reset for each new lock.', 'Nothing simpler.', 'Visited marks in the Hungarian method.'),
      N(10, 'Declares i, the lock being added to the matching.', 'Declared before the loop so the trace can show it.', 'Runs from 1 up to n.', 'let in the for header also works.', 'Loop variables in a trace.'),
      N(11, 'Declares j, the factor being scanned.', 'Same reason as i.', 'Runs over the columns.', 'Same reasoning as for i above.', 'Loop variables in a trace.'),
      N(12, 'Declares i0, the lock whose row is being scanned.', 'Each step of the search looks at one lock\'s row.', 'Read from p[j0].', 'Nothing simpler.', 'Loop variables in a trace.'),
      N(13, 'Declares j0, the factor the search stands on.', 'The search grows one factor at a time.', 'Column 0 is the starting point for the new lock.', 'Nothing simpler.', 'Loop variables in a trace.'),
      N(14, 'Declares j1, the next factor to add to the tree.', 'It is the cheapest factor not on the tree yet.', 'Set while scanning a row.', 'Nothing simpler.', 'Loop variables in a trace.'),
      N(15, 'Declares delta, the smallest reduced cost to a new factor.', 'Potentials shift by delta so that factor becomes reachable at zero cost.', 'Set while scanning a row.', 'Nothing simpler.', 'Loop variables in a trace.'),
      N(16, 'Declares cur, one reduced cost.', 'Shown for the pair being scanned.', 'cost - u - v of that pair.', 'Nothing simpler.', 'Loop variables in a trace.'),
      N(17, 'Adds the locks one by one.', 'After round i the first i locks have the cheapest possible assignment.', 'i runs from 1 to n.', 'Any order of locks gives the same final cost.', 'Incremental Hungarian method.'),
      N(18, 'Puts lock i in helper column 0.', 'The search starts from this fake column holding the new lock.', 'Writes i into p[0].', 'Nothing simpler.', 'Starting an augmenting search.'),
      N(19, 'Starts the search at column 0.', 'That is where the new lock sits.', 'Sets j0 back to column 0.', 'Nothing simpler.', 'Starting an augmenting search.'),
      N(20, 'Resets the best reduced cost to every factor.', 'Nothing has been reached in this search yet.', 'A fresh array of Infinity.', 'Nothing simpler.', 'Fresh distances per search.'),
      N(21, 'Marks every factor as off the tree.', 'Each search builds its own tree.', 'A fresh array of false flags.', 'Nothing simpler.', 'Fresh visited marks per search.'),
      N(22, 'Keeps growing the tree while the current factor is taken.', 'Reaching a free factor (p = 0) ends the search: an augmenting path exists.', 'Reads which lock holds factor j0.', 'Nothing simpler.', 'The search loop of the Hungarian method.'),
      N(23, 'Adds factor j0 to the tree.', 'It is now settled for this search.', 'Sets used[j0] to true.', 'Nothing simpler.', 'Settling a node, as in Dijkstra.'),
      N(24, 'Takes the lock that holds factor j0.', 'The search continues through that lock\'s row.', 'Reads the lock number from p[j0].', 'Nothing simpler.', 'Alternating paths.'),
      N(25, 'Resets delta before the row scan.', 'The scan finds the smallest reduced cost to a new factor.', 'delta = Infinity.', 'Nothing simpler.', 'Running minimum.'),
      N(26, 'Scans every factor.', 'Any factor off the tree may get cheaper through lock i0.', 'j runs from 1 to n.', 'Nothing simpler.', 'Relaxing one row of the cost table.'),
      N(27, 'Skips factors already on the tree.', 'Their distance is final for this search.', 'Reads the used flag.', 'Nothing simpler.', 'Settled nodes are not relaxed.'),
      N(28, 'Computes the reduced cost of lock i0 with factor j.', 'With potentials the reduced cost is never negative.', 'cost - u[i0] - v[j].', 'Using raw costs would break the shortest-path logic.', 'Reduced costs with potentials.'),
      N(29, 'Checks whether lock i0 reaches factor j more cheaply.', 'Only an improvement is recorded.', 'Compares cur with minv[j].', 'Nothing simpler.', 'Edge relaxation.'),
      N(30, 'Records the cheaper reduced cost to factor j.', 'It is the best known way to reach j in this search.', 'Stores cur into minv[j].', 'Nothing simpler.', 'Edge relaxation.'),
      N(31, 'Remembers that j was reached from column j0.', 'Needed to walk the path back later.', 'Stores j0 into way[j].', 'Nothing simpler.', 'Path recovery after a search.'),
      N(33, 'Checks whether factor j is the cheapest new one so far.', 'The search adds the cheapest factor next.', 'Compares minv[j] with delta.', 'Nothing simpler.', 'Picking the minimum, as in Dijkstra.'),
      N(34, 'Keeps the new smallest reduced cost.', 'It is how far the potentials will shift.', 'delta = minv[j].', 'Nothing simpler.', 'Running minimum.'),
      N(35, 'Remembers which factor gave it.', 'It is the next factor added to the tree.', 'Stores j into j1.', 'Nothing simpler.', 'Running argmin over columns.'),
      N(39, 'Goes over every column, including helper column 0.', 'All potentials and distances shift by delta together.', 'j runs from 0 to n.', 'Nothing simpler.', 'Updating dual variables.'),
      N(40, 'Checks whether column j is on the tree.', 'Tree columns and their locks change potentials; the rest change distances.', 'Reads the used flag.', 'Nothing simpler.', 'Updating dual variables.'),
      N(41, 'Raises the potential of the lock holding column j.', 'Keeps reduced costs on the tree at zero.', 'u[p[j]] += delta.', 'Nothing simpler.', 'Updating dual variables.'),
      N(42, 'Lowers the potential of column j.', 'Pairs with the line above to keep tree edges tight.', 'Subtracts delta from v[j].', 'Nothing simpler.', 'Updating dual variables.'),
      N(44, 'Lowers the distance of an off-tree column.', 'Its reduced cost dropped by delta with the shift.', 'minv[j] -= delta.', 'Recomputing it from scratch would cost a full scan.', 'Keeping distances consistent.'),
      N(47, 'Moves to the factor just added.', 'The search continues from there, or ends if it is free.', 'Copies j1 into j0.', 'Nothing simpler.', 'Growing the search tree.'),
      N(49, 'Walks back along the path found.', 'Each factor on the path passes to the lock before it.', 'Stops at column 0.', 'Nothing simpler.', 'Flipping an augmenting path.'),
      N(50, 'Finds the column before j0 on the path.', 'way stored where each factor was reached from.', 'Reads way[j0] into j1.', 'Nothing simpler.', 'Path recovery after a search.'),
      N(51, 'Gives factor j0 to the lock that held j1.', 'This shifts every lock on the path by one step.', 'Copies p[j1] into p[j0].', 'Nothing simpler.', 'Flipping an augmenting path.'),
      N(52, 'Steps back to j1.', 'The walk continues until column 0.', 'Copies j1 into j0.', 'Nothing simpler.', 'Path recovery after a search.'),
      N(55, 'Adds up the chosen lock-factor costs.', 'p now gives every factor its lock, so the sum is the total time.', 'Skips column 0; reads cost[lock - 1][factor - 1].', 'Returning -v[0] gives the same number but is harder to explain.', 'Reading the answer of an assignment.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'Each of the n locks runs a search of at most n steps, each scanning n columns; the cost table takes n² numbers. For n = 80 that is about half a million operations.' },
  },
  teaching: {
    statement: 'You must break n locks, lock i needing strength[i] energy. Your tool starts with 0 energy and a factor X of 1. Every minute its energy grows by X. As soon as the energy reaches a lock\'s strength you may break that lock; then the energy drops back to 0 and X grows by 1. You choose the order. Find the fewest total minutes to break all the locks.',
    inputFormat: 'strength: the energy each lock needs, as a list of whole numbers.',
    outputFormat: 'One whole number: the least total minutes needed to break every lock in the best order.',
    intuition: 'The lock broken k-th always faces factor k, so it takes ceil(strength / k) minutes, no matter what came before. Choosing an order is the same as giving each lock a different factor. That is an assignment problem: locks on one side, factors on the other, a cost on every pair.',
    bruteForce: 'Try all n! orders with backtracking, or improve to O(2^n · n) with a DP over the set of broken locks. Neither reaches n = 80.',
    optimal: 'Minimum-cost perfect matching between locks and factors: the Hungarian method in O(n³), or min-cost max-flow on source → locks → factors → sink.',
    edgeCases: ['One lock: it takes strength minutes.', 'All locks equal: any order gives the same total.', 'Weakest-first is not always best because of the rounding up: 9, 1, 10 needs 9 minutes, but weakest-first takes 10.'],
    mistakes: ['Sorting by strength and stopping there: rounding up breaks the greedy.', 'Using strength / k without rounding up.', 'Starting the factor at 0 instead of 1.', 'Trying a bitmask DP for 80 locks.'],
    hints: ['Does the time for a lock depend on which locks came before it, or only on how many?', 'Write a table: lock by position. What are you picking from it?', 'Which algorithm picks one cell per row and per column with the smallest sum?'],
    interview: 'Show that the cost of a lock depends only on its position, build the n × n table ceil(s / k), and name it a minimum-cost assignment. Offer the Hungarian method (O(n³)) or min-cost flow; mention the 2^n DP as a stepping stone and why it fails for 80.',
  },
  examples: [
    { name: 'Weakest-first is not best', raw: { strength: '9 1 10' }, why: 'Weakest-first (1, 9, 10) takes 1 + 5 + 4 = 10 minutes, but 1, 10, 9 takes 1 + 5 + 3 = 9.' },
    { name: 'One lock', raw: { strength: '7' }, why: 'The smallest input: factor 1, so 7 minutes.' },
    { name: 'Equal locks', raw: { strength: '6 6 6' }, why: 'Every order costs 6 + 3 + 2 = 11.' },
    { name: 'Four locks', raw: { strength: '7 4 9 5' }, why: 'The largest size here. Weakest-first (4, 5, 7, 9) takes 4 + 3 + 3 + 3 = 13, but swapping the last two (4, 5, 9, 7) takes 4 + 3 + 3 + 2 = 12.' },
  ],
  generate(rand) {
    const n = rand() < 0.12 ? MAX_N : randInt(rand, 1, rand() < 0.25 ? MAX_N - 1 : MAX_N - 2);
    return { strength: Array.from({ length: n }, () => S(randInt(rand, 1, MAX_S))).join(' ') };
  },
});
