import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_R = 4;
const MAX_C = 4;
const HI = 1_000_000_000;

const header = solveNote(
  'returns the largest possible "weakest cell" value over all paths from the top-left to the bottom-right cell',
  'grid (rows of non-negative whole numbers)',
  'A plain function is enough; the grid is read, never changed.',
  'Bottleneck routes: the widest road, the strongest chain, the best worst-case signal on a path.',
);

function numGrid(raw: string | undefined, field: string): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row of whole numbers.');
  if (lines.length > MAX_R) return err(field, `${S(lines.length)} rows is over the limit of ${S(MAX_R)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p));
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: "${bad}" is not a non-negative whole number.`);
    const row = parts.map(Number);
    const big = row.find((x) => x > HI);
    if (big !== undefined) return err(field, `Row ${S(i + 1)}: ${S(big)} is over the limit of ${S(HI)}.`);
    if (row.length > MAX_C) return err(field, `Row ${S(i + 1)} has ${S(row.length)} numbers; the limit is ${S(MAX_C)}.`);
    if (rows.length > 0 && row.length !== rows[0]?.length) return err(field, `Row ${S(i + 1)} has ${S(row.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(row);
  }
  return { ok: true, input: rows };
}

const pos = (v: unknown): Cell | null => (Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number' ? [v[0], v[1]] : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const { grid } = input;
  const cols = grid[0]?.length ?? 1;
  if (Array.isArray(v['open'])) {
    const open = v['open'];
    const r = v['r'];
    const c = v['c'];
    return cellViz(grid, {
      tone: (_x, y, z) => (open[y * cols + z] === true ? 'done' : 'plain'),
      current: typeof r === 'number' && typeof c === 'number' && typeof v['id'] === 'number' ? [r, c] : null,
    });
  }
  const seen = Array.isArray(v['seen']) ? (v['seen'] as unknown[]) : [];
  const t = typeof v['t'] === 'number' ? v['t'] : null;
  const queue = Array.isArray(v['queue']) ? v['queue'].map(pos).filter((x): x is Cell => x !== null) : [];
  return cellViz(grid, {
    tone: (x, y, z) => {
      const row = seen[y];
      if (Array.isArray(row) && row[z] === true) return 'done';
      return t !== null && typeof x === 'number' && x < t ? 'muted' : 'plain';
    },
    current: pos(v['cur']),
    waiting: queue,
  });
}

export const pathWithMaximumMinimumValue = problem<In, number>({
  id: 'path-with-maximum-minimum-value',
  title: 'Path With Maximum Minimum Value',
  source: restCredit(498, 'Path With Maximum Minimum Value', [
    page('TakeUForward practice page: "Path With Maximum Minimum Value"', 'https://takeuforward.org/practice/dsa/Path-with-maximum-minimum-value'),
    doocs(1102, 'Path With Maximum Minimum Value'),
    leetcode('path-with-maximum-minimum-value', 1102, 'Path With Maximum Minimum Value'),
  ]),
  family: 'graph',
  catalogueIds: ['t0498'],
  fields: [
    { name: 'grid', label: 'Grid', hint: `One row per line, whole numbers from 0 to ${S(HI)} separated by spaces. Up to ${S(MAX_R)} rows and ${S(MAX_C)} columns.`, multiline: true },
  ],
  limits: `1–${S(MAX_R)} rows, 1–${S(MAX_C)} columns, values 0 to 10^9. (The original allows 100 × 100; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const g = numGrid(raw['grid'], 'grid');
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const best = grid.map((row) => row.map(() => -1));
    const fixed = grid.map((row) => row.map(() => false));
    (best[0] as number[])[0] = grid[0]?.[0] ?? 0;
    for (;;) {
      let pr = -1;
      let pc = -1;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const b = best[y]?.[x] ?? -1;
          if (!(fixed[y]?.[x] ?? true) && b >= 0 && (pr < 0 || b > (best[pr]?.[pc] ?? -1))) {
            pr = y;
            pc = x;
          }
        }
      }
      const here = best[pr]?.[pc] ?? 0;
      if (pr === rows - 1 && pc === cols - 1) return here;
      (fixed[pr] as boolean[])[pc] = true;
      for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
        const y = pr + dy;
        const x = pc + dx;
        if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
        const width = Math.min(here, grid[y]?.[x] ?? 0);
        if (width > (best[y]?.[x] ?? -1)) (best[y] as number[])[x] = width;
      }
    }
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try each threshold from the top, with a search',
    idea: 'The answer can be no larger than the start or end cell, and it is always one of the grid\'s values. Try those values from largest to smallest: for threshold t, search from the start using only cells of value at least t. The first t that reaches the end is the answer.',
    watch: ['t', 'seen', 'queue', 'cur', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cap = Math.min(grid[0][0], grid[rows - 1][cols - 1]);
  const values = [...new Set(grid.flat())].filter((x) => x <= cap).sort((p, q) => q - p);
  let seen = [];
  let queue = [];
  let cur = [0, 0];
  let dr = 0;
  let dc = 0;
  let nr = 0;
  let nc = 0;
  let t = 0;
  for (t of values) {
    seen = grid.map((row) => row.map(() => false));
    seen[0][0] = true;
    queue = [[0, 0]];
    while (queue.length > 0) {
      cur = queue.shift();
      for ([dr, dc] of dirs) {
        nr = cur[0] + dr;
        nc = cur[1] + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen[nr][nc] && grid[nr][nc] >= t) {
          seen[nr][nc] = true;
          queue.push([nr, nc]);
        }
      }
    }
    if (seen[rows - 1][cols - 1]) {
      return t;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Neighbours outside the grid must be refused.', 'grid.length counts the row arrays.', 'Testing grid[nr] for undefined works but reads less clearly.', 'Any grid search that checks bounds.'),
      N(3, 'Reads the number of columns.', 'The side edges bound the search too.', 'Every row has the same width, so row 0 gives it.', 'Same choice as for the rows.', 'Any grid search that checks bounds.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'A path may step to any side neighbour, never diagonally.', 'Each pair is a row change and a column change.', 'The order only changes the search order, not the answer.', 'Four-way movement on any grid.'),
      N(5, 'Computes cap, the smaller of the start and end values.', 'Every path contains both cells, so its weakest cell is at most cap.', 'Math.min of the two corner values.', 'Trying every value without the cap gives the same answer with more searches.', 'Bounding an answer before searching for it.'),
      N(6, 'Lists the distinct values up to cap, largest first.', 'The answer is always some cell\'s value, so only these thresholds matter.', 'A Set removes repeats, filter keeps those within cap, sort orders them high to low.', 'Binary search over this list instead would try only about log(m·n) of them.', 'Turning "find the best value" into "try candidate values".'),
      N(7, 'Declares seen, the cells reached in the current search.', 'Each threshold gets its own search.', 'Replaced with a fresh grid for every threshold.', 'A Set of "r,c" keys works too; a grid is easy to draw.', 'The visited marks of a grid search.'),
      N(8, 'Declares queue, the cells found but not yet expanded.', 'Breadth-first search expands cells in the order found.', 'An array used first-in, first-out.', 'A stack would search depth-first with the same reach.', 'The frontier of a search.'),
      N(9, 'Declares cur, the cell being expanded.', 'Declared before the loops so the picture shows it.', 'Starts at the top-left cell.', 'A const inside the loop would hide it between passes.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares dr, the row change of the current move.', 'Added to cur\'s row to get a neighbour.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] works too.', 'Direction vectors on a grid.'),
      N(11, 'Declares dc, the column change of the current move.', 'Added to cur\'s column to get a neighbour.', 'Filled by the for…of over dirs.', 'Same reason as dr.', 'Direction vectors on a grid.'),
      N(12, 'Declares nr, the neighbour\'s row.', 'The neighbour is checked before it is entered.', 'Computed for each move.', 'Inlining cur[0] + dr everywhere would repeat it.', 'Computing a neighbour cell.'),
      N(13, 'Declares nc, the neighbour\'s column.', 'With nr it names the neighbour.', 'Computed for each move.', 'Same reason as nr.', 'Computing a neighbour cell.'),
      N(14, 'Declares t, the threshold being tried.', 'Only cells worth at least t may be stepped on.', 'Filled by the for…of over values.', 'A let in the loop header would hide it after the loop.', 'Keeping a loop variable visible for tracing.'),
      N(15, 'Tries each threshold, largest first.', 'The first one that works is the largest that works.', 'for…of over the sorted values.', 'Trying smallest first would need to go on to the last success.', 'Searching candidate answers in order.'),
      N(16, 'Clears the reached marks for this threshold.', 'A new threshold means a different set of usable cells.', 'map builds a fresh false grid.', 'Reusing marks from a higher threshold is safe but makes the steps harder to follow.', 'Restarting a search per candidate.'),
      N(17, 'Marks the start as reached.', 'Every path begins there, and it is at least t because t is at most cap.', 'Sets seen[0][0].', 'Testing the start against t is unnecessary thanks to the cap.', 'Seeding a search.'),
      N(18, 'Puts the start in the queue.', 'The search grows outward from it.', 'A queue holding one [row, col] pair.', 'Starting from the end gives the same verdict.', 'Seeding breadth-first search.'),
      N(19, 'Keeps searching while cells wait.', 'An empty queue means every usable cell joined to the start was reached.', 'Checks the queue length.', 'Stopping as soon as the end is reached would save steps.', 'The main loop of breadth-first search.'),
      N(20, 'Takes the oldest waiting cell.', 'Its neighbours are tried next.', 'shift removes the first entry.', 'pop would make the search depth-first.', 'Dequeuing in breadth-first order.'),
      N(21, 'Tries each of the four moves from cur.', 'A path may continue in any direction.', 'Destructures each pair into dr and dc.', 'An index loop over dirs does the same.', 'Expanding a cell in a grid search.'),
      N(22, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to cur[0], the current row.', 'Bounds are checked on the next line.', 'Computing a neighbour cell.'),
      N(23, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to cur[1], the current column.', 'Bounds are checked on the next line.', 'Computing a neighbour cell.'),
      N(24, 'Checks the neighbour: inside, not reached yet, and worth at least t.', 'Only such cells keep the path\'s weakest value at t or more.', 'Bounds first, so grid[nr][nc] is only read inside the grid.', 'Putting the value test first would read outside the grid.', 'Filtering neighbours in a constrained search.'),
      N(25, 'Marks the neighbour as reached.', 'It must not be queued twice.', 'Sets seen[nr][nc] to true.', 'Marking when dequeued can queue a cell several times.', 'Marking a node in breadth-first search.'),
      N(26, 'Queues the neighbour.', 'Its own neighbours are tried later.', 'push appends [nr, nc].', 'A recursive call would do the same depth-first.', 'Enqueuing in breadth-first search.'),
      N(30, 'Checks whether the end cell was reached at this threshold.', 'Then a path exists whose every cell is at least t.', 'Reads seen at the bottom-right corner.', 'Checking inside the search would stop it sooner.', 'Testing a candidate answer.'),
      N(31, 'Returns t, the largest threshold that still connects the corners.', 'Every larger threshold was tried first and failed.', 'Leaves at once; smaller thresholds are never tried.', 'Carrying on would only find smaller workable thresholds.', 'Taking the first success of a descending search.'),
    ],
    complexity: { time: 'O((m·n)²)', space: 'O(m·n)', reason: 'Up to m·n distinct thresholds may be tried, each with a search over up to m·n cells. The seen grid and the queue take m·n memory.' },
  },
  optimal: {
    name: 'Open cells from largest to smallest with union-find',
    idea: 'Switch cells on in decreasing order of value, joining each to its already-on neighbours with union-find. The moment the start and the end fall into one group, a path exists using only cells switched on so far, and the cell just switched on is the smallest of them: its value is the answer.',
    watch: ['parent', 'open', 'id', 'r', 'c', 'dr', 'dc', 'nr', 'nc', 'ra', 'rb'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const last = rows * cols - 1;
  const parent = Array.from({ length: rows * cols }, (_, k) => k);
  const order = parent.slice().sort((p, q) => grid[Math.floor(q / cols)][q % cols] - grid[Math.floor(p / cols)][p % cols]);
  const open = new Array(rows * cols).fill(false);
  let r = 0;
  let c = 0;
  let dr = 0;
  let dc = 0;
  let nr = 0;
  let nc = 0;
  let ra = 0;
  let rb = 0;
  let id = 0;
  for (id of order) {
    r = Math.floor(id / cols);
    c = id % cols;
    open[id] = true;
    for ([dr, dc] of dirs) {
      nr = r + dr;
      nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && open[nr * cols + nc]) {
        ra = id;
        while (parent[ra] !== ra) {
          parent[ra] = parent[parent[ra]];
          ra = parent[ra];
        }
        rb = nr * cols + nc;
        while (parent[rb] !== rb) {
          parent[rb] = parent[parent[rb]];
          rb = parent[rb];
        }
        parent[ra] = rb;
      }
    }
    ra = 0;
    while (parent[ra] !== ra) {
      ra = parent[ra];
    }
    rb = last;
    while (parent[rb] !== rb) {
      rb = parent[rb];
    }
    if (ra === rb) {
      return grid[r][c];
    }
  }
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Neighbours outside the grid must be refused.', 'grid.length counts the row arrays.', 'Testing grid[nr] for undefined works but reads less clearly.', 'Any grid walk that checks bounds.'),
      N(3, 'Reads the number of columns.', 'Cells are numbered row * cols + col, so the width is needed.', 'Every row has the same width, so row 0 gives it.', 'Same choice as for the rows.', 'Flattening a grid into numbered cells.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'A cell joins only its side neighbours.', 'Each pair is a row change and a column change.', 'The order does not change the answer.', 'Four-way movement on any grid.'),
      N(5, 'Computes last, the number of the bottom-right cell.', 'The answer is found when cell 0 and this cell share a group.', 'rows * cols - 1 in row-major numbering.', 'Comparing (row, col) pairs would need a 2-D parent table.', 'Flattening a grid into numbered cells.'),
      N(6, 'Makes every cell its own group: parent[k] = k.', 'Before any cell is on, nothing is joined.', 'Array.from with (_, k) => k fills 0, 1, 2, ….', 'A 2-D parent grid works but needs pairs for every link.', 'Setting up union-find.'),
      N(7, 'Orders the cell numbers by value, largest first.', 'Cells are switched on from the best down, so the first connecting cell is the weakest needed.', 'A copy of 0..last sorted by the grid value each number stands for.', 'A max-heap Dijkstra (widest path) is the other O(m·n log(m·n)) solution.', 'Kruskal-style processing in sorted order.'),
      N(8, 'Marks every cell as off.', 'A cell may only join neighbours that are already on.', 'An array of m·n false values.', 'Comparing values with the current one works but fails on ties.', 'Tracking which items have been added.'),
      N(9, 'Declares r, the row of the cell being switched on.', 'Declared before the loop so the picture shows it.', 'Computed from id.', 'A const in the loop would hide it between passes.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares c, the column of the cell being switched on.', 'With r it names the cell.', 'Computed from id.', 'Same reason as r.', 'Keeping a loop variable visible for tracing.'),
      N(11, 'Declares dr, the row change of the current move.', 'Added to r to reach a neighbour.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] works too.', 'Direction vectors on a grid.'),
      N(12, 'Declares dc, the column change of the current move.', 'Added to c to reach a neighbour.', 'Filled by the for…of over dirs.', 'Same reason as dr.', 'Direction vectors on a grid.'),
      N(13, 'Declares nr, the neighbour\'s row.', 'The neighbour is checked before joining.', 'Computed for each move.', 'Inlining r + dr everywhere would repeat it.', 'Computing a neighbour cell.'),
      N(14, 'Declares nc, the neighbour\'s column.', 'With nr it names the neighbour.', 'Computed for each move.', 'Same reason as nr.', 'Computing a neighbour cell.'),
      N(15, 'Declares ra, a root being looked up.', 'Two roots decide whether groups are joined.', 'Set before each climb.', 'A find function would hide the climb.', 'Keeping a loop variable visible for tracing.'),
      N(16, 'Declares rb, the other root.', 'Compared with or linked to ra.', 'Set before each climb.', 'Same reason as ra.', 'Keeping a loop variable visible for tracing.'),
      N(17, 'Declares id, the number of the cell being switched on.', 'Declared before the loop so the picture shows it.', 'Filled by the for…of over order.', 'A let in the loop header would hide it after the loop.', 'Keeping a loop variable visible for tracing.'),
      N(18, 'Switches cells on from the largest value down.', 'Each new cell is the weakest one switched on so far.', 'for…of over the sorted order.', 'Adding cells in grid order would lose that guarantee.', 'Kruskal-style processing in sorted order.'),
      N(19, 'Works out the cell\'s row.', 'Neighbours are found by row and column.', 'Whole-number division of id by cols.', 'Storing [row, col] pairs in order would avoid the arithmetic.', 'Unflattening a cell number.'),
      N(20, 'Works out the cell\'s column.', 'With r it locates the cell.', 'The remainder of id divided by cols.', 'Same as for the row.', 'Unflattening a cell number.'),
      N(21, 'Switches the cell on.', 'Later cells may now join it, and it may join earlier ones.', 'Sets open[id] to true.', 'Doing this after the joins changes nothing, since a cell is not its own neighbour.', 'Adding an item to the growing structure.'),
      N(22, 'Tries each of the four neighbours.', 'The new cell links to every neighbour already on.', 'Destructures each pair into dr and dc.', 'An index loop over dirs does the same.', 'Expanding a cell on a grid.'),
      N(23, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'r + dr; bounds are checked next.', 'Precomputing neighbour lists costs memory for no gain here.', 'Computing a neighbour cell.'),
      N(24, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'c + dc; bounds are checked next.', 'Same as for the row.', 'Computing a neighbour cell.'),
      N(25, 'Checks the neighbour is inside the grid and already on.', 'Only cells at least as large as this one may join the path.', 'Bounds first, then the open flag of its number.', 'Reading open before the bounds test could index outside the row.', 'Joining only to items already added.'),
      N(26, 'Starts a climb from the new cell.', 'Its root names its group.', 'Assigns id to ra.', 'A recursive find works but hides the steps.', 'The find step of union-find.'),
      N(27, 'Keeps climbing while ra is not a root.', 'A root is its own parent.', 'Compares parent[ra] with ra.', 'Union by size could replace the halving below.', 'The find loop of union-find.'),
      N(28, 'Points ra past its parent to its grandparent.', 'This path halving keeps later climbs short.', 'parent[ra] becomes parent[parent[ra]].', 'Full path compression needs a second pass.', 'Path halving in union-find.'),
      N(29, 'Moves ra up one step.', 'Each step gets closer to the root.', 'Assigns parent[ra] to ra.', 'Same climb as without halving, but shorter.', 'Walking up a parent-pointer tree.'),
      N(31, 'Starts a climb from the neighbour.', 'Its root names the other group.', 'The neighbour\'s number nr * cols + nc.', 'Same as for the new cell.', 'The find step of union-find.'),
      N(32, 'Keeps climbing while rb is not a root.', 'Stops at the neighbour\'s root.', 'Compares parent[rb] with rb.', 'Same loop as for ra.', 'The find loop of union-find.'),
      N(33, 'Points rb past its parent to its grandparent.', 'Path halving keeps later climbs short.', 'parent[rb] becomes parent[parent[rb]].', 'Same choice as for ra.', 'Path halving in union-find.'),
      N(34, 'Moves rb up one step.', 'Each step gets closer to the root.', 'Assigns parent[rb] to rb.', 'The same climb as for ra, on the other cell.', 'Walking up a parent-pointer tree.'),
      N(36, 'Hangs ra\'s group under rb.', 'The new cell and its neighbour are now in one group.', 'When ra equals rb this changes nothing, so no test is needed.', 'Union by size would choose which root goes under.', 'The union step of union-find.'),
      N(39, 'Starts a climb from the start cell, number 0.', 'The answer is ready once start and end share a root.', 'Assigns 0 to ra.', 'Checking only after unions that touched them is an optimisation.', 'The find step of union-find.'),
      N(40, 'Keeps climbing while ra is not a root.', 'Stops at the start\'s root.', 'Compares parent[ra] with ra.', 'Halving here too would also be fine.', 'The find loop of union-find.'),
      N(41, 'Moves ra up one step.', 'Each step gets closer to the start\'s root.', 'Assigns parent[ra] to ra.', 'A find helper would share this code.', 'Walking up a parent-pointer tree.'),
      N(43, 'Starts a climb from the end cell.', 'Its root is compared with the start\'s.', 'Assigns last to rb.', 'Same as for the start.', 'The find step of union-find.'),
      N(44, 'Keeps climbing while rb is not a root.', 'Stops at the end\'s root.', 'Compares parent[rb] with rb.', 'Same loop as for the start.', 'The find loop of union-find.'),
      N(45, 'Moves rb up one step.', 'Each step gets closer to the end\'s root.', 'Assigns parent[rb] to rb.', 'Same as for the start.', 'Walking up a parent-pointer tree.'),
      N(47, 'Checks whether start and end are now in one group.', 'Then a path exists over cells that are all switched on.', 'Compares the two roots.', 'Checking before switching on any cell is pointless; neither corner is on.', 'Connectivity test in union-find.'),
      N(48, 'Returns the value of the cell just switched on.', 'It is the smallest switched-on value, so the best path\'s weakest cell.', 'grid[r][c] of the current cell.', 'Returning the minimum of the path would need the path itself.', 'Reading the answer in Kruskal-style bottleneck problems.'),
    ],
    complexity: { time: 'O(m·n · log(m·n))', space: 'O(m·n)', reason: 'Sorting the m·n cells costs O(m·n · log(m·n)); each cell then makes up to four unions and two root checks, kept short by path halving. The parent, order and open arrays take m·n each.' },
  },
  teaching: {
    statement: 'You are given a grid of non-negative whole numbers. A path goes from the top-left cell to the bottom-right cell, moving up, down, left or right one cell at a time. A path\'s score is the smallest value on it, both ends included. Return the highest score any path can have.',
    inputFormat: 'grid: one row per line, whole numbers from 0 to 10^9 separated by spaces; every row the same width.',
    outputFormat: 'One whole number: the best possible smallest value along a path from the top-left to the bottom-right.',
    intuition: 'Ask the reverse question: if only cells worth at least t may be used, can you still get across? Lowering t only adds cells, so the answer is the largest t that connects the corners. Adding cells from the largest down and stopping when the corners join finds that t directly.',
    bruteForce: 'Try each grid value up to min(start, end) from largest to smallest; for each, search from the start over cells worth at least that value; return the first that reaches the end: O((m·n)²).',
    optimal: 'Sort cells by value, switch them on largest first, joining on-neighbours with union-find; when start and end share a group, the last value switched on is the answer: O(m·n · log(m·n)).',
    edgeCases: [
      'A single cell: the path is just that cell, so the answer is its value.',
      'The start or end cell is the smallest value in the grid: the answer is that value.',
      'Values up to 10^9: only comparisons are made, never sums, so nothing can overflow.',
      'Many equal values: ties change the order cells switch on, not the answer.',
    ],
    mistakes: [
      'Treating it as a shortest-path or largest-sum problem; only the weakest cell counts.',
      'Forgetting the start and end cells themselves are on every path.',
      'Using only right and down moves; the best path may need to go up or left.',
    ],
    hints: [
      'If you are only allowed cells worth at least t, can you check quickly whether a path exists?',
      'As t gets smaller, can a path ever disappear?',
      'What if you added cells one by one, best first, and watched for the corners to connect?',
    ],
    interview: 'Name it a bottleneck (maximin) path. Three good answers: binary search on t with BFS, a max-heap Dijkstra that keeps the best minimum so far, or sorted cells with union-find. Give O(m·n log(m·n)) for the last two and mention that no sums are formed, so large values are safe.',
  },
  examples: [
    { name: 'A detour beats the direct route', raw: { grid: '8 2 9 7\n6 1 8 3\n7 9 6 5\n3 4 8 9' }, why: 'Going straight along the top meets 2. Going down the left, across the middle and down the right keeps every cell at 6 or more, so the answer is 6.' },
    { name: 'Corner limits the answer', raw: { grid: '3 50 40\n60 70 20\n80 90 30' }, why: 'Every path contains the start value 3, and a path of large values exists, so the answer is exactly the cap 3.' },
    { name: 'A single cell', raw: { grid: '12' }, why: 'The smallest grid: the path is one cell, so the answer is its value.' },
    { name: 'Huge values', raw: { grid: '1000000000 999999999\n5 1000000000' }, why: 'The route through 999999999 is best; values near the 32-bit limit cause no trouble because nothing is added.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, 1, MAX_C);
    const hi = rand() < 0.15 ? HI : rand() < 0.5 ? 9 : 99;
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => randInt(rand, 0, hi)));
    return { grid: grid.map((row) => row.map((x) => S(x)).join(' ')).join('\n') };
  },
});
