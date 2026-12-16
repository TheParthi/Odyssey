import { bitGrid, err } from '../../inputs.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { ADJ_LINES, DIRS8, adjNotes, cellViz, charGridOf, credit, edgeText, gridOf, graphInput, graphViz, N, randInt, randomGraph, randomGrid, traceAdj, trueAt, type Edge, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's second group of graph problems (positions 382 and 385–390): islands with
 * diagonals, the multi-source grid searches, distinct island shapes, and the first cycle and
 * two-colouring checks on graphs.
 */

const S = String;
type P = [number, number];
const at = (r: number, c: number) => `(${S(r)}, ${S(c)})`;
const inside = (y: number, x: number, rows: number, cols: number) => y >= 0 && y < rows && x >= 0 && x < cols;

// ───────────────────────────── 382 Number of islands (8 directions) ─────────────────────────────

interface Land {
  readonly grid: number[][];
}

const isl8Fn = N(1, 'Declares solve, which returns how many islands the map has when diagonal touches count.', 'The playground and the tests call solve with the map of land and water.', 'grid is an array of rows of 1 (land) and 0 (water); it is only read, never changed.', 'Keeping marks in a separate table leaves the map exactly as it was typed.', 'Counting connected regions in maps, images and game boards.');
const isl8Size = N(2, 'Reads the number of rows and columns of the map.', 'Every neighbour has to be checked against the edges of the map.', 'All rows have the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');
const isl8Dirs = N(3, 'Lists the eight moves: down, up, right, left, then the four diagonals.', 'In this version land touching only at a corner still belongs to the same island.', 'Each pair is a row change and a column change added to the current cell.', 'The 4-direction version (Odyssey problem "islands") keeps only the first four pairs.', 'King-move neighbourhoods: images, minesweeper, game boards.');

const isl8Brute: Approach<Land, number> = {
  key: 'brute',
  name: 'Spread the smallest label in all eight directions until nothing changes',
  idea: 'Give every land cell its own label (its cell number). Sweep the map again and again; each land cell takes the smallest label among its land neighbours in all eight directions. When a full sweep changes nothing, each island carries the number of its first cell, so the islands are the cells that kept their own number. A winding island needs many sweeps: O((R × C)²) in the worst case.',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const label = grid.map((row, r) => row.map((v, c) => (v === 1 ? r * cols + c : -1)));
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (label[r][c] === -1) continue;
        for (const [dy, dx] of dirs) {
          const y = r + dy, x = c + dx;
          if (y >= 0 && y < rows && x >= 0 && x < cols && label[y][x] !== -1 && label[y][x] < label[r][c]) {
            label[r][c] = label[y][x];
            changed = true;
          }
        }
      }
    }
  }
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (label[r][c] === r * cols + c) islands++;
    }
  }
  return islands;
}`,
  syntaxLines: [16, 17, 18, 19, 20, 25, 26, 28],
  notes: [
    isl8Fn,
    isl8Size,
    isl8Dirs,
    N(4, 'Gives every land cell its own label, its cell number r × cols + c; water gets -1.', 'At the start every land cell is treated as an island of its own.', 'Two nested map calls build a label table the same shape as the map.', 'Cell numbers are unique and ordered, so "the smallest label" always means one cell.', 'The first step of connected-component labelling in images.'),
    N(5, 'Sets changed to true so that the first sweep runs.', 'The loop below repeats until one full sweep changes nothing.', 'A boolean flag that the while loop tests before each sweep.', 'A do...while loop would avoid starting the flag at true.', 'Repeat-until-stable loops of every kind.'),
    N(6, 'Sweeps again while the previous sweep lowered some label.', 'A sweep that changes nothing means every label has settled.', 'The flag is cleared at the start of each sweep and set by any change.', 'This repetition is the whole cost: a winding island needs about one sweep per bend.', 'Fixed-point iteration, relaxation passes, Bellman–Ford.'),
    N(7, 'Assumes this sweep will change nothing at all.', 'Any label that drops below sets the flag back to true.', 'Clears the flag before the sweep starts.', 'Counting the drops would give the same signal with more bookkeeping.', 'Detecting that an iterative process has converged.'),
    N(8, 'Walks the rows from top to bottom.', 'Every land cell gets a chance to lower its label in each sweep.', 'Together with the next line this is a row-major sweep of the map.', 'The sweep order changes how many sweeps are needed, never the final count.', 'Sweeping every cell of a grid.'),
    N(9, 'Walks the columns of the row from left to right.', 'Together with the row loop this reaches every cell once per sweep.', 'rows × cols cells are visited in each sweep.', 'A single loop over r * cols + c would work but reads less clearly.', 'The inner loop of a grid sweep.'),
    N(10, 'Skips water cells.', 'Water belongs to no island and has no label to lower.', 'continue moves on when the label is -1.', 'Testing grid[r][c] === 0 is the same check on the original map.', 'Filtering cells inside a sweep.'),
    N(11, 'Tries all eight moves from this cell.', 'A smaller label may sit in any of the eight touching cells, diagonals included.', 'Destructuring names each move\'s row change dy and column change dx.', 'Listing the eight moves once keeps the loop short; writing eight if statements would repeat code.', 'Neighbour enumeration on grids.'),
    N(12, 'Works out the neighbour cell for this move.', 'The move is added to the current position to find the touching cell.', 'y = r + dy and x = c + dx.', 'Computing it inline inside the test would make the long condition even longer.', 'Moving by an offset on a grid.'),
    N(13, 'Checks for a land neighbour inside the map whose label is smaller.', 'A smaller label belongs to the same island and must win.', 'Bounds first, then water, then the comparison, so nothing is read out of range.', 'Taking the minimum of all eight first and writing once gives the same result.', 'Label propagation, min-label spreading.'),
    N(14, 'Copies the smaller label onto this cell.', 'Labels only ever go down, towards the smallest cell number of the island.', 'An assignment into the label table.', 'Writing into a second table would need a full extra copy each sweep.', 'Relaxation steps in iterative algorithms.'),
    N(15, 'Records that this sweep changed something.', 'The new label may spread further, so another sweep is needed.', 'Sets the flag to true.', 'A counter of changes would work as well as a boolean.', 'Convergence flags.'),
    N(21, 'Starts the island count at zero.', 'The labels are settled; now the islands can be counted.', 'A plain counter, raised once per island.', 'Collecting the distinct labels in a Set would give the same number.', 'Counting groups after labelling.'),
    N(22, 'Walks the rows again for the count.', 'Every cell must be checked once.', 'The same row-major order as the sweeps.', 'Any order works for counting.', 'Sweeping every cell of a grid.'),
    N(23, 'Walks the columns of that row.', 'Together with the row loop this reaches every cell.', 'rows × cols checks in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid sweep.'),
    N(24, 'Counts the cells that still carry their own cell number.', 'Only the first cell of each island keeps its own label; every other cell took a smaller one.', 'Compares the label with r × cols + c; water (-1) never matches.', 'Counting distinct labels gives the same answer.', 'Counting groups by their representative cell.'),
    N(27, 'Returns the number of islands.', 'Each island has exactly one cell that kept its own label.', 'The counter built above.', 'Returning the labels too would let a caller colour each island.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each sweep reads every cell and its eight neighbours, and a winding island can need about one sweep per cell along its path; the label table is the size of the map.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const label = grid.map((row) => row.map(() => -1));
    const pic = (cur: P | null = null) =>
      cellViz(label, { text: (v) => (v === -1 ? '·' : S(v)), tone: (v, r, c) => (v === -1 ? 'off' : v === r * cols + c ? 'on' : 'done'), current: cur });
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('dirs', 3, 'Eight moves: down, up, right, left, then the four diagonals.', pic(), [['dirs', 8]]);
    grid.forEach((row, r) => row.forEach((v, c) => { (label[r] ?? [])[c] = v === 1 ? r * cols + c : -1; }));
    t.emit('label', 4, 'Every land cell starts with its own cell number as its label; water is -1.', pic(), [['label', 'own numbers']]);
    let changed = true;
    t.emit('flag', 5, 'changed starts true so that the first sweep runs.', pic(), [['changed', true]]);
    let sweep = 0;
    for (;;) {
      t.emit('sweep', 6, changed ? `changed is true: run sweep ${S(sweep + 1)}.` : `Sweep ${S(sweep)} changed nothing: every label has settled.`, pic(), [['changed', changed]]);
      if (!changed) break;
      sweep++;
      changed = false;
      t.emit('reset', 7, 'Assume this sweep changes nothing until some label drops.', pic(), [['changed', false]]);
      for (let r = 0; r < rows; r++) {
        t.emit('row', 8, `Sweep ${S(sweep)}, row ${S(r)}.`, pic(), [['r', r]]);
        t.emit('cols', 9, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
        for (let c = 0; c < cols; c++) {
          const row = label[r] ?? [];
          if (row[c] === -1) {
            t.emit('skip', 10, `${at(r, c)} is water: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
            continue;
          }
          t.emit('land', 10, `${at(r, c)} is land with label ${S(row[c])}.`, pic([r, c]), [['r', r], ['c', c]]);
          t.emit('around', 11, `Try the eight moves around ${at(r, c)} for a smaller land label.`, pic([r, c]), [['label', row[c] ?? -1]]);
          for (const [dy, dx] of DIRS8) {
            const y = r + dy;
            const x = c + dx;
            const lv = inside(y, x, rows, cols) ? (label[y]?.[x] ?? -1) : -1;
            if (lv === -1 || lv >= (row[c] ?? 0)) continue;
            t.emit('step', 12, `Move (${S(dy)}, ${S(dx)}) from ${at(r, c)} reaches ${at(y, x)}.`, pic([y, x]), [['y', y], ['x', x]]);
            t.emit('smaller', 13, `${at(y, x)} is land with the smaller label ${S(lv)}.`, pic([y, x]), [['label[y][x]', lv]]);
            row[c] = lv;
            t.emit('copy', 14, `${at(r, c)} takes label ${S(lv)}.`, pic([r, c]), [['label[r][c]', lv]]);
            changed = true;
            t.emit('changed', 15, 'A label dropped, so another sweep will be needed.', pic([r, c]), [['changed', true]]);
          }
        }
      }
    }
    let islands = 0;
    t.emit('init', 21, `Labels settled after ${S(sweep)} sweep(s). Count the cells that kept their own number.`, pic(), [['islands', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 22, `Count in row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 23, `Check the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const v = label[r]?.[c] ?? -1;
        const own = v === r * cols + c;
        if (own) islands++;
        t.emit('check', 24, v === -1 ? `${at(r, c)} is water.` : own ? `${at(r, c)} kept its own label ${S(v)}: island number ${S(islands)}.` : `${at(r, c)} carries label ${S(v)}, an island already counted.`, pic([r, c]), [['islands', islands]]);
      }
    }
    t.emit('return', 27, `${S(islands)} island(s) when diagonals connect.`, pic(), [['islands', islands]]);
    return islands;
  },
};

