import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly grid: string[];
  readonly r1: number;
  readonly c1: number;
  readonly r2: number;
  readonly c2: number;
}

const header = solveNote(
  'returns the cheapest single tunnel (squared straight-line length) that lets a walker on land get from the start cell to the target cell, or 0 if they are already joined',
  'grid (rows of 0 = land, 1 = water) and the 1-based cells (r1, c1) and (r2, c2)',
  'A plain function with a flood-fill helper keeps both steps visible: find the two land areas, then price the tunnel.',
  'Joining two separate road or cable networks with one link, where the link\'s cost grows with distance.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const cellList = (x: unknown): Array<[number, number]> =>
  Array.isArray(x) ? x.filter((p): p is [number, number] => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') : [];

/** The map: S and T mark the ends, start's area is done, target's area is hot; with `near` it shows row distances instead. */
function picture(v: Vars, input: In, showNear: boolean): Viz {
  const g = input.grid;
  const n = g.length;
  const mark: number[] = new Array<number>(n * n).fill(0);
  for (const [r, c] of cellList(v['cells'])) mark[r * n + c] = 1;
  for (const [r, c] of cellList(v['from'])) mark[r * n + c] = 1;
  for (const [r, c] of cellList(v['to'])) mark[r * n + c] = 2;
  const near = showNear && Array.isArray(v['near']) ? (v['near'] as number[][]) : null;
  const cells = g.map((row, r) =>
    [...row].map((ch, c): string => {
      if (near !== null) return ch === '1' ? '~' : (near[r]?.[c] ?? n) >= n ? '-' : S(near[r]?.[c] ?? 0);
      if (r === input.r1 - 1 && c === input.c1 - 1) return 'S';
      if (r === input.r2 - 1 && c === input.c2 - 1) return 'T';
      return ch === '1' ? '~' : '.';
    }),
  );
  const tones = g.map((row, r) =>
    [...row].map((ch, c) => (ch === '1' ? ('off' as const) : mark[r * n + c] === 2 ? ('on' as const) : mark[r * n + c] === 1 ? ('done' as const) : ('plain' as const))),
  );
  const pick = (a: unknown, b: unknown): [number, number] | null => {
    const x = num(a);
    const y = num(b);
    return x !== null && y !== null && x >= 0 && y >= 0 && x < n && y < n ? [x, y] : null;
  };
  const current = pick(v['r'], v['c']);
  const other = pick(v['nr'], v['nc']);
  return gridViz(cells, {
    tones,
    current,
    deps: other === null ? [] : [other],
    depsLabel: near !== null ? 'distance along each row to the nearest cell of the target\'s area (- none, ~ water)' : 'other end of the tunnel being priced, or the neighbour being tried (~ water)',
  });
}

export const connect = problem<In, number>({
  id: 'connect',
  title: 'Connect',
  source: restCredit(1202, 'Connect', [
    tufPage('connect', 'Connect'),
    page('Codeforces 1130C "Connect" (a similar task)', 'https://codeforces.com/problemset/problem/1130/C', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1202'],
  fields: [
    { name: 'grid', label: 'Map', hint: 'A square of 1 to 4 rows, one row per line: 0 is land, 1 is water.', multiline: true },
    { name: 'r1', label: 'Start row r1', hint: 'Row of the start cell, counted from 1.' },
    { name: 'c1', label: 'Start column c1', hint: 'Column of the start cell, counted from 1.' },
    { name: 'r2', label: 'Target row r2', hint: 'Row of the target cell, counted from 1.' },
    { name: 'c2', label: 'Target column c2', hint: 'Column of the target cell, counted from 1.' },
  ],
  limits: 'A square map of 1–4 rows; start and target are land cells inside it. (The original allows 50 × 50; four keeps every cell and every priced pair visible.)',
  parse(raw): Parsed<In> {
    const grid = (raw['grid'] ?? '').split('\n').map((l) => l.replace(/[\s,]/g, '')).filter((l) => l.length > 0);
    if (grid.length === 0) return err('grid', 'Enter the map: rows of 0 (land) and 1 (water), one row per line.');
    if (grid.length > 4) return err('grid', `${S(grid.length)} rows is over the limit of 4.`);
    for (const [i, row] of grid.entries()) {
      if (!/^[01]+$/.test(row)) return err('grid', `Row ${S(i + 1)} may only contain 0 and 1.`);
      if (row.length !== grid.length) return err('grid', `Row ${S(i + 1)} has ${S(row.length)} cells; the map must be square (${S(grid.length)} by ${S(grid.length)}).`);
    }
    const n = grid.length;
    const r1 = intValue(raw['r1'], 'r1', 1, n);
    if (!r1.ok) return r1;
    const c1 = intValue(raw['c1'], 'c1', 1, n);
    if (!c1.ok) return c1;
    const r2 = intValue(raw['r2'], 'r2', 1, n);
    if (!r2.ok) return r2;
    const c2 = intValue(raw['c2'], 'c2', 1, n);
    if (!c2.ok) return c2;
    if (grid[r1.input - 1]?.[c1.input - 1] !== '0') return err('r1', `The start cell (${S(r1.input)}, ${S(c1.input)}) is water; it must be land (0).`);
    if (grid[r2.input - 1]?.[c2.input - 1] !== '0') return err('r2', `The target cell (${S(r2.input)}, ${S(c2.input)}) is water; it must be land (0).`);
    return { ok: true, input: { grid, r1: r1.input, c1: c1.input, r2: r2.input, c2: c2.input } };
  },
  oracle({ grid, r1, c1, r2, c2 }) {
    const n = grid.length;
    const parent = Array.from({ length: n * n }, (_, i): number => i);
    const root = (x: number): number => {
      let y = x;
      while ((parent[y] ?? y) !== y) y = parent[y] ?? y;
      return y;
    };
    const land = (r: number, c: number): boolean => grid[r]?.[c] === '0';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!land(r, c)) continue;
        if (land(r + 1, c)) parent[root(r * n + c)] = root((r + 1) * n + c);
        if (c + 1 < n && land(r, c + 1)) parent[root(r * n + c)] = root(r * n + c + 1);
      }
    }
    const a = root((r1 - 1) * n + (c1 - 1));
    const b = root((r2 - 1) * n + (c2 - 1));
    let best = Number.POSITIVE_INFINITY;
    for (let p = 0; p < n * n; p++) {
      for (let q = 0; q < n * n; q++) {
        const pr = Math.floor(p / n);
        const qr = Math.floor(q / n);
        if (land(pr, p % n) && land(qr, q % n) && root(p) === a && root(q) === b) best = Math.min(best, (pr - qr) ** 2 + ((p % n) - (q % n)) ** 2);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input, false),
  brute: {
    name: 'Flood both areas, price every pair',
    idea: 'Flood-fill the land reachable from the start and the land reachable from the target. The tunnel must leave the first area and enter the second, so try every pair of one cell from each and keep the cheapest squared distance. If the areas are the same, the target pairs with itself at cost 0.',
    watch: ['best', 'from', 'to', 'cells', 'q', 'r', 'c', 'nr', 'nc'],
    listing: `function solve({ grid, r1, c1, r2, c2 }) {
  const n = grid.length;
  let best = 2 * n * n;
  let from = [];
  let to = [];
  function flood(sr, sc) {
    const cells = [[sr, sc]];
    const seen = grid.map((row) => row.split('').map(() => false));
    seen[sr][sc] = true;
    for (let q = 0; q < cells.length; q++) {
      const [r, c] = cells[q];
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === '0' && !seen[nr][nc]) {
          seen[nr][nc] = true;
          cells.push([nr, nc]);
        }
      }
    }
    return cells;
  }
  from = flood(r1 - 1, c1 - 1);
  to = flood(r2 - 1, c2 - 1);
  for (const [r, c] of from) {
    for (const [nr, nc] of to) {
      best = Math.min(best, (r - nr) ** 2 + (c - nc) ** 2);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the side length of the square map, n.', 'Every bounds check and the starting best need it.', 'grid has one string per row, so its length is the number of rows.', 'Passing n separately would risk disagreeing with the map.', 'Grid problems, before any search.'),
      N(3, 'Starts best above any possible tunnel cost.', 'Two cells of an n by n map are at most 2(n - 1)² apart, squared.', '2 · n · n is a safe ceiling that every real pair beats.', 'Infinity also works but prints poorly in the variables panel.', 'A running minimum with a known ceiling.'),
      N(4, 'Prepares from, the start\'s area, as an empty list for now.', 'It is filled by the first flood; declaring it here keeps it visible during both floods.', 'let, because it is assigned once the flood returns.', 'A const declared after the floods holds the same list.', 'Declaring results before the work that fills them.'),
      N(5, 'Prepares to, the target\'s area, as an empty list for now.', 'It is filled by the second flood.', 'let, because it is assigned later.', 'A const declared after the floods holds the same list.', 'Declaring results before the work that fills them.'),
      N(6, 'Defines flood, which lists every land cell reachable on foot from (sr, sc).', 'The same search is needed twice, once from each end.', 'A breadth-first search over land cells, moving up, down, left and right.', 'A recursive depth-first search would find the same cells.', 'Finding a connected area in a grid.'),
      N(7, 'Starts the list of reached cells with the starting cell.', 'The list doubles as the search queue: cells are read in the order they were found.', 'cells holds [row, column] pairs.', 'A separate queue and result list would hold the same cells twice.', 'Seeding a breadth-first search.'),
      N(8, 'Makes a grid of "already reached" marks, seen, all false.', 'Without marks the search would walk in circles.', 'One boolean per cell, built row by row.', 'A Set of "r,c" strings would also work.', 'Visited marks for a grid search.'),
      N(9, 'Marks the starting cell as reached.', 'It must not be added again by a neighbour.', 'Set before the loop starts.', 'Marking on removal could add a cell twice.', 'Marking a cell as it enters the queue.'),
      N(10, 'Takes the cells in the order they were found, q.', 'Each reached cell must offer its neighbours.', 'q walks along cells while the list keeps growing.', 'shift() on an array is slower and loses the result list.', 'The main loop of a breadth-first search.'),
      N(11, 'Reads the row and column of the cell being expanded, r and c.', 'Its four neighbours are computed from them.', 'Destructures the [row, column] pair.', 'Storing cells as r * n + c would need a division to decode.', 'Visiting a node in a grid search.'),
      N(12, 'Tries each side neighbour of the cell, (nr, nc).', 'The walker can only step up, down, left or right.', 'The four neighbours are listed directly as [row, column] pairs built from r and c.', 'Looping over direction offsets and adding them takes two extra lines.', 'Neighbour enumeration in a grid.'),
      N(13, 'Checks the neighbour is inside the map, is land and is not yet reached.', 'Water cannot be walked on, and reached cells are already listed.', 'Bounds first, so grid[nr][nc] is never read outside the map.', 'Padding the map with water would remove the bounds tests.', 'Filtering moves in a grid search.'),
      N(14, 'Marks the neighbour as reached.', 'Another cell must not add it a second time.', 'Set as it is added, not when it is expanded.', 'Marking later could put it in the list twice.', 'Marking a cell as it enters the queue.'),
      N(15, 'Adds the neighbour to the list of reached cells.', 'It belongs to this area and will offer its own neighbours.', 'push adds it at the end, behind cells found earlier.', 'Adding to the front would make the search depth-first.', 'Growing the frontier.'),
      N(19, 'Returns every land cell reachable from the starting cell.', 'These are the cells a tunnel may start or end at on this side.', 'The list holds each reached cell once.', 'Returning the seen grid instead would need a scan to list the cells.', 'Ending a flood fill.'),
      N(21, 'Floods from the start cell and keeps its area in from.', 'A tunnel has to begin somewhere the walker can already reach.', 'The input is 1-based, so 1 is taken off each coordinate.', 'Flooding only once and checking membership would miss the target\'s area.', 'Finding the first end\'s component.'),
      N(22, 'Floods from the target cell and keeps its area in to.', 'The tunnel has to come out somewhere that walks on to the target.', 'Same search, from (r2, c2) shifted to 0-based.', 'If both cells are in one area the two lists hold the same cells.', 'Finding the second end\'s component.'),
      N(23, 'Picks a tunnel entrance (r, c) in the start\'s area.', 'Every reachable cell is a possible entrance.', 'Iterates the from list; r and c are reused here as the entrance\'s row and column.', 'Only border cells of the area can be best, but checking that costs more code.', 'The outer loop of an all-pairs search.'),
      N(24, 'Picks a tunnel exit (nr, nc) in the target\'s area.', 'Every cell the target can be walked to from is a possible exit.', 'Iterates the to list; nr and nc are the exit\'s row and column.', 'The optimal version replaces this loop with a per-row lookup.', 'The inner loop of an all-pairs search.'),
      N(25, 'Prices this tunnel and keeps the cheaper.', 'The cost is the squared straight-line distance between the ends.', '(row difference)² + (column difference)²; a cell paired with itself costs 0.', 'Taking a square root is not needed: the cost is defined squared.', 'Updating a running minimum.'),
      N(28, 'Returns the cheapest tunnel, which is 0 when no tunnel is needed.', 'Every entrance and exit pair has been priced.', 'If the areas are joined, the target appears in both lists and pairs with itself.', 'A separate "already connected" test would return 0 earlier.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n²)', reason: 'Each area can hold up to n² cells, so pricing every pair is up to n⁴ work; the floods and lists take O(n²).' },
  },
  optimal: {
    name: 'Flood both areas, then look up the nearest exit per row',
    idea: 'After the two floods, record for every cell how far along its row the nearest cell of the target\'s area is (two sweeps per row). For an entrance (r, c), the best exit in row nr is that horizontal distance away, so each entrance needs only n lookups instead of a scan of the whole area.',
    watch: ['best', 'from', 'to', 'near', 'cells', 'q', 'r', 'c', 'nr', 'nc'],
    pic: (v, input, line) => picture(v, input, line >= 24),
    listing: `function solve({ grid, r1, c1, r2, c2 }) {
  const n = grid.length;
  let best = 2 * n * n;
  let from = [];
  let to = [];
  const near = grid.map(() => new Array(n).fill(n));
  function flood(sr, sc) {
    const cells = [[sr, sc]];
    const seen = grid.map((row) => row.split('').map(() => false));
    seen[sr][sc] = true;
    for (let q = 0; q < cells.length; q++) {
      const [r, c] = cells[q];
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === '0' && !seen[nr][nc]) {
          seen[nr][nc] = true;
          cells.push([nr, nc]);
        }
      }
    }
    return cells;
  }
  from = flood(r1 - 1, c1 - 1);
  to = flood(r2 - 1, c2 - 1);
  for (const [nr, nc] of to) {
    near[nr][nc] = 0;
  }
  for (let r = 0; r < n; r++) {
    for (let c = 1; c < n; c++) {
      near[r][c] = Math.min(near[r][c], near[r][c - 1] + 1);
    }
    for (let c = n - 2; c >= 0; c--) {
      near[r][c] = Math.min(near[r][c], near[r][c + 1] + 1);
    }
  }
  for (const [r, c] of from) {
    for (let nr = 0; nr < n; nr++) {
      if (near[nr][c] < n) {
        best = Math.min(best, (r - nr) ** 2 + near[nr][c] ** 2);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the side length of the square map, n.', 'Bounds checks, the "none" marker and the starting best all use it.', 'grid has one string per row.', 'Passing n separately would risk disagreeing with the map.', 'Grid problems, before any search.'),
      N(3, 'Starts best above any possible tunnel cost.', 'No tunnel in an n by n map costs as much as 2 · n · n.', 'Any real pair beats it.', 'Infinity also works but prints poorly in the variables panel.', 'A running minimum with a known ceiling.'),
      N(4, 'Prepares from, the start\'s area, as an empty list for now.', 'The first flood fills it; declaring it early keeps it visible throughout.', 'let, because it is assigned once the flood returns.', 'A const declared after the floods holds the same list.', 'Declaring results before the work that fills them.'),
      N(5, 'Prepares to, the target\'s area, as an empty list for now.', 'The second flood fills it.', 'let, because it is assigned later.', 'A const declared after the floods holds the same list.', 'Declaring results before the work that fills them.'),
      N(6, 'Makes the row-distance table, near, every entry n (meaning "none").', 'near[r][c] will be the distance along row r from column c to the nearest exit cell.', 'No row distance can reach n, so n safely means "no exit in this row".', 'Infinity would also work but does not print in JSON.', 'Preparing a nearest-target table.'),
      N(7, 'Defines flood, which lists every land cell reachable on foot from (sr, sc).', 'Both ends need their own area.', 'A breadth-first search over land cells in four directions.', 'A recursive depth-first search would find the same cells.', 'Finding a connected area in a grid.'),
      N(8, 'Starts the list of reached cells with the starting cell.', 'The list is also the queue of cells to expand.', 'cells holds [row, column] pairs.', 'A separate queue would duplicate the list.', 'Seeding a breadth-first search.'),
      N(9, 'Makes a grid of "already reached" marks, seen, all false.', 'Without marks the search would revisit cells forever.', 'One boolean per cell.', 'A Set of "r,c" strings would also work.', 'Visited marks for a grid search.'),
      N(10, 'Marks the starting cell as reached.', 'It must not be added again by a neighbour.', 'Set before the loop starts.', 'Marking on removal could add a cell twice.', 'Marking a cell as it enters the queue.'),
      N(11, 'Takes the cells in the order they were found, q.', 'Each reached cell must offer its neighbours.', 'q walks along cells while it grows.', 'shift() would lose the result list.', 'The main loop of a breadth-first search.'),
      N(12, 'Reads the row and column of the cell being expanded.', 'Its neighbours are computed from them.', 'Destructures the [row, column] pair.', 'Encoding cells as single numbers would need decoding here.', 'Visiting a node in a grid search.'),
      N(13, 'Tries each side neighbour of the cell, (nr, nc).', 'Walking is only to side neighbours, never diagonally.', 'The four neighbours are written out as [row, column] pairs from r and c.', 'Direction offsets plus additions would cost two more lines.', 'Neighbour enumeration in a grid.'),
      N(14, 'Checks the neighbour is on the map, is land and is new.', 'Only unreached land can join the area.', 'Bounds come first so grid[nr][nc] stays inside the map.', 'A water border around the map would remove the bounds tests.', 'Filtering moves in a grid search.'),
      N(15, 'Marks the neighbour as reached.', 'No other cell may add it again.', 'Set as it is added to the list.', 'Marking later could add it twice.', 'Marking a cell as it enters the queue.'),
      N(16, 'Adds the neighbour to the reached list.', 'It will offer its own neighbours in turn.', 'push appends it behind earlier cells.', 'Adding to the front would make the search depth-first.', 'Growing the frontier.'),
      N(20, 'Returns every land cell reachable from the starting cell.', 'These are the possible tunnel ends on this side.', 'Each cell appears once in the list.', 'Returning seen would need a scan to list cells.', 'Ending a flood fill.'),
      N(22, 'Floods from the start cell and keeps its area in from.', 'Tunnel entrances must be reachable from the start.', 'The 1-based input is shifted to 0-based.', 'One flood plus a membership test would not give the target\'s area.', 'Finding the first end\'s component.'),
      N(23, 'Floods from the target cell and keeps its area in to.', 'Tunnel exits must lead on foot to the target.', 'Same search from (r2, c2) shifted to 0-based.', 'When the areas are joined both lists hold the same cells.', 'Finding the second end\'s component.'),
      N(24, 'Walks over every cell (nr, nc) of the target\'s area.', 'Those cells are exits, at distance 0 from themselves.', 'Iterates the to list.', 'Scanning the whole map and testing membership would cost more.', 'Seeding a distance table with its sources.'),
      N(25, 'Sets the exit cell\'s own row distance to 0.', 'An exit is zero columns from the nearest exit.', 'A plain assignment into the table.', 'A boolean exit map plus a later scan would split this into two steps.', 'Marking sources in a distance transform.'),
      N(27, 'Takes each row of the table in turn, r.', 'Distances along a row only depend on that row\'s exits.', 'r runs over all n rows.', 'Doing columns as well would measure a different distance.', 'Processing a grid row by row.'),
      N(28, 'Sweeps the row from left to right, c.', 'Brings the nearest exit on the left into each cell\'s distance.', 'c starts at 1 because it reads the cell before it.', 'A scan of the whole row for each cell would cost O(n) per cell.', 'The forward pass of a 1-D distance transform.'),
      N(29, 'Keeps the smaller of the current distance and the left neighbour\'s plus one.', 'An exit k columns to the left is k + 1 columns from the next cell.', 'Math.min of the two values.', 'Tracking the last exit column seen gives the same distances.', 'One step of a dynamic-programming sweep.'),
      N(31, 'Sweeps the row back from right to left, c.', 'Brings the nearest exit on the right in as well.', 'c starts at n - 2 because it reads the cell after it.', 'Without this pass only exits to the left would count.', 'The backward pass of a 1-D distance transform.'),
      N(32, 'Keeps the smaller of the current distance and the right neighbour\'s plus one.', 'After both passes each cell holds its nearest exit in either direction.', 'Math.min of the two values.', 'Two passes are needed; one direction alone is wrong.', 'One step of a dynamic-programming sweep.'),
      N(35, 'Picks a tunnel entrance (r, c) in the start\'s area.', 'Every reachable cell is a possible entrance.', 'Iterates the from list; r and c are reused as the entrance\'s row and column.', 'Only border cells can win, but finding them costs extra code.', 'The outer loop of the pricing step.'),
      N(36, 'Tries each row nr as the row of the exit.', 'For a fixed exit row, the cost only depends on how far the exit\'s column is from c.', 'nr runs over all n rows.', 'The brute force tries every exit cell instead of every row.', 'Splitting a 2-D search into rows.'),
      N(37, 'Checks that row nr has some exit at all.', 'A row with no cell of the target\'s area offers no tunnel.', 'near[nr][c] stays n only when the row has no exit.', 'Skipping the test would price an impossible tunnel.', 'Skipping empty candidates.'),
      N(38, 'Prices the best tunnel into row nr and keeps the cheaper.', 'The nearest exit in that row minimises the column part of the cost.', '(r - nr)² + near[nr][c]², the squared distance to that exit.', 'Taking a square root is not needed: the cost is defined squared.', 'Updating a running minimum.'),
      N(42, 'Returns the cheapest tunnel, 0 when the areas already touch.', 'Every entrance has been paired with the best exit in every row.', 'If the target is in from, its row distance at its own column is 0.', 'Returning early when to includes the start would skip the sweeps.', 'The end of the pricing step.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'The floods and sweeps are O(n²); each of up to n² entrances then does n row lookups. The table and lists take O(n²).' },
  },
  teaching: {
    statement: 'A square map has land (0) and water (1). Someone at the start cell wants to reach the target cell, walking up, down, left or right on land only. If that is impossible, you may dig one tunnel between any two land cells; its cost is the squared straight-line distance between them, (row difference)² + (column difference)². Return the least cost needed, or 0 if no tunnel is needed. Cells are given counted from 1.',
    inputFormat: 'grid: n rows of n characters, 0 for land and 1 for water. r1, c1: the start cell. r2, c2: the target cell. Both are land.',
    outputFormat: 'One whole number: the cheapest tunnel cost, or 0.',
    intuition: 'A useful tunnel must start in the land you can already reach from the start and end in the land from which you can walk to the target. So find both areas with a flood fill and pick the closest pair of cells, one from each. If the areas are the same, nothing needs digging.',
    bruteForce: 'Two flood fills, then every pair (one cell from each area): O(n⁴) in the worst case, which is still fast enough at n = 50.',
    optimal: 'Two flood fills, two sweeps per row that store the distance to the nearest exit in that row, then for each entrance try every row: O(n³).',
    edgeCases: ['A 1 by 1 map: start and target are the same cell, so the answer is 0.', 'Start and target already joined by land: the answer is 0.', 'Start and target each enclosed by water: the only tunnel joins them directly.', 'Start and target in the same cell.'],
    mistakes: ['Forgetting the coordinates are 1-based and flooding from the wrong cell.', 'Using diagonal moves, or letting the walk cross water.', 'Taking a square root: the cost is the squared distance.', 'Returning the distance between start and target directly, ignoring the land around them.'],
    hints: ['Where can a useful tunnel start, and where can it end?', 'Once the two areas are known, does anything else about the map matter?'],
    interview: 'Explain the two flood fills first, then the closest-pair step. Say that at n = 50 the plain all-pairs check (about 6 million pairs) is fine, and mention the per-row nearest-cell table as the O(n³) refinement.',
  },
  examples: [
    { name: 'Two islands', raw: { grid: '0011\n0111\n1100\n1000', r1: '1', c1: '1', r2: '4', c2: '4' }, why: 'The start\'s area is the top-left corner and the target\'s the bottom-right; the closest pair of cells, one from each, is 5 apart (squared).' },
    { name: 'Already joined', raw: { grid: '000\n010\n000', r1: '1', c1: '1', r2: '3', c2: '3' }, why: 'Land goes round the water cell, so no tunnel is needed: 0.' },
    { name: 'One cell', raw: { grid: '0', r1: '1', c1: '1', r2: '1', c2: '1' }, why: 'The smallest map: start and target are the same cell.' },
    { name: 'Both ends walled in', raw: { grid: '0110\n1111\n1111\n0110', r1: '1', c1: '1', r2: '4', c2: '4' }, why: 'Neither cell can move, so the tunnel joins them directly: 3² + 3² = 18.' },
  ],
  generate(rand) {
    const pickN = rand();
    const n = pickN < 0.2 ? randInt(rand, 1, 2) : pickN < 0.7 ? 3 : 4;
    const water = rand() < 0.5 ? 0.3 : 0.5;
    const cells = Array.from({ length: n }, (): string[] => Array.from({ length: n }, (): string => (rand() < water ? '1' : '0')));
    const r1 = randInt(rand, 0, n - 1);
    const c1 = randInt(rand, 0, n - 1);
    const r2 = randInt(rand, 0, n - 1);
    const c2 = randInt(rand, 0, n - 1);
    const row1 = cells[r1];
    if (row1 !== undefined) row1[c1] = '0';
    const row2 = cells[r2];
    if (row2 !== undefined) row2[c2] = '0';
    return { grid: cells.map((r) => r.join('')).join('\n'), r1: S(r1 + 1), c1: S(c1 + 1), r2: S(r2 + 1), c2: S(c2 + 1) };
  },
});
