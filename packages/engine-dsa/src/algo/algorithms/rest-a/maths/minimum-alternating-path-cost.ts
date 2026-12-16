import type { Parsed } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly m: number;
  readonly n: number;
}

const header = solveNote(
  'returns the cheapest total entry cost from the top-left cell to the bottom-right cell under the alternating move rule, or -1 if the corner cannot be reached',
  'm and n',
  'A plain function is enough: the grid is fully described by its two sizes.',
  'Puzzle questions where a movement rule hides a parity trap.',
);

const MAX = 4;

/** Bellman-Ford over (cell, next move is odd?) states: relax every move until nothing changes. */
function oracleCost(m: number, n: number): number {
  const INF = Number.POSITIVE_INFINITY;
  const best: number[][][] = [0, 1].map(() => Array.from({ length: m }, () => new Array<number>(n).fill(INF)));
  const layer0 = best[0] as number[][];
  (layer0[0] as number[])[0] = 1;
  let changed = true;
  while (changed) {
    changed = false;
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
          const here = (best[p] as number[][])[i]?.[j] ?? INF;
          if (here === INF) continue;
          const moves = p === 0 ? [[i + 1, j], [i, j + 1]] : [[i - 1, j], [i, j - 1]];
          for (const [a, b] of moves as [number, number][]) {
            if (a < 0 || b < 0 || a >= m || b >= n) continue;
            const row = (best[1 - p] as number[][])[a] as number[];
            const c = here + (a + 1) * (b + 1);
            if (c < (row[b] ?? INF)) {
              row[b] = c;
              changed = true;
            }
          }
        }
      }
    }
  }
  const end = Math.min((best[0] as number[][])[m - 1]?.[n - 1] ?? INF, (best[1] as number[][])[m - 1]?.[n - 1] ?? INF);
  return end === INF ? -1 : end;
}

function costGrid(m: number, n: number): string[][] {
  return Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => S((i + 1) * (j + 1))));
}