export const islands8: AlgorithmDef<Land, number> = {
  id: 'islands-8dir',
  title: 'Number of islands (diagonals connect)',
  source: credit(6, 'Number of islands', 382, 'number-of-islands'),
  family: 'graph',
  catalogueIds: ['t0006'],
  fields: [{ name: 'grid', label: 'Map', hint: 'One row per line, 1 for land and 0 for water. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width. (The original allows maps of hundreds of rows; this size keeps every step visible.)',
  parse(raw) {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  optimalName: 'Scan, and flood each new island with a queue in eight directions',
  approaches: [isl8Brute],
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const seen = grid.map((row) => row.map(() => false));
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      islands++;
      seen[r][c] = true;
      const queue = [[r, c]];
      while (queue.length > 0) {
        const [y, x] = queue.shift();
        for (const [dy, dx] of dirs) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            queue.push([ny, nx]);
          }
        }
      }
    }
  }
  return islands;
}`,
  syntaxLines: [19, 20, 21, 22, 23, 25],
  notes: [
    isl8Fn,
    isl8Size,
    isl8Dirs,
    N(4, 'Makes one "visited" mark per cell, all false.', 'A land cell reached by any flood belongs to an island already counted.', 'A table of false values the same shape as the map.', 'Writing 2 into the map itself saves the table but changes the input.', 'Visited tables in every grid search.'),
    N(5, 'Starts the island count at zero.', 'It goes up once per island, at the first cell of each.', 'A plain counter.', 'Collecting the islands as lists of cells would also give their number.', 'Counting connected regions.'),
    N(6, 'Walks the rows from top to bottom.', 'Every cell must be looked at so that no island is missed.', 'Together with the next line, a row-major scan.', 'The scan order changes which cell starts each flood, never the count.', 'Visiting every cell of a grid.'),
    N(7, 'Walks the columns of the row from left to right.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single loop over the cell number would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(8, 'Skips water and land that some earlier flood already reached.', 'Water is not an island, and reached land belongs to an island already counted.', 'continue jumps to the next cell when either test holds.', 'Checking the mark here is what stops one island being counted twice.', 'Filtering the start points of a search.'),
    N(9, 'Counts a new island.', 'Unreached land cannot belong to any island found so far: that flood would have marked it.', 'Adds one to the count.', 'Counting when a flood starts, not when it ends.', 'Connected-component counting.'),
    N(10, 'Marks the first cell of the island visited.', 'Its own neighbours must not queue it again.', 'Sets seen[r][c] to true.', 'Marking when a cell is queued keeps each cell in the queue at most once.', 'The mark-on-enqueue rule of every correct BFS.'),
    N(11, 'Starts a queue holding just that cell.', 'The flood spreads over the whole island from here.', 'Each queue entry is a [row, column] pair.', 'A stack or recursion would reach the same cells in a different order.', 'Seeding a flood fill.'),
    N(12, 'Repeats while cells of this island wait in the queue.', 'An empty queue means the whole island has been marked.', 'The condition is checked before each round.', 'Running each flood to the end before the scan moves on keeps islands apart.', 'The main loop of a breadth-first search.'),
    N(13, 'Takes the oldest waiting cell.', 'Its eight neighbours are checked next.', 'shift removes the front; destructuring names its row and column.', 'A head index avoids shift\'s cost on big maps; at 5 × 5 it does not matter.', 'Taking the next item in any BFS.'),
    N(14, 'Tries all eight moves from that cell.', 'Land touching at a corner joins the island in this version of the problem.', 'Destructuring names the row change dy and the column change dx.', 'Dropping the last four moves gives the 4-direction problem with the same code.', 'Neighbour enumeration with diagonals.'),
    N(15, 'Works out the neighbour cell for this move.', 'The move is added to the current position.', 'ny = y + dy and nx = x + dx.', 'Computing it inline inside the test would make the condition harder to read.', 'Moving by an offset on a grid.'),
    N(16, 'Keeps neighbours inside the map that are unvisited land.', 'Off-map cells do not exist, and water or visited land is not part of this flood.', 'Bounds first, so grid[ny][nx] is never read out of range.', 'The order of the && tests matters for exactly that reason.', 'Every grid neighbour test.'),
    N(17, 'Marks the neighbour visited.', 'No other cell may queue it again.', 'Sets its mark to true at the moment it is found.', 'Same rule as the first cell: mark on enqueue.', 'Mark-on-enqueue in breadth-first search.'),
    N(18, 'Queues the neighbour so its own neighbours are checked later.', 'The island may continue through it, straight or diagonally.', 'push adds it at the back of the queue.', 'Pushing to a stack instead would give a depth-first flood with the same count.', 'Growing a search frontier.'),
    N(24, 'Returns the number of islands.', 'Every land cell was marked by exactly one flood, and each flood was counted once.', 'The counter built above; 0 for a map without land.', 'Returning the island sizes too would answer "largest island" as well.', 'Ending a component count.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'The scan reads each cell once, and each land cell enters the queue once and checks eight neighbours; the marks and the queue are at most the size of the map.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen = grid.map((row) => row.map(() => false));
    const owner = grid.map((row) => row.map(() => 0));
    let queue: P[] = [];
    const pic = (cur: P | null = null) =>
      cellViz(grid, {
        text: (v, r, c) => (v !== 1 ? '·' : seen[r]?.[c] === true ? `#${S(owner[r]?.[c] ?? 0)}` : '1'),
        tone: (v, r, c) => (v !== 1 ? 'off' : seen[r]?.[c] === true ? 'done' : 'on'),
        current: cur,
        waiting: queue,
      });
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('dirs', 3, 'Eight moves: down, up, right, left, then the four diagonals.', pic(), [['dirs', 8]]);
    t.emit('marks', 4, 'No land cell has been visited yet.', pic(), [['seen', 'all false']]);
    let islands = 0;
    t.emit('init', 5, 'No islands found yet.', pic(), [['islands', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 6, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 7, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1 || seen[r]?.[c] === true) {
          t.emit('skip', 8, grid[r]?.[c] !== 1 ? `${at(r, c)} is water: skip it.` : `${at(r, c)} already belongs to island #${S(owner[r]?.[c] ?? 0)}: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        t.emit('start', 8, `${at(r, c)} is land that no flood has reached yet.`, pic([r, c]), [['r', r], ['c', c]]);
        islands++;
        t.emit('count', 9, `A new island, number ${S(islands)}, starts at ${at(r, c)}.`, pic([r, c]), [['islands', islands]]);
        (seen[r] ?? [])[c] = true;
        (owner[r] ?? [])[c] = islands;
        t.emit('mark', 10, `Mark ${at(r, c)} visited before exploring.`, pic([r, c]), [['seen[r][c]', true]]);
        queue = [[r, c]];
        t.emit('queue', 11, `Start a flood from ${at(r, c)}.`, pic([r, c]), [['queue', 1]]);
        for (;;) {
          t.emit('loop', 12, queue.length > 0 ? `${S(queue.length)} cell(s) of island ${S(islands)} wait in the queue.` : `The queue is empty: island ${S(islands)} is fully marked.`, pic(), [['queue', queue.length]]);
          if (queue.length === 0) break;
          const [y, x] = queue.shift() ?? [0, 0];
          t.emit('dequeue', 13, `Take ${at(y, x)} from the front of the queue.`, pic([y, x]), [['y', y], ['x', x]]);
          const hits = DIRS8.map(([dy, dx]) => [dy, dx, y + dy, x + dx] as const).filter(([, , ny, nx]) => inside(ny, nx, rows, cols) && grid[ny]?.[nx] === 1 && seen[ny]?.[nx] !== true);
          t.emit('around', 14, hits.length === 0 ? `None of the eight cells around ${at(y, x)} is unvisited land.` : `Unvisited land around ${at(y, x)}: ${hits.map(([, , a, b]) => at(a, b)).join(', ')}.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [dy, dx, ny, nx] of hits) {
            t.emit('step', 15, `Move (${S(dy)}, ${S(dx)})${dy !== 0 && dx !== 0 ? ', a diagonal,' : ''} reaches ${at(ny, nx)}.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            t.emit('test', 16, `${at(ny, nx)} is inside the map, land, and not visited yet.`, pic([ny, nx]), [['grid[ny][nx]', 1]]);
            (seen[ny] ?? [])[nx] = true;
            (owner[ny] ?? [])[nx] = islands;
            t.emit('mark', 17, `Mark ${at(ny, nx)} visited: it joins island ${S(islands)}.`, pic([ny, nx]), [['seen[ny][nx]', true]]);
            queue.push([ny, nx]);
            t.emit('enqueue', 18, `Queue ${at(ny, nx)} to check its neighbours later.`, pic([ny, nx]), [['queue', queue.length]]);
          }
        }
      }
    }
    t.emit('return', 24, `Every cell was looked at: ${S(islands)} island(s).`, pic(), [['islands', islands]]);
    return islands;
  },
  oracle({ grid }) {
    // Union-find over land cells, joining each land cell to land on its right, below and both lower diagonals.
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const parent = new Map<number, number>();
    const find = (a: number): number => {
      let x = a;
      while (parent.get(x) !== x) x = parent.get(x) ?? x;
      return x;
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r]?.[c] === 1) parent.set(r * cols + c, r * cols + c);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1) continue;
        for (const [y, x] of [[r, c + 1], [r + 1, c], [r + 1, c + 1], [r + 1, c - 1]] as P[]) {
          if (inside(y, x, rows, cols) && grid[y]?.[x] === 1) parent.set(find(r * cols + c), find(y * cols + x));
        }
      }
    }
    let roots = 0;
    for (const [k] of parent) if (find(k) === k) roots++;
    return roots;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A map is a grid of land (1) and water (0). Two land cells belong to the same island when they touch along a side or at a corner, so all eight surrounding cells count. Count the islands.',
    inputFormat: 'A grid of 0s and 1s, one row per line, up to 5 × 5.',
    outputFormat: 'One whole number: how many islands there are.',
    intuition: 'Scan the map. The first time you step on land that no flood has reached, you have found a new island: count it, then flood it in all eight directions so none of its cells is ever counted again. The only difference from the 4-direction problem ("islands" in Odyssey) is the list of moves: here the four diagonal moves join cells too, so islands are bigger and fewer.',
    bruteForce: 'Give each land cell its own label, then sweep the map again and again, letting each land cell take the smallest label among its eight neighbours, until a sweep changes nothing. Count the cells that kept their own label. Correct, but a long winding island needs many sweeps: O((R × C)²).',
    optimal: 'One scan with a flood fill (BFS here, DFS works too) from each unvisited land cell, moving in eight directions and marking cells as they are queued. Each cell is queued once and checks eight neighbours: O(R × C) time and space.',
    edgeCases: ['All water: the answer is 0.', 'Land cells touching only at corners form one island here, but separate islands in the 4-direction version.', 'A single land cell is one island.', 'A single row or a single column, where most moves fall off the map.'],
    mistakes: ['Using only four directions, which is the other version of the problem and gives a larger count when cells touch diagonally.', 'Forgetting the bounds check for the diagonal moves at the corners of the map.', 'Marking cells when they leave the queue instead of when they join, which queues cells twice.'],
    hints: ['When you find land that no flood has reached, what do you know about it?', 'How do you stop the rest of that island from being counted again?', 'How many cells can a land cell touch if corners count?'],
    interview: 'Ask first whether diagonal cells connect: that single question picks the neighbour list (4 or 8 moves) and the rest of the flood fill is identical. Give O(R × C) time and space, mention DFS versus BFS (recursion depth on big maps), and union-find when land is added cell by cell.',
  },
  examples: [
    { name: 'A diagonal chain', raw: { grid: '1 0 0 1\n0 1 0 1\n0 0 1 0\n1 0 0 0' }, why: '(0,0), (1,1), (2,2), (1,3) and (0,3) join through corners into one island; (3,0) is alone. Answer 2, where the 4-direction version would say 5.' },
    { name: 'All water', raw: { grid: '0 0 0\n0 0 0' }, why: 'Every cell is skipped, so the answer is 0.' },
    { name: 'Single land cell', raw: { grid: '1' }, why: 'The smallest map with land: one island.' },
    { name: 'A ring and three loners', raw: { grid: '1 1 1 0 0\n1 0 1 0 1\n1 1 1 0 1\n0 0 0 0 0\n0 1 0 0 1' }, why: 'The ring is one island, the pair on the right another, and the two bottom cells touch nothing: 4.' },
  ],
  generate: (rand) => ({ grid: randomGrid(rand, { maxR: 5, maxC: 5, values: [0, 1], weights: [rand() < 0.5 ? 1 : 2, 2] }) }),
};

// ───────────────────────────── 385 Rotten Oranges ─────────────────────────────

const ROT4 = (r: number, c: number): P[] => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
const rotFn = N(1, 'Declares solve, which returns the minutes until no fresh orange is left, or -1.', 'The playground and the tests call solve with the crate of oranges.', 'grid holds 0 (empty), 1 (fresh) and 2 (rotten); the listing works on its own copy.', 'Copying first leaves the caller\'s grid exactly as it was typed.', 'Spread-over-time questions: fire, infection, rumours, signal coverage.');
const rotSize = N(2, 'Reads the number of rows and columns.', 'Every neighbour has to be checked against the edges of the crate.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');
const rotText = (when: ReadonlyArray<ReadonlyArray<number>>) => (v: number | string, r: number, c: number) => (v === 0 ? '·' : v === 1 ? '1' : (when[r]?.[c] ?? 0) > 0 ? `2 (${S(when[r]?.[c] ?? 0)})` : '2');
const rotTone = (v: number | string): 'off' | 'on' | 'done' => (v === 0 ? 'off' : v === 1 ? 'on' : 'done');

const rotBrute: Approach<Land, number> = {
  key: 'brute',
  name: 'Simulate minute by minute, sweeping the whole crate each time',
  idea: 'Each minute, sweep every cell and mark a fresh orange to rot when one of its four neighbours is already rotten (written into a copy, so oranges that rot this minute do not spread until the next). Stop when a sweep changes nothing; if a fresh orange is left the answer is -1. Every minute costs a full sweep, so a long chain of oranges costs O((R × C)²).',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  let g = grid.map((row) => row.slice());
  let minutes = 0;
  while (true) {
    const next = g.map((row) => row.slice());
    let changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (g[r][c] !== 1) continue;
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] === 2) {
            next[r][c] = 2;
            changed = true;
          }
        }
      }
    }
    if (!changed) break;
    g = next;
    minutes++;
  }
  for (const row of g) {
    if (row.includes(1)) return -1;
  }
  return minutes;
}`,
  syntaxLines: [15, 16, 17, 18, 22, 25, 27],
  notes: [
    rotFn,
    rotSize,
    N(3, 'Copies the crate into g, the state at the current minute.', 'The simulation rewrites the state every minute; the input must stay as typed.', 'row.slice() copies each row.', 'Writing into grid directly would save the copy but change the caller\'s data.', 'Working copies before a simulation.'),
    N(4, 'Starts the clock at zero minutes.', 'It goes up once for every minute in which some orange rots.', 'A plain counter.', 'Counting sweeps instead would also count the final sweep that changes nothing.', 'Counting rounds of a simulation.'),
    N(5, 'Repeats one minute of rotting until a minute changes nothing.', 'The number of minutes needed is not known in advance.', 'An endless loop left by the break below.', 'A while (changed) loop with the flag outside would also work.', 'Simulations that run until they settle.'),
    N(6, 'Copies the current state into next, where this minute\'s rot is written.', 'An orange that rots this minute must not infect others until the next minute.', 'A fresh copy of g every minute.', 'Writing into g directly would let rot race across the crate in one sweep and undercount the minutes.', 'Double buffering: reading the old state while writing the new one.'),
    N(7, 'Assumes nothing rots this minute.', 'Any orange that rots sets it back to true.', 'A boolean flag cleared at the start of the minute.', 'Counting how many rot would give the same signal.', 'Detecting that a simulation has settled.'),
    N(8, 'Walks the rows from top to bottom.', 'Every fresh orange must be checked each minute.', 'Together with the next line, a sweep of the whole crate.', 'This full sweep every minute is exactly the cost the queue removes.', 'Sweeping every cell of a grid.'),
    N(9, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells per minute.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid sweep.'),
    N(10, 'Skips cells that are not fresh oranges.', 'Only a fresh orange can rot; empty cells and rotten ones stay as they are.', 'continue moves on when the value is not 1.', 'Testing the value once here keeps the neighbour loop for fresh oranges only.', 'Filtering cells in a sweep.'),
    N(11, 'Looks at the four cells beside the fresh orange.', 'Rot spreads only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Adding the diagonals would model a different spread rule.', 'Grid neighbour enumeration.'),
    N(12, 'Checks for a neighbour inside the crate that was rotten at the start of the minute.', 'Only oranges rotten before this minute can infect.', 'Bounds first, then the value in g (the old state).', 'Reading next instead would let fresh rot spread in the same minute.', 'Grid neighbour tests on a snapshot.'),
    N(13, 'Marks this orange rotten in the next state.', 'It touches a rotten orange, so it rots this minute.', 'Writes 2 into next, not into g.', 'Several rotten neighbours write the same 2; that is harmless.', 'Writing the new state of a simulation.'),
    N(14, 'Records that something rotted this minute.', 'The clock should count this minute and the simulation should go on.', 'Sets the flag to true.', 'Nothing more is needed than a yes or no.', 'Change flags in simulations.'),
    N(19, 'Stops when a whole minute passes without any orange rotting.', 'Nothing can change after that: either all are rotten or the rest are cut off.', 'break leaves the endless loop.', 'Checking for fresh oranges here too would stop one sweep earlier when all have rotted.', 'Leaving a simulation once it settles.'),
    N(20, 'Moves on to the new state.', 'This minute\'s rot is now visible to the next minute.', 'g now points to next.', 'Swapping two buffers instead of copying saves memory on big grids.', 'Advancing a double-buffered simulation.'),
    N(21, 'Counts the minute that just passed.', 'Some orange rotted during it.', 'Adds one to minutes.', 'Only minutes that change something are counted.', 'Counting rounds of a simulation.'),
    N(23, 'Walks the final state row by row.', 'If any fresh orange is left, it can never rot.', 'for...of over the rows of g.', 'Keeping a running count of fresh oranges would avoid this scan.', 'Checking a final state for leftovers.'),
    N(24, 'Returns -1 if this row still holds a fresh orange.', 'That orange is cut off from every rotten one.', 'row.includes(1) looks for a 1 in the row.', 'Returning straight away saves checking the remaining rows.', 'Early exit on failure.'),
    N(26, 'Returns the number of minutes it took.', 'No fresh orange is left, and every counted minute rotted at least one.', 'The counter built above; 0 when nothing was fresh to begin with.', 'Nothing else needs computing at this point.', 'Ending a simulation with its round count.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each minute sweeps all R × C cells, and a long chain of oranges can need up to R × C minutes; the two copies of the crate take R × C space each.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let g = grid.map((row) => row.slice());
    const when = grid.map((row) => row.map(() => 0));
    let next = g;
    const pic = (cur: P | null = null, src: P[] = []) => cellViz(next, { text: rotText(when), tone: rotTone, current: cur, waiting: src, waitingLabel: 'rotten neighbour' });
    t.emit('size', 2, `The crate is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('copy', 3, 'g starts as a copy of the crate: the state at minute 0.', pic(), [['g', 'copy of grid']]);
    let minutes = 0;
    t.emit('init', 4, 'The clock starts at 0 minutes.', pic(), [['minutes', 0]]);
    for (;;) {
      t.emit('minute', 5, `Simulate minute ${S(minutes + 1)}.`, pic(), [['minutes', minutes]]);
      next = g.map((row) => row.slice());
      t.emit('next', 6, 'Copy the current state; this minute\'s rot is written into the copy.', pic(), [['next', 'copy of g']]);
      let changed = false;
      t.emit('flag', 7, 'Nothing has rotted this minute yet.', pic(), [['changed', false]]);
      for (let r = 0; r < rows; r++) {
        t.emit('row', 8, `Minute ${S(minutes + 1)}, row ${S(r)}.`, pic(), [['r', r]]);
        t.emit('cols', 9, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
        for (let c = 0; c < cols; c++) {
          const v = g[r]?.[c] ?? 0;
          if (v !== 1) {
            t.emit('skip', 10, `${at(r, c)} is ${v === 0 ? 'empty' : 'already rotten'}: skip it.`, pic([r, c]), [['g[r][c]', v]]);
            continue;
          }
          t.emit('fresh', 10, `${at(r, c)} holds a fresh orange.`, pic([r, c]), [['g[r][c]', 1]]);
          const src = ROT4(r, c).filter(([y, x]) => inside(y, x, rows, cols) && g[y]?.[x] === 2);
          t.emit('around', 11, src.length === 0 ? `No rotten orange beside ${at(r, c)} at the start of this minute.` : `Rotten beside ${at(r, c)}: ${src.map(([a, b]) => at(a, b)).join(', ')}.`, pic([r, c], src), [['r', r], ['c', c]]);
          for (const [y, x] of src) {
            t.emit('test', 12, `${at(y, x)} was rotten at the start of the minute.`, pic([r, c], [[y, x]]), [['g[y][x]', 2]]);
            (next[r] ?? [])[c] = 2;
            (when[r] ?? [])[c] = minutes + 1;
            t.emit('rot', 13, `${at(r, c)} rots in minute ${S(minutes + 1)}.`, pic([r, c]), [['next[r][c]', 2]]);
            changed = true;
            t.emit('changed', 14, 'Something rotted, so this minute counts.', pic([r, c]), [['changed', true]]);
          }
        }
      }
      t.emit('stop', 19, changed ? 'Some orange rotted: keep going.' : 'Nothing rotted this minute: the spread is over.', pic(), [['changed', changed]]);
      if (!changed) break;
      g = next;
      t.emit('advance', 20, 'The new state becomes the current one.', pic(), [['g', 'next']]);
      minutes++;
      t.emit('tick', 21, `${S(minutes)} minute(s) have passed.`, pic(), [['minutes', minutes]]);
    }
    for (const [r, row] of g.entries()) {
      t.emit('row', 23, `Check row ${S(r)} of the final state for fresh oranges.`, pic(), [['r', r]]);
      const left = row.includes(1);
      t.emit('left', 24, left ? `Row ${S(r)} still holds a fresh orange that can never rot: return -1.` : `Row ${S(r)} has no fresh orange left.`, pic(), [['left', left]]);
      if (left) return -1;
    }
    t.emit('return', 26, `Every orange is rotten after ${S(minutes)} minute(s).`, pic(), [['minutes', minutes]]);
    return minutes;
  },
};

export const rottenOranges: AlgorithmDef<Land, number> = {
  id: 'rotten-oranges',
  title: 'Rotten Oranges',
  source: credit(19, 'Rotten Oranges', 385, 'rotten-oranges'),
  family: 'graph',
  catalogueIds: ['t0019'],
  fields: [{ name: 'grid', label: 'Crate', hint: 'One row per line: 0 empty, 1 fresh orange, 2 rotten orange. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width, values 0, 1 or 2. (The original allows up to 500 × 500.)',
  parse(raw) {
    const g = gridOf(raw['grid'], 'grid', { maxR: 5, maxC: 5, lo: 0, hi: 2 });
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  optimalName: 'Multi-source BFS from every rotten orange, one ring per minute',
  approaches: [rotBrute],
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const g = grid.map((row) => row.slice());
  let queue = [];
  let fresh = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (g[r][c] === 2) queue.push([r, c]);
      else if (g[r][c] === 1) fresh++;
    }
  }
  let minutes = 0;
  while (queue.length > 0 && fresh > 0) {
    const next = [];
    for (const [r, c] of queue) {
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] === 1) {
          g[y][x] = 2;
          fresh--;
          next.push([y, x]);
        }
      }
    }
    queue = next;
    minutes++;
  }
  return fresh === 0 ? minutes : -1;
}`,
  syntaxLines: [10, 11, 21, 22, 23, 26, 28],
  notes: [
    rotFn,
    rotSize,
    N(3, 'Copies the crate into g, which the search rewrites as oranges rot.', 'Rotting an orange in g is also how the search marks it visited.', 'row.slice() copies each row.', 'A separate visited table would leave g alone but needs more memory.', 'Working copies before an in-place search.'),
    N(4, 'Starts the queue of oranges that rotted most recently.', 'Every rotten orange spreads at the same time, so all of them start in one queue.', 'An array of [row, column] pairs, replaced each minute.', 'One BFS per rotten orange would repeat work and get the timing wrong.', 'Multi-source BFS: fires, outbreaks, nearest-exit distances.'),
    N(5, 'Starts the count of fresh oranges at zero.', 'The search can stop the moment this reaches zero, and a leftover means -1.', 'A plain counter filled by the scan below.', 'Scanning the crate again at the end would also find leftovers.', 'Tracking how much work remains.'),
    N(6, 'Walks the rows to find the starting state.', 'Every rotten orange is a source and every fresh one must be counted.', 'Together with the next line, a scan of every cell.', 'Nothing faster can find the sources than looking at every cell.', 'Seeding a multi-source search.'),
    N(7, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(8, 'Queues each orange that is rotten at minute 0.', 'They all start spreading at the same moment.', 'push adds the cell to the first ring.', 'Queuing them all together is what makes the minutes come out right.', 'Seeding a multi-source BFS.'),
    N(9, 'Counts each fresh orange.', 'The answer depends on whether this count can reach zero.', 'fresh++ for a 1; empty cells are ignored.', 'An else if keeps the two cases apart.', 'Counting the targets of a search.'),
    N(12, 'Starts the clock at zero minutes.', 'It goes up once per ring of new rot.', 'A plain counter.', 'Storing a minute per cell in the queue also works; rings keep it simpler.', 'Level counting in breadth-first search.'),
    N(13, 'Runs one minute while there is rot to spread and fresh fruit to reach.', 'Stopping when fresh hits zero avoids counting an extra minute.', 'Both tests are checked before each minute.', 'Testing only the queue would add one minute too many at the end.', 'Level-by-level BFS with an early stop.'),
    N(14, 'Starts the list of oranges that rot during this minute.', 'They form the next ring and spread only in the following minute.', 'An empty array of [row, column] pairs.', 'One queue plus a level size counter is the other common way to keep rings apart.', 'Level-by-level breadth-first search.'),
    N(15, 'Takes each orange of the current ring.', 'Each one infects its fresh neighbours this minute.', 'for...of over the queue; destructuring names its row and column.', 'Shifting from one long queue gives the same order.', 'Processing one BFS level.'),
    N(16, 'Looks at the four cells beside it.', 'Rot spreads only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Adding the diagonals would model a different spread rule.', 'Grid neighbour enumeration.'),
    N(17, 'Keeps neighbours inside the crate that hold a fresh orange.', 'Only fresh oranges can rot; empty and rotten cells are left alone.', 'Bounds first, so g[y][x] is never read out of range.', 'Checking for 1 also skips cells already rotted this minute.', 'Grid neighbour tests.'),
    N(18, 'Rots that orange.', 'Changing it to 2 also stops any other orange from rotting it twice.', 'Writes 2 into g.', 'Marking at the moment it is found, like mark-on-enqueue in any BFS.', 'Marking visited cells in place.'),
    N(19, 'One fewer fresh orange remains.', 'When this reaches zero the job is done.', 'fresh-- right after the rot.', 'Counting down saves a final scan of the crate.', 'Tracking remaining work.'),
    N(20, 'Adds it to the next ring.', 'It will spread rot in the following minute.', 'push onto next, not onto the current queue.', 'Pushing onto the current queue would let rot spread twice in one minute.', 'Building the next BFS level.'),
    N(24, 'The next ring becomes the current one.', 'This minute is over; the newly rotten oranges spread next.', 'queue now points to next.', 'Reusing one array with a head index works too.', 'Advancing a level-by-level BFS.'),
    N(25, 'Counts the minute that just passed.', 'At least one orange rotted in it, or fresh is already zero.', 'Adds one to minutes.', 'Counting rings is the same as counting minutes.', 'Level counting in breadth-first search.'),
    N(27, 'Returns the minutes if every orange rotted, otherwise -1.', 'A fresh orange left over means no rotten one can ever reach it.', 'A conditional expression on the fresh count.', 'Scanning g for a 1 would give the same test.', 'Returning a sentinel for "impossible".'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'The scan reads every cell once; each orange rots at most once, enters one ring and checks four neighbours. The copy and the rings are at most the size of the crate.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const g = grid.map((row) => row.slice());
    const when = grid.map((row) => row.map(() => 0));
    let queue: P[] = [];
    const pic = (cur: P | null = null) => cellViz(g, { text: rotText(when), tone: rotTone, current: cur, waiting: queue, waitingLabel: 'current ring of rot' });
    t.emit('size', 2, `The crate is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('copy', 3, 'g starts as a copy of the crate.', pic(), [['g', 'copy of grid']]);
    t.emit('queue', 4, 'The first ring of rot starts empty; the scan fills it.', pic(), [['queue', 0]]);
    let fresh = 0;
    t.emit('fresh', 5, 'No fresh orange counted yet.', pic(), [['fresh', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 6, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 7, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const v = g[r]?.[c] ?? 0;
        if (v === 2) {
          queue.push([r, c]);
          t.emit('source', 8, `${at(r, c)} is rotten at minute 0: it joins the first ring.`, pic([r, c]), [['queue', queue.length]]);
        } else {
          if (v === 1) fresh++;
          t.emit('count', 9, v === 1 ? `${at(r, c)} is fresh: ${S(fresh)} fresh so far.` : `${at(r, c)} is empty: nothing to count.`, pic([r, c]), [['fresh', fresh]]);
        }
      }
    }
    let minutes = 0;
    t.emit('init', 12, 'The clock starts at 0 minutes.', pic(), [['minutes', 0]]);
    for (;;) {
      const go = queue.length > 0 && fresh > 0;
      t.emit('loop', 13, fresh === 0 ? 'No fresh orange is left: stop.' : queue.length === 0 ? `${S(fresh)} fresh orange(s) left but nothing new rotted: stop.` : `${S(queue.length)} rotten orange(s) spread in minute ${S(minutes + 1)}; ${S(fresh)} fresh left.`, pic(), [['queue', queue.length], ['fresh', fresh]]);
      if (!go) break;
      const next: P[] = [];
      t.emit('next', 14, 'Start an empty list for the oranges that rot this minute.', pic(), [['next', '[]']]);
      for (const [r, c] of queue) {
        t.emit('take', 15, `${at(r, c)} spreads its rot.`, pic([r, c]), [['r', r], ['c', c]]);
        const hits = ROT4(r, c).filter(([y, x]) => inside(y, x, rows, cols) && g[y]?.[x] === 1);
        t.emit('around', 16, hits.length === 0 ? `No fresh orange beside ${at(r, c)}.` : `Fresh beside ${at(r, c)}: ${hits.map(([a, b]) => at(a, b)).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
        for (const [y, x] of hits) {
          t.emit('test', 17, `${at(y, x)} is inside the crate and still fresh.`, pic([y, x]), [['g[y][x]', 1]]);
          (g[y] ?? [])[x] = 2;
          (when[y] ?? [])[x] = minutes + 1;
          t.emit('rot', 18, `${at(y, x)} rots in minute ${S(minutes + 1)}.`, pic([y, x]), [['g[y][x]', 2]]);
          fresh--;
          t.emit('fresh', 19, `${S(fresh)} fresh orange(s) left.`, pic([y, x]), [['fresh', fresh]]);
          next.push([y, x]);
          t.emit('push', 20, `${at(y, x)} joins the next ring.`, pic([y, x]), [['next', next.length]]);
        }
      }
      queue = next;
      t.emit('ring', 24, `The ${S(next.length)} orange(s) that just rotted form the next ring.`, pic(), [['queue', queue.length]]);
      minutes++;
      t.emit('tick', 25, `${S(minutes)} minute(s) have passed.`, pic(), [['minutes', minutes]]);
    }
    const out = fresh === 0 ? minutes : -1;
    t.emit('return', 27, fresh === 0 ? `Every orange is rotten after ${S(minutes)} minute(s).` : `${S(fresh)} orange(s) can never rot: return -1.`, pic(), [['result', out]]);
    return out;
  },
  oracle({ grid }) {
    // Relax "minute this cell rots" from its four neighbours until nothing improves.
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const time = grid.map((row) => row.map((v) => (v === 2 ? 0 : Infinity)));
    let again = true;
    while (again) {
      again = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r]?.[c] !== 1) continue;
          for (const [y, x] of ROT4(r, c)) {
            const near = (time[y]?.[x] ?? Infinity) + 1;
            if (near < (time[r]?.[c] ?? Infinity)) {
              (time[r] ?? [])[c] = near;
              again = true;
            }
          }
        }
      }
    }
    let worst = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r]?.[c] === 1) worst = Math.max(worst, time[r]?.[c] ?? Infinity);
    return worst === Infinity ? -1 : worst;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A crate is a grid where each cell is empty (0), holds a fresh orange (1) or holds a rotten orange (2). Every minute, each fresh orange next to a rotten one (up, down, left or right) turns rotten. Return the number of minutes until no fresh orange is left, or -1 if some fresh orange can never rot.',
    inputFormat: 'A grid of 0, 1 and 2, one row per line, up to 5 × 5.',
    outputFormat: 'One whole number: the minutes needed, 0 if nothing is fresh at the start, or -1 if it can never finish.',
    intuition: 'Rot moves outwards from every rotten orange at the same speed, like ripples from several stones dropped at once. Put all the rotten oranges in one queue and grow the ripple one ring per minute; the number of rings is the answer. Whatever stays fresh was never touched by any ripple.',
    bruteForce: 'Simulate: each minute, sweep the whole crate and rot every fresh orange that touches a rotten one (writing into a copy so new rot waits a minute). Stop when a minute changes nothing, then look for leftovers. Correct, but each minute is a full sweep: O((R × C)²) for a long chain.',
    optimal: 'Multi-source BFS: queue every rotten orange at once, count the fresh ones, then process the queue ring by ring. Each fresh neighbour rots, is counted down and joins the next ring; one ring is one minute. Stop when no fresh orange is left or no new rot appears: O(R × C).',
    edgeCases: ['No fresh oranges at the start: the answer is 0, even with no rotten ones.', 'Fresh oranges but no rotten one: the answer is -1.', 'A fresh orange walled in by empty cells: -1.', 'Two rotten oranges spreading towards each other meet in the middle, which shortens the time.'],
    mistakes: ['Starting a separate BFS from each rotten orange, which gets the timing wrong when ripples overlap.', 'Counting one minute too many by not stopping when the last fresh orange rots.', 'Letting an orange that rotted this minute infect others in the same minute.', 'Spreading diagonally, which is not allowed here.'],
    hints: ['Do the rotten oranges take turns, or do they all spread at the same moment?', 'How can one queue hold several starting points?', 'How do you know when a minute ends inside a BFS?'],
    interview: 'Recognise "spread from many sources at equal speed" as multi-source BFS and say so. Explain level-by-level processing (or storing the minute with each cell), the fresh counter for the -1 case and early stop, and give O(R × C) time and space.',
  },
  examples: [
    { name: 'A long way round', raw: { grid: '1 1 0 2\n0 1 1 1\n2 0 0 1' }, why: 'Rot from (0,3) travels down, left and up the bend to reach (0,0) in minute 5; the rotten (2,0) is walled in and helps no one.' },
    { name: 'One orange cut off', raw: { grid: '2 1 1\n0 0 0\n1 0 0' }, why: 'The top row rots in two minutes but (2,0) is surrounded by empty cells, so the answer is -1.' },
    { name: 'Nothing fresh', raw: { grid: '0 2\n0 0' }, why: 'With no fresh orange the answer is 0 minutes.' },
    { name: 'Two ripples meet', raw: { grid: '1 1 1 1 1\n2 0 1 0 2' }, why: 'Rot climbs from both bottom corners and meets in the middle of the top row; (1,2) is the last to go, in minute 4.' },
  ],
  generate: (rand) => ({ grid: randomGrid(rand, { maxR: 5, maxC: 5, values: [0, 1, 2], weights: [1, 3, rand() < 0.5 ? 0.4 : 1] }) }),
};

// ───────────────────────────── 386 Distance of nearest cell having one ─────────────────────────────

const nearFn = N(1, 'Declares solve, which returns, for every cell, the distance to the nearest cell holding 1.', 'The playground and the tests call solve with the 0/1 grid.', 'grid is an array of rows of 0 and 1 with at least one 1; it is only read.', 'Returning a new table leaves the input exactly as it was typed.', 'Distance maps: nearest shop, nearest exit, nearest charger.');
const nearSize = N(2, 'Reads the number of rows and columns.', 'Every neighbour has to be checked against the edges of the grid.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');
const distText = (v: number) => (v < 0 ? '?' : S(v));

const nearBrute: Approach<Land, number[][]> = {
  key: 'brute',
  name: 'A separate BFS from every cell until it meets a 1',
  idea: 'For each cell, spread outwards ring by ring with fresh marks and stop at the first ring that contains a 1; the number of rings walked is that cell\'s distance. Every cell repeats a search over the grid, so the cost is O((R × C)²).',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const ans = grid.map((row) => row.map(() => 0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seen = grid.map((row) => row.map(() => false));
      seen[r][c] = true;
      let level = [[r, c]];
      let d = 0;
      while (!level.some(([y, x]) => grid[y][x] === 1)) {
        const next = [];
        for (const [y, x] of level) {
          for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
            if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && !seen[ny][nx]) {
              seen[ny][nx] = true;
              next.push([ny, nx]);
            }
          }
        }
        level = next;
        d++;
      }
      ans[r][c] = d;
    }
  }
  return ans;
}`,
  syntaxLines: [17, 18, 19, 22, 24, 25, 27],
  notes: [
    nearFn,
    nearSize,
    N(3, 'Makes the answer table, one number per cell.', 'Each cell\'s search writes its distance here.', 'A table of zeros the same shape as the grid.', 'Filling it in place of the input would lose the 1s that later searches need.', 'Building an output grid.'),
    N(4, 'Walks the rows from top to bottom.', 'Every cell needs its own distance.', 'Together with the next line, a scan of every cell.', 'The order does not matter: each search is independent.', 'Visiting every cell of a grid.'),
    N(5, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols searches in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(6, 'Makes fresh marks for this cell\'s search.', 'Each search starts clean, so earlier searches cannot block it.', 'A new table of false values every time: the repeated cost of this approach.', 'Sharing marks across searches is the step towards the multi-source idea.', 'Independent searches that must not affect each other.'),
    N(7, 'Marks the starting cell seen.', 'Its neighbours must not add it back to a later ring.', 'Sets seen[r][c] to true.', 'Mark-on-enqueue, like every other cell of the search.', 'Seeding a breadth-first search.'),
    N(8, 'The first ring is just the starting cell.', 'Ring d holds the cells exactly d steps away.', 'An array of [row, column] pairs.', 'One queue with stored distances also works; rings make d obvious.', 'Level-by-level breadth-first search.'),
    N(9, 'Starts the distance at zero.', 'If the cell itself holds 1, its distance is 0.', 'A plain counter, raised once per ring.', 'Storing d with each queued cell is the other common way.', 'Counting BFS levels.'),
    N(10, 'Keeps growing while the current ring holds no 1.', 'The first ring that touches a 1 is the nearest one.', 'some() looks for a cell with value 1 in the ring.', 'At least one 1 exists, so the loop always ends.', 'BFS that stops at the first target found.'),
    N(11, 'Starts the next ring empty.', 'It collects the cells one step further out.', 'An empty array of [row, column] pairs.', 'One queue with a level counter keeps rings apart too.', 'Building the next BFS level.'),
    N(12, 'Takes each cell of the current ring.', 'Its unseen neighbours are one step further away.', 'for...of with destructuring names its row and column.', 'Any order inside a ring gives the same next ring.', 'Processing one BFS level.'),
    N(13, 'Looks at the four cells beside it.', 'Steps go up, down, left and right, which is what Manhattan distance counts.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Diagonal steps would measure a different distance.', 'Grid neighbour enumeration.'),
    N(14, 'Keeps neighbours inside the grid that this search has not seen.', 'Seen cells are already in this ring or an earlier one.', 'Bounds first, so seen[ny][nx] is never read out of range.', 'The order of the && tests matters for exactly that reason.', 'Grid neighbour tests.'),
    N(15, 'Marks the neighbour seen.', 'It must join only one ring.', 'Sets its mark to true at the moment it is found.', 'Same mark-on-enqueue rule as the start cell.', 'Mark-on-enqueue in BFS.'),
    N(16, 'Adds it to the next ring.', 'It is exactly one step further than the current ring.', 'push appends it to next, the ring being built.', 'Pushing onto the current ring would mix distances.', 'Building the next BFS level.'),
    N(20, 'The next ring becomes the current one.', 'The search moves one step further out.', 'level now points to next.', 'Reusing one array with a head index works too.', 'Advancing a level-by-level BFS.'),
    N(21, 'Counts one more step of distance.', 'Every cell in the new ring is d steps from the start.', 'Adds one to the ring counter d.', 'Counting rings is the same as counting steps.', 'Counting BFS levels.'),
    N(23, 'Stores the distance found for this cell.', 'The loop stopped at the first ring that touches a 1.', 'Writes d into the answer table.', 'Nothing else needs saving from this search.', 'Writing one result per search.'),
    N(26, 'Returns the full table of distances.', 'Every cell has run its own search.', 'The table built above.', 'Returning only the largest distance would answer a different question.', 'Returning a computed grid.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each of the R × C cells runs a search that can visit every cell; each search has its own marks and rings of up to R × C cells.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const ans = grid.map((row) => row.map(() => -1));
    let seen = grid.map((row) => row.map(() => false));
    let level: P[] = [];
    const pic = (cur: P | null = null) =>
      cellViz(grid, {
        text: (v, r, c) => ((ans[r]?.[c] ?? -1) >= 0 ? S(ans[r]?.[c]) : v === 1 ? '1' : '?'),
        tone: (v, r, c) => (seen[r]?.[c] === true ? 'done' : v === 1 ? 'on' : (ans[r]?.[c] ?? -1) >= 0 ? 'muted' : 'plain'),
        current: cur,
        waiting: level,
        waitingLabel: 'current ring',
      });
    t.emit('size', 2, `The grid is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('ans', 3, 'The answer table starts empty; each cell will fill its own entry.', pic(), [['ans', 'zeros']]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 4, `Row ${S(r)}: run a search from each of its cells.`, pic(), [['r', r]]);
      t.emit('cols', 5, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        seen = grid.map((row) => row.map(() => false));
        level = [];
        t.emit('fresh', 6, `Fresh marks for the search from ${at(r, c)}.`, pic([r, c]), [['seen', 'all false']]);
        (seen[r] ?? [])[c] = true;
        t.emit('mark', 7, `Mark ${at(r, c)} seen.`, pic([r, c]), [['seen[r][c]', true]]);
        level = [[r, c]];
        t.emit('level', 8, `Ring 0 is just ${at(r, c)}.`, pic([r, c]), [['level', 1]]);
        let d = 0;
        t.emit('d', 9, 'The distance starts at 0.', pic([r, c]), [['d', 0]]);
        for (;;) {
          const hit = level.find(([y, x]) => grid[y]?.[x] === 1);
          t.emit('test', 10, hit ? `Ring ${S(d)} contains the 1 at ${at(hit[0], hit[1])}: stop.` : `Ring ${S(d)} has no 1 in it: grow one step further.`, pic([r, c]), [['d', d]]);
          if (hit) break;
          const next: P[] = [];
          t.emit('next', 11, 'Start an empty next ring.', pic([r, c]), [['next', '[]']]);
          t.emit('take', 12, `Expand the ${S(level.length)} cell(s) of ring ${S(d)}.`, pic([r, c]), [['level', level.length]]);
          for (const [y, x] of level) {
            for (const [ny, nx] of ROT4(y, x)) {
              if (inside(ny, nx, rows, cols) && seen[ny]?.[nx] !== true) {
                (seen[ny] ?? [])[nx] = true;
                next.push([ny, nx]);
              }
            }
          }
          for (const [ny, nx] of next) (seen[ny] ?? [])[nx] = false;
          t.emit('around', 13, 'Look at the four cells beside each of them.',pic([r, c]), [['level', level.length]]);
          t.emit('test', 14, next.length === 0 ? 'No unseen cell is left inside the grid.' : `Unseen cells inside the grid: ${next.map(([a, b]) => at(a, b)).join(', ')}.`, pic([r, c]), [['found', next.length]]);
          if (next.length > 0) {
            for (const [ny, nx] of next) (seen[ny] ?? [])[nx] = true;
            t.emit('mark', 15, `Mark those ${S(next.length)} cell(s) seen.`, pic([r, c]), [['seen', 'updated']]);
            t.emit('push', 16, `They form ring ${S(d + 1)}.`, pic([r, c]), [['next', next.length]]);
          }
          level = next;
          t.emit('advance', 20, `Ring ${S(d + 1)} becomes the current ring.`, pic([r, c]), [['level', level.length]]);
          d++;
          t.emit('d', 21, `The distance is now ${S(d)}.`, pic([r, c]), [['d', d]]);
        }
        (ans[r] ?? [])[c] = d;
        level = [];
        t.emit('store', 23, `${at(r, c)} is ${S(d)} step(s) from the nearest 1.`, pic([r, c]), [['ans[r][c]', d]]);
      }
    }
    seen = grid.map((row) => row.map(() => false));
    t.emit('return', 26, 'Every cell has its distance.', pic(), [['ans', ans.map((row) => row.join(' ')).join(' / ')]]);
    return ans;
  },
};

