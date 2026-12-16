import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly forest: number[][];
}

const header = solveNote(
  'returns the fewest moves needed to visit every tree from shortest to tallest, starting at the top-left cell, or -1 if some tree cannot be reached',
  'forest (rows of cells: 0 blocked, 1 open ground, more than 1 a tree of that height)',
  'A plain function keeps each leg of the walk visible; nothing here needs a class.',
  'Visiting points in a fixed order on a grid with walls: each leg is its own shortest-path search.',
);

function parseForest(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('forest', 'Enter at least one row of numbers, one row per line.');
  if (lines.length > 3) return err('forest', `${S(lines.length)} rows is over the limit of 3.`);
  const grid: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (!parts.every((p) => /^\d+$/.test(p))) return err('forest', `Row ${S(i + 1)} may only hold whole numbers from 0 to 99.`);
    const row = parts.map(Number);
    if (row.some((x) => x > 99)) return err('forest', `Row ${S(i + 1)} has a value above 99.`);
    if (row.length > 4) return err('forest', `Row ${S(i + 1)} has ${S(row.length)} cells; the limit is 4.`);
    if (grid.length > 0 && row.length !== (grid[0]?.length ?? 0)) return err('forest', `Row ${S(i + 1)} has ${S(row.length)} cells; row 1 has ${S(grid[0]?.length ?? 0)}. Every row must be the same width.`);
    grid.push(row);
  }
  const trees = grid.flat().filter((x) => x > 1);
  if (trees.length === 0) return err('forest', 'There must be at least one tree (a value of 2 or more).');
  if (trees.length > 5) return err('forest', `${S(trees.length)} trees is over the limit of 5.`);
  if (new Set(trees).size !== trees.length) return err('forest', 'Tree heights must all be different.');
  return { ok: true, input: grid };
}