export const minimumAlternatingPathCost = problem<In, number>({
  id: 'minimum-alternating-path-cost',
  title: 'Minimum Alternating Path Cost',
  source: restCredit(1091, 'Minimum Alternating Path Cost', [tufPage('minimum-alternating-path-cost', 'Minimum Alternating Path Cost')]),
  family: 'math',
  catalogueIds: ['t1091'],
  fields: [
    { name: 'm', label: 'Rows m', hint: `A whole number from 1 to ${S(MAX)}.` },
    { name: 'n', label: 'Columns n', hint: `A whole number from 1 to ${S(MAX)}.` },
  ],
  limits: `m and n from 1 to ${S(MAX)}. (The original allows up to 1,000,000 each; the answer does not depend on the size beyond the first few values, and ${S(MAX)} keeps the search readable.)`,
  parse(raw): Parsed<In> {
    const m = intValue(raw['m'], 'm', 1, MAX);
    if (!m.ok) return m;
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { m: m.input, n: n.input } };
  },
  oracle({ m, n }) {
    return oracleCost(m, n);
  },
  format: (o) => S(o),
  pic(v, input) {
    const { m, n } = input;
    const tones = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j): 'plain' | 'on' | 'done' => (i === m - 1 && j === n - 1 ? 'done' : 'plain')));
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const ni = typeof v['ni'] === 'number' ? v['ni'] : null;
    const nj = typeof v['nj'] === 'number' ? v['nj'] : null;
    const deps: [number, number][] = ni !== null && nj !== null && ni >= 0 && nj >= 0 && ni < m && nj < n ? [[ni, nj]] : [];
    const row0 = tones[0];
    if (row0 !== undefined && i === null) row0[0] = 'on';
    return gridViz(costGrid(m, n), {
      tones,
      current: i !== null && j !== null ? [i, j] : null,
      deps,
      depsLabel: 'cell the next move would enter (its number is its entry cost)',
    });
  },
  brute: {
    name: 'Shortest path over (cell, move parity) states',
    idea: 'Treat "standing on a cell with the next move odd" and "standing on it with the next move even" as different states, and run Dijkstra\'s shortest-path search from the start: repeatedly settle the cheapest unsettled state and try its two allowed moves. It finds the answer for any grid, but scans every state each round.',
    watch: ['best', 's', 'i', 'j', 'odd', 'step', 'ni', 'nj', 'next', 'cost', 'dist'],
    listing: `function solve({ m, n }) {
  const size = m * n;
  const dist = new Array(2 * size).fill(-1);
  const done = new Array(2 * size).fill(false);
  dist[0] = 1;
  while (true) {
    let best = -1;
    for (let s = 0; s < 2 * size; s++) {
      if (!done[s] && dist[s] >= 0 && (best === -1 || dist[s] < dist[best])) {
        best = s;
      }
    }
    if (best === -1) {
      return -1;
    }
    done[best] = true;
    const cell = best % size;
    const i = Math.floor(cell / n);
    const j = cell % n;
    if (i === m - 1 && j === n - 1) {
      return dist[best];
    }
    const odd = best < size;
    const step = odd ? 1 : -1;
    for (let d = 0; d < 2; d++) {
      const ni = d === 0 ? i + step : i;
      const nj = d === 0 ? j : j + step;
      if (ni >= 0 && ni < m && nj >= 0 && nj < n) {
        const next = (odd ? size : 0) + ni * n + nj;
        const cost = dist[best] + (ni + 1) * (nj + 1);
        if (dist[next] === -1 || cost < dist[next]) {
          dist[next] = cost;
        }
      }
    }
  }
}`,
    notes: [
      header,
      N(2, 'Counts the cells of the grid, size.', 'States are numbered cell by cell, twice over (once per move parity).', 'size = m × n; state s < size means "next move is odd", s >= size means "next move is even".', 'A 3-D array [parity][row][col] is clearer to read but longer to index.', 'Numbering the states of a layered graph.'),
      N(3, 'Creates dist, the cheapest known cost of every state, all -1 for "not reached".', 'Dijkstra needs a best-known cost per state.', 'Two layers of size cells each, filled with -1.', 'Infinity is the textbook start value; -1 prints more clearly here.', 'Setting up a shortest-path table.'),
      N(4, 'Creates done, marking states whose cost is final.', 'A settled state is never improved again, so it is skipped by later rounds.', 'One false per state.', 'A priority queue would also avoid rescanning; this plain scan is easier to follow.', 'The settled set of Dijkstra\'s algorithm.'),
      N(5, 'Puts the start state at cost 1.', 'Standing on (0, 0) already pays its entry cost (1 × 1), and the first move is odd.', 'State 0 is cell (0, 0) in the "next move odd" layer.', 'Starting at 0 would forget the start cell\'s cost.', 'Seeding a shortest-path search.'),
      N(6, 'Repeats one settle-and-expand round until an exit.', 'Each round settles one more state; the loop ends by reaching the corner or running out.', 'The two return lines inside are the only ways out.', 'A bounded for loop over 2 × size rounds is equivalent.', 'The main loop of Dijkstra\'s algorithm.'),
      N(7, 'Starts best at -1, meaning "no state chosen yet".', 'The scan below picks the cheapest reached, unsettled state.', '-1 is not a valid state number.', 'Starting with state 0 would need a separate check that it is still open.', 'Running minimum with a sentinel.'),
      N(8, 'Scans every state, s.', 'The cheapest open state must be found among all of them.', 's runs over both layers, 0 to 2 × size - 1.', 'A heap finds it in O(log V) instead of O(V).', 'The selection step of array-based Dijkstra.'),
      N(9, 'Checks that s is open, reached, and cheaper than the current pick.', 'Only open states with a known cost can be settled next, and the cheapest goes first.', 'Three tests joined by &&; best === -1 lets the first candidate in.', 'Splitting it into nested ifs gives the same result with more lines.', 'Picking a minimum under conditions.'),
      N(10, 'Picks s as the cheapest open state so far.', 'It beats every open state seen before it.', 'best now holds its number.', 'Storing its cost too saves a lookup but adds a variable.', 'Updating a running minimum.'),
      N(13, 'Checks whether no open state was reachable.', 'Then the corner can never be reached.', 'best stayed -1 through the whole scan.', 'Counting reached states would show the same fact.', 'Detecting an exhausted search.'),
      N(14, 'Returns -1: the corner cannot be reached.', 'Every reachable state is settled and none is the corner.', 'This is the answer the problem asks for when no path exists.', 'Returning Infinity would not match the required output.', 'The "unreachable" outcome of a search.'),
      N(16, 'Marks the chosen state as settled.', 'Its cost can no longer go down, since every other open state costs at least as much.', 'done[best] becomes true.', 'Settling before checking the corner keeps the order simple.', 'Settling in Dijkstra\'s algorithm.'),
      N(17, 'Finds which cell the state stands on, cell.', 'Both layers number cells the same way.', 'The remainder after dividing by size drops the layer.', 'Keeping parity, row and column in a tuple would avoid this arithmetic.', 'Decoding a packed state number.'),
      N(18, 'Gets the row i of that cell.', 'Moves and costs are stated in rows and columns.', 'Whole-number division of the cell number by the row width n.', 'Math.trunc works too because cell is never negative.', 'Turning a flat index into a row.'),
      N(19, 'Gets the column j of that cell.', 'Together with i it locates the cell.', 'The remainder of the cell number divided by n.', 'Nothing simpler gives the column.', 'Turning a flat index into a column.'),
      N(20, 'Checks whether this is the bottom-right corner.', 'The first time the corner is settled, its cost is the cheapest possible.', 'Row m - 1 and column n - 1.', 'Checking when a state is first reached (not settled) could return a cost that is not yet the cheapest.', 'Stopping Dijkstra at the target.'),
      N(21, 'Returns the cost of reaching the corner.', 'Settled costs are final and minimal.', 'dist[best] includes the start cell\'s cost.', 'Taking the cheaper of both layers is not needed: the first one settled is the cheaper.', 'The success outcome of the search.'),
      N(23, 'Notes whether the next move is odd, odd.', 'Odd moves go right or down; even moves go left or up.', 'States in the first layer (number < size) have an odd move next.', 'Storing the move count would grow without limit; its parity is all that matters.', 'Reading a mode bit from the state.'),
      N(24, 'Sets the move direction, step: +1 for odd moves, -1 for even moves.', 'Both allowed moves change exactly one coordinate by the same amount.', '+1 means down/right, -1 means up/left.', 'Writing four separate moves would repeat code.', 'Turning a rule into a number.'),
      N(25, 'Tries the two allowed moves, d.', 'Each state has exactly two candidate moves.', 'd = 0 changes the row, d = 1 changes the column.', 'A small array of direction pairs works the same.', 'Looping over a state\'s neighbours.'),
      N(26, 'Computes the row ni after the move.', 'Move 0 shifts the row by step; move 1 keeps it.', 'A conditional expression picks between i + step and i.', 'Direction arrays [step, 0] and [0, step] are another common form.', 'Generating a neighbour cell.'),
      N(27, 'Computes the column nj after the move.', 'Move 1 shifts the column by step; move 0 keeps it.', 'A conditional expression picks between j and j + step.', 'Direction arrays work the same.', 'Generating a neighbour cell.'),
      N(28, 'Checks that the new cell is inside the grid.', 'Moves off the edge are not allowed.', 'Both coordinates must be from 0 to their size minus one.', 'Padding the grid with blocked cells avoids the check at a memory cost.', 'Bounds checking on a grid.'),
      N(29, 'Finds the state after the move, next.', 'After the move the parity flips, so it lands in the other layer.', 'Odd → the even layer (offset size); even → the odd layer (offset 0).', 'Computing it as best ^ something only works for powers of two.', 'Moving between the layers of a parity graph.'),
      N(30, 'Computes the cost of reaching next this way, cost.', 'Entering cell (ni, nj) costs (ni + 1)(nj + 1) on top of what was paid so far.', 'Adds the entry cost to dist[best].', 'Precomputing all cell costs in a table is the same.', 'Relaxing an edge.'),
      N(31, 'Checks whether next is unreached or this way is cheaper.', 'Only an improvement should overwrite the stored cost.', '-1 means "not reached yet"; otherwise compare costs.', 'With Infinity as the start value one comparison would do.', 'The relaxation test of Dijkstra.'),
      N(32, 'Records the cheaper cost for next.', 'It is the best known way to that state.', 'dist[next] = cost.', 'Also storing the previous state would let the path be printed.', 'Relaxing an edge.'),
    ],
    complexity: { time: 'O((mn)²)', space: 'O(mn)', reason: 'Each round scans all 2mn states to find the cheapest; at most 2mn rounds. The two state tables take O(mn) memory.' },
  },
  optimal: {
    name: 'Notice that the walk can never move forward',
    idea: 'An odd move adds 1 to row + column, an even move subtracts 1. So row + column only ever alternates between its start value 0 and 1. The corner has row + column = m + n - 2, so it is reachable only when that is 0 (a 1 × 1 grid) or 1 (one move, which is odd and goes right or down).',
    watch: ['steps'],
    listing: `function solve({ m, n }) {
  const steps = (m - 1) + (n - 1);
  if (steps === 0) {
    return 1;
  }
  if (steps === 1) {
    return 1 + m * n;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Computes steps, the row + column of the corner.', 'Every move changes row + column by exactly 1, so this is the fewest moves to the corner.', '(m - 1) + (n - 1) for the cell (m - 1, n - 1).', 'Running the search would find the same answer far more slowly.', 'Reducing a grid walk to one invariant number.'),
      N(3, 'Checks whether the corner is the start cell.', 'A 1 × 1 grid needs no moves at all.', 'steps is 0 only when m = n = 1.', 'Checking m === 1 && n === 1 says the same.', 'Handling the trivial grid.'),
      N(4, 'Returns 1, the start cell\'s own cost.', 'Only (0, 0) is entered, costing 1 × 1.', 'The start cost is always paid.', 'Returning 0 would forget the start cell.', 'The base case of the three outcomes.'),
      N(6, 'Checks whether the corner is one move away.', 'The first move is odd (right or down), so it can reach a corner at distance 1.', 'steps is 1 for a 1 × 2 or 2 × 1 grid.', 'Listing the two grid shapes is the same test.', 'The one-move case.'),
      N(7, 'Returns the start cost plus the corner\'s entry cost.', 'The path is start → corner; the corner costs (m)(n) to enter.', 'Cell (m - 1, n - 1) costs m × n, here 2.', 'Writing 3 directly hides why.', 'Adding the cost of a single move.'),
      N(9, 'Returns -1: the corner is out of reach.', 'Row + column never exceeds 1, but the corner needs at least 2.', 'Even moves always undo the odd move before them.', 'A search would wander forever between the same three cells.', 'An impossibility found by an invariant.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A sum and two comparisons, whatever the grid size; the invariant replaces the whole search.' },
  },
  teaching: {
    statement: 'An m × n grid charges (i + 1) × (j + 1) to enter the cell in row i, column j (counting from 0). You start in the top-left cell and pay its cost. Moves are numbered 1, 2, 3, …; every odd-numbered move must go one cell right or down, and every even-numbered move one cell left or up. Return the least total cost to stand on the bottom-right cell, or -1 if that is impossible.',
    inputFormat: 'm: number of rows. n: number of columns. Both positive whole numbers.',
    outputFormat: 'One number: the least total cost, or -1.',
    intuition: 'Look at row + column. An odd move raises it by 1; the following even move lowers it by 1. Starting from 0 it can only be 0 or 1, so only cells on the first two diagonals can ever be visited.',
    bruteForce: 'Search the states (cell, parity of the next move) with Dijkstra\'s algorithm: correct for any rule, but O((mn)²) with a plain scan and far too slow for a million-by-million grid.',
    optimal: 'Use the invariant: answer 1 for a 1 × 1 grid, 3 for a 1 × 2 or 2 × 1 grid, and -1 otherwise. O(1).',
    edgeCases: ['m = n = 1 → the start is the corner; the cost is 1.', 'm = 2, n = 1 (or 1 × 2) → one odd move reaches the corner; 1 + 2 = 3.', 'Any larger grid, even 2 × 2 → -1, because the corner is two diagonals away.', 'm and n up to 1,000,000: no search or table of the grid is affordable.'],
    mistakes: ['Writing a DP over the grid without noticing the walk can never progress.', 'Forgetting to pay the start cell\'s cost.', 'Treating the first move as even (numbering moves from 0).'],
    hints: ['Track row + column after each move. What values can it take?', 'Which cells could you ever stand on?'],
    interview: 'Clarify that the start cost counts and moves are numbered from 1. Mention that a search would work, then show the parity invariant that collapses it to three cases; that observation is what is being tested.',
  },
  examples: [
    { name: 'Single cell', raw: { m: '1', n: '1' }, why: 'Start and corner coincide; only the start cost 1 is paid.' },
    { name: 'One move down', raw: { m: '2', n: '1' }, why: 'Move 1 is odd and goes down into a cell costing 2, total 3.' },
    { name: 'Square grid is unreachable', raw: { m: '3', n: '3' }, why: 'The walk bounces between the first two diagonals and never reaches the corner, so the answer is -1; the search also tries moves off the edge.' },
    { name: 'One move right', raw: { m: '1', n: '2' }, why: 'The mirrored one-move case: right into a cell costing 2, total 3.' },
  ],
  generate(rand) {
    const tiny = rand() < 0.4;
    return { m: S(tiny ? randInt(rand, 1, 2) : randInt(rand, 1, MAX)), n: S(tiny ? randInt(rand, 1, 2) : randInt(rand, 1, MAX)) };
  },
});