export const nearestOne: AlgorithmDef<Land, number[][]> = {
  id: 'nearest-one-distance',
  title: 'Distance of nearest cell having one',
  source: credit(317, 'Distance of nearest cell having one', 386, 'distance-of-nearest-cell-having-one'),
  family: 'graph',
  catalogueIds: ['t0317'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, 0s and 1s, with at least one 1. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width, at least one 1. (The original allows up to 500 × 500.)',
  parse(raw) {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    if (!g.ok) return g;
    if (!g.input.some((row) => row.includes(1))) return err('grid', 'The grid needs at least one 1, or no cell has a nearest 1.');
    return { ok: true, input: { grid: g.input } };
  },
  optimalName: 'Multi-source BFS from every 1 at once',
  approaches: [nearBrute],
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const dist = grid.map((row) => row.map(() => -1));
  const queue = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        dist[r][c] = 0;
        queue.push([r, c]);
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y >= 0 && y < rows && x >= 0 && x < cols && dist[y][x] === -1) {
        dist[y][x] = dist[r][c] + 1;
        queue.push([y, x]);
      }
    }
  }
  return dist;
}`,
  syntaxLines: [10, 11, 12, 19, 20, 21, 23],
  notes: [
    nearFn,
    nearSize,
    N(3, 'Makes the distance table with -1 meaning "not reached yet".', 'The table doubles as the visited marks of the search.', 'A table of -1 values the same shape as the grid.', 'A separate visited table would work but repeats what -1 already says.', 'Distance tables in breadth-first search.'),
    N(4, 'Starts one queue for the whole search.', 'Every 1 is a starting point, all at the same time.', 'An array of [row, column] pairs read through a head index.', 'One search per 1 would repeat work; one shared queue does it in one pass.', 'Multi-source BFS: fires, outbreaks, nearest-exit distances.'),
    N(5, 'Walks the rows to find the 1s.', 'Every 1 must start the search at distance 0.', 'Together with the next line, a scan of every cell.', 'Nothing faster can find the sources than looking at every cell.', 'Seeding a multi-source search.'),
    N(6, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(7, 'Checks whether this cell holds a 1.', 'Cells with 1 are their own nearest 1.', 'Compares the value with 1.', 'Zeros are left at -1 for the search to fill.', 'Picking the sources of a search.'),
    N(8, 'Sets its distance to 0.', 'A 1 is zero steps from itself.', 'Writes 0 into the table, which also marks it visited.', 'Marking it now keeps it out of the queue a second time.', 'Seeding distances in BFS.'),
    N(9, 'Queues the cell as a starting point.', 'The distances spread outwards from all 1s together.', 'push adds it at the back.', 'Queuing all sources before any is expanded keeps the rings in order.', 'Seeding a multi-source BFS.'),
    N(13, 'Takes the queued cells in order, while any are left.', 'The queue grows while it is read; a head index walks it without removing anything.', 'head moves forward one cell each round; the loop ends when it passes the end.', 'shift() would work too but costs time on big grids.', 'Array-backed queues.'),
    N(14, 'Reads the cell at the head of the queue.', 'Its neighbours are one step further from a 1 than it is.', 'Destructuring names its row and column.', 'Storing the distance in the queue entry is the alternative to reading the table.', 'Taking the next item in a BFS.'),
    N(15, 'Looks at the four cells beside it.', 'Steps go up, down, left and right, which is what Manhattan distance counts.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Diagonal steps would measure a different distance.', 'Grid neighbour enumeration.'),
    N(16, 'Keeps neighbours inside the grid that have no distance yet.', 'A cell reached first is reached by the nearest 1, because BFS goes ring by ring.', 'Bounds first, so dist[y][x] is never read out of range.', 'Re-checking already reached cells could only give a larger distance.', 'Grid neighbour tests.'),
    N(17, 'Gives the neighbour a distance one more than the current cell.', 'It is one step further from the same nearest 1.', 'Reads the current cell\'s distance and adds one.', 'This is the only place a 0 cell gets its answer.', 'Relaxing distances in BFS.'),
    N(18, 'Queues the neighbour so its own neighbours get distances too.', 'The ripple keeps spreading through it.', 'push adds it at the back.', 'Pushing to a stack would break the ring order and give wrong distances.', 'Growing a search frontier.'),
    N(22, 'Returns the full distance table.', 'Every cell was reached, because there is at least one 1 and every cell connects to it.', 'The table built by the search.', 'Nothing else needs computing.', 'Returning a computed grid.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Each cell gets its distance once, enters the queue once and checks four neighbours; the table and the queue are the size of the grid.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const dist = grid.map((row) => row.map(() => -1));
    const queue: P[] = [];
    let head = 0;
    const pic = (cur: P | null = null) =>
      cellViz(dist, { text: (v) => distText(Number(v)), tone: (v) => (v === 0 ? 'on' : Number(v) > 0 ? 'done' : 'plain'), current: cur, waiting: queue.slice(head), waitingLabel: 'waiting in the queue' });
    t.emit('size', 2, `The grid is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('dist', 3, 'No cell has a distance yet: every entry is -1.', pic(), [['dist', 'all -1']]);
    t.emit('queue', 4, 'The queue starts empty; every 1 will join it.', pic(), [['queue', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 5, `Look for 1s in row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 6, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const one = grid[r]?.[c] === 1;
        t.emit('test', 7, one ? `${at(r, c)} holds a 1.` : `${at(r, c)} holds a 0: the search will fill it.`, pic([r, c]), [['grid[r][c]', one ? 1 : 0]]);
        if (one) {
          (dist[r] ?? [])[c] = 0;
          t.emit('zero', 8, `${at(r, c)} is 0 steps from a 1.`, pic([r, c]), [['dist[r][c]', 0]]);
          queue.push([r, c]);
          t.emit('enqueue', 9, `Queue ${at(r, c)} as a starting point.`, pic([r, c]), [['queue', queue.length]]);
        }
      }
    }
    for (head = 0; ; head++) {
      t.emit('loop', 13, head < queue.length ? `head = ${S(head)}: ${S(queue.length - head)} cell(s) still to expand.` : 'The head has passed the end of the queue: every cell has its distance.', pic(), [['head', head], ['queue', queue.length]]);
      if (head >= queue.length) break;
      const [r, c] = queue[head] ?? [0, 0];
      const d = dist[r]?.[c] ?? 0;
      t.emit('take', 14, `Expand ${at(r, c)}, which is ${S(d)} step(s) from a 1.`, pic([r, c]), [['r', r], ['c', c]]);
      const hits = ROT4(r, c).filter(([y, x]) => inside(y, x, rows, cols) && dist[y]?.[x] === -1);
      t.emit('around', 15, hits.length === 0 ? `Every cell beside ${at(r, c)} already has a distance.` : `Cells beside ${at(r, c)} without a distance: ${hits.map(([a, b]) => at(a, b)).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of hits) {
        t.emit('test', 16, `${at(y, x)} is inside the grid and has no distance yet.`, pic([y, x]), [['dist[y][x]', -1]]);
        (dist[y] ?? [])[x] = d + 1;
        t.emit('set', 17, `${at(y, x)} is ${S(d + 1)} step(s) from its nearest 1.`, pic([y, x]), [['dist[y][x]', d + 1]]);
        queue.push([y, x]);
        t.emit('enqueue', 18, `Queue ${at(y, x)}.`, pic([y, x]), [['queue', queue.length]]);
      }
    }
    t.emit('return', 22, 'Every cell has its distance to the nearest 1.', pic(), [['dist', dist.map((row) => row.join(' ')).join(' / ')]]);
    return dist;
  },
  oracle({ grid }) {
    // Straight from the definition: the smallest |r1 − r2| + |c1 − c2| over all cells holding 1.
    const ones: P[] = [];
    grid.forEach((row, r) => row.forEach((v, c) => { if (v === 1) ones.push([r, c]); }));
    return grid.map((row, r) => row.map((_, c) => Math.min(...ones.map(([y, x]) => Math.abs(y - r) + Math.abs(x - c)))));
  },
  format: (o) => o.map((row) => row.join(' ')).join('\n'),
  teaching: {
    statement: 'A grid holds 0s and 1s, with at least one 1. For every cell, find how far it is from the nearest cell that holds 1, where the distance between two cells is the difference in rows plus the difference in columns. Return the table of distances.',
    inputFormat: 'A grid of 0s and 1s, one row per line, up to 5 × 5, with at least one 1.',
    outputFormat: 'A grid of the same size: each cell\'s distance to its nearest 1 (cells holding 1 get 0).',
    intuition: 'Instead of asking every 0 "where is your nearest 1?", let every 1 shout at once. The sound spreads one cell per step in all four directions; the first time it reaches a cell, the number of steps is that cell\'s distance, because no other 1 could have got there sooner.',
    bruteForce: 'Run a BFS from each cell, ring by ring with fresh marks, and stop at the first ring that contains a 1. The ring number is the distance. Correct, but every cell searches the grid again: O((R × C)²). (Comparing every cell with every 1 by the formula is the same cost.)',
    optimal: 'Multi-source BFS: give every 1 distance 0 and queue them all, then expand the queue; each unreached neighbour gets its parent\'s distance plus one and joins the queue. Every cell is reached once, by its nearest 1: O(R × C).',
    edgeCases: ['A grid of only 1s: every distance is 0.', 'A single 1 in a corner: the far corner gets rows + cols − 2.', 'A 1 × 1 grid holding 1.', 'Several 1s at equal distance from a cell give the same answer whichever reaches it first.'],
    mistakes: ['Starting a BFS from each 1 separately and overwriting distances, which can leave larger values.', 'Using a stack instead of a queue, which breaks the ring order.', 'Forgetting to give the 1s distance 0 before the search starts, so they get re-visited.'],
    hints: ['Is it easier to search from each 0 or from all the 1s together?', 'Why is the first time BFS reaches a cell always the shortest way there?', 'What starting distance should every 1 have?'],
    interview: 'Point out the flip: from many targets to all cells at once is one multi-source BFS. Note that with no walls BFS distance equals Manhattan distance, give O(R × C) time and space, and mention the two-pass dynamic-programming alternative (top-left then bottom-right).',
  },
  examples: [
    { name: 'Two 1s share the work', raw: { grid: '0 0 0 1\n0 1 0 0\n0 0 0 0' }, why: 'The left half is nearest to (1,1) and the right edge to (0,3); the result is 2 1 1 0 / 1 0 1 1 / 2 1 2 2.' },
    { name: 'Single cell', raw: { grid: '1' }, why: 'The smallest grid: its only cell is a 1, so the answer is 0.' },
    { name: 'All ones', raw: { grid: '1 1\n1 1' }, why: 'Every cell is its own nearest 1: all distances are 0.' },
    { name: 'One 1 in the corner', raw: { grid: '0 0 0\n0 0 0\n0 0 1' }, why: 'Distances grow diagonally away from (2,2) up to 4 at (0,0).' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 5);
    const cols = randInt(rand, 1, 5);
    const p = rand() < 0.3 ? 0.1 : 0.2 + rand() * 0.5;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? 1 : 0)));
    (g[randInt(rand, 0, rows - 1)] ?? [])[randInt(rand, 0, cols - 1)] = 1;
    return { grid: g.map((row) => row.join(' ')).join('\n') };
  },
};