export const minimumStepsToCutTreesInHeightOrder = problem<In, number>({
  id: 'minimum-steps-to-cut-trees-in-height-order',
  title: 'Minimum Steps to Cut Trees in Height Order',
  source: restCredit(1345, 'Minimum Steps to Cut Trees in Height Order', [tufPage('minimum-steps-to-cut-trees-in-height-order', 'Minimum Steps to Cut Trees in Height Order')]),
  family: 'graph',
  catalogueIds: ['t1345'],
  fields: [
    { name: 'forest', label: 'Forest', hint: 'One row per line, numbers separated by spaces: 0 = blocked, 1 = open, 2–99 = a tree of that height. 1–3 rows of 1–4 cells, 1–5 trees, all heights different.' },
  ],
  limits: '1–3 rows of 1–4 cells; values 0–99; 1–5 trees with different heights. (The original allows 50 × 50 cells and heights up to 10^9; a small grid keeps every leg of the walk readable.)',
  parse(raw): Parsed<In> {
    const f = parseForest(raw['forest']);
    if (!f.ok) return f;
    return { ok: true, input: { forest: f.input } };
  },
  oracle({ forest }) {
    const rows = forest.length;
    const cols = forest[0]?.length ?? 0;
    const cells = rows * cols;
    const open = (k: number): boolean => (forest[Math.floor(k / cols)]?.[k % cols] ?? 0) !== 0;
    const big = 1e9;
    const d: number[][] = Array.from({ length: cells }, (_, a): number[] => Array.from({ length: cells }, (_, b): number => (a === b ? 0 : big)));
    for (let a = 0; a < cells; a++) {
      if (!open(a)) continue;
      const near: number[] = [];
      if (a % cols > 0) near.push(a - 1);
      if (a % cols < cols - 1) near.push(a + 1);
      if (a >= cols) near.push(a - cols);
      if (a + cols < cells) near.push(a + cols);
      for (const b of near) if (open(b)) (d[a] as number[])[b] = 1;
    }
    for (let m = 0; m < cells; m++) {
      for (let a = 0; a < cells; a++) {
        for (let b = 0; b < cells; b++) {
          const via = (d[a]?.[m] ?? big) + (d[m]?.[b] ?? big);
          if (via < (d[a]?.[b] ?? big)) (d[a] as number[])[b] = via;
        }
      }
    }
    if (!open(0)) return -1;
    const order = forest.flatMap((row, r) => row.map((h, c): [number, number] => [h, r * cols + c])).filter(([h]) => h > 1).sort((x, y) => x[0] - y[0]);
    let at = 0;
    let sum = 0;
    for (const [, k] of order) {
      const step = d[at]?.[k] ?? big;
      if (step >= big) return -1;
      sum += step;
      at = k;
    }
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    const f = input.forest;
    const dist = Array.isArray(v['dist']) ? (v['dist'] as number[][]) : null;
    const seen = Array.isArray(v['seen']) ? (v['seen'] as boolean[][]) : null;
    const far = typeof v['far'] === 'number' ? v['far'] : Infinity;
    const h = typeof v['h'] === 'number' ? v['h'] : 0;
    const cells = f.map((row, r) =>
      row.map((x, c) => {
        const base = x === 0 ? '■' : x > 1 ? `T${S(x)}` : '·';
        const d = dist?.[r]?.[c];
        return typeof d === 'number' && d < far && x !== 0 ? `${base} ${S(d)}` : base;
      }),
    );
    const tones = f.map((row, r) =>
      row.map((x, c) => {
        if (x === 0) return 'off' as const;
        if (seen?.[r]?.[c] === true) return 'on' as const;
        if (x > 1 && x < h) return 'done' as const;
        return 'plain' as const;
      }),
    );
    const pick = (a: string, b: string): [number, number] | null => (typeof v[a] === 'number' && typeof v[b] === 'number' && (v[a] as number) >= 0 && (v[b] as number) >= 0 && (v[a] as number) < f.length && (v[b] as number) < (f[0]?.length ?? 0) ? [v[a] as number, v[b] as number] : null);
    const current = pick('nr', 'nc') ?? pick('r', 'c') ?? pick('sr', 'sc');
    const target = pick('tr', 'tc');
    return gridViz(cells, { tones, current, deps: target === null ? [] : [target], depsLabel: 'the tree being walked to next (cut trees are shaded)' });
  },
  brute: {
    name: 'Sort the trees, relax distances until they settle',
    idea: 'Sort the trees by height; the walk is a chain of legs from one tree to the next. For each leg, start every cell at "unreached" and the start at 0, then keep sweeping the grid, setting each open cell to one more than its best neighbour, until a whole sweep changes nothing. Simple, but a leg can need many sweeps of the whole grid.',
    watch: ['rows', 'cols', 'trees', 'r', 'c', 'far', 'sr', 'sc', 'total', 'h', 'tr', 'tc', 'dist', 'changed', 'near'],
    listing: `function solve({ forest }) {
  const rows = forest.length;
  const cols = forest[0].length;
  if (forest[0][0] === 0) return -1;
  const trees = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (forest[r][c] > 1) trees.push([forest[r][c], r, c]);
    }
  }
  trees.sort((a, b) => a[0] - b[0]);
  const far = rows * cols;
  let sr = 0;
  let sc = 0;
  let total = 0;
  for (const [h, tr, tc] of trees) {
    const dist = forest.map((row) => row.map(() => far));
    dist[sr][sc] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (forest[r][c] === 0) continue;
          const near = Math.min(r > 0 ? dist[r - 1][c] : far, r + 1 < rows ? dist[r + 1][c] : far, c > 0 ? dist[r][c - 1] : far, c + 1 < cols ? dist[r][c + 1] : far) + 1;
          if (near < dist[r][c]) {
            dist[r][c] = near;
            changed = true;
          }
        }
      }
    }
    if (dist[tr][tc] === far) return -1;
    total += dist[tr][tc];
    sr = tr;
    sc = tc;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'Every loop and bounds check uses it.', 'forest.length counts the row arrays.', 'Re-reading forest.length each time gives the same value.', 'Sizing a grid before walking it.'),
      N(3, 'Stores the number of columns.', 'Every row has the same width, so row 0 tells it.', 'forest[0].length counts the cells of the first row.', 'Reading each row\'s own length is only needed for ragged grids.', 'Sizing a grid before walking it.'),
      N(4, 'Gives up at once if the start cell is blocked.', 'You cannot stand on a blocked cell, so no tree can be reached.', 'The top-left value 0 means blocked.', 'Letting the search run would leave every tree unreached anyway, after more work.', 'Rejecting an impossible start early.'),
      N(5, 'Creates the list of trees.', 'The trees must be visited in height order, so they are collected first.', 'Each entry will be [height, row, column].', 'A priority queue would also give them in height order.', 'Gathering the points of a fixed visiting order.'),
      N(6, 'Walks the rows to find trees.', 'Every cell has to be inspected once.', 'r runs over the row numbers.', 'forest.flatMap could collect them in one line, less readably.', 'Scanning a grid row by row.'),
      N(7, 'Walks the cells of row r.', 'Each cell might hold a tree.', 'c runs over the column numbers.', 'A for...of over the row would lose the column index.', 'The inner loop of a grid scan.'),
      N(8, 'Records the cell as a tree if its value is above 1.', 'Values 0 and 1 are blocked and open ground; anything larger is a tree.', 'The height comes first so sorting by it is easy.', 'Storing only positions would mean looking heights up again when sorting.', 'Filtering grid cells into a list.'),
      N(11, 'Sorts the trees from shortest to tallest.', 'The trees must be cut in exactly this order, so the legs of the walk are fixed.', 'The comparator subtracts heights, so smaller heights come first.', 'The default sort compares as text and would put 10 before 9.', 'Fixing a visiting order before searching.'),
      N(12, 'Picks far, a distance no real walk can reach.', 'Any real shortest walk is shorter than the number of cells, so this means "unreached".', 'rows * cols is larger than every possible step count.', 'Infinity works too but prints as null inside arrays.', 'Choosing a sentinel for "no path yet".'),
      N(13, 'Puts the walker\'s row at 0.', 'The walk starts at the top-left cell.', 'sr is the row of the current position.', 'Storing one number r * cols + c would also work.', 'Tracking a position between legs.'),
      N(14, 'Puts the walker\'s column at 0.', 'The top-left cell is column 0.', 'sc is the column of the current position.', 'Keeping a pair [sr, sc] in one array is the same idea.', 'Tracking a position between legs.'),
      N(15, 'Starts the total step count at 0.', 'Each leg\'s length is added to it.', 'A plain counter.', 'Summing a list of leg lengths at the end works too.', 'Accumulating the cost of a multi-leg route.'),
      N(16, 'Takes the trees one by one, shortest first.', 'Each tree is the end of the next leg of the walk.', 'Destructuring gives the height h and position tr, tc.', 'An index loop over trees is the same.', 'Visiting points in a fixed order.'),
      N(17, 'Builds a fresh distance grid with every cell unreached.', 'Each leg starts from a new place, so distances from the old start are useless.', 'Every cell is set to far.', 'Reusing one grid would need resetting it anyway.', 'Initialising single-source distances.'),
      N(18, 'Sets the distance of the current position to 0.', 'The leg starts here; standing still costs nothing.', 'One cell of dist gets 0.', 'Nothing simpler marks the source.', 'The source of a shortest-path computation.'),
      N(19, 'Sets changed to true so the first sweep runs.', 'The loop repeats while some distance still improves.', 'A flag that each sweep resets and sets.', 'Running a fixed number of sweeps (the cell count) also works, but always pays the worst case.', 'Repeat-until-stable iteration.'),
      N(20, 'Sweeps again while the last sweep improved something.', 'Distances only shrink, so once a sweep changes nothing they are final.', 'changed is the test.', 'A for loop with an early break expresses the same.', 'Bellman–Ford style relaxation to a fixed point.'),
      N(21, 'Clears changed before the sweep.', 'Only an improvement in this sweep should cause another one.', 'Set to false; any update sets it back to true.', 'Counting updates would also work.', 'Resetting a change flag per round.'),
      N(22, 'Walks every row in this sweep.', 'Any cell might be improvable.', 'r runs over the row numbers.', 'Sweeping in alternating directions converges in fewer sweeps.', 'One pass of grid relaxation.'),
      N(23, 'Walks every cell of row r.', 'Each cell is checked against its neighbours.', 'c runs over the column numbers.', 'Only visiting cells next to a changed one is what breadth-first search does.', 'The inner loop of a relaxation pass.'),
      N(24, 'Skips blocked cells.', 'A blocked cell can never be stood on, so it keeps distance far.', 'Value 0 means blocked.', 'Relaxing it would let walks pass through walls.', 'Respecting obstacles in a grid search.'),
      N(25, 'Computes near: one more than the closest neighbour\'s distance.', 'A cell can be reached by one step from any of its four neighbours.', 'Neighbours outside the grid count as far; the smallest of the four plus one.', 'Four separate if statements give the same value in more steps.', 'The relaxation rule of shortest paths on a unit grid.'),
      N(26, 'Checks whether near improves this cell.', 'Only a shorter walk should replace the stored one.', 'A strict comparison, so equal values cause no change.', 'Using <= would set changed forever and never stop.', 'The test of a relaxation step.'),
      N(27, 'Stores the shorter distance.', 'There is a walk of length near to this cell.', 'dist[r][c] takes the value near.', 'Writing to a second grid (Jacobi style) converges more slowly.', 'Applying a relaxation.'),
      N(28, 'Notes that this sweep changed something.', 'Neighbours of this cell may now improve too, so another sweep is needed.', 'changed is set to true.', 'Collecting the changed cells is how a queue-based search avoids full sweeps.', 'Signalling that a fixed point has not been reached.'),
      N(33, 'Gives up if the tree was never reached.', 'Walls cut it off, so the whole job is impossible.', 'Its distance is still far.', 'Continuing to other trees would give a wrong total.', 'Detecting an unreachable target.'),
      N(34, 'Adds this leg\'s length to the total.', 'The walk to this tree is part of the whole route.', 'dist[tr][tc] is the fewest steps from the last position.', 'Storing legs in a list makes the route printable.', 'Summing the costs of consecutive legs.'),
      N(35, 'Moves the walker\'s row to the tree.', 'The next leg starts where this tree stood.', 'sr takes the tree row tr.', 'Cutting the tree changes nothing for walking: tree cells were walkable anyway.', 'Chaining legs of a route.'),
      N(36, 'Moves the walker\'s column to the tree.', 'The next leg starts here.', 'sc takes the tree column tc.', 'Keeping one combined index would need one assignment.', 'Chaining legs of a route.'),
      N(38, 'Returns the total number of steps.', 'Every tree was reached in height order.', 'total holds the sum of all legs.', 'Returning the list of legs would answer a different question.', 'The end of a multi-leg route computation.'),
    ],
    complexity: { time: 'O(T · (mn)²)', space: 'O(mn)', reason: 'For each of the T trees, a leg may need up to mn sweeps, and each sweep touches all mn cells; one distance grid is kept at a time.' },
  },
  optimal: {
    name: 'Sort the trees, breadth-first search each leg',
    idea: 'Sort the trees by height. For each leg, run a breadth-first search from the current position, one ring of cells at a time; the ring number when the next tree is first reached is the leg\'s length. Every cell is handled at most once per leg instead of once per sweep.',
    watch: ['rows', 'cols', 'trees', 'r', 'c', 'moves', 'sr', 'sc', 'total', 'h', 'tr', 'tc', 'seen', 'queue', 'steps', 'found', 'next', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ forest }) {
  const rows = forest.length;
  const cols = forest[0].length;
  if (forest[0][0] === 0) return -1;
  const trees = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (forest[r][c] > 1) trees.push([forest[r][c], r, c]);
    }
  }
  trees.sort((a, b) => a[0] - b[0]);
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let sr = 0;
  let sc = 0;
  let total = 0;
  for (const [h, tr, tc] of trees) {
    const seen = forest.map((row) => row.map(() => false));
    seen[sr][sc] = true;
    let queue = [[sr, sc]];
    let steps = 0;
    let found = sr === tr && sc === tc;
    while (!found && queue.length > 0) {
      const next = [];
      for (const [r, c] of queue) {
        for (const [dr, dc] of moves) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || seen[nr][nc] || forest[nr][nc] === 0) continue;
          seen[nr][nc] = true;
          next.push([nr, nc]);
        }
      }
      queue = next;
      steps++;
      found = seen[tr][tc];
    }
    if (!found) return -1;
    total += steps;
    sr = tr;
    sc = tc;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'Bounds checks for every move use it.', 'forest.length counts the row arrays.', 'Re-reading forest.length each time gives the same value.', 'Sizing a grid before searching it.'),
      N(3, 'Stores the number of columns.', 'Every row has the same width, so row 0 tells it.', 'forest[0].length counts the cells of the first row.', 'Reading each row\'s own length is only needed for ragged grids.', 'Sizing a grid before searching it.'),
      N(4, 'Gives up at once if the start cell is blocked.', 'You cannot stand on a blocked cell, so no tree can be reached.', 'The top-left value 0 means blocked.', 'Letting the search run would still fail, after more work.', 'Rejecting an impossible start early.'),
      N(5, 'Creates the list of trees.', 'The trees must be visited in height order, so they are collected first.', 'Each entry will be [height, row, column].', 'A priority queue would also give them in height order.', 'Gathering the points of a fixed visiting order.'),
      N(6, 'Walks the rows to find trees.', 'Every cell has to be inspected once.', 'r runs over the row numbers.', 'forest.flatMap could collect them in one line, less readably.', 'Scanning a grid row by row.'),
      N(7, 'Walks the cells of row r.', 'Each cell might hold a tree.', 'c runs over the column numbers.', 'A for...of over the row would lose the column index.', 'The inner loop of a grid scan.'),
      N(8, 'Records the cell as a tree if its value is above 1.', 'Values 0 and 1 are blocked and open ground; anything larger is a tree.', 'The height comes first so sorting by it is easy.', 'Storing only positions would mean looking heights up again when sorting.', 'Filtering grid cells into a list.'),
      N(11, 'Sorts the trees from shortest to tallest.', 'The trees must be cut in exactly this order, so the legs of the walk are fixed.', 'The comparator subtracts heights, so smaller heights come first.', 'The default sort compares as text and would put 10 before 9.', 'Fixing a visiting order before searching.'),
      N(12, 'Lists the four moves: down, up, right, left.', 'Each step goes to one of the four side neighbours.', 'Each pair is a row change and a column change.', 'Writing four separate neighbour checks repeats code.', 'Direction tables in grid searches.'),
      N(13, 'Puts the walker\'s row at 0.', 'The walk starts at the top-left cell.', 'sr is the row of the current position.', 'Storing one number r * cols + c would also work.', 'Tracking a position between legs.'),
      N(14, 'Puts the walker\'s column at 0.', 'The top-left cell is column 0.', 'sc is the column of the current position.', 'Keeping a pair [sr, sc] in one array is the same idea.', 'Tracking a position between legs.'),
      N(15, 'Starts the total step count at 0.', 'Each leg\'s length is added to it.', 'A plain counter.', 'Summing a list of leg lengths at the end works too.', 'Accumulating the cost of a multi-leg route.'),
      N(16, 'Takes the trees one by one, shortest first.', 'Each tree is the end of the next leg of the walk.', 'Destructuring gives the height h and position tr, tc.', 'An index loop over trees is the same.', 'Visiting points in a fixed order.'),
      N(17, 'Builds a fresh seen grid with no cell visited.', 'Each leg is a new search from a new start.', 'Every cell is set to false.', 'A visit stamp per leg (store the leg number) avoids rebuilding the grid.', 'Initialising a breadth-first search.'),
      N(18, 'Marks the start of the leg as visited.', 'The search must not come back to it.', 'seen[sr][sc] becomes true.', 'Marking on dequeue instead lets cells be queued twice.', 'Marking the source of a search.'),
      N(19, 'Puts the start alone in the current ring, queue.', 'Ring 0 is just the starting cell.', 'An array of [row, column] pairs.', 'One queue with distances stored per cell also works.', 'Level-by-level breadth-first search.'),
      N(20, 'Starts the ring counter steps at 0.', 'The ring number is the distance from the start.', 'It grows by one after each ring is expanded.', 'Storing a distance grid gives the same numbers for every cell.', 'Counting levels in breadth-first search.'),
      N(21, 'Checks whether the tree is where the walker already stands.', 'Then this leg costs 0 steps, for example a tree at the top-left.', 'Compares both coordinates.', 'Letting the search find it would also give 0, but only after a ring is expanded.', 'Handling a zero-length leg.'),
      N(22, 'Expands rings while the tree is unfound and cells remain.', 'An empty ring means the reachable area is exhausted.', 'Both conditions are checked before every ring.', 'Searching the whole grid and reading the tree\'s distance afterwards also works.', 'The main loop of a level-order search with early exit.'),
      N(23, 'Starts next, the ring one step further out.', 'Cells first reached from this ring are exactly one step further.', 'An empty array filled below.', 'A single queue with a size counter does the same.', 'Building the next level of a breadth-first search.'),
      N(24, 'Takes each cell of the current ring.', 'Each one may lead to unvisited neighbours.', 'Destructuring gives its row r and column c.', 'An index loop over the ring is the same.', 'Expanding a level of a breadth-first search.'),
      N(25, 'Tries the four moves from that cell.', 'The walker may step in any of four directions.', 'dr and dc come from the moves table.', 'Diagonal moves would need four more entries and are not allowed here.', 'Generating grid neighbours.'),
      N(26, 'Computes the neighbour\'s row, nr.', 'It is one step away in the chosen direction.', 'r plus the row change dr.', 'Computing it inside the condition repeats the addition.', 'Building neighbour coordinates.'),
      N(27, 'Computes the neighbour\'s column, nc.', 'It is one step away in the chosen direction.', 'c plus the column change dc.', 'Computing it inside the condition repeats the addition.', 'Building neighbour coordinates.'),
      N(28, 'Skips neighbours off the grid, already visited or blocked.', 'Only new, standable cells join the next ring.', 'Bounds are tested first so seen[nr] is never read outside the grid.', 'Padding the grid with a border of 0s would remove the bounds tests.', 'Filtering neighbours in a grid search.'),
      N(29, 'Marks the neighbour as visited.', 'Marking when it is first found stops it joining a ring twice.', 'seen[nr][nc] becomes true.', 'Marking when it is expanded would allow duplicates.', 'The visited update of breadth-first search.'),
      N(30, 'Adds the neighbour to the next ring.', 'It is exactly one step further than the current ring.', 'push appends [nr, nc].', 'Recording a parent would let the path be drawn.', 'The enqueue step of breadth-first search.'),
      N(33, 'Moves out to the next ring.', 'The ring just built is the one to expand next.', 'queue now refers to next.', 'Copying values would waste work.', 'Advancing a level-order search.'),
      N(34, 'Counts one more step of distance.', 'Every cell in the new ring is one step further than the last.', 'steps grows by one.', 'Storing distances per cell gives the same numbers.', 'Counting levels in breadth-first search.'),
      N(35, 'Checks whether the tree was reached in this ring.', 'If so, steps is the length of the leg.', 'Reads seen at the tree\'s position.', 'Checking inside the neighbour loop stops a little earlier.', 'Early exit once the target is found.'),
      N(37, 'Gives up if the tree was never reached.', 'Walls cut it off, so the whole job is impossible.', 'found is still false when the rings ran out.', 'Continuing to other trees would give a wrong total.', 'Detecting an unreachable target.'),
      N(38, 'Adds this leg\'s length to the total.', 'The walk to this tree is part of the whole route.', 'steps is the ring number where the tree appeared.', 'Storing legs in a list makes the route printable.', 'Summing the costs of consecutive legs.'),
      N(39, 'Moves the walker\'s row to the tree.', 'The next leg starts where this tree stood.', 'sr takes the tree row tr.', 'Cutting the tree changes nothing for walking: tree cells were walkable anyway.', 'Chaining legs of a route.'),
      N(40, 'Moves the walker\'s column to the tree.', 'The next leg starts here.', 'sc takes the tree column tc.', 'Keeping one combined index would need one assignment.', 'Chaining legs of a route.'),
      N(42, 'Returns the total number of steps.', 'Every tree was reached in height order.', 'total holds the sum of all legs.', 'Returning the list of legs would answer a different question.', 'The end of a multi-leg route computation.'),
    ],
    complexity: { time: 'O(T · mn)', space: 'O(mn)', reason: 'Each of the T legs is one breadth-first search that handles every cell at most once; the seen grid and rings hold O(mn) cells. With T up to mn this is O((mn)²) in the worst case.' },
  },
  teaching: {
    statement: 'A forest is a grid of cells. A 0 is blocked, a 1 is open ground, and a number above 1 is a tree of that height; every tree has a different height. You start at the top-left cell and move one cell up, down, left or right per step, never onto a blocked cell. You must cut the trees in order from shortest to tallest; you cut a tree by standing on its cell (cutting takes no extra step), and the cell then becomes open ground. Return the fewest steps needed to cut all the trees, or -1 if some tree cannot be reached. A tree on the starting cell can be cut without moving.',
    inputFormat: 'forest: rows of whole numbers, one row per line; all rows have the same length.',
    outputFormat: 'One number: the fewest total steps, or -1.',
    intuition: 'The order of trees is fixed by their heights, so there is nothing to choose about the order. The route splits into legs: start → shortest tree → next tree → … Each leg is independent, and its best length is a shortest path on the grid, which breadth-first search finds because every step costs 1.',
    bruteForce: 'Sort the trees, and for each leg relax all distances sweep after sweep until nothing changes: up to mn sweeps of mn cells per leg.',
    optimal: 'Sort the trees, and for each leg run one breadth-first search from the current position to the next tree: O(mn) per leg, O(T · mn) overall.',
    edgeCases: ['A tree on the top-left cell: the first leg costs 0.', 'A wall of 0s splitting the grid with a tree on the far side: -1.', 'Blocked top-left cell: no move is possible, so -1.', 'Heights can be large (up to 10^9 in the original); only their order matters, and the step total stays small.'],
    mistakes: ['Visiting trees in the order they appear in the grid instead of by height.', 'Treating tree cells as obstacles; they can be walked over before they are cut.', 'Reusing the visited grid from the previous leg, which hides cells the new leg needs.'],
    hints: ['Is there any choice in which tree comes next?', 'Once the order is fixed, what kind of search finds each leg\'s shortest length on a grid with equal-cost steps?'],
    interview: 'Point out that the order is forced, so the problem is T separate shortest-path queries. Breadth-first search per leg is the standard answer; mention A* or Hadlock\'s algorithm as faster per-leg searches on big grids, and the O(T · mn) bound.',
  },
  examples: [
    { name: 'All reachable, walk back and forth', raw: { forest: '4 1 6\n0 0 1\n2 5 3' }, why: 'Every tree is reachable around the wall, and the height order sends the walker back across the grid several times.' },
    { name: 'Cut off by a wall', raw: { forest: '2 1 1\n0 0 0\n3 1 1' }, why: 'The tree of height 3 sits behind a full row of 0s, so the answer is -1.' },
    { name: 'Tree on the start cell', raw: { forest: '7 1\n1 9' }, why: 'The first tree is cut without moving (a 0-step leg); the second needs two steps.' },
    { name: 'Blocked start', raw: { forest: '0 5\n1 1' }, why: 'The top-left cell is blocked, so the walker cannot stand there at all: -1.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 3);
    const cols = randInt(rand, 1, 4);
    const cells = rows * cols;
    const want = randInt(rand, 1, Math.min(5, cells));
    const heights: number[] = [];
    while (heights.length < want) {
      const h = randInt(rand, 2, 30);
      if (!heights.includes(h)) heights.push(h);
    }
    const grid: number[] = Array.from({ length: cells }, (): number => (rand() < 0.2 ? 0 : 1));
    const spots: number[] = Array.from({ length: cells }, (_, k): number => k).sort(() => rand() - 0.5);
    heights.forEach((h, k) => {
      grid[spots[k] ?? 0] = h;
    });
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) lines.push(grid.slice(r * cols, r * cols + cols).join(' '));
    return { forest: lines.join('\n') };
  },
});