// ───────────────────────────── 387 Surrounded Regions ─────────────────────────────

interface Board {
  readonly board: string[][];
}

const onBorder = (r: number, c: number, rows: number, cols: number) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
const surFn = N(1, 'Declares solve, which returns the board with every fully enclosed O turned into X.', 'The playground and the tests call solve with the board of X and O.', 'board is an array of rows of single characters; the listing changes only its own copy.', 'Returning a new board leaves the input exactly as it was typed.', 'Capturing enclosed areas: Go stones, sealed rooms, flood barriers.');
const surSize = N(2, 'Reads the number of rows and columns.', 'The border is row 0, column 0, the last row and the last column.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');
const surCopy = N(3, 'Copies the board into b, the board that will be returned.', 'Captured cells are written into the copy while the original stays readable.', 'row.slice() copies each row of characters.', 'Changing the input directly would save memory but surprise the caller.', 'Working copies before an in-place change.');

const surBrute: Approach<Board, string[][]> = {
  key: 'brute',
  name: 'Search from every O for a way to the border',
  idea: 'For each O, run its own BFS through neighbouring Os with fresh marks and stop as soon as it reaches a border cell. An O whose search never reaches the border is enclosed and becomes X in the copy. Every O of a region repeats the same search, so the cost is O((R × C)²).',
  listing: `function solve({ board }) {
  const rows = board.length, cols = board[0].length;
  const b = board.map((row) => row.slice());
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c] !== 'O') continue;
      const seen = board.map((row) => row.map(() => false));
      seen[r][c] = true;
      const queue = [[r, c]];
      let escapes = false;
      while (queue.length > 0 && !escapes) {
        const [y, x] = queue.shift();
        if (y === 0 || x === 0 || y === rows - 1 || x === cols - 1) escapes = true;
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && board[ny][nx] === 'O' && !seen[ny][nx]) {
            seen[ny][nx] = true;
            queue.push([ny, nx]);
          }
        }
      }
      if (!escapes) b[r][c] = 'X';
    }
  }
  return b;
}`,
  syntaxLines: [18, 19, 20, 22, 23, 25],
  notes: [
    surFn,
    surSize,
    surCopy,
    N(4, 'Walks the rows from top to bottom.', 'Every O gets its own search.', 'Together with the next line, a scan of every cell.', 'The order does not matter: each search reads the original board.', 'Visiting every cell of a grid.'),
    N(5, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(6, 'Skips cells that hold X.', 'Only an O can be captured, and only Os are searched from.', 'continue moves on when the cell is not O; it reads the original board.', 'Reading b instead would let earlier captures change later searches.', 'Filtering the start points of a search.'),
    N(7, 'Makes fresh marks for this O\'s search.', 'Each search starts clean, so earlier searches cannot block it.', 'A new table of false values every time: the repeated cost of this approach.', 'Sharing one table across searches is the step towards the optimal idea.', 'Independent searches that must not affect each other.'),
    N(8, 'Marks the starting O seen.', 'Its neighbours must not queue it again.', 'Sets seen[r][c] to true.', 'Mark-on-enqueue, like every other cell of the search.', 'Seeding a breadth-first search.'),
    N(9, 'Starts the queue with this O.', 'The search spreads over its region of Os from here.', 'Each entry is a [row, column] pair.', 'A stack would reach the same cells in another order.', 'Seeding a BFS on a grid.'),
    N(10, 'Assumes no way to the border has been found yet.', 'It flips to true at the first border cell reached.', 'A boolean flag set to false.', 'Counting border cells reached would also work, but one is enough.', 'Search-with-early-exit flags.'),
    N(11, 'Keeps searching while Os wait and no border cell is known.', 'One border cell proves the region is not enclosed, so the search stops early.', 'Both conditions are checked before each round.', 'Running the search to the end gives the same answer, more slowly.', 'Early-exit searches.'),
    N(12, 'Takes the oldest waiting O.', 'Its position and neighbours are checked next.', 'shift removes the front; destructuring names its row and column.', 'A head index avoids shift\'s cost on big boards.', 'Taking the next item in a BFS.'),
    N(13, 'Checks whether this O lies on the border.', 'A region that touches the border is not surrounded on all sides.', 'Row 0 or the last row, column 0 or the last column.', 'Checking neighbours for being off the board is an equivalent test.', 'Boundary tests on grids.'),
    N(14, 'Looks at the four cells beside it.', 'Os connect only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Diagonal touches do not join regions in this problem.', 'Grid neighbour enumeration.'),
    N(15, 'Keeps neighbours inside the board that are O and not seen in this search.', 'Only Os belong to the region, and seen cells are already queued.', 'Bounds first, then the character, then the mark.', 'The order of the && tests matters so nothing is read out of range.', 'Grid neighbour tests.'),
    N(16, 'Marks the neighbour seen.', 'So it is queued only once in this search.', 'Sets its mark to true.', 'Same mark-on-enqueue rule as the starting O.', 'Mark-on-enqueue in BFS.'),
    N(17, 'Queues the neighbour.', 'The region may reach the border through it.', 'push adds it at the back.', 'Pushing to a stack would give a depth-first search with the same answer.', 'Growing a search frontier.'),
    N(21, 'Captures this O if its search never reached the border.', 'It is enclosed by X on every side.', 'Writes X into the copy b, not into board.', 'Writing into board would change what later searches see.', 'Deciding a cell from the result of a search.'),
    N(24, 'Returns the board with the enclosed Os captured.', 'Every O was decided by its own search.', 'The copy built above.', 'Returning only the count of captures would answer a different question.', 'Returning a transformed grid.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Up to R × C Os each run a BFS that can visit up to R × C cells; each search has its own marks and queue the size of the board.' },
  run({ board }, t) {
    const rows = board.length;
    const cols = board[0]?.length ?? 0;
    const b = board.map((row) => row.slice());
    let seen = board.map((row) => row.map(() => false));
    let queue: P[] = [];
    const pic = (cur: P | null = null) =>
      cellViz(b, { tone: (v, r, c) => (v === 'X' ? (board[r]?.[c] === 'O' ? 'muted' : 'off') : seen[r]?.[c] === true ? 'done' : 'on'), current: cur, waiting: queue });
    t.emit('size', 2, `The board is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('copy', 3, 'b starts as a copy of the board.', pic(), [['b', 'copy of board']]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 4, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 5, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        if (board[r]?.[c] !== 'O') {
          t.emit('skip', 6, `${at(r, c)} is X: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        t.emit('o', 6, `${at(r, c)} is O: is it enclosed?`, pic([r, c]), [['r', r], ['c', c]]);
        seen = board.map((row) => row.map(() => false));
        queue = [];
        t.emit('fresh', 7, `Fresh marks for the search from ${at(r, c)}.`, pic([r, c]), [['seen', 'all false']]);
        (seen[r] ?? [])[c] = true;
        t.emit('mark', 8, `Mark ${at(r, c)} seen.`, pic([r, c]), [['seen[r][c]', true]]);
        queue = [[r, c]];
        t.emit('queue', 9, `The queue starts with ${at(r, c)}.`, pic([r, c]), [['queue', 1]]);
        let escapes = false;
        t.emit('flag', 10, 'No way to the border found yet.', pic([r, c]), [['escapes', false]]);
        for (;;) {
          t.emit('loop', 11, escapes ? 'A border cell was reached: stop this search.' : queue.length > 0 ? `${S(queue.length)} O(s) wait in the queue.` : 'The queue is empty and no border cell was reached.', pic(), [['queue', queue.length], ['escapes', escapes]]);
          if (queue.length === 0 || escapes) break;
          const [y, x] = queue.shift() ?? [0, 0];
          t.emit('dequeue', 12, `Take ${at(y, x)} from the front.`, pic([y, x]), [['y', y], ['x', x]]);
          if (onBorder(y, x, rows, cols)) escapes = true;
          t.emit('border', 13, escapes ? `${at(y, x)} is on the border: this region is not enclosed.` : `${at(y, x)} is not on the border.`, pic([y, x]), [['escapes', escapes]]);
          const hits = ROT4(y, x).filter(([ny, nx]) => inside(ny, nx, rows, cols) && board[ny]?.[nx] === 'O' && seen[ny]?.[nx] !== true);
          t.emit('around', 14, hits.length === 0 ? `No unseen O beside ${at(y, x)}.` : `Unseen O beside ${at(y, x)}: ${hits.map(([a, z]) => at(a, z)).join(', ')}.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [ny, nx] of hits) {
            t.emit('found', 15, `${at(ny, nx)} is an O inside the board, not seen yet.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            (seen[ny] ?? [])[nx] = true;
            t.emit('mark', 16, `Mark ${at(ny, nx)} seen.`, pic([ny, nx]), [['seen', 'updated']]);
            queue.push([ny, nx]);
            t.emit('enqueue', 17, `Queue ${at(ny, nx)}.`, pic([ny, nx]), [['queue', queue.length]]);
          }
        }
        if (!escapes) (b[r] ?? [])[c] = 'X';
        t.emit('decide', 21, escapes ? `${at(r, c)} can reach the border: it stays O.` : `${at(r, c)} is enclosed: it becomes X.`, pic([r, c]), [['b[r][c]', b[r]?.[c] ?? '']]);
      }
    }
    seen = board.map((row) => row.map(() => false));
    queue = [];
    t.emit('return', 24, 'Every O has been decided.', pic(), [['b', b.map((row) => row.join('')).join(' / ')]]);
    return b;
  },
};

export const surroundedRegions: AlgorithmDef<Board, string[][]> = {
  id: 'surrounded-regions',
  title: 'Surrounded Regions',
  source: credit(232, 'Surrounded Regions', 387, 'surrounded-regions'),
  family: 'graph',
  catalogueIds: ['t0232'],
  fields: [{ name: 'board', label: 'Board', hint: 'One row per line, using X and O. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width, only X and O. (The original allows up to 300 × 300.)',
  parse(raw) {
    const g = charGridOf(raw['board'], 'board', { maxR: 5, maxC: 5, alphabet: 'XO' });
    return g.ok ? { ok: true, input: { board: g.input } } : g;
  },
  optimalName: 'Mark every O joined to the border first, capture the rest',
  approaches: [surBrute],
  listing: `function solve({ board }) {
  const rows = board.length, cols = board[0].length;
  const b = board.map((row) => row.slice());
  const safe = b.map((row) => row.map(() => false));
  const stack = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const edge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      if (edge && b[r][c] === 'O') {
        safe[r][c] = true;
        stack.push([r, c]);
      }
    }
  }
  while (stack.length > 0) {
    const [r, c] = stack.pop();
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y >= 0 && y < rows && x >= 0 && x < cols && b[y][x] === 'O' && !safe[y][x]) {
        safe[y][x] = true;
        stack.push([y, x]);
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (b[r][c] === 'O' && !safe[r][c]) b[r][c] = 'X';
    }
  }
  return b;
}`,
  syntaxLines: [12, 13, 14, 21, 22, 23, 27, 28, 30],
  notes: [
    surFn,
    surSize,
    surCopy,
    N(4, 'Makes one "safe" mark per cell, all false.', 'An O joined to the border is safe; every O left unmarked is enclosed.', 'A table of false values the same shape as the board.', 'Writing a temporary letter such as S into the board saves the table but is easy to forget to undo.', 'Visited tables in grid searches.'),
    N(5, 'Starts an empty stack for a search with many starting cells.', 'Every O on the border is a start, all in one search.', 'An array used as a stack of [row, column] pairs.', 'A queue gives the same set of safe cells in a different order.', 'Multi-source depth-first search.'),
    N(6, 'Walks the rows to find the border Os.', 'Every border cell must be checked.', 'Together with the next line, a scan of every cell.', 'Looping over the four edges only is faster but longer to write.', 'Seeding a multi-source search.'),
    N(7, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(8, 'Works out whether this cell is on the border.', 'An O on the border can never be enclosed.', 'First row, first column, last row or last column.', 'A helper function would name the test; inline keeps it visible.', 'Boundary tests on grids.'),
    N(9, 'Keeps border cells that hold O.', 'X cells on the border protect nothing.', 'Both tests must hold.', 'Testing O first would read the same cells; the order does not matter here.', 'Filtering start points.'),
    N(10, 'Marks the border O safe.', 'It touches the border, and it must not be pushed twice.', 'Sets its mark to true.', 'Mark-on-push, like every other cell.', 'Seeding a search.'),
    N(11, 'Pushes it as a starting point.', 'Os joined to it are safe too.', 'push adds it on top of the stack.', 'Recursion would do the same with the call stack.', 'Seeding a multi-source DFS.'),
    N(15, 'Repeats while safe Os wait to spread their safety.', 'An empty stack means every O joined to the border is marked.', 'Checked before each round.', 'A queue here would be BFS with the same result.', 'The main loop of an iterative DFS.'),
    N(16, 'Takes the most recently pushed O.', 'Its O neighbours are joined to the border through it.', 'pop removes the top; destructuring names its row and column.', 'Order does not matter: only the set of safe cells is used.', 'Taking the next item in a DFS.'),
    N(17, 'Looks at the four cells beside it.', 'Os connect only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Diagonal touches do not join regions in this problem.', 'Grid neighbour enumeration.'),
    N(18, 'Keeps neighbours inside the board that are O and not yet safe.', 'Those Os reach the border through the current cell.', 'Bounds first, then the character, then the mark.', 'The order of the && tests matters so nothing is read out of range.', 'Grid neighbour tests.'),
    N(19, 'Marks the neighbour safe.', 'It is joined to the border, so it must stay O.', 'Sets its mark to true.', 'Marking now keeps it off the stack a second time.', 'Mark-on-push in depth-first search.'),
    N(20, 'Pushes it so its own neighbours are reached too.', 'The chain to the border may continue through it.', 'push adds it on top of the stack.', 'A queue would reach the same cells.', 'Growing a search frontier.'),
    N(24, 'Walks the rows once more.', 'Every O must be checked for being safe.', 'Same row-major order.', 'Any order works for this final pass.', 'Visiting every cell of a grid.'),
    N(25, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols checks.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(26, 'Turns every O that is not safe into X.', 'Such an O has no path to the border: it is surrounded.', 'O and unmarked: write X into b.', 'Writing during the search instead would be harder to get right.', 'Capturing the complement of a search.'),
    N(29, 'Returns the board with enclosed regions captured.', 'Every O is now either safe or turned into X.', 'The copy b, now holding the captures.', 'Nothing else needs computing.', 'Returning a transformed grid.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'The two scans read every cell once, and each O is pushed at most once and checks four neighbours; the marks and the stack are the size of the board.' },
  run({ board }, t) {
    const rows = board.length;
    const cols = board[0]?.length ?? 0;
    const b = board.map((row) => row.slice());
    const safe = b.map((row) => row.map(() => false));
    const stack: P[] = [];
    const pic = (cur: P | null = null) =>
      cellViz(b, { tone: (v, r, c) => (v === 'X' ? (board[r]?.[c] === 'O' ? 'muted' : 'off') : safe[r]?.[c] === true ? 'done' : 'on'), current: cur, waiting: stack, waitingLabel: 'on the stack' });
    t.emit('size', 2, `The board is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('copy', 3, 'b starts as a copy of the board.', pic(), [['b', 'copy of board']]);
    t.emit('safe', 4, 'No O is known to be safe yet.', pic(), [['safe', 'all false']]);
    t.emit('stack', 5, 'The stack starts empty; border Os will fill it.', pic(), [['stack', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 6, `Look for border Os in row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 7, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const edge = onBorder(r, c, rows, cols);
        t.emit('edge', 8, edge ? `${at(r, c)} is on the border.` : `${at(r, c)} is inside, not on the border.`, pic([r, c]), [['edge', edge]]);
        const o = b[r]?.[c] === 'O';
        t.emit('test', 9, edge && o ? `${at(r, c)} is a border O: it is safe.` : edge ? `${at(r, c)} is a border X: nothing to start.` : `${at(r, c)} is not a starting point.`, pic([r, c]), [['b[r][c]', b[r]?.[c] ?? '']]);
        if (edge && o) {
          (safe[r] ?? [])[c] = true;
          t.emit('mark', 10, `Mark ${at(r, c)} safe.`, pic([r, c]), [['safe[r][c]', true]]);
          stack.push([r, c]);
          t.emit('push', 11, `Push ${at(r, c)}.`, pic([r, c]), [['stack', stack.length]]);
        }
      }
    }
    for (;;) {
      t.emit('loop', 15, stack.length > 0 ? `${S(stack.length)} safe O(s) wait to spread.` : 'The stack is empty: every O joined to the border is marked safe.', pic(), [['stack', stack.length]]);
      if (stack.length === 0) break;
      const [r, c] = stack.pop() ?? [0, 0];
      t.emit('pop', 16, `Pop ${at(r, c)}.`, pic([r, c]), [['r', r], ['c', c]]);
      const hits = ROT4(r, c).filter(([y, x]) => inside(y, x, rows, cols) && b[y]?.[x] === 'O' && safe[y]?.[x] !== true);
      t.emit('around', 17, hits.length === 0 ? `No unmarked O beside ${at(r, c)}.` : `Unmarked O beside ${at(r, c)}: ${hits.map(([a, z]) => at(a, z)).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of hits) {
        t.emit('found', 18, `${at(y, x)} is an O joined to the border through ${at(r, c)}.`, pic([y, x]), [['y', y], ['x', x]]);
        (safe[y] ?? [])[x] = true;
        t.emit('mark', 19, `Mark ${at(y, x)} safe.`, pic([y, x]), [['safe[y][x]', true]]);
        stack.push([y, x]);
        t.emit('push', 20, `Push ${at(y, x)}.`, pic([y, x]), [['stack', stack.length]]);
      }
    }
    for (let r = 0; r < rows; r++) {
      t.emit('row', 24, `Capture pass, row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 25, `Check the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const v = b[r]?.[c];
        const take = v === 'O' && safe[r]?.[c] !== true;
        if (take) (b[r] ?? [])[c] = 'X';
        t.emit('capture', 26, v === 'X' ? `${at(r, c)} is already X.` : take ? `${at(r, c)} is an O with no path to the border: it becomes X.` : `${at(r, c)} is a safe O: it stays.`, pic([r, c]), [['b[r][c]', b[r]?.[c] ?? '']]);
      }
    }
    t.emit('return', 29, 'Every enclosed O has been captured.', pic(), [['b', b.map((row) => row.join('')).join(' / ')]]);
    return b;
  },
  oracle({ board }) {
    // Recursive flood from each border O records the safe cells; every other O becomes X.
    const rows = board.length;
    const cols = board[0]?.length ?? 0;
    const keep = new Set<string>();
    const go = (y: number, x: number): void => {
      if (!inside(y, x, rows, cols) || board[y]?.[x] !== 'O' || keep.has(`${S(y)},${S(x)}`)) return;
      keep.add(`${S(y)},${S(x)}`);
      go(y + 1, x);
      go(y - 1, x);
      go(y, x + 1);
      go(y, x - 1);
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (onBorder(r, c, rows, cols)) go(r, c);
    return board.map((row, r) => row.map((v, c) => (v === 'O' && !keep.has(`${S(r)},${S(c)}`) ? 'X' : v)));
  },
  format: (o) => o.map((row) => row.join(' ')).join('\n'),
  teaching: {
    statement: 'A board is a grid of X and O. A group of Os joined up, down, left or right is captured when none of its cells lies on the edge of the board: every captured O turns into X. Return the board after all such groups are captured.',
    inputFormat: 'A grid of X and O, one row per line, up to 5 × 5.',
    outputFormat: 'The board after capturing: same size, enclosed Os replaced by X.',
    intuition: 'Asking each group "are you enclosed?" is hard; asking "who can reach the edge?" is easy. Start from every O on the border and flood through neighbouring Os: everything the flood touches is safe. Any O the flood never reaches is walled in, so it is captured.',
    bruteForce: 'For each O, run a BFS through Os with fresh marks and stop at the first border cell. An O whose search never reaches the border becomes X in a copy. Correct, but every O of a big region repeats the same search: O((R × C)²).',
    optimal: 'Push every border O onto one stack (multi-source DFS) and mark everything reachable as safe. Then one pass turns every unsafe O into X. Each cell is handled a constant number of times: O(R × C).',
    edgeCases: ['A board with one row or one column: every cell is on the border, so nothing changes.', 'A board of only X: nothing changes.', 'An O group touching the border at a single cell is safe as a whole.', 'Two O groups touching only at a corner are separate groups.'],
    mistakes: ['Capturing while searching and then reading the changed board in later searches.', 'Treating diagonal neighbours as joined.', 'Forgetting the last row or last column when seeding the border cells.', 'Searching from the inside out per group, which is correct but much slower.'],
    hints: ['Which Os can certainly never be captured?', 'If an O is safe, what about the Os beside it?', 'After you know every safe O, what is left to do?'],
    interview: 'Name the trick, "flood from the boundary", and the tool, a multi-source DFS or BFS. Point out that it is the same pattern as number of enclaves, mention union-find with a virtual border node as an alternative, and give O(R × C) time and space.',
  },
  examples: [
    { name: 'Two groups captured', raw: { board: 'X X X X X\nX O O X X\nX X O X O\nX O X X O\nX X X O X' }, why: 'The bend (1,1), (1,2), (2,2) and the lone (3,1) are walled in and become X; the Os on the right and bottom edges stay.' },
    { name: 'All O', raw: { board: 'O O\nO O' }, why: 'Every cell is on the border, so nothing is captured.' },
    { name: 'Single X', raw: { board: 'X' }, why: 'The smallest board, with no O at all.' },
    { name: 'A corridor to the edge', raw: { board: 'X X X X\nX O O X\nX X O X\nX X O X' }, why: 'The inner Os reach the bottom edge through (3,2), so they all stay O.' },
  ],
  generate: (rand) => ({ board: randomGrid(rand, { maxR: 5, maxC: 5, values: ['X', 'O'], weights: [2, rand() < 0.5 ? 1 : 2] }) }),
};

// ───────────────────────────── 388 Number of distinct islands ─────────────────────────────

const distFn = N(1, 'Declares solve, which returns how many different island shapes the map holds.', 'The playground and the tests call solve with the map of land and water.', 'grid is an array of rows of 1 (land) and 0 (water); it is only read.', 'Keeping marks in a separate table leaves the map exactly as it was typed.', 'Shape matching: repeated patterns in images, duplicate pieces, tiling.');
const distSize = N(2, 'Reads the number of rows and columns.', 'Every neighbour has to be checked against the edges of the map.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');
const distSeen = N(3, 'Makes one "visited" mark per cell, all false.', 'Each land cell must belong to exactly one island.', 'A table of false values the same shape as the map.', 'Writing 0 into the map would save the table but destroy the input.', 'Visited tables in grid searches.');

const distBrute: Approach<Land, number> = {
  key: 'brute',
  name: 'Collect every island, then compare each with all the earlier ones',
  idea: 'Flood each island and keep its cells in the order they were found. Then, for each island, compare it with every earlier island: two islands match when they have the same size and every cell of one, shifted by the gap between their first cells, is a cell of the other. Count the islands that match none before them. With K islands of up to A cells this is O(K² × A²) comparisons.',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const islands = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      seen[r][c] = true;
      const cells = [[r, c]];
      for (let i = 0; i < cells.length; i++) {
        const [y, x] = cells[i];
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            cells.push([ny, nx]);
          }
        }
      }
      islands.push(cells);
    }
  }
  const same = (a, b) => {
    if (a.length !== b.length) return false;
    const dy = b[0][0] - a[0][0], dx = b[0][1] - a[0][1];
    return a.every(([y, x]) => b.some(([v, w]) => v === y + dy && w === x + dx));
  };
  let distinct = 0;
  for (let i = 0; i < islands.length; i++) {
    let repeat = false;
    for (let j = 0; j < i; j++) {
      if (same(islands[i], islands[j])) repeat = true;
    }
    if (!repeat) distinct++;
  }
  return distinct;
}`,
  syntaxLines: [16, 17, 18, 20, 21, 26, 32, 34, 36],
  notes: [
    distFn,
    distSize,
    distSeen,
    N(4, 'Starts the list of islands, each a list of its cells.', 'Every island is kept so it can be compared with the others later.', 'An array that gets one array of [row, column] pairs per island.', 'Turning each island into a string at once is the optimal idea.', 'Collecting groups for a later pass.'),
    N(5, 'Walks the rows from top to bottom.', 'Every cell must be looked at so that no island is missed.', 'Together with the next line, a row-major scan.', 'Row-major order also fixes which cell of an island is found first.', 'Visiting every cell of a grid.'),
    N(6, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(7, 'Skips water and land that an earlier flood already took.', 'Only unvisited land starts a new island.', 'continue jumps to the next cell when either test holds.', 'Checking the mark here stops an island being collected twice.', 'Filtering the start points of a search.'),
    N(8, 'Marks the first cell of the island visited.', 'Its neighbours must not add it again.', 'Sets seen[r][c] to true.', 'Mark-on-enqueue keeps every cell in the list once.', 'Seeding a breadth-first search.'),
    N(9, 'Starts the island\'s cell list with that first cell.', 'The list is both the BFS queue and the record of the island.', 'An array of [row, column] pairs.', 'Using the list as the queue saves a second array.', 'BFS where the queue is also the result.'),
    N(10, 'Walks the list while it is still growing.', 'New cells are appended during the walk and must be expanded too.', 'i moves forward; cells.length is read fresh each round.', 'A shift-based queue would empty the list, losing the island.', 'Array-backed queues.'),
    N(11, 'Reads the next cell of the island.', 'Its land neighbours belong to the same island.', 'Destructuring names its row and column.', 'Nothing is removed, so the list keeps the whole island.', 'Taking the next item in a BFS.'),
    N(12, 'Looks at the four cells beside it.', 'Land connects only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'The fixed order makes equal shapes list their cells in the same order.', 'Grid neighbour enumeration.'),
    N(13, 'Keeps neighbours inside the map that are unvisited land.', 'Only those are new cells of this island.', 'Bounds first, so grid[ny][nx] is never read out of range.', 'The order of the && tests matters for exactly that reason.', 'Grid neighbour tests.'),
    N(14, 'Marks the neighbour visited.', 'No other cell may add it again.', 'Sets its mark to true.', 'Same mark-on-enqueue rule as the first cell.', 'Mark-on-enqueue in BFS.'),
    N(15, 'Adds the neighbour to the island\'s cell list.', 'It will be expanded later in the same walk.', 'push appends it at the end.', 'A Set of cells would lose the useful first-cell order.', 'Growing a search frontier.'),
    N(19, 'Saves the finished island.', 'Its shape is compared with every other island later.', 'push adds the whole cell list.', 'Comparing straight away against earlier islands would merge the two passes.', 'Collecting groups for a later pass.'),
    N(22, 'Defines same(a, b), which tells whether two islands have the same shape.', 'Two islands match when one is the other moved without turning or flipping.', 'An arrow function taking two cell lists.', 'A canonical string per island makes this check a single string comparison.', 'Shape equality under translation.'),
    N(23, 'Rejects islands of different sizes at once.', 'A different cell count can never be the same shape.', 'Compares the two list lengths.', 'A cheap test that saves the expensive one below.', 'Quick rejection before a full comparison.'),
    N(24, 'Works out the shift that would move a onto b.', 'Both lists start with their top-left-first cell, found by the same scan order.', 'Subtracts the first cells\' rows and columns.', 'Shifting both islands to start at (0, 0) gives the same result.', 'Aligning two shapes by a reference point.'),
    N(25, 'Checks that every shifted cell of a is a cell of b.', 'Same size plus every cell matched means the two shapes are equal.', 'every over a, some over b: a nested scan of both lists.', 'Putting b\'s cells in a Set would make each lookup O(1).', 'Set inclusion by brute search.'),
    N(27, 'Starts the count of distinct shapes at zero.', 'An island counts only if no earlier island has its shape.', 'A plain counter.', 'Counting the first island of each shape gives each shape exactly once.', 'Counting distinct items.'),
    N(28, 'Takes each island in the order it was found.', 'Each must be checked against all the islands before it.', 'i runs over the saved islands.', 'Checking against later islands instead would also work, counting last copies.', 'Pairwise comparison loops.'),
    N(29, 'Assumes this island\'s shape is new.', 'The inner loop proves otherwise if an earlier island matches.', 'A flag set to false.', 'Breaking out of the inner loop on a match would save a few checks.', 'Assume-then-disprove checks.'),
    N(30, 'Walks every earlier island.', 'Any one of them could have the same shape.', 'j runs from 0 to i − 1.', 'Only earlier islands matter, so each pair is compared once.', 'Comparing each item with the items before it.'),
    N(31, 'Marks the island as a repeat if it matches island j.', 'Its shape was already counted at that earlier island.', 'Calls same and sets the flag on a match.', 'Stopping at the first match is a small speed-up.', 'Duplicate detection.'),
    N(33, 'Counts the island if no earlier island matched.', 'It is the first island with this shape.', 'Adds one when repeat is still false.', 'Counting first copies gives each shape exactly once.', 'Counting distinct items.'),
    N(35, 'Returns the number of distinct shapes.', 'Every shape was counted once, at its first island.', 'The counter built above.', 'Returning the shapes themselves would need the cell lists too.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(K² × A²)', space: 'O(R × C)', reason: 'Flooding the map costs O(R × C); then each of the K islands is compared with every earlier one, and each comparison of two islands of A cells scans one list for every cell of the other. All islands together hold at most R × C cells.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen = grid.map((row) => row.map(() => false));
    const owner = grid.map((row) => row.map(() => 0));
    const islands: P[][] = [];
    let wait: P[] = [];
    const pic = (cur: P | null = null, label = 'cells of this island') =>
      cellViz(grid, {
        text: (v, r, c) => (v !== 1 ? '·' : seen[r]?.[c] === true ? `#${S(owner[r]?.[c] ?? 0)}` : '1'),
        tone: (v, r, c) => (v !== 1 ? 'off' : seen[r]?.[c] === true ? 'done' : 'on'),
        current: cur,
        waiting: wait,
        waitingLabel: label,
      });
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('marks', 3, 'No land cell has been visited yet.', pic(), [['seen', 'all false']]);
    t.emit('islands', 4, 'No island collected yet.', pic(), [['islands', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 5, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 6, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1 || seen[r]?.[c] === true) {
          t.emit('skip', 7, grid[r]?.[c] !== 1 ? `${at(r, c)} is water: skip it.` : `${at(r, c)} already belongs to island #${S(owner[r]?.[c] ?? 0)}: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        const id = islands.length + 1;
        t.emit('start', 7, `${at(r, c)} is unvisited land: island #${S(id)} starts here.`, pic([r, c]), [['r', r], ['c', c]]);
        (seen[r] ?? [])[c] = true;
        (owner[r] ?? [])[c] = id;
        t.emit('mark', 8, `Mark ${at(r, c)} visited.`, pic([r, c]), [['seen[r][c]', true]]);
        const cells: P[] = [[r, c]];
        wait = cells;
        t.emit('cells', 9, `Island #${S(id)} starts with ${at(r, c)}.`, pic([r, c]), [['cells', 1]]);
        for (let i = 0; ; i++) {
          t.emit('loop', 10, i < cells.length ? `Cell ${S(i)} of ${S(cells.length)} in the list.` : `All ${S(cells.length)} cell(s) of island #${S(id)} are expanded.`, pic(), [['i', i], ['cells', cells.length]]);
          if (i >= cells.length) break;
          const [y, x] = cells[i] ?? [0, 0];
          t.emit('take', 11, `Expand ${at(y, x)}.`, pic([y, x]), [['y', y], ['x', x]]);
          const hits = ROT4(y, x).filter(([ny, nx]) => inside(ny, nx, rows, cols) && grid[ny]?.[nx] === 1 && seen[ny]?.[nx] !== true);
          t.emit('around', 12, hits.length === 0 ? `No unvisited land beside ${at(y, x)}.` : `Unvisited land beside ${at(y, x)}: ${hits.map(([a, b]) => at(a, b)).join(', ')}.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [ny, nx] of hits) {
            t.emit('test', 13, `${at(ny, nx)} is inside the map, land, and unvisited.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            (seen[ny] ?? [])[nx] = true;
            (owner[ny] ?? [])[nx] = id;
            t.emit('mark', 14, `Mark ${at(ny, nx)} visited.`, pic([ny, nx]), [['seen[ny][nx]', true]]);
            cells.push([ny, nx]);
            t.emit('push', 15, `${at(ny, nx)} joins island #${S(id)}.`, pic([ny, nx]), [['cells', cells.length]]);
          }
        }
        islands.push(cells);
        t.emit('save', 19, `Save island #${S(id)}: ${S(cells.length)} cell(s).`, pic(), [['islands', islands.length]]);
        wait = [];
      }
    }
    t.emit('define', 22, 'Define same(a, b): equal size, and every cell of a shifted onto b.', pic(), []);
    let distinct = 0;
    t.emit('init', 27, `${S(islands.length)} island(s) collected. Now count the distinct shapes.`, pic(), [['distinct', 0]]);
    for (let i = 0; i < islands.length; i++) {
      const a = islands[i] ?? [];
      const [ar, ac] = a[0] ?? [0, 0];
      wait = a;
      t.emit('i', 28, `Is island #${S(i + 1)} a shape seen before?`, pic([ar, ac], 'island being checked'), [['i', i]]);
      let repeat = false;
      t.emit('assume', 29, 'Assume its shape is new until an earlier island matches it.', pic([ar, ac], 'island being checked'), [['repeat', false]]);
      if (i === 0) t.emit('j', 30, 'It is the first island: there is nothing earlier to compare with.', pic([ar, ac], 'island being checked'), [['i', i]]);
      for (let j = 0; j < i; j++) {
        const b = islands[j] ?? [];
        const [br, bc] = b[0] ?? [0, 0];
        wait = b;
        t.emit('j', 30, `Compare island #${S(i + 1)} with island #${S(j + 1)}.`, pic([ar, ac], 'earlier island'), [['j', j]]);
        const sizes = a.length === b.length;
        t.emit('size', 23, sizes ? `Both have ${S(a.length)} cell(s).` : `Sizes differ (${S(a.length)} and ${S(b.length)}): not the same shape.`, pic([ar, ac], 'earlier island'), [['a.length', a.length], ['b.length', b.length]]);
        let match = false;
        if (sizes) {
          const dy = br - ar;
          const dx = bc - ac;
          t.emit('shift', 24, `Shift by (${S(dy)}, ${S(dx)}) moves ${at(ar, ac)} onto ${at(br, bc)}.`, pic([ar, ac], 'earlier island'), [['dy', dy], ['dx', dx]]);
          const miss = a.find(([y, x]) => !b.some(([v, w]) => v === y + dy && w === x + dx));
          match = miss === undefined;
          t.emit('every', 25, match ? 'Every shifted cell lands on a cell of the earlier island: same shape.' : `Shifted, ${at(miss?.[0] ?? 0, miss?.[1] ?? 0)} lands on no cell of the earlier island: different shapes.`, pic([ar, ac], 'earlier island'), [['same', match]]);
        }
        if (match) repeat = true;
        t.emit('match', 31, match ? `Island #${S(i + 1)} repeats the shape of island #${S(j + 1)}.` : `No match with island #${S(j + 1)}.`, pic([ar, ac], 'earlier island'), [['repeat', repeat]]);
      }
      if (!repeat) distinct++;
      wait = a;
      t.emit('count', 33, repeat ? `Island #${S(i + 1)} is a repeat: not counted.` : `Island #${S(i + 1)} has a new shape: distinct = ${S(distinct)}.`, pic([ar, ac], 'island being checked'), [['distinct', distinct]]);
    }
    wait = [];
    t.emit('return', 35, `${S(distinct)} distinct shape(s).`, pic(), [['distinct', distinct]]);
    return distinct;
  },
};

export const distinctIslands: AlgorithmDef<Land, number> = {
  id: 'distinct-islands',
  title: 'Number of distinct islands',
  source: credit(347, 'Number of distinct islands', 388, 'number-of-distinct-islands'),
  family: 'graph',
  catalogueIds: ['t0347'],
  fields: [{ name: 'grid', label: 'Map', hint: 'One row per line, 1 for land and 0 for water. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width. (The original allows up to 500 × 500.)',
  parse(raw) {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  optimalName: 'Flood each island, record its cells relative to its first cell, keep the strings in a Set',
  approaches: [distBrute],
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const shapes = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      seen[r][c] = true;
      const queue = [[r, c]];
      const cells = [];
      for (let i = 0; i < queue.length; i++) {
        const [y, x] = queue[i];
        cells.push(\`\${y - r},\${x - c}\`);
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            queue.push([ny, nx]);
          }
        }
      }
      shapes.add(cells.join(' '));
    }
  }
  return shapes.size;
}`,
  syntaxLines: [18, 19, 20, 22, 23, 25],
  notes: [
    distFn,
    distSize,
    distSeen,
    N(4, 'Starts an empty Set of shape strings.', 'A Set keeps each different string once, so its size is the answer.', 'new Set() with no entries.', 'An array plus a duplicate check would be the slow pairwise comparison again.', 'Counting distinct values with hashing.'),
    N(5, 'Walks the rows from top to bottom.', 'Every cell must be looked at so that no island is missed.', 'Together with the next line, a row-major scan.', 'Row-major order also fixes which cell of an island is found first.', 'Visiting every cell of a grid.'),
    N(6, 'Walks the columns of the row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells in total.', 'A single flat loop would work but reads less clearly.', 'The inner loop of a grid scan.'),
    N(7, 'Skips water and land that an earlier flood already took.', 'Only unvisited land starts a new island.', 'continue jumps to the next cell when either test holds.', 'Checking the mark here stops an island being recorded twice.', 'Filtering the start points of a search.'),
    N(8, 'Marks the first cell of the island visited.', 'Its neighbours must not queue it again.', 'Sets seen[r][c] to true.', 'Mark-on-enqueue keeps every cell in the queue once.', 'Seeding a breadth-first search.'),
    N(9, 'Starts the queue with that first cell, the island\'s anchor.', 'Every cell is written relative to this anchor, which removes the island\'s position.', 'An array of [row, column] pairs read through an index.', 'Any fixed anchor works; the scan\'s first cell is the same corner of equal shapes.', 'Normalising shapes by a reference point.'),
    N(10, 'Starts the list of relative cells for this island.', 'Joined together they become the island\'s shape string.', 'An empty array of strings.', 'Recording move directions ("down, right, back") is another common signature.', 'Building a canonical form.'),
    N(11, 'Walks the queue while it is still growing.', 'New cells are appended during the walk and must be expanded too.', 'i moves forward; queue.length is read fresh each round.', 'shift() would work too but costs time on big maps.', 'Array-backed queues.'),
    N(12, 'Reads the next cell of the island.', 'It is recorded and then expanded.', 'Destructuring names its row and column.', 'Nothing is removed, so the order stays the visiting order.', 'Taking the next item in a BFS.'),
    N(13, 'Records the cell relative to the anchor, as "row offset,column offset".', 'Two islands with the same shape give the same offsets in the same order.', 'A template string of y − r and x − c.', 'Sorting the offsets first would make the string independent of visiting order too.', 'Translation-invariant shape keys.'),
    N(14, 'Looks at the four cells beside it.', 'Land connects only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'The fixed order makes equal shapes visit their cells in the same order.', 'Grid neighbour enumeration.'),
    N(15, 'Keeps neighbours inside the map that are unvisited land.', 'Only those are new cells of this island.', 'Bounds first, so grid[ny][nx] is never read out of range.', 'The order of the && tests matters for exactly that reason.', 'Grid neighbour tests.'),
    N(16, 'Marks the neighbour visited.', 'No other cell may queue it again.', 'Sets its mark to true.', 'Same mark-on-enqueue rule as the first cell.', 'Mark-on-enqueue in BFS.'),
    N(17, 'Queues the neighbour.', 'It is part of the island and will be recorded and expanded.', 'push appends it at the end.', 'Recursion (DFS) gives a different but equally consistent order.', 'Growing a search frontier.'),
    N(21, 'Adds the island\'s shape string to the Set.', 'A shape already in the Set is not added again.', 'Joins the offsets with spaces and calls add.', 'Comparing with every earlier island instead is the brute force.', 'Deduplicating with hashing.'),
    N(24, 'Returns how many different shape strings were stored.', 'Each string stands for exactly one shape.', 'The size property of the Set.', 'Returning the strings would also show the shapes themselves.', 'Counting distinct values.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Every land cell is queued once, checks four neighbours and adds one offset to its island\'s string; the marks, the queue and all the strings together are the size of the map.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen = grid.map((row) => row.map(() => false));
    const owner = grid.map((row) => row.map(() => 0));
    const shapes = new Set<string>();
    let queue: P[] = [];
    let id = 0;
    const pic = (cur: P | null = null) =>
      cellViz(grid, {
        text: (v, r, c) => (v !== 1 ? '·' : seen[r]?.[c] === true ? `#${S(owner[r]?.[c] ?? 0)}` : '1'),
        tone: (v, r, c) => (v !== 1 ? 'off' : seen[r]?.[c] === true ? 'done' : 'on'),
        current: cur,
        waiting: queue,
      });
    const showSet = () => (shapes.size === 0 ? '{}' : [...shapes].map((s) => `"${s}"`).join(', '));
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('marks', 3, 'No land cell has been visited yet.', pic(), [['seen', 'all false']]);
    t.emit('set', 4, 'No shape recorded yet: the Set is empty.', pic(), [['shapes', '{}']]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 5, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 6, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1 || seen[r]?.[c] === true) {
          t.emit('skip', 7, grid[r]?.[c] !== 1 ? `${at(r, c)} is water: skip it.` : `${at(r, c)} already belongs to island #${S(owner[r]?.[c] ?? 0)}: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        id++;
        t.emit('start', 7, `${at(r, c)} is unvisited land: island #${S(id)} is anchored here.`, pic([r, c]), [['r', r], ['c', c]]);
        (seen[r] ?? [])[c] = true;
        (owner[r] ?? [])[c] = id;
        t.emit('mark', 8, `Mark ${at(r, c)} visited.`, pic([r, c]), [['seen[r][c]', true]]);
        queue = [[r, c]];
        t.emit('queue', 9, `The queue starts with the anchor ${at(r, c)}.`, pic([r, c]), [['queue', 1]]);
        const cells: string[] = [];
        t.emit('cells', 10, 'The list of relative cells starts empty.', pic([r, c]), [['cells', '[]']]);
        for (let i = 0; ; i++) {
          t.emit('loop', 11, i < queue.length ? `Queue entry ${S(i)} of ${S(queue.length)}.` : `All ${S(queue.length)} cell(s) of island #${S(id)} are recorded.`, pic(), [['i', i], ['queue', queue.length]]);
          if (i >= queue.length) break;
          const [y, x] = queue[i] ?? [0, 0];
          t.emit('take', 12, `Take ${at(y, x)}.`, pic([y, x]), [['y', y], ['x', x]]);
          cells.push(`${S(y - r)},${S(x - c)}`);
          t.emit('offset', 13, `${at(y, x)} is ${S(y - r)} row(s) and ${S(x - c)} column(s) from the anchor: record "${S(y - r)},${S(x - c)}".`, pic([y, x]), [['cells', cells.join(' ')]]);
          const hits = ROT4(y, x).filter(([ny, nx]) => inside(ny, nx, rows, cols) && grid[ny]?.[nx] === 1 && seen[ny]?.[nx] !== true);
          t.emit('around', 14, hits.length === 0 ? `No unvisited land beside ${at(y, x)}.` : `Unvisited land beside ${at(y, x)}: ${hits.map(([a, b]) => at(a, b)).join(', ')}.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [ny, nx] of hits) {
            t.emit('test', 15, `${at(ny, nx)} is inside the map, land, and unvisited.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            (seen[ny] ?? [])[nx] = true;
            (owner[ny] ?? [])[nx] = id;
            t.emit('mark', 16, `Mark ${at(ny, nx)} visited.`, pic([ny, nx]), [['seen[ny][nx]', true]]);
            queue.push([ny, nx]);
            t.emit('push', 17, `Queue ${at(ny, nx)}.`, pic([ny, nx]), [['queue', queue.length]]);
          }
        }
        const key = cells.join(' ');
        const had = shapes.has(key);
        shapes.add(key);
        queue = [];
        t.emit('add', 21, had ? `Shape "${key}" is already in the Set: island #${S(id)} is a repeat.` : `Shape "${key}" is new: the Set now holds ${S(shapes.size)}.`, pic(), [['shapes', showSet()]]);
      }
    }
    t.emit('return', 24, `${S(shapes.size)} distinct shape(s).`, pic(), [['shapes.size', shapes.size]]);
    return shapes.size;
  },
  oracle({ grid }) {
    // Recursive flood per island; shift so the smallest row and column are 0, sort the cells, compare as text.
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const taken = new Set<number>();
    const kinds = new Set<string>();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1 || taken.has(r * cols + c)) continue;
        const part: P[] = [];
        const go = (y: number, x: number): void => {
          if (!inside(y, x, rows, cols) || grid[y]?.[x] !== 1 || taken.has(y * cols + x)) return;
          taken.add(y * cols + x);
          part.push([y, x]);
          go(y, x - 1);
          go(y, x + 1);
          go(y - 1, x);
          go(y + 1, x);
        };
        go(r, c);
        const top = Math.min(...part.map(([y]) => y));
        const left = Math.min(...part.map(([, x]) => x));
        kinds.add(part.map(([y, x]) => `${S(y - top)}:${S(x - left)}`).sort().join('|'));
      }
    }
    return kinds.size;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A map is a grid of land (1) and water (0); land cells joined up, down, left or right form an island. Two islands count as the same when one can be slid onto the other exactly, without turning or flipping it. Count how many different island shapes there are.',
    inputFormat: 'A grid of 0s and 1s, one row per line, up to 5 × 5.',
    outputFormat: 'One whole number: how many distinct island shapes the map holds.',
    intuition: 'Where an island sits does not matter, only its shape. Describe each island from its own first cell, as "this many rows down and columns across" for every cell; equal shapes give the same description, and a Set keeps one copy of each description.',
    bruteForce: 'Flood every island into a list of cells, then compare each island with every earlier one: same size, and every cell shifted by the gap between the two first cells lands on a cell of the other. Count islands that match none before them. Correct, but the pairwise comparisons cost O(K² × A²) for K islands of A cells.',
    optimal: 'Flood each island in a fixed order and record each cell as its offset from the island\'s first cell. Join the offsets into a string and add it to a Set; the Set\'s size is the answer. Every cell is handled once: O(R × C).',
    edgeCases: ['All water: the answer is 0.', 'A shape and its mirror image are different shapes here, because flipping is not allowed.', 'Islands of the same size but different shapes are different.', 'Many copies of one shape count once.'],
    mistakes: ['Recording absolute positions instead of offsets, so equal shapes in different places never match.', 'Using a different neighbour order or start cell for different islands, which makes equal shapes give different strings.', 'Treating rotations or mirror images as equal, which this problem does not.', 'Joining offsets without a separator, so "1,12" and "11,2" can look alike.'],
    hints: ['What changes between two copies of a shape in different places, and what stays the same?', 'Can you describe an island relative to one of its own cells?', 'Which structure keeps exactly one copy of each description?'],
    interview: 'Say that the question is shape equality up to translation, and that a canonical key per island (offsets from the anchor, or the path of moves with backtrack markers) plus a hash set solves it in O(R × C). Ask whether rotations and reflections count; if they do, the key must be the smallest of the eight transformed forms.',
  },
  examples: [
    { name: 'Three corners, one pair', raw: { grid: '1 1 0 1 1\n0 1 0 0 1\n0 0 0 0 0\n1 0 1 1 0\n1 0 0 1 0' }, why: 'Three islands share the same corner shape and the fourth is an upright pair: 2 distinct shapes.' },
    { name: 'Mirror images differ', raw: { grid: '1 1 0 1 1\n1 0 0 0 1' }, why: 'The two corners are reflections of each other; without flipping they cannot be slid onto each other, so the answer is 2.' },
    { name: 'All water', raw: { grid: '0 0\n0 0' }, why: 'No land, so no shapes: 0.' },
    { name: 'Single land cell', raw: { grid: '1' }, why: 'The smallest map with land has one shape.' },
  ],
  generate: (rand) => ({ grid: randomGrid(rand, { maxR: 5, maxC: 5, values: [0, 1], weights: [rand() < 0.5 ? 1 : 2, 2] }) }),
};

// ───────────────────────────── shared by 389 and 390 ─────────────────────────────

/**
 * A random forest (often a tree) as raw text, sometimes with one or two extra edges so a cycle
 * appears. Random graphs alone are almost always cyclic; this keeps both answers common.
 */
function randomForest(rand: () => number, maxN: number, maxEdges: number): { n: string; edges: string } {
  const n = randInt(rand, 1, maxN);
  const pairs: Edge[] = [];
  const has = (u: number, v: number) => pairs.some(([a, b]) => (a === u && b === v) || (a === v && b === u));
  for (let v = 1; v < n; v++) if (rand() < 0.85) pairs.push(rand() < 0.5 ? [randInt(rand, 0, v - 1), v] : [v, randInt(rand, 0, v - 1)]);
  const extra = rand() < 0.5 ? randInt(rand, 1, 2) : 0;
  for (let k = 0; k < extra && n > 2; k++) {
    const u = randInt(rand, 0, n - 1);
    const v = randInt(rand, 0, n - 1);
    if (u !== v && !has(u, v)) pairs.push([u, v]);
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = pairs[i] as Edge;
    pairs[i] = pairs[j] as Edge;
    pairs[j] = a;
  }
  return { n: S(n), edges: edgeText(pairs.slice(0, maxEdges)) };
}

const gFn = (does: string) => N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (the node count) and edges (the [u, v] pairs in typed order).', 'Returning only true or false; returning the offending edge or the two sides is a small change.', 'Any graph routine that takes a node count and an edge list.');

// ───────────────────────────── 389 Detect a cycle in an undirected graph ─────────────────────────────

const cycInput = graphInput({ maxN: 8, maxEdges: 12, directed: false });

const cycBrute: Approach<GraphIn, boolean> = {
  key: 'brute',
  name: 'Remove each edge in turn and test whether its ends still connect',
  idea: 'An edge u-v lies on a cycle exactly when u can still reach v after that edge is taken away. So for every edge, search from one end over all the other edges and check whether the other end is reached. Each test scans the edge list once per visited node: O(E × V × E) in all.',
  listing: `function solve({ n, edges }) {
  for (let i = 0; i < edges.length; i++) {
    const [a, b] = edges[i];
    const seen = new Array(n).fill(false);
    seen[a] = true;
    const stack = [a];
    while (stack.length > 0) {
      const u = stack.pop();
      for (let j = 0; j < edges.length; j++) {
        if (j === i) continue;
        const [p, q] = edges[j];
        const v = p === u ? q : q === u ? p : -1;
        if (v !== -1 && !seen[v]) {
          seen[v] = true;
          stack.push(v);
        }
      }
    }
    if (seen[b]) return true;
  }
  return false;
}`,
  syntaxLines: [16, 17, 18, 20, 22],
  notes: [
    gFn('returns true when the undirected graph contains a cycle'),
    N(2, 'Tries every edge as the one to remove.', 'If any edge lies on a cycle, the graph has a cycle.', 'i runs over the edge list in typed order.', 'Stopping at the first edge that lies on a cycle keeps the answer the same.', 'Testing each element of a structure for a property.'),
    N(3, 'Names the two ends of the removed edge a and b.', 'The search below asks whether a still reaches b without this edge.', 'Destructuring the pair at index i.', 'Searching from b towards a would be the same test.', 'Unpacking pairs.'),
    N(4, 'Makes fresh "seen" flags for this test.', 'Each test is a new search on a slightly different graph.', 'new Array(n).fill(false) every time: part of the repeated cost.', 'One shared search with parent tracking is the optimal idea.', 'Independent searches that must not affect each other.'),
    N(5, 'Marks the start node a as reached.', 'It must not be pushed again by its neighbours.', 'Sets seen[a] to true.', 'Mark-on-push, like every other node.', 'Seeding a search.'),
    N(6, 'Puts a on the stack.', 'The search spreads from a over the remaining edges.', 'A one-element array used as a stack.', 'A queue would reach the same nodes.', 'Seeding an iterative DFS.'),
    N(7, 'Repeats while some node waits on the stack.', 'An empty stack means everything a can reach has been found.', 'The condition is checked before each round.', 'Stopping as soon as b is seen would save a little work.', 'The main loop of an iterative DFS.'),
    N(8, 'Takes the most recently pushed node.', 'Its neighbours are looked up next.', 'pop removes and returns the last element.', 'Order does not matter for reachability.', 'Iterative depth-first search.'),
    N(9, 'Scans the whole edge list for u\'s neighbours.', 'There are no adjacency lists here, so every edge is checked.', 'j runs over all edges; those not touching u give no neighbour.', 'Building adjacency lists once would avoid this repeated scan.', 'Searching an unindexed edge table.'),
    N(10, 'Skips the edge that was removed.', 'The test is about the graph without edge i.', 'continue moves on when j equals i.', 'Copying the list without edge i would also work, at extra cost.', 'Leaving one element out of a scan.'),
    N(11, 'Names the two ends of edge j as p and q.', 'u may be either end of an undirected edge.', 'Destructuring the pair.', 'Storing each edge in both directions would avoid the two-way test.', 'Unpacking pairs.'),
    N(12, 'Finds the other end of edge j, or -1 if the edge does not touch u.', 'Only edges that touch u lead to neighbours.', 'A chained conditional: q if p is u, p if q is u, otherwise -1.', 'Two if statements would say the same thing over more lines.', 'Reading an undirected edge from either end.'),
    N(13, 'Keeps a real neighbour that has not been reached yet.', 'Reached nodes are already handled; -1 means no neighbour.', 'Both tests must hold.', 'Without the seen test a cycle would push nodes forever.', 'Cycle-safe graph walks.'),
    N(14, 'Marks the neighbour reached.', 'It must not be pushed twice.', 'Sets seen[v] to true.', 'Marking when popped also works but can push a node several times.', 'Mark-on-push in iterative searches.'),
    N(15, 'Pushes the neighbour so its own edges are scanned later.', 'Everything joined to it is reachable from a too.', 'push adds it on top of the stack.', 'Pushing to a queue would make it a BFS with the same result.', 'Growing a search frontier.'),
    N(19, 'Returns true if b was reached without edge i.', 'A second path from a to b plus the edge a-b closes a cycle.', 'Reads seen[b] after the search.', 'Checking inside the loop could stop earlier.', 'Turning reachability into a yes/no answer.'),
    N(21, 'Returns false when no edge lies on a cycle.', 'Every edge was the only link between its two ends, which means the graph is a forest.', 'The loop ended without returning true.', 'Nothing else is needed.', 'The default answer after an exhaustive check.'),
  ],
  complexity: { time: 'O(E² × V)', space: 'O(V)', reason: 'For each of the E edges a search visits up to V nodes, and each visit scans all E edges; only the flags and the stack are stored.' },
  run({ n, edges }, t) {
    for (let i = 0; i < edges.length; i++) {
      const [a, b] = edges[i] ?? [0, 0];
      const rest = edges.filter((_, j) => j !== i);
      const seen = new Array<boolean>(n).fill(false);
      const stack: number[] = [];
      let cur: number | null = null;
      const pic = (edge: Edge | null = [a, b]) => graphViz(n, rest, { current: cur, settled: trueAt(seen), frontier: stack, frontierLabel: 'Stack (top last)', edge });
      t.emit('edge', 2, `Remove edge ${S(i)} and test it.`, pic(null), [['i', i]]);
      t.emit('ends', 3, `Its ends are ${S(a)} and ${S(b)}. Can ${S(a)} still reach ${S(b)} without it?`, pic(null), [['a', a], ['b', b]]);
      t.emit('fresh', 4, 'Fresh flags for this test: nothing reached yet.', pic(null), [['seen', 'all false']]);
      seen[a] = true;
      t.emit('mark', 5, `Mark node ${S(a)} reached.`, pic(null), [['seen[a]', true]]);
      stack.push(a);
      t.emit('push', 6, `Push node ${S(a)}.`, pic(null), [['stack', `[${stack.join(',')}]`]]);
      for (;;) {
        t.emit('loop', 7, stack.length > 0 ? `Stack holds [${stack.join(',')}].` : `The stack is empty: the search from ${S(a)} is complete.`, pic(null), [['stack', `[${stack.join(',')}]`]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 8, `Pop node ${S(u)}.`, pic(null), [['u', u]]);
        t.emit('scan', 9, `Scan all ${S(edges.length)} edges for ones touching node ${S(u)}; the others give v = -1.`, pic(null), [['u', u]]);
        t.emit('skip', 10, `Edge ${S(i)} (${S(a)}-${S(b)}) is the removed one: skip it.`, pic(null), [['j', i]]);
        for (let j = 0; j < edges.length; j++) {
          if (j === i) continue;
          const [p, q] = edges[j] ?? [0, 0];
          const v = p === u ? q : q === u ? p : -1;
          if (v === -1) continue;
          t.emit('read', 11, `Edge ${S(j)} is ${S(p)}-${S(q)}.`, pic([p, q]), [['p', p], ['q', q]]);
          t.emit('other', 12, `It touches node ${S(u)}; its other end is ${S(v)}.`, pic([p, q]), [['v', v]]);
          const fresh = seen[v] !== true;
          t.emit('check', 13, fresh ? `Node ${S(v)} is new in this test.` : `Node ${S(v)} was already reached.`, pic([p, q]), [['seen[v]', !fresh]]);
          if (fresh) {
            seen[v] = true;
            t.emit('mark', 14, `Mark node ${S(v)} reached.`, pic([p, q]), [['seen[v]', true]]);
            stack.push(v);
            t.emit('push', 15, `Push node ${S(v)}.`, pic([p, q]), [['stack', `[${stack.join(',')}]`]]);
          }
        }
      }
      cur = null;
      const hit = seen[b] === true;
      t.emit('result', 19, hit ? `Node ${S(b)} was reached another way, so edge ${S(a)}-${S(b)} closes a cycle: true.` : `Node ${S(b)} was not reached: edge ${S(a)}-${S(b)} is on no cycle.`, pic(null), [['seen[b]', hit]]);
      if (hit) return true;
    }
    t.emit('return', 21, edges.length === 0 ? 'There are no edges, so there is no cycle: false.' : 'No edge lies on a cycle: the graph is a forest. false.', graphViz(n, edges), [['result', false]]);
    return false;
  },
};

export const cycleUndirected: AlgorithmDef<GraphIn, boolean> = {
  id: 'cycle-undirected',
  title: 'Detect a cycle in an undirected graph',
  source: credit(190, 'Detect a cycle in an undirected graph', 389, 'detect-a-cycle-in-an-undirected-graph'),
  family: 'graph',
  catalogueIds: ['t0190'],
  ...cycInput,
  optimalName: 'BFS from every unvisited node, remembering each node\'s parent',
  approaches: [cycBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const seen = new Array(n).fill(false);
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    seen[s] = true;
    const queue = [[s, -1]];
    while (queue.length > 0) {
      const [u, parent] = queue.shift();
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = true;
          queue.push([v, u]);
        } else if (v !== parent) {
          return true;
        }
      }
    }
  }
  return false;
}`,
  syntaxLines: [6, 20, 21, 22, 23, 25],
  notes: [
    gFn('returns true when the undirected graph contains a cycle'),
    ...adjNotes(2),
    N(7, 'Makes one "seen" flag per node, shared by every search.', 'A node met twice by the same search is the sign of a cycle.', 'new Array(n).fill(false), made once.', 'Fresh flags per test (the brute force) repeat work.', 'Visited markers in graph searches.'),
    N(8, 'Looks at every node as a possible start.', 'The graph may be in several pieces, and a cycle can hide in any of them.', 's runs from 0 to n − 1.', 'Searching only from node 0 would miss cycles in other components.', 'Covering every component of a graph.'),
    N(9, 'Skips nodes an earlier search already reached.', 'Their whole component has been checked.', 'continue jumps to the next s.', 'This keeps the total work to one pass over the graph.', 'Skipping work that is already done.'),
    N(10, 'Marks the start node seen.', 'Its neighbours must not queue it again.', 'Sets seen[s] to true.', 'Mark-on-enqueue, like every other node.', 'Seeding a breadth-first search.'),
    N(11, 'Queues the start node with parent -1.', 'The root of a search has no parent; -1 can never equal a real node.', 'Each entry is a [node, parent] pair.', 'A separate parent array would work as well.', 'Carrying the parent through a BFS.'),
    N(12, 'Repeats while some node waits in the queue.', 'An empty queue means this component is fully searched.', 'The condition is checked before each round.', 'A stack would give DFS with the same parent rule.', 'The main loop of a BFS.'),
    N(13, 'Takes the oldest waiting node and the node it was reached from.', 'The parent edge is the one way back that is not a cycle.', 'shift removes the front; destructuring names u and parent.', 'A head index avoids shift\'s cost on big graphs.', 'Taking the next item in a BFS.'),
    N(14, 'Walks u\'s neighbours in edge order.', 'Each neighbour is either new, the parent, or proof of a cycle.', 'for...of over the adjacency list.', 'Scanning the edge list instead would cost O(E) per node.', 'Expanding a node in a graph search.'),
    N(15, 'Checks whether the neighbour is still unseen.', 'An unseen neighbour simply extends the search tree.', '!seen[v] is true only for a node met for the first time.', 'Skipping the check would loop forever on a cycle.', 'Cycle-safe graph walks.'),
    N(16, 'Marks the neighbour seen.', 'From now on, meeting it again from another node means a second path.', 'Sets its flag to true at the moment it is found.', 'Mark-on-enqueue keeps each node queued once.', 'Mark-on-enqueue in BFS.'),
    N(17, 'Queues the neighbour with u as its parent.', 'When it is expanded, the edge back to u must not count as a cycle.', 'push adds a [node, parent] pair at the back.', 'Storing parents in an array is the other common way.', 'Building a BFS tree.'),
    N(18, 'A seen neighbour that is not u\'s parent means a cycle.', 'It was reached along a different path, so the two paths and this edge close a loop.', 'Compares v with the parent carried in the queue entry.', 'Without the parent test every tree edge would look like a cycle.', 'Cycle detection in undirected graphs.'),
    N(19, 'Returns true at once.', 'One cycle is enough to answer the question.', 'Leaves the function from inside the loops.', 'Collecting every cycle is a different, harder problem.', 'Early exit on success.'),
    N(24, 'Returns false when every component was searched without finding a cycle.', 'Every edge was a tree edge, so the graph is a forest.', 'The loops ended without returning true.', 'Checking edges = nodes − components gives the same answer.', 'The default answer after an exhaustive search.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the lists touches each edge once; each node is queued once and each of the 2E list entries is read once. The lists hold 2E entries; the flags and the queue hold up to V.' },
  run({ n, edges }, t) {
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    const seen = new Array<boolean>(n).fill(false);
    const par: Array<number | null> = new Array<number | null>(n).fill(null);
    const tree: Edge[] = [];
    let queue: Array<[number, number]> = [];
    let cur: number | null = null;
    const pic = (edge: Edge | null = null) => graphViz(n, edges, { current: cur, settled: trueAt(seen), frontier: queue.map(([v]) => v), frontierLabel: 'Queue (front first)', dist: par, edge, treeEdges: tree });
    t.emit('init', 7, 'No node is seen yet.', pic(), [['seen', 'all false']]);
    for (let s = 0; s < n; s++) {
      cur = s;
      t.emit('start', 8, `Look at node ${S(s)}.`, pic(), [['s', s]]);
      if (seen[s] === true) {
        t.emit('skip', 9, `Node ${S(s)} was reached by an earlier search: skip it.`, pic(), [['s', s]]);
        continue;
      }
      t.emit('skip', 9, `Node ${S(s)} is unseen: search its component.`, pic(), [['s', s]]);
      seen[s] = true;
      par[s] = -1;
      t.emit('mark', 10, `Mark node ${S(s)} seen.`, pic(), [['seen[s]', true]]);
      queue = [[s, -1]];
      t.emit('queue', 11, `Queue [${S(s)}, -1]: node ${S(s)} has no parent.`, pic(), [['queue', `[[${S(s)},-1]]`]]);
      for (;;) {
        t.emit('loop', 12, queue.length > 0 ? `${S(queue.length)} node(s) wait in the queue.` : `The queue is empty: no cycle in the component of ${S(s)}.`, pic(), [['queue', queue.length]]);
        if (queue.length === 0) break;
        const [u, parent] = queue.shift() ?? [0, -1];
        cur = u;
        t.emit('dequeue', 13, `Take node ${S(u)}, reached from ${parent === -1 ? 'nowhere (it is the start)' : `node ${S(parent)}`}.`, pic(), [['u', u], ['parent', parent]]);
        for (const v of adj[u] ?? []) {
          t.emit('neighbour', 14, `Neighbour ${S(v)} of node ${S(u)}.`, pic([u, v]), [['v', v]]);
          const fresh = seen[v] !== true;
          t.emit('check', 15, fresh ? `Node ${S(v)} is unseen.` : `Node ${S(v)} has been seen before.`, pic([u, v]), [['seen[v]', !fresh]]);
          if (fresh) {
            seen[v] = true;
            par[v] = u;
            tree.push([u, v]);
            t.emit('mark', 16, `Mark node ${S(v)} seen.`, pic([u, v]), [['seen[v]', true]]);
            queue.push([v, u]);
            t.emit('enqueue', 17, `Queue node ${S(v)} with parent ${S(u)}.`, pic([u, v]), [['queue', queue.length]]);
          } else {
            const back = v === parent;
            t.emit('parent', 18, back ? `Node ${S(v)} is the parent of ${S(u)}: that is the edge just used, not a cycle.` : `Node ${S(v)} is seen and is not the parent of ${S(u)}: a second path reaches it.`, pic([u, v]), [['v', v], ['parent', parent]]);
            if (!back) {
              t.emit('return', 19, `Edge ${S(u)}-${S(v)} closes a cycle: true.`, pic([u, v]), [['result', true]]);
              return true;
            }
          }
        }
      }
    }
    cur = null;
    t.emit('return', 24, 'Every component was searched without a second path: false.', pic(), [['result', false]]);
    return false;
  },
  oracle({ n, edges }) {
    // Union-find: an edge whose ends are already in one group closes a cycle.
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : find(parent[x] ?? x));
    for (const [u, v] of edges) {
      const a = find(u);
      const b = find(v);
      if (a === b) return true;
      parent[a] = b;
    }
    return false;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1 and a list of edges, with no self-loops or repeated edges. It may be in several pieces. Decide whether it contains a cycle: a path that leaves a node and comes back to it without reusing an edge.',
    inputFormat: 'n (1 to 8), then the edges as pairs like 0-1, 1-2. Undirected; no self-loops or repeated edges.',
    outputFormat: 'true if the graph has a cycle, otherwise false.',
    intuition: 'Search the graph and remember where each node was reached from (its parent). In a tree, the only already-seen neighbour a node can have is its parent. If you meet any other seen node, there are two different paths to it, and together they form a cycle.',
    bruteForce: 'Take each edge a-b away in turn and search from a over the remaining edges; if b is still reachable, a-b lies on a cycle. Correct, but every test is a fresh search that scans the edge list for each node: O(E² × V).',
    optimal: 'Build adjacency lists, then BFS (or DFS) from every unvisited node, carrying each node\'s parent. A seen neighbour that is not the parent proves a cycle. One pass over all nodes and edges: O(V + E).',
    edgeCases: ['No edges, or a single node: no cycle.', 'The cycle sits in a component that does not contain node 0.', 'A tree has exactly n − 1 edges and no cycle; any extra edge inside a component creates one.', 'A triangle is the smallest possible cycle here, because repeated edges are not allowed.'],
    mistakes: ['Forgetting the parent, so the edge just walked looks like a cycle.', 'Searching only from node 0 and missing cycles in other components.', 'Using the directed-graph method (colours for "on the current path"), which is a different problem.'],
    hints: ['In a tree, which seen neighbours can a node have?', 'What does it mean if a search meets a node it has already seen, through a different edge?', 'The graph may be in pieces: how do you make sure every piece is checked?'],
    interview: 'Give the BFS or DFS with a parent and explain why the parent must be excluded. Mention union-find as the alternative (an edge joining two nodes already in one set closes a cycle), the quick count test E > V − components, and O(V + E) time.',
  },
  examples: [
    { name: 'A cycle away from node 0', raw: { n: '7', edges: '0-1, 1-2, 3-4, 4-6, 6-5, 5-3' }, why: 'The path 0-1-2 has no cycle, but the loop 3-4-6-5 in another piece does: true.' },
    { name: 'A tree', raw: { n: '6', edges: '0-1, 0-2, 2-3, 2-4, 4-5' }, why: 'Six nodes and five edges, all joined: every seen neighbour is a parent, so false.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph has no edges and no cycle.' },
    { name: 'Triangle', raw: { n: '3', edges: '2-0, 0-1, 1-2' }, why: 'The smallest cycle: node 0 reaches 2 and 1, and then 2 meets 1, which is not its parent.' },
  ],
  generate: (rand) => (rand() < 0.5 ? randomForest(rand, 8, 12) : randomGraph(rand, { maxN: 8, maxEdges: 12 })),
};

// ───────────────────────────── 390 Bipartite graph ─────────────────────────────

const bipInput = graphInput({ maxN: 7, maxEdges: 12, directed: false });
const bits = (mask: number, n: number) => Array.from({ length: n }, (_, i) => (mask >> i) & 1);

const bipBrute: Approach<GraphIn, boolean> = {
  key: 'brute',
  name: 'Try every way of splitting the nodes into two sides',
  idea: 'Each node goes on side 0 or side 1, so there are 2ⁿ splits; bit i of a number from 0 to 2ⁿ − 1 says which side node i is on. For each split, check every edge: the graph is bipartite as soon as one split puts the two ends of every edge on different sides. O(2ⁿ × E).',
  listing: `function solve({ n, edges }) {
  for (let mask = 0; mask < (1 << n); mask++) {
    let ok = true;
    for (const [u, v] of edges) {
      if (((mask >> u) & 1) === ((mask >> v) & 1)) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}`,
  syntaxLines: [8, 9, 11, 13],
  notes: [
    gFn('returns true when the nodes can be split into two sides with every edge going across'),
    N(2, 'Tries every split of the nodes into two sides.', 'A bipartite graph has at least one good split, and trying them all is sure to find it.', 'mask runs from 0 to 2ⁿ − 1; bit i of mask is the side of node i.', 'This is why n must stay small: each extra node doubles the work.', 'Exhaustive search over subsets with bitmasks.'),
    N(3, 'Assumes this split is good.', 'The edge loop below disproves it at the first bad edge.', 'A boolean flag set to true.', 'A helper function returning early would do the same.', 'Assume-then-disprove checks.'),
    N(4, 'Checks every edge against this split.', 'One edge inside a side is enough to spoil the split.', 'Destructuring names the two ends u and v.', 'Checking edges in typed order; any order gives the same verdict.', 'Validating a candidate answer.'),
    N(5, 'Tests whether both ends of the edge are on the same side.', 'Edges must always go across, from side 0 to side 1.', 'Shifts mask right by u and by v and keeps the lowest bit of each.', 'Storing the sides in an array first would be clearer but slower to build per mask.', 'Reading single bits of a bitmask.'),
    N(6, 'Marks the split as bad.', 'This edge has both ends on one side.', 'Sets the flag to false.', 'Returning straight away from a helper would avoid the flag.', 'Recording a failed check.'),
    N(7, 'Stops checking this split.', 'One bad edge is enough; the remaining edges cannot rescue it.', 'break leaves the edge loop at once.', 'Checking every edge anyway gives the same verdict, more slowly.', 'Early exit from a validation loop.'),
    N(10, 'Returns true if every edge went across.', 'This split is proof that the graph is bipartite.', 'Reads the flag after the edge loop.', 'Returning the split itself would show the two sides.', 'Stopping a search at the first valid candidate.'),
    N(12, 'Returns false when no split works.', 'Every one of the 2ⁿ splits had an edge inside one side.', 'The mask loop ended without returning.', 'Nothing else is needed.', 'The default answer after an exhaustive search.'),
  ],
  complexity: { time: 'O(2ⁿ × E)', space: 'O(1)', reason: 'There are 2ⁿ masks and each checks up to E edges; the mask itself is the only state, so no extra memory grows with the graph.' },
  run({ n, edges }, t) {
    const total = 2 ** n;
    for (let mask = 0; mask < total; mask++) {
      const side = bits(mask, n);
      const pic = (edge: Edge | null = null) => graphViz(n, edges, { dist: side, settled: side.flatMap((b, i) => (b === 1 ? [i] : [])), edge });
      t.emit('mask', 2, `Split ${S(mask)} of ${S(total)}: sides ${side.join('')} (node 0 first).`, pic(), [['mask', mask]]);
      let ok = true;
      t.emit('assume', 3, 'Assume this split is good until an edge stays inside one side.', pic(), [['ok', true]]);
      for (const [u, v] of edges) {
        t.emit('edge', 4, `Check edge ${S(u)}-${S(v)} against this split.`, pic([u, v]), [['u', u], ['v', v]]);
        const same = side[u] === side[v];
        t.emit('test', 5, same ? `Nodes ${S(u)} and ${S(v)} are both on side ${S(side[u])}: this edge does not go across.` : `Node ${S(u)} is on side ${S(side[u])} and node ${S(v)} on side ${S(side[v])}: it goes across.`, pic([u, v]), [['same', same]]);
        if (same) {
          ok = false;
          t.emit('bad', 6, 'This split is spoiled.', pic([u, v]), [['ok', false]]);
          t.emit('break', 7, 'Stop checking edges for this split.', pic([u, v]), [['ok', false]]);
          break;
        }
      }
      t.emit('verdict', 10, ok ? `Every edge goes across with sides ${side.join('')}: return true.` : 'This split failed; try the next one.', pic(), [['ok', ok]]);
      if (ok) return true;
    }
    t.emit('return', 12, `None of the ${S(total)} splits works: return false.`, graphViz(n, edges), [['result', false]]);
    return false;
  },
};

export const bipartite: AlgorithmDef<GraphIn, boolean> = {
  id: 'bipartite',
  title: 'Bipartite graph',
  source: credit(203, 'Bipartite graph', 390, 'bipartite-graph'),
  family: 'graph',
  catalogueIds: ['t0203'],
  ...bipInput,
  optimalName: 'BFS two-colouring from every uncoloured node',
  approaches: [bipBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const color = new Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (color[s] !== -1) continue;
    color[s] = 0;
    const queue = [s];
    while (queue.length > 0) {
      const u = queue.shift();
      for (const v of adj[u]) {
        if (color[v] === -1) {
          color[v] = 1 - color[u];
          queue.push(v);
        } else if (color[v] === color[u]) {
          return false;
        }
      }
    }
  }
  return true;
}`,
  syntaxLines: [6, 20, 21, 22, 23, 25],
  notes: [
    gFn('returns true when the nodes can be split into two sides with every edge going across'),
    ...adjNotes(2),
    N(7, 'Gives every node the colour -1, meaning "not coloured yet".', 'Colours 0 and 1 stand for the two sides.', 'new Array(n).fill(-1).', 'A separate visited array plus a side array would hold the same information.', 'Two-colouring and visited markers in one array.'),
    N(8, 'Looks at every node as a possible start.', 'The graph may be in pieces, and every piece must be two-coloured.', 's runs from 0 to n − 1.', 'Starting only at node 0 would leave other pieces unchecked.', 'Covering every component of a graph.'),
    N(9, 'Skips nodes that already have a colour.', 'Their piece was coloured by an earlier search.', 'continue jumps to the next s.', 'This keeps the total work to one pass over the graph.', 'Skipping work that is already done.'),
    N(10, 'Puts the start node on side 0.', 'In a new piece either side is fine, so 0 is chosen.', 'Writes 0 into color[s].', 'Choosing 1 would swap the sides but give the same answer.', 'Seeding a two-colouring.'),
    N(11, 'Starts the queue with that node.', 'The colouring spreads out from it, one layer at a time.', 'A one-element array used as a queue.', 'A stack or recursion (DFS) works just as well.', 'Seeding a breadth-first search.'),
    N(12, 'Repeats while some coloured node waits to colour its neighbours.', 'An empty queue means this piece is fully coloured.', 'The condition is checked before each round.', 'Nothing faster is possible: each node must be looked at.', 'The main loop of a BFS.'),
    N(13, 'Takes the oldest waiting node.', 'Its neighbours must get the opposite colour.', 'shift removes and returns the front.', 'A head index avoids shift\'s cost on big graphs.', 'Taking the next item in a BFS.'),
    N(14, 'Walks u\'s neighbours in edge order.', 'Each neighbour is either uncoloured or must already have the other colour.', 'for...of over the adjacency list.', 'Scanning the edge list instead would cost O(E) per node.', 'Expanding a node in a graph search.'),
    N(15, 'Checks whether the neighbour is still uncoloured.', 'An uncoloured neighbour is forced onto the other side.', 'Compares color[v] with -1.', 'Its colour is not a choice: the edge forces it.', 'Propagating forced choices.'),
    N(16, 'Gives the neighbour the opposite colour.', 'Every edge must go from one side to the other.', '1 − color[u] turns 0 into 1 and 1 into 0.', 'color[u] ^ 1 does the same with a bit flip.', 'Two-colouring, the parity of BFS levels.'),
    N(17, 'Queues the neighbour so its own neighbours are coloured.', 'The forced colouring continues through it.', 'push adds it at the back.', 'Pushing to a stack would make it a DFS with the same verdict.', 'Growing a search frontier.'),
    N(18, 'A coloured neighbour with the same colour breaks the split.', 'This edge would have both ends on one side, and no colour was a free choice.', 'Compares the two colours.', 'A different colour is fine and needs no action.', 'Detecting a conflict in a two-colouring.'),
    N(19, 'Returns false at once.', 'One conflict proves an odd cycle, so no split can work.', 'Leaves the function from inside the loops.', 'Collecting every conflict is not needed for a yes/no answer.', 'Early exit on failure.'),
    N(24, 'Returns true when every piece was coloured without a conflict.', 'The two colours are the two sides, and every edge goes across.', 'The loops ended without returning false.', 'Returning the colour array would show the sides themselves.', 'The default answer after an exhaustive search.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the lists touches each edge once; each node is coloured and queued once and each of the 2E list entries is read once. The lists hold 2E entries; the colours and the queue hold up to V.' },
  run({ n, edges }, t) {
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    const color = new Array<number>(n).fill(-1);
    let queue: number[] = [];
    let cur: number | null = null;
    const pic = (edge: Edge | null = null) => graphViz(n, edges, { current: cur, settled: color.flatMap((c, i) => (c === 1 ? [i] : [])), frontier: queue, frontierLabel: 'Queue (front first)', dist: color.map((c) => (c === -1 ? null : c)), edge });
    t.emit('init', 7, 'No node is coloured yet: every colour is -1.', pic(), [['color', color.join(' ')]]);
    for (let s = 0; s < n; s++) {
      cur = s;
      t.emit('start', 8, `Look at node ${S(s)}.`, pic(), [['s', s]]);
      if (color[s] !== -1) {
        t.emit('skip', 9, `Node ${S(s)} already has colour ${S(color[s])}: skip it.`, pic(), [['color[s]', color[s] ?? -1]]);
        continue;
      }
      t.emit('skip', 9, `Node ${S(s)} has no colour: start a new piece here.`, pic(), [['color[s]', -1]]);
      color[s] = 0;
      t.emit('colour', 10, `Node ${S(s)} goes on side 0.`, pic(), [['color[s]', 0]]);
      queue = [s];
      t.emit('queue', 11, `Queue node ${S(s)}.`, pic(), [['queue', `[${S(s)}]`]]);
      for (;;) {
        t.emit('loop', 12, queue.length > 0 ? `Queue holds [${queue.join(',')}].` : `The queue is empty: the piece containing ${S(s)} is coloured without a conflict.`, pic(), [['queue', `[${queue.join(',')}]`]]);
        if (queue.length === 0) break;
        const u = queue.shift() ?? 0;
        cur = u;
        t.emit('dequeue', 13, `Take node ${S(u)}, on side ${S(color[u])}.`, pic(), [['u', u]]);
        for (const v of adj[u] ?? []) {
          t.emit('neighbour', 14, `Neighbour ${S(v)} of node ${S(u)}.`, pic([u, v]), [['v', v]]);
          const cu = color[u] ?? 0;
          const cv = color[v] ?? -1;
          t.emit('check', 15, cv === -1 ? `Node ${S(v)} has no colour yet.` : `Node ${S(v)} already has colour ${S(cv)}.`, pic([u, v]), [['color[v]', cv]]);
          if (cv === -1) {
            color[v] = 1 - cu;
            t.emit('colour', 16, `Node ${S(v)} must go on side ${S(1 - cu)}, opposite node ${S(u)}.`, pic([u, v]), [['color[v]', 1 - cu]]);
            queue.push(v);
            t.emit('enqueue', 17, `Queue node ${S(v)}.`, pic([u, v]), [['queue', `[${queue.join(',')}]`]]);
          } else {
            const clash = cv === cu;
            t.emit('clash', 18, clash ? `Nodes ${S(u)} and ${S(v)} are both on side ${S(cu)}: edge ${S(u)}-${S(v)} cannot go across.` : `Nodes ${S(u)} and ${S(v)} are on different sides: fine.`, pic([u, v]), [['color[u]', cu], ['color[v]', cv]]);
            if (clash) {
              t.emit('return', 19, 'A conflict means an odd cycle: return false.', pic([u, v]), [['result', false]]);
              return false;
            }
          }
        }
      }
    }
    cur = null;
    t.emit('return', 24, `Every piece was two-coloured: side 0 is ${color.flatMap((c, i) => (c === 0 ? [i] : [])).join(', ')}${color.includes(1) ? `; side 1 is ${color.flatMap((c, i) => (c === 1 ? [i] : [])).join(', ')}` : ''}.`, pic(), [['result', true]]);
    return true;
  },
  oracle({ n, edges }) {
    // Number the BFS layers of each piece; the graph is bipartite exactly when no edge joins two layers of the same parity.
    const near: number[][] = Array.from({ length: n }, () => []);
    for (const [u, v] of edges) {
      near[u]?.push(v);
      near[v]?.push(u);
    }
    const layer = new Array<number>(n).fill(-1);
    for (let s = 0; s < n; s++) {
      if (layer[s] !== -1) continue;
      layer[s] = 0;
      let front = [s];
      while (front.length > 0) {
        const nxt: number[] = [];
        for (const u of front) {
          for (const v of near[u] ?? []) {
            if (layer[v] !== -1) continue;
            layer[v] = (layer[u] ?? 0) + 1;
            nxt.push(v);
          }
        }
        front = nxt;
      }
    }
    return edges.every(([u, v]) => ((layer[u] ?? 0) - (layer[v] ?? 0)) % 2 !== 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1 and a list of edges; it may be in several pieces. Decide whether the nodes can be split into two groups so that every edge joins a node of one group to a node of the other.',
    inputFormat: 'n (1 to 7), then the edges as pairs like 0-1, 1-2. Undirected; no self-loops or repeated edges.',
    outputFormat: 'true if such a split exists (the graph is bipartite), otherwise false.',
    intuition: 'Paint one node red. Every neighbour is then forced to be blue, their neighbours red, and so on: no choices are left once the first colour is picked. So just follow the forced colours with a BFS; if an edge ever joins two nodes of the same colour, no split can exist. That happens exactly when the graph has a cycle of odd length.',
    bruteForce: 'Try every one of the 2ⁿ ways of putting each node on side 0 or side 1 (the bits of a number), and check whether every edge goes across. Correct, but the number of splits doubles with every node: O(2ⁿ × E).',
    optimal: 'Build adjacency lists. For each uncoloured node, colour it 0 and BFS: an uncoloured neighbour gets the opposite colour and joins the queue; a neighbour with the same colour means false. Every node and edge is handled once: O(V + E).',
    edgeCases: ['A graph with no edges is bipartite: put everything on one side.', 'A single node is bipartite.', 'An even cycle is bipartite; an odd cycle (such as a triangle) is not.', 'The odd cycle may sit in a piece that does not contain node 0.'],
    mistakes: ['Colouring only the piece that contains node 0.', 'Checking only uncoloured neighbours and never comparing colours of already coloured ones.', 'Thinking any cycle breaks the split, when only odd cycles do.'],
    hints: ['Once one node has a colour, does any other node in its piece still have a choice?', 'What does an edge between two nodes of the same colour tell you?', 'How long is a cycle that cannot be two-coloured?'],
    interview: 'Say "two-colouring by BFS or DFS", state that a graph is bipartite exactly when it has no odd cycle, remember disconnected pieces, and give O(V + E). Union-find with parity is an alternative when edges arrive one at a time.',
  },
  examples: [
    { name: 'A six-ring in shuffled order', raw: { n: '6', edges: '0-3, 3-1, 1-4, 4-2, 2-5, 5-0' }, why: 'The ring has even length: nodes 0, 1 and 2 go on one side and 3, 4 and 5 on the other. true.' },
    { name: 'A triangle in another piece', raw: { n: '6', edges: '0-1, 2-3, 3-4, 4-2, 1-5' }, why: 'The path 0-1-5 colours fine, but the triangle 2-3-4 forces a clash: false.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'One node with no edges is trivially bipartite.' },
    { name: 'Square with a diagonal', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0, 0-2' }, why: 'The square alone would be fine, but the diagonal 0-2 joins two nodes of the same side: false.' },
  ],
  generate: (rand) => (rand() < 0.5 ? randomForest(rand, 7, 12) : randomGraph(rand, { maxN: 7, maxEdges: 12 })),
};
