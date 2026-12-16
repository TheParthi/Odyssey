import { err, intList, intValue } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { cellViz, credit, gridOf, gridText, N, randInt } from './kit.js';

/**
 * The Odyssey Sheet's shortest-path problems (positions 403–408): the binary maze, the path
 * with minimum effort, cheapest flights within K stops, minimum multiplications, the number of
 * shortest routes, and Bellman-Ford with negative edges.
 *
 * Weighted edges are typed `0-1:5` (from 0 to 1, weight 5), commas or new lines between them;
 * `0 1 5` also works for one edge per line. The kit's `edgePairs` reads only unweighted pairs,
 * so the weighted reader lives here.
 */

const S = String;
type P = [number, number];
/** A weighted edge [from, to, weight]. */
type W = [number, number, number];
const at = (r: number, c: number) => `(${S(r)}, ${S(c)})`;
const inside = (y: number, x: number, rows: number, cols: number) => y >= 0 && y < rows && x >= 0 && x < cols;
const FOUR = (r: number, c: number): P[] => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
const inf = (d: number) => (d === Infinity ? '∞' : S(d));

// ───────────────────────────── shared input helpers ─────────────────────────────

/** "r c" or "r, c" → a cell inside the grid. */
function cellOf(raw: string | undefined, field: string, rows: number, cols: number): Parsed<P> {
  const m = /^(\d+)[\s,]+(\d+)$/.exec((raw ?? '').trim());
  if (m === null) return err(field, 'Enter a row and a column, like 0 2.');
  const r = Number(m[1]);
  const c = Number(m[2]);
  if (r >= rows || c >= cols) return err(field, `${at(r, c)} is outside the ${S(rows)} × ${S(cols)} grid.`);
  return { ok: true, input: [r, c] };
}

/** `0-1:5, 1-2:-3` (or one `0 1 5` per line) → [from, to, weight] triples. Refuses self-loops and repeats. */
function weightedEdges(raw: string | undefined, field: string, n: number, opts: { maxEdges: number; lo: number; hi: number; directed: boolean }): Parsed<W[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > opts.maxEdges) return err(field, `${S(parts.length)} edges is over the limit of ${S(opts.maxEdges)}.`);
  const out: W[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const m = /^(\d+)\s*(?:->|-|\s)\s*(\d+)\s*(?::|\s)\s*(-?\d+)$/.exec(p);
    if (m === null) return err(field, `"${p}" is not a weighted edge. Write it as from-to:weight, like 0-1:5.`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u >= n || v >= n) return err(field, `"${p}": nodes are numbered 0 to ${S(n - 1)}.`);
    if (u === v) return err(field, `"${p}" joins a node to itself; self-loops are not allowed here.`);
    if (w < opts.lo || w > opts.hi) return err(field, `"${p}": the weight must be from ${S(opts.lo)} to ${S(opts.hi)}.`);
    const key = opts.directed ? `${S(u)}>${S(v)}` : `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
    if (seen.has(key)) return err(field, `"${p}" is listed twice; each edge may appear once.`);
    seen.add(key);
    out.push([u, v, w]);
  }
  return { ok: true, input: out };
}

const wText = (edges: ReadonlyArray<W>) => edges.map(([u, v, w]) => `${S(u)}-${S(v)}:${S(w)}`).join(', ');

/** A random weighted graph as raw text (shuffled edge order). */
function randomWeighted(rand: () => number, opts: { minN?: number | undefined; maxN: number; maxEdges: number; directed: boolean; lo: number; hi: number }): { n: string; edges: string } {
  const n = randInt(rand, opts.minN ?? 1, opts.maxN);
  const p = 0.2 + rand() * 0.4;
  const out: W[] = [];
  for (let u = 0; u < n; u++) {
    for (let v = opts.directed ? 0 : u + 1; v < n; v++) {
      if (u !== v && rand() < p) out.push([u, v, randInt(rand, opts.lo, opts.hi)]);
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = out[i] as W;
    out[i] = out[j] as W;
    out[j] = a;
  }
  return { n: S(n), edges: wText(out.slice(0, opts.maxEdges)) };
}

/** The `graph` picture with real weights. */
function wViz(
  n: number,
  edges: ReadonlyArray<W>,
  directed: boolean,
  more: {
    current?: number | null | undefined;
    settled?: ReadonlyArray<number> | undefined;
    frontier?: ReadonlyArray<string> | undefined;
    frontierLabel?: string | undefined;
    dist?: ReadonlyArray<number | null> | undefined;
    edge?: P | null | undefined;
    treeEdges?: ReadonlyArray<P> | undefined;
  } = {},
): Viz {
  return {
    kind: 'graph',
    n,
    edges: edges.map(([u, v, w]) => ({ u, v, w })),
    directed,
    current: more.current ?? null,
    settled: [...(more.settled ?? [])],
    frontier: [...(more.frontier ?? [])],
    frontierLabel: more.frontierLabel ?? 'Waiting',
    dist: more.dist ? [...more.dist] : new Array<number | null>(n).fill(null),
    edge: more.edge ?? null,
    treeEdges: (more.treeEdges ?? []).map(([a, b]) => [a, b] as const),
  };
}

const finite = (xs: ReadonlyArray<number>, none: number) => xs.map((d) => (d === none ? null : d));

// ───────────────────────────── 403 Shortest Distance in a Binary Maze ─────────────────────────────

interface Maze {
  readonly grid: number[][];
  readonly source: P;
  readonly destination: P;
}

function mazeViz(g: ReadonlyArray<ReadonlyArray<number>>, dist: ReadonlyArray<ReadonlyArray<number>>, src: P, dst: P, cur: P | null, waiting: ReadonlyArray<P>, none: number): Viz {
  return cellViz(g, {
    text: (v, r, c) => {
      if (v === 0) return '#';
      const d = dist[r]?.[c] ?? none;
      const tag = r === dst[0] && c === dst[1] ? 'D' : r === src[0] && c === src[1] ? 'S' : '';
      if (d === none) return tag === '' ? '·' : tag;
      return tag === '' ? S(d) : `${tag}=${S(d)}`;
    },
    tone: (v, r, c) => (v === 0 ? 'off' : r === dst[0] && c === dst[1] ? 'on' : (dist[r]?.[c] ?? none) !== none ? 'done' : 'plain'),
    current: cur,
    waiting,
    waitingLabel: 'waiting in the queue',
  });
}

const mazeFn = N(1, 'Declares solve, which returns the fewest moves from the source cell to the destination, or -1.', 'The playground and the tests call solve with the maze and the two cells.', 'grid holds 1 for an open cell and 0 for a wall; source and destination are [row, column] pairs.', 'Returning one number keeps the answer simple; returning the path itself is a small extension.', 'Robot routing, game pathfinding, shortest walks on floor plans.');
const mazeSize = N(2, 'Reads the number of rows and columns of the maze.', 'Every neighbour has to be checked against the edges of the maze.', 'All rows have the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');

const mazeBrute: Approach<Maze, number> = {
  key: 'brute',
  name: 'Sweep the maze again and again, improving each distance from its neighbours',
  idea: 'Start every open cell at infinity and the source at 0. Sweep the whole maze; each open cell takes one more than its best neighbour if that is smaller. Repeat until a sweep changes nothing (the Bellman-Ford idea on a grid). A path that winds against the sweep direction needs many sweeps: O((R × C)²) in the worst case.',
  listing: `function solve({ grid, source, destination }) {
  const rows = grid.length, cols = grid[0].length;
  const dist = grid.map((row) => row.map(() => Infinity));
  dist[source[0]][source[1]] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === 0) continue;
        const best = 1 + Math.min(...[[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].map(([y, x]) => dist[y]?.[x] ?? Infinity));
        if (best < dist[r][c]) {
          dist[r][c] = best;
          changed = true;
        }
      }
    }
  }
  const d = dist[destination[0]][destination[1]];
  return d === Infinity ? -1 : d;
}`,
  syntaxLines: [15, 16, 17, 18, 21],
  notes: [
    mazeFn,
    mazeSize,
    N(3, 'Starts every cell at infinity: no way to reach it is known yet.', 'A sweep can only lower a distance, so every cell must start above any real answer.', 'A table of Infinity values the same shape as the maze.', 'Using -1 for "unknown" would break the comparison with the smaller value below.', 'Initialising shortest-path tables before relaxation.'),
    N(4, 'Sets the source cell to 0 moves.', 'Distances spread outwards from the only cell whose distance is known.', 'source[0] is the row and source[1] the column.', 'Seeding one cell is all relaxation needs; the sweeps do the rest.', 'Seeding Bellman-Ford with the start node.'),
    N(5, 'Starts the flag that says a sweep still improved something.', 'The loop must run at least once, so it starts as true.', 'A plain boolean, reset at the top of each sweep.', 'A fixed number of sweeps (rows × cols) also works but usually wastes many of them.', 'Repeat-until-stable loops in relaxation and fixed-point algorithms.'),
    N(6, 'Keeps sweeping while the last sweep changed a distance.', 'Once a whole sweep changes nothing, every distance is final.', 'A while loop on the flag.', 'Stopping early is what keeps easy mazes cheap.', 'Fixed-point iteration: data-flow analysis, Bellman-Ford, value iteration.'),
    N(7, 'Clears the flag at the start of a sweep.', 'Only an improvement made during this sweep may set it again.', 'Assigns false before the double loop.', 'Counting improvements instead of a flag gives the same stopping rule.', 'Detecting whether one pass of an iterative method did anything.'),
    N(8, 'Walks the rows, top to bottom.', 'Every cell is looked at once per sweep.', 'Together with the column loop, a full scan of the maze.', 'The scan order matters only for speed: paths that run against it need more sweeps.', 'Row-major scans of a grid.'),
    N(9, 'Walks the columns of the row, left to right.', 'Together with the row loop this reaches every cell.', 'rows × cols cells per sweep.', 'A flat loop over r × cols + c works the same way.', 'The inner loop of a grid scan.'),
    N(10, 'Skips wall cells, which never get a distance.', 'A wall can never be stood on, so its distance stays infinite.', 'continue jumps to the next cell when the value is 0.', 'Leaving walls at infinity also stops them helping any neighbour.', 'Ignoring blocked cells in grid searches.'),
    N(11, 'Works out one more than the smallest distance among the four neighbours.', 'The best way into this cell is one move from its best neighbour.', 'dist[y]?.[x] ?? Infinity reads a neighbour, giving Infinity for one outside the maze.', 'Optional chaining folds the bounds checks into the read; four if statements would say the same.', 'Relaxing a node from all its incoming edges at once.'),
    N(12, 'Checks whether that beats the distance the cell has now.', 'Only a strictly better distance is worth writing.', 'A strict comparison, so equal values change nothing.', 'Using <= would set the flag forever and never stop.', 'The relaxation test of every shortest-path algorithm.'),
    N(13, 'Writes the better distance.', 'Neighbours read it later in this sweep or the next one.', 'Assigns best into dist[r][c].', 'Writing in place lets a good value travel far in one sweep when it runs with the scan.', 'Gauss-Seidel style in-place updates.'),
    N(14, 'Records that this sweep improved something.', 'Another sweep is needed, because the new value may improve its neighbours.', 'Sets the flag to true.', 'This flag is the only thing that keeps the outer loop running.', 'Change tracking in iterative algorithms.'),
    N(19, 'Reads the final distance of the destination.', 'After the last sweep every distance is the true shortest one.', 'destination[0] is the row and destination[1] the column.', 'Reading it once keeps the return line short.', 'Looking up the answer in a filled distance table.'),
    N(20, 'Returns the distance, or -1 if it is still infinite.', 'Infinity means no chain of open cells joins the two.', 'A conditional expression turns Infinity into -1.', 'Returning Infinity itself would break callers that expect a whole number.', 'Returning a sentinel for "unreachable".'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each sweep reads every cell and its four neighbours; a winding path can need up to R × C sweeps before nothing changes. The distance table is the only extra memory.' },
  run({ grid, source, destination }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const dist = grid.map((row) => row.map(() => Infinity));
    const pic = (cur: P | null = null) => mazeViz(grid, dist, source, destination, cur, [], Infinity);
    t.emit('size', 2, `The maze is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('init', 3, 'Every cell starts at ∞: nothing is known yet.', pic(), [['dist', '∞ everywhere']]);
    (dist[source[0]] ?? [])[source[1]] = 0;
    t.emit('seed', 4, `The source ${at(source[0], source[1])} is 0 moves from itself.`, pic(source), [['dist[source]', 0]]);
    let changed = true;
    t.emit('flag', 5, 'Set changed = true so the first sweep runs.', pic(), [['changed', 'true']]);
    let sweep = 0;
    for (;;) {
      t.emit('loop', 6, changed ? `The last sweep changed something: run sweep ${S(sweep + 1)}.` : 'A whole sweep changed nothing: every distance is final.', pic(), [['changed', S(changed)]]);
      if (!changed) break;
      sweep++;
      changed = false;
      t.emit('reset', 7, `Sweep ${S(sweep)} starts with changed = false.`, pic(), [['changed', 'false']]);
      for (let r = 0; r < rows; r++) {
        t.emit('row', 8, `Sweep ${S(sweep)}: scan row ${S(r)}.`, pic(), [['r', r]]);
        t.emit('cols', 9, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
        for (let c = 0; c < cols; c++) {
          if (grid[r]?.[c] === 0) {
            t.emit('wall', 10, `${at(r, c)} is a wall: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
            continue;
          }
          const near = FOUR(r, c).map(([y, x]) => dist[y]?.[x] ?? Infinity);
          const best = 1 + Math.min(...near);
          t.emit('best', 11, `Neighbours of ${at(r, c)} hold ${near.map(inf).join(', ')}; best + 1 = ${inf(best)}.`, pic([r, c]), [['r', r], ['c', c], ['best', inf(best)]]);
          const now = dist[r]?.[c] ?? Infinity;
          t.emit('test', 12, best < now ? `${inf(best)} beats ${inf(now)}: improve it.` : `${inf(best)} does not beat ${inf(now)}: keep it.`, pic([r, c]), [['best', inf(best)], ['dist[r][c]', inf(now)]]);
          if (best < now) {
            (dist[r] ?? [])[c] = best;
            t.emit('write', 13, `${at(r, c)} is now ${S(best)} move(s) from the source.`, pic([r, c]), [['dist[r][c]', best]]);
            changed = true;
            t.emit('changed', 14, 'Something improved, so another sweep will follow.', pic([r, c]), [['changed', 'true']]);
          }
        }
      }
    }
    const d = dist[destination[0]]?.[destination[1]] ?? Infinity;
    t.emit('read', 19, `The destination ${at(destination[0], destination[1])} ends at ${inf(d)}.`, pic(destination), [['d', inf(d)]]);
    const out = d === Infinity ? -1 : d;
    t.emit('return', 20, d === Infinity ? 'No chain of open cells reaches the destination: return -1.' : `Return ${S(out)} move(s).`, pic(destination), [['result', out]]);
    return out;
  },
};

export const binaryMazeDistance: AlgorithmDef<Maze, number> = {
  id: 'binary-maze-distance',
  title: 'Shortest Distance in a Binary Maze',
  source: credit(304, 'Shortest Distance in a Binary Maze', 403, 'shortest-path-with-minimum-effort'),
  family: 'graph',
  catalogueIds: ['t0304'],
  fields: [
    { name: 'grid', label: 'Maze', hint: 'One row per line: 1 is an open cell, 0 is a wall. Up to 4 × 4.', multiline: true },
    { name: 'source', label: 'Source cell', hint: 'Row and column, like 0 0. Must be an open cell (1).' },
    { name: 'destination', label: 'Destination cell', hint: 'Row and column, like 3 4. Must be an open cell (1).' },
  ],
  limits: '1–4 rows, 1–4 columns, cells 0 or 1; source and destination are open cells. (The original allows up to 500 × 500; 4 × 4 keeps the repeated-sweep version short enough to step through.)',
  parse(raw) {
    const g = gridOf(raw['grid'], 'grid', { maxR: 4, maxC: 4, lo: 0, hi: 1 });
    if (!g.ok) return g;
    const rows = g.input.length;
    const cols = g.input[0]?.length ?? 0;
    const s = cellOf(raw['source'], 'source', rows, cols);
    if (!s.ok) return s;
    const d = cellOf(raw['destination'], 'destination', rows, cols);
    if (!d.ok) return d;
    if (g.input[s.input[0]]?.[s.input[1]] !== 1) return err('source', 'The source must be an open cell (a 1).');
    if (g.input[d.input[0]]?.[d.input[1]] !== 1) return err('destination', 'The destination must be an open cell (a 1).');
    return { ok: true, input: { grid: g.input, source: s.input, destination: d.input } };
  },
  optimalName: 'Breadth-first search from the source',
  approaches: [mazeBrute],
  listing: `function solve({ grid, source, destination }) {
  const rows = grid.length, cols = grid[0].length;
  const dist = grid.map((row) => row.map(() => -1));
  const [sr, sc] = source, [dr, dc] = destination;
  dist[sr][sc] = 0;
  const queue = [[sr, sc]];
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    if (r === dr && c === dc) return dist[r][c];
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (grid[y][x] === 0 || dist[y][x] !== -1) continue;
      dist[y][x] = dist[r][c] + 1;
      queue.push([y, x]);
    }
  }
  return -1;
}`,
  syntaxLines: [15, 16, 18],
  notes: [
    mazeFn,
    mazeSize,
    N(3, 'Makes a distance table with -1 in every cell, meaning "not reached yet".', 'It records each cell\'s distance and doubles as the visited mark.', 'A table of -1 values the same shape as the maze.', 'A separate visited table would work too but duplicates what -1 already says.', 'Distance tables in breadth-first search.'),
    N(4, 'Unpacks the row and column of the source and of the destination.', 'Short names keep the lines below readable.', 'Array destructuring of the two [row, column] pairs.', 'Reading source[0] everywhere would work but is harder to follow.', 'Naming coordinates at the start of a grid search.'),
    N(5, 'Sets the source to 0 moves.', 'The search grows outwards from here, one move per ring.', 'Writes 0 into the distance table, which also marks it visited.', 'Marking it before the loop stops it being queued twice.', 'Seeding a breadth-first search.'),
    N(6, 'Starts the queue with the source cell.', 'BFS takes cells in the order they were found, so nearer cells always come first.', 'An array of [row, column] pairs read from the front by head.', 'shift() would also take from the front but costs a copy each time.', 'First-in-first-out queues in breadth-first search.'),
    N(7, 'Takes queued cells one by one, front first.', 'Cells come out in order of distance, which is why the first arrival is the shortest.', 'head moves forward instead of removing from the array.', 'A head index keeps every take O(1).', 'Array-backed queues.'),
    N(8, 'Reads the cell at the front of the queue.', 'Its neighbours are the cells one move further away.', 'Destructuring names its row and column.', 'Storing the distance in the queue is an option; the table already has it.', 'Dequeuing in breadth-first search.'),
    N(9, 'Stops as soon as the destination comes off the queue.', 'BFS takes cells in distance order, so this is already the fewest moves.', 'Compares both coordinates with the destination and returns its distance.', 'Searching the whole maze first gives the same answer but does extra work.', 'Early exit in single-target breadth-first search.'),
    N(10, 'Looks at the four cells beside it: down, up, right, left.', 'One move goes up, down, left or right; diagonals are not allowed.', 'Builds the four neighbour coordinates from r and c.', 'A shared direction list would work the same way.', 'Grid neighbour enumeration.'),
    N(11, 'Skips a neighbour outside the maze.', 'Reading outside the grid would be an error.', 'Four bounds tests joined with ||.', 'Checking bounds first keeps grid[y][x] safe on the next line.', 'Bounds checks in grid searches.'),
    N(12, 'Skips walls and cells that already have a distance.', 'A wall cannot be entered, and a reached cell already has its shortest distance.', 'Tests the maze value and the distance table.', 'Marking on discovery (not on removal) keeps each cell in the queue once.', 'Visited checks in breadth-first search.'),
    N(13, 'Gives the neighbour one move more than the current cell.', 'It is first reached from here, so this is its shortest distance.', 'dist[r][c] + 1 written into the table.', 'In BFS the first distance written is final; no later check is needed.', 'Labelling levels in breadth-first search.'),
    N(14, 'Puts the neighbour at the back of the queue.', 'Its own neighbours are explored after every cell that is nearer.', 'push appends the pair.', 'A stack here would give depth-first order and wrong distances.', 'Enqueuing in breadth-first search.'),
    N(17, 'Returns -1 when the queue runs dry.', 'Every reachable cell was taken and the destination was not among them.', 'The loop ends without the early return.', 'Returning the distance table entry (-1) would say the same thing.', 'Returning a sentinel for "unreachable".'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Each open cell enters the queue at most once and checks four neighbours. The distance table and the queue are at most the size of the maze.' },
  run({ grid, source, destination }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const dist = grid.map((row) => row.map(() => -1));
    const queue: P[] = [];
    let head = 0;
    const pic = (cur: P | null = null) => mazeViz(grid, dist, source, destination, cur, queue.slice(head + (cur === null ? 0 : 1)), -1);
    t.emit('size', 2, `The maze is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('init', 3, 'Every cell starts at -1: not reached yet.', pic(), [['dist', '-1 everywhere']]);
    const [sr, sc] = source;
    const [dr, dc] = destination;
    t.emit('names', 4, `Source ${at(sr, sc)}, destination ${at(dr, dc)}.`, pic(), [['sr', sr], ['sc', sc], ['dr', dr], ['dc', dc]]);
    (dist[sr] ?? [])[sc] = 0;
    t.emit('seed', 5, `The source ${at(sr, sc)} is 0 moves from itself.`, pic(source), [['dist[sr][sc]', 0]]);
    queue.push([sr, sc]);
    t.emit('queue', 6, 'The queue starts with just the source.', pic(), [['queue', 1]]);
    for (head = 0; ; head++) {
      if (head >= queue.length) {
        t.emit('loop', 7, 'The queue is empty: every reachable cell has been taken.', pic(), [['head', head]]);
        break;
      }
      t.emit('loop', 7, `${S(queue.length - head)} cell(s) wait in the queue; take the front one.`, pic(), [['head', head]]);
      const [r, c] = queue[head] as P;
      const d = dist[r]?.[c] ?? -1;
      t.emit('take', 8, `Take ${at(r, c)}, which is ${S(d)} move(s) from the source.`, pic([r, c]), [['r', r], ['c', c]]);
      if (r === dr && c === dc) {
        t.emit('found', 9, `${at(r, c)} is the destination: return ${S(d)}.`, pic([r, c]), [['result', d]]);
        return d;
      }
      t.emit('found', 9, `${at(r, c)} is not the destination: keep going.`, pic([r, c]), [['r', r], ['c', c]]);
      t.emit('around', 10, `Look at the four cells beside ${at(r, c)}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of FOUR(r, c)) {
        if (!inside(y, x, rows, cols)) {
          t.emit('out', 11, `${at(y, x)} is outside the maze: skip it.`, pic([r, c]), [['y', y], ['x', x]]);
          continue;
        }
        if (grid[y]?.[x] === 0 || dist[y]?.[x] !== -1) {
          t.emit('skip', 12, grid[y]?.[x] === 0 ? `${at(y, x)} is a wall: skip it.` : `${at(y, x)} already has distance ${S(dist[y]?.[x] ?? -1)}: skip it.`, pic([r, c]), [['y', y], ['x', x]]);
          continue;
        }
        (dist[y] ?? [])[x] = d + 1;
        t.emit('label', 13, `${at(y, x)} is first reached from ${at(r, c)}: ${S(d + 1)} move(s).`, pic([y, x]), [['dist[y][x]', d + 1]]);
        queue.push([y, x]);
        t.emit('push', 14, `${at(y, x)} joins the back of the queue.`, pic([r, c]), [['queue', queue.length - head - 1]]);
      }
    }
    t.emit('return', 17, 'The destination was never reached: return -1.', pic(), [['result', -1]]);
    return -1;
  },
  oracle({ grid, source, destination }) {
    // Grow the set of cells reachable in k moves, one k at a time, until the destination shows up.
    const key = (r: number, c: number) => `${S(r)},${S(c)}`;
    const goal = key(destination[0], destination[1]);
    let ring = new Set([key(source[0], source[1])]);
    const all = new Set(ring);
    for (let k = 0; ring.size > 0; k++) {
      if (ring.has(goal)) return k;
      const next = new Set<string>();
      for (const cell of ring) {
        const [r, c] = cell.split(',').map(Number) as P;
        for (const [y, x] of FOUR(r, c)) {
          const id = key(y, x);
          if (grid[y]?.[x] === 1 && !all.has(id)) {
            all.add(id);
            next.add(id);
          }
        }
      }
      ring = next;
    }
    return -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A maze is a grid of 1s (open cells) and 0s (walls). From an open source cell you may step up, down, left or right onto another open cell. Return the fewest steps needed to reach the open destination cell, or -1 if no route of open cells joins the two.',
    inputFormat: 'The maze, one row of 0s and 1s per line (up to 4 × 4), then the source and the destination as "row column".',
    outputFormat: 'One whole number: the fewest moves, 0 when source and destination are the same cell, or -1 if the destination cannot be reached.',
    intuition: 'Every move costs the same, so the shortest route is found by exploring in rings: first all cells one move away, then all cells two moves away, and so on. The first ring that contains the destination gives the answer. A queue produces exactly that ring order.',
    bruteForce: 'Treat it as a general shortest-path problem: start every cell at infinity and the source at 0, then sweep the maze repeatedly, letting each open cell take one more than its best neighbour. Stop when a sweep changes nothing. Correct, but a winding route needs many sweeps: O((R × C)²).',
    optimal: 'Breadth-first search from the source with a distance table that doubles as the visited mark. Each open neighbour that has no distance yet gets the current distance plus one and joins the queue. Return as soon as the destination is taken off the queue, or -1 when the queue empties: O(R × C).',
    edgeCases: ['Source and destination are the same cell: the answer is 0.', 'The destination is sealed off by walls: the answer is -1.', 'A one-cell maze: the only possible source and destination give 0.', 'A route that must wind back and forth: BFS still finds it in one pass.'],
    mistakes: ['Marking a cell visited only when it leaves the queue, so it can be queued several times.', 'Forgetting to skip walls, or allowing diagonal moves.', 'Using depth-first search, which finds a route but not the shortest one.', 'Checking grid[y][x] before the bounds test and reading outside the maze.'],
    hints: ['Every move costs one. Which search visits cells in order of their distance?', 'How can one table store both "visited" and "how far"?', 'When can you stop without exploring the whole maze?'],
    interview: 'Say that equal step costs make this a plain BFS (Dijkstra is not needed). Mention marking on enqueue, the early return at the destination, the -1 case, and O(R × C) time and space. A good follow-up is returning the path itself by storing a parent per cell.',
  },
  examples: [
    { name: 'Around a wall', raw: { grid: '1 1 1 1\n0 0 1 0\n1 1 1 1\n1 0 0 1', source: '3 0', destination: '0 0' }, why: 'The only way up is through the gap in column 2, so the route goes up, right, up through the gap and back left: 7 moves.' },
    { name: 'Sealed off', raw: { grid: '1 1 0\n1 0 1\n0 1 1', source: '0 0', destination: '2 2' }, why: 'Walls cut the maze in two, so the destination cannot be reached: -1.' },
    { name: 'Already there', raw: { grid: '1 0\n1 1', source: '1 1', destination: '1 1' }, why: 'The source is the destination: 0 moves.' },
    { name: 'Open field', raw: { grid: '1 1 1\n1 1 1', source: '0 2', destination: '1 0' }, why: 'With no walls the answer is the row difference plus the column difference: 3.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, 1, 4);
    const wall = rand() < 0.3 ? 0.1 : 0.3;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < wall ? 0 : 1)));
    const open: P[] = [];
    g.forEach((row, r) => row.forEach((v, c) => { if (v === 1) open.push([r, c]); }));
    if (open.length === 0) {
      (g[0] ?? [])[0] = 1;
      open.push([0, 0]);
    }
    const s = open[randInt(rand, 0, open.length - 1)] as P;
    const d = rand() < 0.1 ? s : (open[randInt(rand, 0, open.length - 1)] as P);
    return { grid: gridText(g), source: `${S(s[0])} ${S(s[1])}`, destination: `${S(d[0])} ${S(d[1])}` };
  },
};

// ───────────────────────────── 404 Path with minimum effort ─────────────────────────────

interface Heights {
  readonly heights: number[][];
}

/** Heights with, where known, the effort so far in brackets. */
function effortViz(h: ReadonlyArray<ReadonlyArray<number>>, known: (r: number, c: number) => string | null, settled: (r: number, c: number) => boolean, cur: P | null, waiting: ReadonlyArray<P>, label: string): Viz {
  return cellViz(h, {
    text: (v, r, c) => {
      const k = known(r, c);
      return k === null ? S(v) : `${S(v)} (${k})`;
    },
    tone: (_v, r, c) => (settled(r, c) ? 'done' : known(r, c) !== null ? 'on' : 'plain'),
    current: cur,
    waiting,
    waitingLabel: label,
  });
}

const effFn = N(1, 'Declares solve, which returns the smallest possible effort of a route from the top-left to the bottom-right cell.', 'The playground and the tests call solve with the grid of heights.', 'heights is an array of rows of whole numbers; it is only read, never changed.', 'Returning the effort alone keeps the answer small; the route itself is an easy extension.', 'Route planning where the worst single step matters more than the total: hiking, cable slack, network bottlenecks.');
const effSize = N(2, 'Reads the number of rows and columns.', 'The target is the cell in the last row and last column, and every step must stay inside.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length inside every test.', 'The first line of almost any grid algorithm.');

const effBrute: Approach<Heights, number> = {
  key: 'brute',
  name: 'Guess an effort limit, test it with BFS, and binary-search the guess',
  idea: 'For a fixed limit, a BFS that only takes steps whose height change is at most the limit tells whether the corner can be reached. Small limits fail and big ones succeed, so binary-search the smallest limit that succeeds. Each guess is a whole BFS: O(R × C × log H) for heights spread over H.',
  listing: `function solve({ heights }) {
  const rows = heights.length, cols = heights[0].length;
  const flat = heights.flat();
  let lo = 0, hi = Math.max(...flat) - Math.min(...flat);
  while (lo < hi) {
    const limit = Math.floor((lo + hi) / 2);
    const seen = heights.map((row) => row.map(() => false));
    seen[0][0] = true;
    const queue = [[0, 0]];
    for (let head = 0; head < queue.length; head++) {
      const [r, c] = queue[head];
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
        if (Math.abs(heights[y][x] - heights[r][c]) > limit) continue;
        seen[y][x] = true;
        queue.push([y, x]);
      }
    }
    if (seen[rows - 1][cols - 1]) hi = limit;
    else lo = limit + 1;
  }
  return lo;
}`,
  syntaxLines: [17, 18, 21, 23],
  notes: [
    effFn,
    effSize,
    N(3, 'Lays all the heights out in one list.', 'The largest and smallest height bound the possible answers.', 'flat() joins the rows into one array.', 'Two nested loops tracking a maximum and minimum would do the same.', 'Finding the range of values in a table.'),
    N(4, 'Sets the range of possible efforts: from 0 up to the biggest height difference anywhere.', 'No step can change height by more than max − min, so that limit always succeeds.', 'lo starts at 0 and hi at the spread of all heights.', 'Starting hi at a fixed large number works too but needs more guesses.', 'Bounding a binary search on the answer.'),
    N(5, 'Keeps guessing while more than one effort is still possible.', 'When lo meets hi, that single value is the smallest limit that works.', 'A while loop on lo < hi.', 'This form never tests the same limit twice and needs no separate answer variable.', 'Binary search for the first value where a test turns true.'),
    N(6, 'Picks the middle of the range as the limit to test.', 'Each test halves the range of possible answers.', 'Math.floor rounds down, so the range always shrinks.', 'Testing every limit from 0 upwards also works but costs up to H tests instead of log H.', 'Binary search on the answer.'),
    N(7, 'Makes a fresh "reached" mark for every cell.', 'Each test is a separate search with its own limit.', 'A table of false values the same shape as the grid.', 'Reusing the old table would mix up the results of different limits.', 'Visited tables in grid searches.'),
    N(8, 'Marks the top-left start cell as reached.', 'Every route begins there.', 'Writes true into seen[0][0].', 'Marking before the loop stops it being queued twice.', 'Seeding a breadth-first search.'),
    N(9, 'Starts the queue with the start cell.', 'The search spreads out from it through allowed steps.', 'An array of [row, column] pairs read from the front by head.', 'A stack would work as well; only reachability matters here, not distance.', 'Queues in reachability searches.'),
    N(10, 'Takes queued cells one by one until none are left.', 'Every cell reachable under the limit passes through here once.', 'head moves forward instead of removing from the array.', 'A head index keeps every take O(1).', 'Array-backed queues.'),
    N(11, 'Reads the cell at the front of the queue.', 'Its neighbours are the next candidates.', 'Destructuring names its row and column.', 'Storing flat indices would save memory but read less clearly.', 'Dequeuing in breadth-first search.'),
    N(12, 'Looks at the four cells beside it: down, up, right, left.', 'Moves are only up, down, left or right.', 'Builds the four neighbour coordinates from r and c.', 'A shared direction list would work the same way.', 'Grid neighbour enumeration.'),
    N(13, 'Skips a neighbour that is outside the grid or already reached.', 'Outside cells do not exist, and a reached cell is already in the queue.', 'Bounds tests first, so seen[y][x] is only read inside the grid.', 'Joining the tests with || keeps the loop body flat.', 'Bounds and visited checks in grid searches.'),
    N(14, 'Skips a step whose height change is above the limit.', 'Under this limit such a step is forbidden.', 'Math.abs of the difference between the two heights.', 'Only the single step matters; the route\'s earlier steps already passed the same test.', 'Filtering edges by a threshold before searching.'),
    N(15, 'Marks the neighbour as reached.', 'It will not be queued again by another cell.', 'Writes true into the table.', 'Marking on discovery keeps each cell in the queue once.', 'Visited marks in breadth-first search.'),
    N(16, 'Adds the neighbour to the back of the queue.', 'Its own neighbours are explored later.', 'push appends the pair.', 'Order does not matter for a yes/no reachability test.', 'Enqueuing in breadth-first search.'),
    N(19, 'If the corner was reached, this limit works: keep it as the new top.', 'The answer is this limit or something smaller.', 'hi = limit keeps the working value inside the range.', 'Setting hi = limit − 1 would lose the answer when this was it.', 'Shrinking the range in a first-true binary search.'),
    N(20, 'Otherwise the limit is too small: the answer is above it.', 'Every limit up to this one fails as well.', 'lo moves to limit + 1.', 'Moving lo to limit would loop forever when hi = lo + 1.', 'Shrinking the range in a first-true binary search.'),
    N(22, 'Returns the smallest limit that let the search reach the corner.', 'lo and hi met on it.', 'Returns lo, where the range closed.', 'Returning hi would be the same value.', 'Reading the result of a binary search on the answer.'),
  ],
  complexity: { time: 'O(R × C × log H)', space: 'O(R × C)', reason: 'Binary search makes about log H guesses, where H is the spread of heights; each guess runs a BFS that visits every cell once and checks four neighbours. Each search keeps one reached table and one queue.' },
  run({ heights }, t) {
    const rows = heights.length;
    const cols = heights[0]?.length ?? 0;
    let seen = heights.map((row) => row.map(() => false));
    let queue: P[] = [];
    let head = 0;
    let limit = -1;
    const pic = (cur: P | null = null) => effortViz(heights, (r, c) => (limit >= 0 && seen[r]?.[c] === true ? 'ok' : null), () => false, cur, queue.slice(head), `waiting, limit ${S(limit)}`);
    t.emit('size', 2, `The grid is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    const flat = heights.flat();
    t.emit('flat', 3, `All heights in one list: ${flat.join(', ')}.`, pic(), [['flat', flat.join(',')]]);
    let lo = 0;
    let hi = Math.max(...flat) - Math.min(...flat);
    t.emit('range', 4, `The answer lies between 0 and ${S(hi)} (highest minus lowest height).`, pic(), [['lo', lo], ['hi', hi]]);
    for (;;) {
      t.emit('loop', 5, lo < hi ? `Efforts ${S(lo)} to ${S(hi)} are still possible: test one.` : `lo = hi = ${S(lo)}: only one effort is left.`, pic(), [['lo', lo], ['hi', hi]]);
      if (lo >= hi) break;
      limit = Math.floor((lo + hi) / 2);
      seen = heights.map((row) => row.map(() => false));
      queue = [];
      head = 0;
      t.emit('mid', 6, `Test the limit ${S(limit)}: may every step change height by at most ${S(limit)}?`, pic(), [['limit', limit]]);
      t.emit('seen', 7, 'Start a fresh table: no cell reached yet.', pic(), [['seen', 'all false']]);
      (seen[0] ?? [])[0] = true;
      t.emit('start', 8, 'The start (0, 0) is reached.', pic([0, 0]), [['seen[0][0]', 'true']]);
      queue.push([0, 0]);
      t.emit('queue', 9, 'The queue starts with the start cell.', pic(), [['queue', 1]]);
      for (head = 0; ; head++) {
        if (head >= queue.length) {
          t.emit('loop', 10, `The queue is empty: this search reached ${S(queue.length)} cell(s).`, pic(), [['head', head]]);
          break;
        }
        const [r, c] = queue[head] as P;
        const h = heights[r]?.[c] ?? 0;
        t.emit('take', 11, `Take ${at(r, c)}, height ${S(h)}.`, pic([r, c]), [['r', r], ['c', c]]);
        const nb = FOUR(r, c).filter(([y, x]) => inside(y, x, rows, cols));
        t.emit('around', 12, `Inside the grid, ${at(r, c)} touches ${nb.map(([y, x]) => at(y, x)).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
        for (const [y, x] of nb) {
          if (seen[y]?.[x] === true) {
            t.emit('seen', 13, `${at(y, x)} is already reached: skip it.`, pic([r, c]), [['y', y], ['x', x]]);
            continue;
          }
          const diff = Math.abs((heights[y]?.[x] ?? 0) - h);
          if (diff > limit) {
            t.emit('steep', 14, `Stepping to ${at(y, x)} changes height by ${S(diff)}, more than ${S(limit)}: not allowed.`, pic([r, c]), [['diff', diff], ['limit', limit]]);
            continue;
          }
          (seen[y] ?? [])[x] = true;
          t.emit('mark', 15, `Stepping to ${at(y, x)} changes height by ${S(diff)} ≤ ${S(limit)}: reached.`, pic([y, x]), [['diff', diff]]);
          queue.push([y, x]);
          t.emit('push', 16, `${at(y, x)} joins the queue.`, pic([r, c]), [['queue', queue.length - head - 1]]);
        }
      }
      if (seen[rows - 1]?.[cols - 1] === true) {
        hi = limit;
        t.emit('hi', 19, `The corner was reached with limit ${S(limit)}: the answer is at most ${S(limit)}.`, pic([rows - 1, cols - 1]), [['lo', lo], ['hi', hi]]);
      } else {
        lo = limit + 1;
        t.emit('lo', 20, `The corner was not reached with limit ${S(limit)}: the answer is at least ${S(lo)}.`, pic([rows - 1, cols - 1]), [['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('return', 22, `The smallest working limit is ${S(lo)}.`, pic(), [['result', lo]]);
    return lo;
  },
};

export const minEffortPath: AlgorithmDef<Heights, number> = {
  id: 'min-effort-path',
  title: 'Path with minimum effort',
  source: credit(401, 'Path with minimum effort', 404, 'path-with-minimum-effort'),
  family: 'graph',
  catalogueIds: ['t0401'],
  fields: [{ name: 'heights', label: 'Heights', hint: 'One row per line, each height a digit from 1 to 9. Up to 4 × 4.', multiline: true }],
  limits: '1–4 rows, 1–4 columns, heights 1 to 9 (one digit each). (The original allows 100 × 100 and heights up to 1,000,000.)',
  parse(raw) {
    const g = gridOf(raw['heights'], 'heights', { maxR: 4, maxC: 4, lo: 1, hi: 9 });
    return g.ok ? { ok: true, input: { heights: g.input } } : g;
  },
  optimalName: 'Dijkstra where a route costs its largest single step',
  approaches: [effBrute],
  listing: `function solve({ heights }) {
  const rows = heights.length, cols = heights[0].length;
  const effort = new Array(rows * cols).fill(Infinity);
  const done = new Array(rows * cols).fill(false);
  effort[0] = 0;
  while (true) {
    let best = -1;
    for (let i = 0; i < rows * cols; i++) {
      if (!done[i] && (best === -1 || effort[i] < effort[best])) best = i;
    }
    const r = Math.floor(best / cols), c = best % cols;
    if (best === rows * cols - 1) return effort[best];
    done[best] = true;
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols || done[y * cols + x]) continue;
      const e = Math.max(effort[best], Math.abs(heights[y][x] - heights[r][c]));
      if (e < effort[y * cols + x]) effort[y * cols + x] = e;
    }
  }
}`,
  syntaxLines: [10, 18, 19, 20],
  notes: [
    effFn,
    effSize,
    N(3, 'Gives every cell a best-known effort of infinity, numbered row by row (cell i is row i / cols, column i % cols).', 'Efforts only ever go down, so each starts above any real answer.', 'One flat array of rows × cols entries.', 'A 2-D table works too; a flat index makes the "pick the smallest" scan one loop.', 'Distance arrays in Dijkstra\'s algorithm.'),
    N(4, 'Marks every cell as not yet settled.', 'A settled cell\'s effort is final and is never changed again.', 'One false per cell, same numbering as effort.', 'A priority queue would skip settled cells by comparing stale entries instead.', 'The "done" set in Dijkstra\'s algorithm.'),
    N(5, 'The start cell costs nothing to stand on: effort 0.', 'Every route grows out of the start.', 'Cell 0 is the top-left cell.', 'Seeding one cell is all Dijkstra needs.', 'Seeding a shortest-path search.'),
    N(6, 'Repeats until the bottom-right cell is settled.', 'The grid is connected, so the target is always settled eventually and the return inside ends the loop.', 'An endless loop left by the return on line 12.', 'Looping rows × cols times would also bound it.', 'Main loops that end by returning the answer.'),
    N(7, 'Starts the search for the unsettled cell with the smallest effort.', 'Dijkstra always settles the cheapest unsettled cell next.', 'best = -1 means none chosen yet.', 'A min-heap finds it in O(log n) instead of this O(n) scan.', 'Picking the next node in Dijkstra\'s algorithm.'),
    N(8, 'Scans every cell.', 'The smallest unsettled effort could be anywhere.', 'A for loop over the flat indices.', 'With a heap this whole scan becomes one pop.', 'Linear-scan Dijkstra on small or dense graphs.'),
    N(9, 'Keeps the unsettled cell with the smallest effort.', 'That cell\'s effort can no longer be improved by any other route.', 'Takes i when nothing is chosen yet or when it is strictly smaller; ties keep the lower index.', 'Strictly smaller keeps the first of equal cells, which makes the order predictable.', 'Minimum selection with a tie rule.'),
    N(11, 'Turns the chosen index back into a row and a column.', 'The neighbours are found by moving in the grid.', 'Integer division gives the row, the remainder the column.', 'Storing pairs in the arrays would avoid this but complicate the scan.', 'Converting flat indices to 2-D coordinates.'),
    N(12, 'Returns as soon as the bottom-right cell is the one picked.', 'Once picked, its effort is final: no other route can beat it.', 'rows × cols − 1 is the last flat index.', 'Running Dijkstra to the end would give the same value with more work.', 'Early exit in single-target Dijkstra.'),
    N(13, 'Settles the chosen cell.', 'Its effort is final, so it will not be picked or changed again.', 'Writes true into done.', 'Without this the same cell would be picked forever.', 'Closing a node in Dijkstra\'s algorithm.'),
    N(14, 'Looks at the four cells beside it: down, up, right, left.', 'A route can continue from here in any of the four directions.', 'Builds the four neighbour coordinates from r and c.', 'A shared direction list would work the same way.', 'Grid neighbour enumeration.'),
    N(15, 'Skips neighbours outside the grid or already settled.', 'Outside cells do not exist and settled ones are final.', 'Bounds tests first, then the done flag at the flat index.', 'Joining the tests with || keeps the loop body flat.', 'Bounds and settled checks in grid Dijkstra.'),
    N(16, 'Works out the effort of reaching the neighbour through this cell.', 'A route\'s effort is its largest single step, so it is the bigger of the effort so far and this step.', 'Math.max of the current effort and the height change.', 'Adding instead of taking the maximum would solve the sum-of-steps problem instead.', 'Bottleneck (minimax) paths: the widest pipe, the safest bridge.'),
    N(17, 'Keeps that effort if it beats the neighbour\'s best so far.', 'A cheaper way into the neighbour has been found.', 'A strict comparison and one assignment.', 'With a heap this is where the neighbour would be pushed again.', 'The relaxation step of Dijkstra\'s algorithm.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each of the R × C cells is settled once, and choosing it scans every cell; the four neighbour updates are O(1). With a min-heap instead of the scan the time is O(R × C × log(R × C)). The effort and done arrays hold one entry per cell.' },
  run({ heights }, t) {
    const rows = heights.length;
    const cols = heights[0]?.length ?? 0;
    const total = rows * cols;
    const effort = new Array<number>(total).fill(Infinity);
    const done = new Array<boolean>(total).fill(false);
    const id = (r: number, c: number) => r * cols + c;
    const pic = (cur: P | null = null) =>
      effortViz(heights, (r, c) => ((effort[id(r, c)] ?? Infinity) === Infinity ? null : S(effort[id(r, c)])), (r, c) => done[id(r, c)] === true, cur,
        effort.flatMap((e, i) => (e !== Infinity && done[i] !== true ? [[Math.floor(i / cols), i % cols] as P] : [])), 'reached, not settled');
    t.emit('size', 2, `The grid is ${S(rows)} × ${S(cols)}: cells 0 to ${S(total - 1)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('init', 3, 'Every cell starts with effort ∞.', pic(), [['effort', '∞ everywhere']]);
    t.emit('done', 4, 'No cell is settled yet.', pic(), [['done', 'all false']]);
    effort[0] = 0;
    t.emit('seed', 5, 'The start (0, 0) has effort 0.', pic([0, 0]), [['effort[0]', 0]]);
    for (;;) {
      t.emit('loop', 6, 'Pick the next cell to settle.', pic(), []);
      let best = -1;
      t.emit('best', 7, 'No cell chosen yet.', pic(), [['best', -1]]);
      for (let i = 0; i < total; i++) if (done[i] !== true && (best === -1 || (effort[i] ?? Infinity) < (effort[best] ?? Infinity))) best = i;
      const open = effort.flatMap((e, i) => (done[i] !== true ? [`${S(i)}:${inf(e)}`] : []));
      t.emit('scan', 8, `Unsettled cells (index:effort): ${open.join(' ')}.`, pic(), [['cells', total]]);
      const r = Math.floor(best / cols);
      const c = best % cols;
      const e0 = effort[best] ?? Infinity;
      t.emit('pick', 9, `The smallest is cell ${S(best)} with effort ${inf(e0)}.`, pic([r, c]), [['best', best]]);
      t.emit('rc', 11, `Cell ${S(best)} is ${at(r, c)}.`, pic([r, c]), [['r', r], ['c', c]]);
      if (best === total - 1) {
        t.emit('found', 12, `${at(r, c)} is the bottom-right corner: its effort ${S(e0)} is final.`, pic([r, c]), [['result', e0]]);
        return e0;
      }
      t.emit('found', 12, `${at(r, c)} is not the corner yet.`, pic([r, c]), [['best', best]]);
      done[best] = true;
      t.emit('settle', 13, `Settle ${at(r, c)}: effort ${S(e0)} is final.`, pic([r, c]), [['done[best]', 'true']]);
      t.emit('around', 14, `Look at the four cells beside ${at(r, c)}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of FOUR(r, c)) {
        if (!inside(y, x, rows, cols) || done[id(y, x)] === true) {
          t.emit('skip', 15, inside(y, x, rows, cols) ? `${at(y, x)} is already settled: skip it.` : `${at(y, x)} is outside the grid: skip it.`, pic([r, c]), [['y', y], ['x', x]]);
          continue;
        }
        const step = Math.abs((heights[y]?.[x] ?? 0) - (heights[r]?.[c] ?? 0));
        const e = Math.max(e0, step);
        t.emit('effort', 16, `Through ${at(r, c)}, ${at(y, x)} costs max(${S(e0)}, step ${S(step)}) = ${S(e)}.`, pic([y, x]), [['e', e]]);
        const old = effort[id(y, x)] ?? Infinity;
        if (e < old) effort[id(y, x)] = e;
        t.emit('relax', 17, e < old ? `${S(e)} beats ${inf(old)}: ${at(y, x)} now has effort ${S(e)}.` : `${S(e)} does not beat ${inf(old)}: keep it.`, pic([y, x]), [['effort', inf(effort[id(y, x)] ?? Infinity)]]);
      }
    }
  },
  oracle({ heights }) {
    // Try every limit from 0 upwards; flood-fill with a recursive walk under that limit.
    const rows = heights.length;
    const cols = heights[0]?.length ?? 0;
    for (let limit = 0; ; limit++) {
      const got = new Set<string>();
      const walk = (r: number, c: number): void => {
        got.add(`${S(r)},${S(c)}`);
        for (const [y, x] of FOUR(r, c)) {
          if (inside(y, x, rows, cols) && !got.has(`${S(y)},${S(x)}`) && Math.abs((heights[y]?.[x] ?? 0) - (heights[r]?.[c] ?? 0)) <= limit) walk(y, x);
        }
      };
      walk(0, 0);
      if (got.has(`${S(rows - 1)},${S(cols - 1)}`)) return limit;
    }
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a grid of heights. A route starts at the top-left cell, ends at the bottom-right cell and moves up, down, left or right. The effort of a route is the largest height change between two neighbouring cells on it. Return the smallest effort any route can have.',
    inputFormat: 'The heights, one row per line, each height one digit from 1 to 9, up to 4 × 4.',
    outputFormat: 'One whole number: the smallest possible effort (0 for a one-cell grid or a flat one).',
    intuition: 'This is a shortest-path problem with a different way of adding up a route: instead of summing the steps, a route costs its single worst step. Dijkstra still works, because extending a route can never make its cost smaller; it only has to use max instead of + when it relaxes a neighbour.',
    bruteForce: 'Guess a limit and ask a yes/no question: can BFS reach the corner using only steps that change height by at most the limit? Larger limits only make it easier, so binary-search the smallest limit that works. Each guess costs a whole BFS: O(R × C × log H).',
    optimal: 'Dijkstra on the cells, where reaching a neighbour through cell u costs max(effort[u], height change). Repeatedly settle the unsettled cell with the smallest effort and relax its four neighbours; when the bottom-right cell is settled its effort is the answer.',
    edgeCases: ['A one-cell grid: the start is the end and the effort is 0.', 'A flat grid where every height is the same: 0.', 'A single row or column: only one route exists, so the answer is its biggest step.', 'A long detour with gentle steps beats a short route with one steep step.'],
    mistakes: ['Adding up the height changes instead of taking the largest one.', 'Returning the effort of the first route BFS finds, which ignores cheaper detours.', 'Binary-searching with hi = limit − 1 or lo = limit, which loses the answer or never stops.', 'Taking the absolute value of the difference only in one direction of the step.'],
    hints: ['What is the cost of a route here, and how does it change when one more step is added?', 'If an effort of 3 works, does an effort of 4 also work?', 'In Dijkstra, which operation combines "cost so far" with "this edge"? What should it be here?'],
    interview: 'Name both views: binary search on the answer with a BFS check (O(R × C × log H)) and Dijkstra with max instead of + (O(R × C × log(R × C)) with a heap). Explain why Dijkstra still holds: a route\'s effort never drops when it gets longer. Union-Find over edges sorted by height change is a third good answer.',
  },
  examples: [
    { name: 'Gentle detour', raw: { heights: '1 2 3 4\n9 9 9 5\n6 9 9 6\n7 8 7 6' }, why: 'Going along the top and down the right side never changes height by more than 1, while the left side has steps of 8.' },
    { name: 'Mixed slopes', raw: { heights: '3 4 8\n2 9 7\n5 6 4' }, why: 'Down the left and along the bottom costs 3; across the top costs 4; anything through the 9 costs more.' },
    { name: 'One cell', raw: { heights: '7' }, why: 'The start is the end, so the effort is 0.' },
    { name: 'Single row', raw: { heights: '2 6 5 1' }, why: 'Only one route exists; its steps are 4, 1 and 4, so the effort is 4.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, 1, 4);
    const spread = rand() < 0.3 ? 2 : 8;
    const base = randInt(rand, 1, 9 - spread);
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => base + randInt(rand, 0, spread)));
    return { heights: gridText(g) };
  },
};

// ───────────────────────────── 405 Cheapest flight within K stops ─────────────────────────────

interface Flights {
  readonly n: number;
  readonly flights: W[];
  readonly src: number;
  readonly dst: number;
  readonly k: number;
}

const flyFn = N(1, 'Declares solve, which returns the cheapest price from src to dst using at most k stops in between, or -1.', 'The playground and the tests call solve with the cities, the flights and the three numbers.', 'flights holds [from, to, price] triples; k counts the cities you stop at between src and dst.', 'Returning only the price keeps the answer small; the route itself is an easy extension.', 'Fare search with a limit on connections, hop-limited routing in networks.');

const flyBrute: Approach<Flights, number> = {
  key: 'brute',
  name: 'Try every route with at most k stops (depth-first search)',
  idea: 'Walk every route out of src, one flight at a time, never visiting a city twice and never taking more than k + 1 flights; each time a route lands at dst, keep the cheapest price. Correct, but the number of routes can grow exponentially with the number of cities.',
  listing: `function solve({ n, flights, src, dst, k }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, price] of flights) adj[u].push([v, price]);
  const onPath = new Array(n).fill(false);
  let best = Infinity;
  function fly(city, cost, used) {
    if (city === dst) {
      best = Math.min(best, cost);
      return;
    }
    if (used === k + 1) return;
    onPath[city] = true;
    for (const [next, price] of adj[city]) {
      if (!onPath[next]) fly(next, cost + price, used + 1);
    }
    onPath[city] = false;
  }
  fly(src, 0, 0);
  return best === Infinity ? -1 : best;
}`,
  syntaxLines: [10, 15, 17, 20],
  notes: [
    flyFn,
    N(2, 'Creates one empty list of outgoing flights per city.', 'The search needs to know, from each city, where it can fly next and at what price.', 'Array.from with a function makes n separate arrays.', 'Scanning the whole flight list at every city would work but repeat a lot of work.', 'Turning an edge list into adjacency lists.'),
    N(3, 'Files every flight under the city it leaves from.', 'Flights are one-way, so each goes into one list only.', 'Pushes [to, price] onto adj[from], keeping the typed order.', 'An undirected graph would also add the reverse flight; here that would be wrong.', 'Building directed adjacency lists with weights.'),
    N(4, 'Marks which cities are on the route being built.', 'Flying back to a city already on the route only adds price and stops, so such routes are never needed.', 'One false per city; set on entry and cleared on the way back.', 'A global visited set would wrongly block a city that another route reaches more cheaply.', 'Path marks in backtracking searches.'),
    N(5, 'Starts the cheapest price found at infinity.', 'Any route that reaches dst will beat it.', 'Infinity compares above every real price.', 'Starting at a large number like 1e9 also works if prices are bounded.', 'Running minimums.'),
    N(6, 'Defines the recursive walk: standing in city, having paid cost, after used flights.', 'Each call extends the current route by trying every next flight.', 'A nested function that can read adj, onPath and best.', 'An explicit stack of (city, cost, used) would avoid recursion but read less clearly.', 'Exhaustive search with backtracking.'),
    N(7, 'Checks whether the route has reached the destination.', 'A route that reaches dst is complete; flying on could only cost more.', 'Compares the city with dst.', 'Stopping here also stops routes that would pass through dst and come back.', 'Goal tests in depth-first search.'),
    N(8, 'Keeps the cheaper of the best price so far and this route\'s price.', 'This route is a valid answer; only the cheapest one is wanted.', 'Math.min updates best.', 'Collecting every price and taking the minimum at the end would use more memory.', 'Tracking the best complete solution in a search.'),
    N(9, 'Ends this call after recording the price.', 'There is nothing more to explore from the destination.', 'A bare return goes back to the caller.', 'Without it the route would fly on from dst for no gain.', 'Leaving a recursive call at a goal.'),
    N(11, 'Stops when the route has already used k + 1 flights.', 'k stops in between allow at most k + 1 flights, and dst has not been reached.', 'Compares used with k + 1 and returns.', 'Checking before each recursive call instead is the same rule in a different place.', 'Depth limits in bounded searches.'),
    N(12, 'Puts this city on the route.', 'Calls deeper in the search must not come back to it.', 'Writes true into onPath.', 'Passing a copied set into every call would also work but costs a copy per call.', 'Marking the current path in backtracking.'),
    N(13, 'Tries every flight leaving this city, in the order they were typed.', 'Each one starts a different longer route.', 'Destructures each [next, price] pair.', 'Sorting by price first would find good routes sooner but still try them all.', 'Branching in depth-first search.'),
    N(14, 'Flies on to next if it is not already on the route.', 'The new call carries the higher cost and one more flight used.', 'Recursion with cost + price and used + 1.', 'Allowing repeats would explore useless loops and could run much longer.', 'Recursive branching with a visited test.'),
    N(16, 'Takes this city off the route on the way back.', 'Other routes are allowed to pass through it.', 'Writes false into onPath.', 'Forgetting this would block cities for unrelated routes.', 'Undoing a choice in backtracking.'),
    N(18, 'Starts the walk at src with nothing paid and no flights used.', 'Every route begins at the source.', 'A single call fills best.', 'The search could also start from dst over reversed flights.', 'Kicking off a recursive search.'),
    N(19, 'Returns the cheapest price, or -1 if no route made it.', 'best still infinite means no route reached dst within the limit.', 'A conditional expression turns Infinity into -1.', 'Returning Infinity would break callers expecting a whole number.', 'Returning a sentinel for "no answer".'),
  ],
  complexity: { time: 'O(b^(k+1))', space: 'O(n + E)', reason: 'Each call tries every outgoing flight of its city, up to k + 1 levels deep, so the number of routes grows like the branching factor b to the power k + 1. The adjacency lists and the recursion depth are the memory.' },
  run({ n, flights, src, dst, k }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const onPath = new Array<boolean>(n).fill(false);
    const path: number[] = [];
    let best = Infinity;
    const pic = (cur: number | null = null, edge: P | null = null) =>
      wViz(n, flights, true, { current: cur, settled: path, frontier: path.map(S), frontierLabel: 'Route so far', edge, treeEdges: path.slice(1).map((v, i) => [path[i] ?? 0, v] as P) });
    t.emit('adj', 2, `Make ${S(n)} empty flight list(s), one per city.`, pic(), [['adj', 'empty']]);
    for (const [u, v, price] of flights) adj[u]?.push([v, price]);
    t.emit('adj', 3, flights.length === 0 ? 'There are no flights at all.' : `Filed ${S(flights.length)} one-way flight(s) under their departure city.`, pic(), [['adj', adj.map((l) => `[${l.map(([v, p]) => `${S(v)}:${S(p)}`).join(',')}]`).join(' ')]]);
    t.emit('onPath', 4, 'No city is on the route yet.', pic(), [['onPath', 'all false']]);
    t.emit('best', 5, 'No route found yet: best = ∞.', pic(), [['best', '∞']]);
    const fly = (city: number, cost: number, used: number, from: number | null): void => {
      path.push(city);
      t.emit('call', 6, `Arrive in ${S(city)} having paid ${S(cost)} over ${S(used)} flight(s).`, pic(city, from === null ? null : [from, city]), [['city', city], ['cost', cost], ['used', used]]);
      if (city === dst) {
        t.emit('goal', 7, `${S(city)} is the destination: this route is complete.`, pic(city), [['city', city]]);
        const old = best;
        best = Math.min(best, cost);
        t.emit('best', 8, cost < old ? `${S(cost)} beats ${inf(old)}: best = ${S(best)}.` : `${S(cost)} does not beat ${inf(old)}: best stays ${S(best)}.`, pic(city), [['best', inf(best)]]);
        path.pop();
        t.emit('back', 9, `Go back from ${S(city)}.`, pic(), [['best', inf(best)]]);
        return;
      }
      t.emit('goal', 7, `${S(city)} is not the destination.`, pic(city), [['city', city]]);
      if (used === k + 1) {
        path.pop();
        t.emit('limit', 11, `Already ${S(used)} flight(s) = k + 1 and not at ${S(dst)}: give up on this route.`, pic(), [['used', used]]);
        return;
      }
      t.emit('limit', 11, `${S(used)} flight(s) used, fewer than ${S(k + 1)}: may fly on.`, pic(city), [['used', used]]);
      onPath[city] = true;
      t.emit('mark', 12, `${S(city)} is on the route now.`, pic(city), [['onPath', path.join('→')]]);
      const out = adj[city] ?? [];
      t.emit('each', 13, out.length === 0 ? `No flight leaves ${S(city)}.` : `Flights from ${S(city)}: ${out.map(([v, p]) => `to ${S(v)} for ${S(p)}`).join(', ')}.`, pic(city), [['city', city]]);
      for (const [next, price] of out) {
        if (onPath[next] === true) {
          t.emit('skip', 14, `${S(next)} is already on the route: skip that flight.`, pic(city, [city, next]), [['next', next]]);
          continue;
        }
        t.emit('fly', 14, `Fly ${S(city)} → ${S(next)} for ${S(price)}.`, pic(city, [city, next]), [['next', next], ['price', price]]);
        fly(next, cost + price, used + 1, city);
      }
      onPath[city] = false;
      path.pop();
      t.emit('unmark', 16, `Every flight from ${S(city)} is tried: take it off the route.`, pic(), [['onPath', path.join('→') || 'none']]);
    };
    t.emit('start', 18, `Start the search at ${S(src)}.`, pic(src), [['src', src]]);
    fly(src, 0, 0, null);
    const res = best === Infinity ? -1 : best;
    t.emit('return', 19, best === Infinity ? `No route reaches ${S(dst)} with at most ${S(k)} stop(s): return -1.` : `The cheapest route costs ${S(best)}.`, pic(), [['result', res]]);
    return res;
  },
};

export const cheapestFlightKStops: AlgorithmDef<Flights, number> = {
  id: 'cheapest-flight-k-stops',
  title: 'Cheapest flight within K stops',
  source: credit(71, 'Cheapest flight within K stops', 405, 'cheapest-flight-within-k-stops'),
  family: 'graph',
  catalogueIds: ['t0071'],
  fields: [
    { name: 'n', label: 'Number of cities', hint: 'Cities are numbered 0 to n − 1. 2 to 6.' },
    { name: 'flights', label: 'Flights', hint: 'One-way flights as from-to:price, like 0-1:5 (price 1 to 20). Commas or new lines between them. Up to 9.', multiline: true },
    { name: 'src', label: 'From city', hint: 'Where the trip starts.' },
    { name: 'dst', label: 'To city', hint: 'Where the trip ends; different from the start.' },
    { name: 'k', label: 'Most stops (k)', hint: 'How many cities you may stop at in between: 0 to n − 1.' },
  ],
  limits: '2–6 cities, 0–9 one-way flights with prices 1 to 20, no repeated flight, src ≠ dst, 0 ≤ k < n. (The original allows 100 cities.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 2, 6);
    if (!n.ok) return n;
    const f = weightedEdges(raw['flights'], 'flights', n.input, { maxEdges: 9, lo: 1, hi: 20, directed: true });
    if (!f.ok) return f;
    const src = intValue(raw['src'], 'src', 0, n.input - 1);
    if (!src.ok) return src;
    const dst = intValue(raw['dst'], 'dst', 0, n.input - 1);
    if (!dst.ok) return dst;
    if (src.input === dst.input) return err('dst', 'Pick a destination different from the start.');
    const k = intValue(raw['k'], 'k', 0, n.input - 1);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, flights: f.input, src: src.input, dst: dst.input, k: k.input } };
  },
  optimalName: 'Bellman-Ford limited to k + 1 rounds',
  approaches: [flyBrute],
  listing: `function solve({ n, flights, src, dst, k }) {
  let cost = new Array(n).fill(Infinity);
  cost[src] = 0;
  for (let round = 0; round <= k; round++) {
    const next = cost.slice();
    for (const [u, v, price] of flights) {
      if (cost[u] + price < next[v]) next[v] = cost[u] + price;
    }
    cost = next;
  }
  return cost[dst] === Infinity ? -1 : cost[dst];
}`,
  syntaxLines: [8, 10, 12],
  notes: [
    flyFn,
    N(2, 'Gives every city a cheapest-known price of infinity.', 'Prices only go down as rounds find cheaper routes.', 'One Infinity per city.', 'A large number like 1e9 also works when prices are bounded.', 'Distance arrays in Bellman-Ford.'),
    N(3, 'The start city costs nothing to be in.', 'Every route grows out of src.', 'Writes 0 for src.', 'Seeding one city is all the rounds need.', 'Seeding a shortest-path search.'),
    N(4, 'Runs k + 1 rounds: round r allows routes of up to r + 1 flights.', 'k stops in between means at most k + 1 flights.', 'round goes from 0 to k inclusive.', 'Plain Bellman-Ford runs n − 1 rounds; stopping early is exactly what enforces the stop limit.', 'Hop-limited shortest paths.'),
    N(5, 'Copies the prices into next, which this round writes into.', 'Reading the old prices keeps each round to exactly one more flight.', 'slice() copies the array.', 'Updating cost in place could chain two flights in one round and break the stop limit.', 'Double buffering in round-based algorithms.'),
    N(6, 'Looks at every flight once this round.', 'Any flight might extend a route found so far.', 'Destructures [from, to, price].', 'Only flights out of cities whose price changed last round can help; checking all keeps it simple.', 'Edge scans in Bellman-Ford.'),
    N(7, 'Uses the flight if it makes reaching v cheaper than anything found so far.', 'cost[u] is a route with at most round flights; adding this one stays within the limit.', 'Reads from cost, writes into next.', 'Infinity + price is still Infinity, so unreached cities never help.', 'The relaxation step, with old values on the right.'),
    N(9, 'The new prices become the current ones.', 'The next round extends routes by one more flight.', 'cost now points to next.', 'Copying values back would also work but wastes time.', 'Swapping buffers between rounds.'),
    N(11, 'Returns the price of dst, or -1 if it was never reached.', 'Infinity means no route of at most k + 1 flights exists.', 'A conditional expression turns Infinity into -1.', 'Returning Infinity would break callers expecting a whole number.', 'Returning a sentinel for "no answer".'),
  ],
  complexity: { time: 'O((k + 1) × E)', space: 'O(n)', reason: 'Each of the k + 1 rounds copies the n prices and scans every flight once. Only the two price arrays are kept.' },
  run({ n, flights, src, dst, k }, t) {
    let cost = new Array<number>(n).fill(Infinity);
    let next = cost;
    const pic = (edge: P | null = null, cur: number | null = null) => wViz(n, flights, true, { current: cur, dist: finite(next, Infinity), edge, frontier: cost.map((c, i) => `${S(i)}:${inf(c)}`), frontierLabel: 'Prices at the start of the round' });
    t.emit('init', 2, 'Every city starts at price ∞.', pic(), [['cost', cost.map(inf).join(',')]]);
    cost[src] = 0;
    next = cost;
    t.emit('seed', 3, `The start city ${S(src)} costs 0.`, pic(null, src), [['cost', cost.map(inf).join(',')]]);
    for (let round = 0; ; round++) {
      t.emit('round', 4, round <= k ? `Round ${S(round)}: routes may now use up to ${S(round + 1)} flight(s).` : `${S(k + 1)} round(s) done: no more flights are allowed.`, pic(), [['round', round]]);
      if (round > k) break;
      next = cost.slice();
      t.emit('copy', 5, 'Copy the prices into next; this round reads cost and writes next.', pic(), [['next', next.map(inf).join(',')]]);
      for (const [u, v, price] of flights) {
        t.emit('flight', 6, `Flight ${S(u)} → ${S(v)} for ${S(price)}.`, pic([u, v]), [['u', u], ['v', v], ['price', price]]);
        const via = (cost[u] ?? Infinity) + price;
        const old = next[v] ?? Infinity;
        if (via < old) next[v] = via;
        t.emit('relax', 7, (cost[u] ?? Infinity) === Infinity ? `${S(u)} has no price yet, so this flight cannot help.` : via < old ? `${S(cost[u] ?? 0)} + ${S(price)} = ${S(via)} beats ${inf(old)}: city ${S(v)} now costs ${S(via)}.` : `${S(cost[u] ?? 0)} + ${S(price)} = ${S(via)} does not beat ${inf(old)}.`, pic([u, v]), [['next', next.map(inf).join(',')]]);
      }
      if (flights.length === 0) t.emit('flight', 6, 'There are no flights to look at.', pic(), []);
      cost = next;
      t.emit('swap', 9, `After round ${S(round)}: ${cost.map(inf).join(', ')}.`, pic(), [['cost', cost.map(inf).join(',')]]);
    }
    const d = cost[dst] ?? Infinity;
    const res = d === Infinity ? -1 : d;
    t.emit('return', 11, d === Infinity ? `City ${S(dst)} cannot be reached with at most ${S(k)} stop(s): return -1.` : `City ${S(dst)} costs ${S(d)}.`, pic(null, dst), [['result', res]]);
    return res;
  },
  oracle({ n, flights, src, dst, k }) {
    // exact[f][v] = cheapest price to stand in v after exactly f flights.
    const exact: number[][] = [Array.from({ length: n }, (_, v) => (v === src ? 0 : Infinity))];
    for (let f = 1; f <= k + 1; f++) {
      const prev = exact[f - 1] ?? [];
      const row = new Array<number>(n).fill(Infinity);
      for (const [u, v, w] of flights) row[v] = Math.min(row[v] ?? Infinity, (prev[u] ?? Infinity) + w);
      exact.push(row);
    }
    const best = Math.min(...exact.map((row) => row[dst] ?? Infinity));
    return best === Infinity ? -1 : best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'There are n cities and a list of one-way flights, each with a price. Find the cheapest way to get from city src to city dst if you may stop at no more than k cities in between. Return that price, or -1 if no such trip exists.',
    inputFormat: 'n (2 to 6), the flights as from-to:price (prices 1 to 20, up to 9 flights), then src, dst (different) and k (0 to n − 1).',
    outputFormat: 'One whole number: the cheapest price, or -1.',
    intuition: 'Plain Dijkstra finds the cheapest trip but ignores the number of stops, and a cheaper trip may need too many. Count flights instead: after one round you know the cheapest trips of one flight, after two rounds of up to two flights, and so on. Stop after k + 1 rounds.',
    bruteForce: 'Depth-first search over every route from src that never repeats a city and takes at most k + 1 flights; keep the cheapest price that lands at dst. Correct, but the number of routes grows exponentially.',
    optimal: 'Bellman-Ford limited to k + 1 rounds. Each round copies the prices and relaxes every flight using the previous round\'s prices, so one round adds at most one flight to any route. After k + 1 rounds the price of dst is the answer: O((k + 1) × E).',
    edgeCases: ['k = 0: only a direct flight counts.', 'dst cannot be reached at all: -1.', 'The overall cheapest route needs too many stops, so a pricier one with fewer stops wins.', 'Flights are one-way: a flight 1 → 0 does not help a trip from 0 to 1.'],
    mistakes: ['Relaxing in place within a round, which lets one round chain several flights.', 'Running k rounds instead of k + 1 (k counts stops, not flights).', 'Using Dijkstra with only the price as the key, which can discard a route that has fewer stops.', 'Adding to Infinity in a language where that overflows, instead of skipping unreached cities.'],
    hints: ['How many flights does a trip with k stops have?', 'What do you know after one round of checking every flight? After two?', 'Why must each round read the prices from before the round?'],
    interview: 'Point out why plain Dijkstra fails (it keeps only the cheapest price per city, not per stop count), then give Bellman-Ford with k + 1 rounds and a copied array, O((k + 1) × E). A BFS level by level over (city, price) with pruning, or Dijkstra over (city, stops) states, are good alternatives to mention.',
  },
  examples: [
    { name: 'One stop allowed', raw: { n: '5', flights: '0-1:4, 1-4:9, 0-2:2, 2-3:3, 3-4:1, 0-4:20', src: '0', dst: '4', k: '1' }, why: 'The cheapest trip 0 → 2 → 3 → 4 costs 6 but needs two stops; with one stop the best is 0 → 1 → 4 for 13.' },
    { name: 'Two stops allowed', raw: { n: '5', flights: '0-1:4, 1-4:9, 0-2:2, 2-3:3, 3-4:1, 0-4:20', src: '0', dst: '4', k: '2' }, why: 'Now 0 → 2 → 3 → 4 is allowed and costs 6.' },
    { name: 'Direct only', raw: { n: '3', flights: '0-1:5, 1-2:5', src: '0', dst: '2', k: '0' }, why: 'With k = 0 only a direct flight counts and there is none: -1.' },
    { name: 'Wrong way', raw: { n: '4', flights: '1-0:3, 0-2:4, 2-3:6, 3-1:2', src: '2', dst: '0', k: '2' }, why: 'Flights are one-way: 2 → 3 → 1 → 0 costs 11 and uses exactly two stops.' },
  ],
  generate(rand) {
    const g = randomWeighted(rand, { minN: 2, maxN: 6, maxEdges: 9, directed: true, lo: 1, hi: 20 });
    const n = Number(g.n);
    const src = randInt(rand, 0, n - 1);
    const dst = (src + randInt(rand, 1, n - 1)) % n;
    return { n: g.n, flights: g.edges, src: S(src), dst: S(dst), k: S(randInt(rand, 0, n - 1)) };
  },
};

// ───────────────────────────── 406 Minimum multiplications to reach end ─────────────────────────────

interface Mult {
  readonly arr: number[];
  readonly start: number;
  readonly end: number;
  readonly mod: number;
}

const multFn = N(1, 'Declares solve, which returns the fewest multiplications that turn start into end, or -1.', 'The playground and the tests call solve with the multipliers, the two values and the modulus.', 'Each move multiplies the current value by one number of arr and keeps the remainder after dividing by mod.', 'Returning one number keeps the answer simple; the chain of multipliers is an easy extension.', 'Fewest-moves puzzles on a finite set of states: lock dials, counters, clock arithmetic.');
const multPic = (steps: ReadonlyArray<number>, marks: Record<string, number>, hot: ReadonlyArray<number>) =>
  arrayViz(steps.map((s) => (s === Infinity ? -1 : s)), { marks, highlight: [...hot], settled: steps.flatMap((s, i) => (s !== Infinity && s !== -1 ? [i] : [])) });

const multBrute: Approach<Mult, number> = {
  key: 'brute',
  name: 'Sweep every value again and again, improving the move counts',
  idea: 'Treat each value 0 to mod − 1 as a node and each multiplier as an edge. Start every value at infinity and start at 0, then sweep all values repeatedly: a reached value v offers steps[v] + 1 to (v × a) % mod. Stop when a sweep changes nothing (Bellman-Ford on the value graph). It repeats work that a queue would do once: up to O(mod² × |arr|).',
  listing: `function solve({ arr, start, end, mod }) {
  const steps = new Array(mod).fill(Infinity);
  steps[start] = 0;
  let changed = true;
  while (changed) {
    changed = false;
    for (let v = 0; v < mod; v++) {
      if (steps[v] === Infinity) continue;
      for (const a of arr) {
        if (steps[v] + 1 < steps[(v * a) % mod]) {
          steps[(v * a) % mod] = steps[v] + 1;
          changed = true;
        }
      }
    }
  }
  return steps[end] === Infinity ? -1 : steps[end];
}`,
  syntaxLines: [13, 14, 15, 16, 18],
  notes: [
    multFn,
    N(2, 'Gives every value 0 to mod − 1 a move count of infinity.', 'Counts only go down as sweeps find shorter chains.', 'One entry per possible remainder.', 'A map would hold only the values reached, but an array of mod entries is simpler here.', 'Distance arrays over a small state space.'),
    N(3, 'The start value needs no moves at all.', 'Every chain of multiplications begins there.', 'Writes 0 at index start.', 'Seeding one node is all the sweeps need.', 'Seeding a shortest-path search.'),
    N(4, 'Starts the flag that says a sweep still improved something.', 'The loop must run at least once, so it starts as true.', 'A plain boolean, reset at the top of each sweep.', 'A fixed number of sweeps (mod − 1) also works but usually wastes many.', 'Repeat-until-stable loops.'),
    N(5, 'Keeps sweeping while the last sweep changed a count.', 'A sweep with no change means every count is final.', 'A while loop on the flag.', 'Stopping early is what keeps easy inputs cheap.', 'Fixed-point iteration, Bellman-Ford with early stop.'),
    N(6, 'Clears the flag at the start of a sweep.', 'Only an improvement made in this sweep may set it again.', 'Assigns false before walking the values.', 'Counting improvements instead gives the same stopping rule.', 'Detecting whether one pass did anything.'),
    N(7, 'Walks every value from 0 to mod − 1.', 'Any reached value might offer a shorter chain to another value.', 'A for loop over the remainders.', 'Only values improved last sweep can help; checking all keeps it simple.', 'Full scans in relaxation algorithms.'),
    N(8, 'Skips values not reached yet.', 'An unreached value has no chain to extend.', 'continue when the count is still infinite.', 'Without this, Infinity + 1 would be compared harmlessly but pointlessly.', 'Skipping unreached nodes in relaxation.'),
    N(9, 'Tries each multiplier on the value.', 'Each one is a different move to a new value.', 'for...of over arr.', 'Duplicate multipliers only repeat the same move.', 'Expanding the moves of a state.'),
    N(10, 'Checks whether one more move beats the count the target value has now.', 'A shorter chain into (v × a) % mod has been found.', 'The target is the product reduced by mod; a strict comparison.', 'Computing the target once into a variable reads the same; inline keeps the listing short.', 'The relaxation test.'),
    N(11, 'Writes the better count into the target value.', 'Later sweeps can extend chains from it.', 'steps[v] + 1 stored at the reduced product.', 'Writing in place lets a good count travel further within one sweep.', 'In-place relaxation updates.'),
    N(12, 'Records that this sweep improved something.', 'The new count may improve other values, so another sweep is needed.', 'Sets the flag to true.', 'This flag alone keeps the outer loop running.', 'Change tracking in iterative algorithms.'),
    N(17, 'Returns the count for end, or -1 if it was never reached.', 'Infinity means no chain of multiplications leads to end.', 'A conditional expression turns Infinity into -1.', 'Returning Infinity would break callers expecting a whole number.', 'Returning a sentinel for "unreachable".'),
  ],
  complexity: { time: 'O(mod² × |arr|)', space: 'O(mod)', reason: 'Each sweep looks at every value and every multiplier; a long chain can need up to mod sweeps before nothing changes. The count array has one entry per value.' },
  run({ arr, start, end, mod }, t) {
    const steps = new Array<number>(mod).fill(Infinity);
    t.emit('init', 2, `Values 0 to ${S(mod - 1)} start at ∞ moves (drawn as -1).`, multPic(steps, {}, []), [['steps', 'all ∞']]);
    steps[start] = 0;
    t.emit('seed', 3, `The start value ${S(start)} needs 0 moves.`, multPic(steps, { start }, [start]), [['steps[start]', 0]]);
    let changed = true;
    t.emit('flag', 4, 'Set changed = true so the first sweep runs.', multPic(steps, {}, []), [['changed', 'true']]);
    let sweep = 0;
    for (;;) {
      t.emit('loop', 5, changed ? `The last sweep changed something: run sweep ${S(sweep + 1)}.` : 'A whole sweep changed nothing: every count is final.', multPic(steps, {}, []), [['changed', S(changed)]]);
      if (!changed) break;
      sweep++;
      changed = false;
      t.emit('reset', 6, `Sweep ${S(sweep)} starts with changed = false.`, multPic(steps, {}, []), [['changed', 'false']]);
      t.emit('values', 7, `Sweep ${S(sweep)}: walk the values 0 to ${S(mod - 1)}.`, multPic(steps, {}, []), [['sweep', sweep]]);
      for (let v = 0; v < mod; v++) {
        const sv = steps[v] ?? Infinity;
        if (sv === Infinity) {
          t.emit('skip', 8, `${S(v)} is not reached yet: skip it.`, multPic(steps, { v }, []), [['v', v]]);
          continue;
        }
        t.emit('each', 9, `${S(v)} is reached in ${S(sv)} move(s): try each multiplier.`, multPic(steps, { v }, []), [['v', v], ['steps[v]', sv]]);
        for (const a of arr) {
          const w = (v * a) % mod;
          const old = steps[w] ?? Infinity;
          t.emit('test', 10, `${S(v)} × ${S(a)} mod ${S(mod)} = ${S(w)}: ${S(sv + 1)} ${sv + 1 < old ? 'beats' : 'does not beat'} ${inf(old)}.`, multPic(steps, { v, w }, [w]), [['a', a], ['w', w]]);
          if (sv + 1 < old) {
            steps[w] = sv + 1;
            t.emit('write', 11, `${S(w)} can now be reached in ${S(sv + 1)} move(s).`, multPic(steps, { v, w }, [w]), [['steps[w]', sv + 1]]);
            changed = true;
            t.emit('changed', 12, 'Something improved, so another sweep will follow.', multPic(steps, { v, w }, [w]), [['changed', 'true']]);
          }
        }
      }
    }
    const d = steps[end] ?? Infinity;
    const res = d === Infinity ? -1 : d;
    t.emit('return', 17, d === Infinity ? `${S(end)} is never reached: return -1.` : `${S(end)} is reached in ${S(d)} move(s).`, multPic(steps, { end }, [end]), [['result', res]]);
    return res;
  },
};

export const minMultiplications: AlgorithmDef<Mult, number> = {
  id: 'min-multiplications',
  title: 'Minimum multiplications to reach end',
  source: credit(857, 'Minimum multiplications to reach end', 406, 'minimum-multiplications-to-reach-end'),
  family: 'graph',
  catalogueIds: ['t0857'],
  fields: [
    { name: 'arr', label: 'Multipliers', hint: '1 to 3 whole numbers from 1 to 50, like 2, 3.' },
    { name: 'start', label: 'Start value', hint: 'From 0 to mod − 1.' },
    { name: 'end', label: 'End value', hint: 'From 0 to mod − 1.' },
    { name: 'mod', label: 'Modulus', hint: 'Each product is reduced modulo this number. 2 to 12 (the original fixes it at 100000).' },
  ],
  limits: '1–3 multipliers from 1 to 50; modulus 2 to 12; start and end from 0 to mod − 1. (The original fixes the modulus at 100000 and allows 10,000 multipliers; a small modulus keeps every value visible.)',
  parse(raw) {
    const mod = intValue(raw['mod'], 'mod', 2, 12);
    if (!mod.ok) return mod;
    const arr = intList(raw['arr'], 'arr', { min: 1, max: 3, lo: 1, hi: 50 });
    if (!arr.ok) return arr;
    const start = intValue(raw['start'], 'start', 0, mod.input - 1);
    if (!start.ok) return start;
    const end = intValue(raw['end'], 'end', 0, mod.input - 1);
    if (!end.ok) return end;
    return { ok: true, input: { arr: arr.input, start: start.input, end: end.input, mod: mod.input } };
  },
  optimalName: 'Breadth-first search over the values 0 to mod − 1',
  approaches: [multBrute],
  listing: `function solve({ arr, start, end, mod }) {
  const steps = new Array(mod).fill(-1);
  steps[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const v = queue[head];
    if (v === end) return steps[v];
    for (const a of arr) {
      const w = (v * a) % mod;
      if (steps[w] !== -1) continue;
      steps[w] = steps[v] + 1;
      queue.push(w);
    }
  }
  return -1;
}`,
  syntaxLines: [13, 14, 16],
  notes: [
    multFn,
    N(2, 'Makes one move count per value, -1 meaning "not reached yet".', 'It records how many moves each value needs and doubles as the visited mark.', 'An array of mod entries, all -1.', 'A Set of visited values plus a count in the queue would also work.', 'Distance tables in breadth-first search.'),
    N(3, 'The start value needs 0 moves.', 'The search grows outwards from it, one multiplication per ring.', 'Writes 0 at index start, which also marks it visited.', 'Marking before the loop stops it being queued twice.', 'Seeding a breadth-first search.'),
    N(4, 'Starts the queue with the start value.', 'BFS takes values in the order they were found, so smaller counts always come first.', 'An array read from the front by head.', 'shift() would also take from the front but costs a copy each time.', 'First-in-first-out queues.'),
    N(5, 'Takes queued values one by one, front first.', 'Values come out in order of their move count.', 'head moves forward instead of removing from the array.', 'A head index keeps every take O(1).', 'Array-backed queues.'),
    N(6, 'Reads the value at the front of the queue.', 'Its products are the values one more move away.', 'A plain array read.', 'Storing the count in the queue is an option; the table already has it.', 'Dequeuing in breadth-first search.'),
    N(7, 'Stops as soon as end comes off the queue.', 'BFS takes values in count order, so this is already the fewest moves.', 'Returns its count from the table.', 'Searching every value first gives the same answer with more work.', 'Early exit in single-target breadth-first search.'),
    N(8, 'Tries each multiplier on the value.', 'Each one is a different move.', 'for...of over arr.', 'Duplicate multipliers only repeat the same move and are skipped by the visited test.', 'Expanding the moves of a state.'),
    N(9, 'Works out where this move lands: the product reduced by mod.', 'Only remainders 0 to mod − 1 exist, which is what keeps the search finite.', 'The % operator gives the remainder.', 'Reducing after each product also keeps the numbers small in real code.', 'Clock arithmetic in state-space searches.'),
    N(10, 'Skips a value that already has a count.', 'It was reached in fewer or equal moves already.', 'continue when the entry is not -1.', 'Marking on discovery keeps each value in the queue at most once.', 'Visited checks in breadth-first search.'),
    N(11, 'Gives the new value one more move than the current one.', 'It is first reached from here, so this is its fewest moves.', 'steps[v] + 1 written into the table.', 'In BFS the first count written is final.', 'Labelling levels in breadth-first search.'),
    N(12, 'Puts the new value at the back of the queue.', 'Its own moves are tried after every value with a smaller count.', 'push appends it.', 'A stack would give depth-first order and wrong counts.', 'Enqueuing in breadth-first search.'),
    N(15, 'Returns -1 when the queue runs dry.', 'Every reachable value was taken and end was not among them.', 'The loop ends without the early return.', 'Returning steps[end] (still -1) would say the same thing.', 'Returning a sentinel for "unreachable".'),
  ],
  complexity: { time: 'O(mod × |arr|)', space: 'O(mod)', reason: 'Each value 0 to mod − 1 enters the queue at most once and tries every multiplier once. The count array and the queue hold at most mod entries.' },
  run({ arr, start, end, mod }, t) {
    const steps = new Array<number>(mod).fill(-1);
    const queue: number[] = [];
    t.emit('init', 2, `Values 0 to ${S(mod - 1)} start at -1: not reached yet.`, multPic(steps, {}, []), [['steps', 'all -1']]);
    steps[start] = 0;
    t.emit('seed', 3, `The start value ${S(start)} needs 0 moves.`, multPic(steps, { start }, [start]), [['steps[start]', 0]]);
    queue.push(start);
    t.emit('queue', 4, `The queue starts as [${S(start)}].`, multPic(steps, { start }, []), [['queue', `[${S(start)}]`]]);
    for (let head = 0; ; head++) {
      if (head >= queue.length) {
        t.emit('loop', 5, 'The queue is empty: every reachable value has been taken.', multPic(steps, {}, []), [['head', head]]);
        break;
      }
      t.emit('loop', 5, `Waiting: [${queue.slice(head).join(', ')}]; take the front one.`, multPic(steps, {}, []), [['head', head]]);
      const v = queue[head] ?? 0;
      const sv = steps[v] ?? 0;
      t.emit('take', 6, `Take ${S(v)}, reached in ${S(sv)} move(s).`, multPic(steps, { v }, []), [['v', v]]);
      if (v === end) {
        t.emit('found', 7, `${S(v)} is the end value: return ${S(sv)}.`, multPic(steps, { v }, [v]), [['result', sv]]);
        return sv;
      }
      t.emit('found', 7, `${S(v)} is not the end value ${S(end)}.`, multPic(steps, { v }, []), [['v', v]]);
      t.emit('each', 8, `Try the multipliers ${arr.join(', ')} on ${S(v)}.`, multPic(steps, { v }, []), [['v', v]]);
      for (const a of arr) {
        const w = (v * a) % mod;
        t.emit('product', 9, `${S(v)} × ${S(a)} = ${S(v * a)}, which is ${S(w)} mod ${S(mod)}.`, multPic(steps, { v, w }, [w]), [['a', a], ['w', w]]);
        if (steps[w] !== -1) {
          t.emit('seen', 10, `${S(w)} already needs ${S(steps[w] ?? 0)} move(s): skip it.`, multPic(steps, { v, w }, [w]), [['steps[w]', steps[w] ?? 0]]);
          continue;
        }
        steps[w] = sv + 1;
        t.emit('label', 11, `${S(w)} is first reached from ${S(v)}: ${S(sv + 1)} move(s).`, multPic(steps, { v, w }, [w]), [['steps[w]', sv + 1]]);
        queue.push(w);
        t.emit('push', 12, `${S(w)} joins the back of the queue.`, multPic(steps, { v, w }, []), [['queue', `[${queue.slice(head + 1).join(', ')}]`]]);
      }
    }
    t.emit('return', 15, `${S(end)} was never reached: return -1.`, multPic(steps, { end }, [end]), [['result', -1]]);
    return -1;
  },
  oracle({ arr, start, end, mod }) {
    // Try k = 0, 1, 2, … multiplications: the set of values reachable in exactly k moves.
    let now = new Set([start]);
    for (let k = 0; k <= mod; k++) {
      if (now.has(end)) return k;
      const next = new Set<number>();
      for (const v of now) for (const a of arr) next.add((v * a) % mod);
      now = next;
    }
    return -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You hold a number, start. One move multiplies it by any number from the list arr and keeps only the remainder after dividing by mod. Return the fewest moves that turn start into end, or -1 if it can never happen.',
    inputFormat: 'The multipliers (1 to 3 numbers from 1 to 50), start and end (0 to mod − 1), and the modulus mod (2 to 12).',
    outputFormat: 'One whole number: the fewest moves, 0 when start already equals end, or -1.',
    intuition: 'There are only mod possible values, so think of each one as a node and each multiplier as an arrow from v to (v × a) % mod. Every move costs the same, so the fewest moves is a shortest path with equal weights: breadth-first search from start.',
    bruteForce: 'Bellman-Ford style: start every value at infinity and start at 0, then sweep all values again and again, letting each reached value offer one more move to its products, until a sweep changes nothing. Correct, but it redoes work: up to O(mod² × |arr|).',
    optimal: 'BFS over the values: a count table filled with -1 doubles as the visited mark. Take values from the queue in order; return the count when end comes off; otherwise label every new product with one more move and queue it. Each value is handled once: O(mod × |arr|).',
    edgeCases: ['start equals end: 0 moves.', 'end is never reached because the products cycle among other values: -1.', 'A product can land on 0, and from 0 every move stays at 0.', 'A multiplier of 1 never changes the value and can be ignored.'],
    mistakes: ['Forgetting the remainder, so the numbers grow without bound and the search never ends.', 'Using depth-first search, which finds some chain but not the shortest.', 'Not marking values visited, so cycles make the queue grow forever.', 'Returning -1 when start already equals end instead of 0.'],
    hints: ['How many different values can the number ever have?', 'If each value is a node, what are the edges, and what do they cost?', 'Which search finds the fewest equal-cost moves?'],
    interview: 'Spot the hidden graph: values 0 to mod − 1 are nodes and multipliers are edges, so it is BFS (Dijkstra is unnecessary because every edge costs 1). Give O(mod × |arr|) time and O(mod) space, and mention the -1 case when end lies outside the reachable set.',
  },
  examples: [
    { name: 'Three moves', raw: { arr: '2, 3', start: '1', end: '7', mod: '11' }, why: '1 → 2 → 6 → 7 (× 2, × 3, × 3, each mod 11); no chain of two moves lands on 7.' },
    { name: 'Never reached', raw: { arr: '3, 7', start: '2', end: '9', mod: '10' }, why: 'From 2 the products only ever visit 2, 4, 6 and 8, so 9 is out of reach: -1.' },
    { name: 'Already there', raw: { arr: '4', start: '5', end: '5', mod: '12' }, why: 'start equals end, so no move is needed: 0.' },
    { name: 'Wrap to zero', raw: { arr: '5, 4', start: '3', end: '0', mod: '12' }, why: '3 × 4 = 12 leaves remainder 0, so one move is enough even though × 5 is tried first.' },
  ],
  generate(rand) {
    const mod = randInt(rand, 2, 12);
    const count = randInt(rand, 1, 3);
    const arr = Array.from({ length: count }, () => randInt(rand, 1, rand() < 0.5 ? 12 : 50));
    return { arr: arr.join(', '), start: S(randInt(rand, 0, mod - 1)), end: S(randInt(rand, 0, mod - 1)), mod: S(mod) };
  },
};

// ───────────────────────────── 407 Number of ways to arrive at destination ─────────────────────────────

interface Roads {
  readonly n: number;
  readonly roads: W[];
}

const waysFn = N(1, 'Declares solve, which returns how many different routes from 0 to n − 1 take the shortest possible time.', 'The playground and the tests call solve with the number of places and the road list.', 'roads holds [u, v, time] triples; every road can be driven both ways.', 'The count is returned modulo 1,000,000,007 as the original asks, so it stays a safe whole number.', 'Counting equally good options: alternative routes, redundant network paths, tie analysis.');
const waysAdj = [
  N(2, 'Creates one empty list of roads per place.', 'Each place needs to know where it can drive next and how long that takes.', 'Array.from with a function makes n separate arrays.', 'An n × n matrix of times would also work but wastes space on missing roads.', 'Turning an edge list into adjacency lists.'),
  N(3, 'Walks the roads in the order they were typed.', 'Every road must be filed under both of its ends.', 'Destructures [u, v, t]; t is the travel time.', 'Keeping the typed order makes the neighbour order predictable.', 'Loading weighted graph data.'),
  N(4, 'Records that from u you can reach v in time t.', 'The road can be driven from u to v.', 'Pushes the pair [v, t] onto u\'s list.', 'Storing pairs keeps each neighbour next to its travel time.', 'Weighted adjacency lists.'),
  N(5, 'Records the same road in the other direction.', 'Roads are two-way, so v can reach u in the same time.', 'The mirror of the line above.', 'A one-way road would leave this line out.', 'Undirected weighted graphs.'),
];
const MODW = 1000000007;

const waysBrute: Approach<Roads, number> = {
  key: 'brute',
  name: 'Walk every simple route and count the fastest ones',
  idea: 'Depth-first search walks every route from 0 that never visits a place twice. Each time it reaches n − 1 it compares the total time with the best so far: a faster route resets the count to 1, an equal one adds 1. Correct, but the number of routes grows exponentially with the number of places.',
  listing: `function solve({ n, roads }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, t] of roads) {
    adj[u].push([v, t]);
    adj[v].push([u, t]);
  }
  const onPath = new Array(n).fill(false);
  let best = Infinity, ways = 0;
  function walk(node, time) {
    if (node === n - 1) {
      if (time < best) {
        best = time;
        ways = 0;
      }
      if (time === best) ways++;
      return;
    }
    onPath[node] = true;
    for (const [next, t] of adj[node]) {
      if (!onPath[next]) walk(next, time + t);
    }
    onPath[node] = false;
  }
  walk(0, 0);
  return ways % 1000000007;
}`,
  syntaxLines: [6, 14, 17, 21, 23, 26],
  notes: [
    waysFn,
    ...waysAdj,
    N(7, 'Marks which places are on the route being walked.', 'A shortest route never visits a place twice (every time is positive), so repeats can be skipped.', 'One false per place; set on entry and cleared on the way back.', 'A global visited set would wrongly block places other routes need.', 'Path marks in backtracking searches.'),
    N(8, 'Starts the best time at infinity and the count of best routes at 0.', 'The first route that arrives will beat infinity and set the count.', 'Two variables declared together.', 'Collecting every route time and counting the minimum afterwards would use more memory.', 'Tracking a best value and how often it occurs.'),
    N(9, 'Defines the recursive walk: standing at node after time minutes.', 'Each call extends the current route by every road out of node.', 'A nested function that can read adj, onPath, best and ways.', 'An explicit stack would avoid recursion but read less clearly.', 'Exhaustive search with backtracking.'),
    N(10, 'Checks whether the route has arrived at n − 1.', 'An arrived route is complete and gets scored.', 'Compares node with the last place.', 'Driving on past the destination could only give a longer route to it later.', 'Goal tests in depth-first search.'),
    N(11, 'Checks whether this route is faster than every earlier one.', 'A faster route makes all the earlier counted routes not shortest any more.', 'A strict comparison with best.', 'Ties are handled on the next line, so this one must be strict.', 'Updating a running minimum.'),
    N(12, 'Records the new best time.', 'Only routes this fast count from now on.', 'Assigns time to best.', 'Keeping a list of times would allow the same answer at more memory.', 'Running minimums.'),
    N(13, 'Throws away the old count.', 'The routes counted so far were slower than the new best.', 'Sets ways to 0; the next line adds this route.', 'Setting it straight to 1 here also works but splits the counting over two places.', 'Resetting a tally when the record changes.'),
    N(15, 'Counts this route if its time equals the best.', 'Every route with the best time is one way to arrive.', 'ways++ when the time ties the best (including the record just set).', 'Using <= in the line above would merge both cases but lose the reset.', 'Counting how many times the minimum occurs.'),
    N(16, 'Ends this call after scoring the route.', 'The route has arrived; nothing more to explore from here.', 'A bare return to the caller.', 'Without it the walk would drive on from the destination.', 'Leaving a recursive call at a goal.'),
    N(18, 'Puts this place on the route.', 'Deeper calls must not come back to it.', 'Writes true into onPath.', 'Passing a copied set into every call works too but costs a copy per call.', 'Marking the current path in backtracking.'),
    N(19, 'Tries every road out of this place.', 'Each one starts a different longer route.', 'Destructures [next, t] from the adjacency list.', 'Sorting roads by time would find good routes sooner but still try them all.', 'Branching in depth-first search.'),
    N(20, 'Drives on to next if it is not already on the route.', 'The new call carries the longer time.', 'Recursion with time + t.', 'Allowing repeats would explore useless loops forever.', 'Recursive branching with a visited test.'),
    N(22, 'Takes this place off the route on the way back.', 'Other routes may pass through it.', 'Writes false into onPath.', 'Forgetting this would block places for unrelated routes.', 'Undoing a choice in backtracking.'),
    N(24, 'Starts the walk at place 0 with no time used.', 'Every route begins at 0.', 'One call fills best and ways.', 'The walk could also start from n − 1; roads are two-way.', 'Kicking off a recursive search.'),
    N(25, 'Returns the count modulo 1,000,000,007.', 'The original asks for the remainder because real counts can be huge.', 'The % operator; small counts come back unchanged.', 'Reducing inside the walk would matter only for counts that the brute force could never reach anyway.', 'Keeping big counts in range.'),
  ],
  complexity: { time: 'O(n!) routes in the worst case', space: 'O(n + E)', reason: 'The walk tries every route that never repeats a place, and a dense graph has a number of such routes that grows like n factorial. The adjacency lists and the recursion depth are the memory.' },
  run({ n, roads }, tr) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const onPath = new Array<boolean>(n).fill(false);
    const path: number[] = [];
    let best = Infinity;
    let ways = 0;
    const pic = (cur: number | null = null, edge: P | null = null) =>
      wViz(n, roads, false, { current: cur, settled: path, frontier: path.map(S), frontierLabel: 'Route so far', edge, treeEdges: path.slice(1).map((v, i) => [path[i] ?? 0, v] as P) });
    const show = () => adj.map((l) => `[${l.map(([v, w]) => `${S(v)}:${S(w)}`).join(',')}]`).join(' ');
    tr.emit('adj', 2, `Make ${S(n)} empty road list(s), one per place.`, pic(), [['adj', show()]]);
    for (const [u, v, w] of roads) {
      tr.emit('road', 3, `Next road: ${S(u)}-${S(v)}, time ${S(w)}.`, pic(null, [u, v]), [['u', u], ['v', v], ['t', w]]);
      adj[u]?.push([v, w]);
      tr.emit('push', 4, `From ${S(u)} you can reach ${S(v)} in ${S(w)}.`, pic(null, [u, v]), [['adj', show()]]);
      adj[v]?.push([u, w]);
      tr.emit('push', 5, `From ${S(v)} you can reach ${S(u)} in ${S(w)}.`, pic(null, [u, v]), [['adj', show()]]);
    }
    if (roads.length === 0) tr.emit('road', 3, 'There are no roads, so every list stays empty.', pic(), [['adj', show()]]);
    tr.emit('onPath', 7, 'No place is on the route yet.', pic(), [['onPath', 'all false']]);
    tr.emit('best', 8, 'best = ∞ and ways = 0: nothing has arrived yet.', pic(), [['best', '∞'], ['ways', 0]]);
    const walk = (node: number, time: number, from: number | null): void => {
      path.push(node);
      tr.emit('call', 9, `At ${S(node)} after ${S(time)} minute(s).`, pic(node, from === null ? null : [from, node]), [['node', node], ['time', time]]);
      if (node === n - 1) {
        tr.emit('goal', 10, `${S(node)} is the destination: score this route.`, pic(node), [['time', time]]);
        tr.emit('faster', 11, time < best ? `${S(time)} is faster than ${inf(best)}.` : `${S(time)} is not faster than ${inf(best)}.`, pic(node), [['time', time], ['best', inf(best)]]);
        if (time < best) {
          best = time;
          tr.emit('best', 12, `The new best time is ${S(best)}.`, pic(node), [['best', best]]);
          ways = 0;
          tr.emit('reset', 13, 'Earlier routes were slower: reset the count to 0.', pic(node), [['ways', 0]]);
        }
        if (time === best) ways++;
        tr.emit('count', 15, time === best ? `This route ties the best time ${S(best)}: ways = ${S(ways)}.` : `${S(time)} is slower than ${S(best)}: not counted.`, pic(node), [['ways', ways]]);
        path.pop();
        tr.emit('back', 16, `Go back from ${S(node)}.`, pic(), [['ways', ways]]);
        return;
      }
      tr.emit('goal', 10, `${S(node)} is not the destination ${S(n - 1)}.`, pic(node), [['node', node]]);
      onPath[node] = true;
      tr.emit('mark', 18, `${S(node)} is on the route now.`, pic(node), [['onPath', path.join('→')]]);
      const out = adj[node] ?? [];
      tr.emit('each', 19, out.length === 0 ? `No road leaves ${S(node)}.` : `Roads from ${S(node)}: ${out.map(([v, w]) => `to ${S(v)} in ${S(w)}`).join(', ')}.`, pic(node), [['node', node]]);
      for (const [next, w] of out) {
        if (onPath[next] === true) {
          tr.emit('skip', 20, `${S(next)} is already on the route: skip that road.`, pic(node, [node, next]), [['next', next]]);
          continue;
        }
        tr.emit('drive', 20, `Drive ${S(node)} → ${S(next)} in ${S(w)}.`, pic(node, [node, next]), [['next', next], ['t', w]]);
        walk(next, time + w, node);
      }
      onPath[node] = false;
      path.pop();
      tr.emit('unmark', 22, `Every road from ${S(node)} is tried: take it off the route.`, pic(), [['onPath', path.join('→') || 'none']]);
    };
    tr.emit('start', 24, 'Start the walk at place 0.', pic(0), [['node', 0]]);
    walk(0, 0, null);
    const res = ways % MODW;
    tr.emit('return', 25, ways === 0 ? `No route reaches ${S(n - 1)}: 0 ways.` : `${S(res)} route(s) take the best time ${S(best)}.`, pic(), [['result', res]]);
    return res;
  },
};

export const waysToArrive: AlgorithmDef<Roads, number> = {
  id: 'ways-to-arrive',
  title: 'Number of ways to arrive at destination',
  source: credit(462, 'Number of ways to arrive at destination', 407, 'number-of-ways-to-arrive-at-destination'),
  family: 'graph',
  catalogueIds: ['t0462'],
  fields: [
    { name: 'n', label: 'Number of places', hint: 'Places are numbered 0 to n − 1; the trip goes from 0 to n − 1. 1 to 6.' },
    { name: 'roads', label: 'Roads', hint: 'Two-way roads as u-v:time, like 0-1:3 (time 1 to 9). Commas or new lines between them. Up to 8; may be empty.', multiline: true },
  ],
  limits: '1–6 places, 0–8 two-way roads with times 1 to 9, no repeated road. If n − 1 cannot be reached the answer here is 0 (the original promises it can). (The original allows 200 places and times up to 10^9.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 6);
    if (!n.ok) return n;
    const r = weightedEdges(raw['roads'], 'roads', n.input, { maxEdges: 8, lo: 1, hi: 9, directed: false });
    if (!r.ok) return r;
    return { ok: true, input: { n: n.input, roads: r.input } };
  },
  optimalName: 'Dijkstra that also counts the shortest routes into each place',
  approaches: [waysBrute],
  listing: `function solve({ n, roads }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, t] of roads) {
    adj[u].push([v, t]);
    adj[v].push([u, t]);
  }
  const dist = new Array(n).fill(Infinity);
  const ways = new Array(n).fill(0);
  const done = new Array(n).fill(false);
  dist[0] = 0;
  ways[0] = 1;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let x = 0; x < n; x++) {
      if (!done[x] && dist[x] < Infinity && (u === -1 || dist[x] < dist[u])) u = x;
    }
    if (u === -1) break;
    done[u] = true;
    for (const [v, t] of adj[u]) {
      if (dist[u] + t < dist[v]) {
        dist[v] = dist[u] + t;
        ways[v] = ways[u];
      } else if (dist[u] + t === dist[v]) {
        ways[v] = (ways[v] + ways[u]) % 1000000007;
      }
    }
  }
  return ways[n - 1];
}`,
  syntaxLines: [6, 16, 25, 26, 27, 29],
  notes: [
    waysFn,
    ...waysAdj,
    N(7, 'Gives every place a shortest-known time of infinity.', 'Times only go down as faster routes are found.', 'One Infinity per place.', 'A large number like 1e18 also works in languages without Infinity.', 'Distance arrays in Dijkstra\'s algorithm.'),
    N(8, 'Gives every place 0 known fastest routes.', 'ways[v] will count the routes that reach v in exactly dist[v].', 'One 0 per place.', 'Storing the routes themselves would explode; only the count is needed.', 'Counting shortest paths alongside distances.'),
    N(9, 'Marks every place as not yet settled.', 'A settled place has its final time and its final count.', 'One false per place.', 'A heap version would skip stale entries instead of using this array.', 'The "done" set in Dijkstra\'s algorithm.'),
    N(10, 'Place 0 is reached at time 0.', 'Every route starts there.', 'Writes 0 for place 0.', 'Seeding one place is all Dijkstra needs.', 'Seeding a shortest-path search.'),
    N(11, 'There is exactly one way to be at place 0 at time 0: the empty route.', 'Counts flow outwards from this 1.', 'Writes 1 for place 0.', 'Starting at 0 would make every count 0.', 'The base case of path counting.'),
    N(12, 'Settles one place per round, at most n rounds.', 'Each round fixes the time and count of one more place.', 'round counts from 0 to n − 1.', 'A while loop until no place is left works the same way.', 'The main loop of array-based Dijkstra.'),
    N(13, 'Starts the search for the unsettled place with the smallest time.', 'Dijkstra always settles the closest unsettled place next.', 'u = -1 means none chosen yet.', 'A min-heap would find it in O(log n) instead of this scan.', 'Picking the next node in Dijkstra\'s algorithm.'),
    N(14, 'Scans every place.', 'The closest unsettled place could be any of them.', 'A for loop over 0 to n − 1.', 'With a heap this scan becomes one pop.', 'Linear-scan Dijkstra on small graphs.'),
    N(15, 'Keeps the reached, unsettled place with the smallest time.', 'Its time can no longer improve, and every route into it has already been counted.', 'Skips settled and unreached places; strictly smaller keeps the lowest index on ties.', 'Picking an unreached place would settle it with time infinity.', 'Minimum selection with filters.'),
    N(17, 'Stops when no reached place is left unsettled.', 'The remaining places cannot be reached from 0 at all.', 'u is still -1 after the scan.', 'Continuing would only repeat empty rounds.', 'Ending Dijkstra on a disconnected graph.'),
    N(18, 'Settles u: its time and count are now final.', 'Its time and count are final, so it can pass them on.', 'Writes true into done.', 'Without it the same place would be picked again.', 'Closing a node in Dijkstra\'s algorithm.'),
    N(19, 'Looks at every road out of u.', 'Each one may give a neighbour a faster or equally fast route.', 'Destructures [v, t] from the adjacency list.', 'Skipping settled neighbours here is optional; the tests below never change them.', 'Relaxing the edges of a settled node.'),
    N(20, 'Checks whether going through u is faster than v\'s best time so far.', 'A faster route makes every route counted for v so far too slow.', 'A strict comparison of dist[u] + t with dist[v].', 'Ties need different handling, so they get their own test.', 'The relaxation test.'),
    N(21, 'Records the faster time for v.', 'v is now reached sooner, through u.', 'dist[u] + t written into dist[v].', 'This is the ordinary Dijkstra update.', 'Relaxation in shortest-path algorithms.'),
    N(22, 'Replaces v\'s count with u\'s count.', 'Every fastest route to v now is a fastest route to u plus this road.', 'Copies ways[u], dropping the old count.', 'Adding instead of replacing would keep slower routes in the count.', 'Resetting a tally when the record changes.'),
    N(23, 'Otherwise checks whether going through u ties v\'s best time.', 'A tie means a second family of equally fast routes.', 'Strict equality of the two times.', 'Without this branch the answer would count only one family of routes.', 'Detecting ties in a running minimum.'),
    N(24, 'Adds u\'s routes to v\'s count, modulo 1,000,000,007.', 'Each fastest route to u extends to an equally fast route to v.', 'Sum of the two counts, reduced to stay small.', 'Reducing at every addition keeps the numbers safe however many routes there are.', 'Counting paths in a shortest-path DAG.'),
    N(28, 'Returns the number of fastest routes into the last place.', 'Its count is final once it is settled (or 0 if it was never reached).', 'Reads ways[n − 1].', 'Stopping as soon as n − 1 is settled would save a few rounds.', 'Reading the answer from a filled table.'),
  ],
  complexity: { time: 'O(n² + E)', space: 'O(n + E)', reason: 'Each of the n rounds scans every place to pick the closest, and every road is relaxed twice in total (once from each end). With a min-heap the time is O((n + E) log n). The adjacency lists and three arrays are the memory.' },
  run({ n, roads }, tr) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const dist = new Array<number>(n).fill(Infinity);
    const ways = new Array<number>(n).fill(0);
    const done = new Array<boolean>(n).fill(false);
    const pic = (cur: number | null = null, edge: P | null = null) =>
      wViz(n, roads, false, { current: cur, settled: done.flatMap((d, i) => (d ? [i] : [])), dist: finite(dist, Infinity), edge, frontier: ways.flatMap((w, i) => (w > 0 ? [`${S(i)}: ${S(w)} way(s)`] : [])), frontierLabel: 'Fastest routes counted so far' });
    const show = () => adj.map((l) => `[${l.map(([v, w]) => `${S(v)}:${S(w)}`).join(',')}]`).join(' ');
    tr.emit('adj', 2, `Make ${S(n)} empty road list(s), one per place.`, pic(), [['adj', show()]]);
    for (const [u, v, w] of roads) {
      tr.emit('road', 3, `Next road: ${S(u)}-${S(v)}, time ${S(w)}.`, pic(null, [u, v]), [['u', u], ['v', v], ['t', w]]);
      adj[u]?.push([v, w]);
      tr.emit('push', 4, `From ${S(u)} you can reach ${S(v)} in ${S(w)}.`, pic(null, [u, v]), [['adj', show()]]);
      adj[v]?.push([u, w]);
      tr.emit('push', 5, `From ${S(v)} you can reach ${S(u)} in ${S(w)}.`, pic(null, [u, v]), [['adj', show()]]);
    }
    if (roads.length === 0) tr.emit('road', 3, 'There are no roads, so every list stays empty.', pic(), [['adj', show()]]);
    tr.emit('dist', 7, 'Every place starts at time ∞.', pic(), [['dist', dist.map(inf).join(',')]]);
    tr.emit('ways', 8, 'Every place starts with 0 counted routes.', pic(), [['ways', ways.join(',')]]);
    tr.emit('done', 9, 'No place is settled yet.', pic(), [['done', 'all false']]);
    dist[0] = 0;
    tr.emit('seed', 10, 'Place 0 is reached at time 0.', pic(0), [['dist[0]', 0]]);
    ways[0] = 1;
    tr.emit('seed', 11, 'There is one way to be at place 0: start there.', pic(0), [['ways[0]', 1]]);
    for (let round = 0; ; round++) {
      tr.emit('round', 12, round < n ? `Round ${S(round)}: settle the closest unsettled place.` : `All ${S(n)} round(s) are done.`, pic(), [['round', round]]);
      if (round >= n) break;
      let u = -1;
      tr.emit('u', 13, 'No place chosen yet.', pic(), [['u', -1]]);
      for (let x = 0; x < n; x++) if (done[x] !== true && (dist[x] ?? Infinity) < Infinity && (u === -1 || (dist[x] ?? 0) < (dist[u] ?? 0))) u = x;
      const open = dist.flatMap((d, i) => (done[i] !== true && d !== Infinity ? [`${S(i)}:${S(d)}`] : []));
      tr.emit('scan', 14, open.length === 0 ? 'No reached place is left unsettled.' : `Reached, unsettled places (place:time): ${open.join(' ')}.`, pic(), [['n', n]]);
      tr.emit('pick', 15, u === -1 ? 'Nothing qualifies, so u stays -1.' : `The closest is ${S(u)} at time ${S(dist[u] ?? 0)}.`, pic(u === -1 ? null : u), [['u', u]]);
      if (u === -1) {
        tr.emit('stop', 17, 'u = -1: the remaining places cannot be reached. Stop.', pic(), [['u', -1]]);
        break;
      }
      tr.emit('stop', 17, `u = ${S(u)}, so keep going.`, pic(u), [['u', u]]);
      done[u] = true;
      const du = dist[u] ?? 0;
      const wu = ways[u] ?? 0;
      tr.emit('settle', 18, `Settle ${S(u)}: time ${S(du)}, ${S(wu)} fastest route(s).`, pic(u), [['dist[u]', du], ['ways[u]', wu]]);
      const out = adj[u] ?? [];
      tr.emit('each', 19, out.length === 0 ? `No road leaves ${S(u)}.` : `Roads from ${S(u)}: ${out.map(([v, w]) => `to ${S(v)} in ${S(w)}`).join(', ')}.`, pic(u), [['u', u]]);
      for (const [v, w] of out) {
        const via = du + w;
        const old = dist[v] ?? Infinity;
        tr.emit('test', 20, `Through ${S(u)}, ${S(v)} is reached at ${S(via)}; its best so far is ${inf(old)}.`, pic(u, [u, v]), [['via', via], ['dist[v]', inf(old)]]);
        if (via < old) {
          dist[v] = via;
          tr.emit('faster', 21, `${S(via)} is faster: dist[${S(v)}] = ${S(via)}.`, pic(u, [u, v]), [['dist[v]', via]]);
          ways[v] = wu;
          tr.emit('copy', 22, `The routes to ${S(v)} are now the ${S(wu)} route(s) to ${S(u)} plus this road.`, pic(u, [u, v]), [['ways[v]', wu]]);
        } else {
          tr.emit('tie', 23, via === old ? `${S(via)} ties the best time to ${S(v)}.` : `${S(via)} is slower than ${S(old)}: nothing changes.`, pic(u, [u, v]), [['via', via], ['dist[v]', old]]);
          if (via === old) {
            ways[v] = ((ways[v] ?? 0) + wu) % MODW;
            tr.emit('add', 24, `Add ${S(u)}'s ${S(wu)} route(s): ${S(v)} now has ${S(ways[v] ?? 0)}.`, pic(u, [u, v]), [['ways[v]', ways[v] ?? 0]]);
          }
        }
      }
    }
    const res = ways[n - 1] ?? 0;
    tr.emit('return', 28, `Place ${S(n - 1)} has ${S(res)} fastest route(s).`, pic(n - 1), [['result', res]]);
    return res;
  },
  oracle({ n, roads }) {
    // Floyd-Warshall for the times, then count by processing places in order of time.
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [u, v, w] of roads) {
      (d[u] ?? [])[v] = Math.min(d[u]?.[v] ?? Infinity, w);
      (d[v] ?? [])[u] = Math.min(d[v]?.[u] ?? Infinity, w);
    }
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) (d[i] ?? [])[j] = Math.min(d[i]?.[j] ?? Infinity, (d[i]?.[k] ?? Infinity) + (d[k]?.[j] ?? Infinity));
    const from0 = d[0] ?? [];
    const order = Array.from({ length: n }, (_, i) => i).filter((i) => (from0[i] ?? Infinity) < Infinity).sort((a, b) => (from0[a] ?? 0) - (from0[b] ?? 0));
    const count = new Array<number>(n).fill(0);
    count[0] = 1;
    for (const v of order) {
      if (v === 0) continue;
      let c = 0;
      for (const [a, b, w] of roads) {
        if (b === v && (from0[a] ?? Infinity) + w === from0[v]) c += count[a] ?? 0;
        if (a === v && (from0[b] ?? Infinity) + w === from0[v]) c += count[b] ?? 0;
      }
      count[v] = c % MODW;
    }
    return count[n - 1] ?? 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A town has n places, numbered 0 to n − 1, joined by two-way roads that each take a given time. Count how many different routes from place 0 to place n − 1 take the shortest possible total time. Give the count modulo 1,000,000,007.',
    inputFormat: 'n (1 to 6), then the roads as u-v:time with times 1 to 9, up to 8 roads.',
    outputFormat: 'One whole number: the number of fastest routes, modulo 1,000,000,007 (1 when n = 1, 0 if n − 1 cannot be reached).',
    intuition: 'Dijkstra settles places in order of their shortest time. When a place is settled, every fastest route into it has already passed through settled places, so its count is complete. Each road out of it then either gives a neighbour a faster time (its count becomes this place\'s count) or ties it (the counts add up).',
    bruteForce: 'Walk every route from 0 that never repeats a place. When a route arrives at n − 1, a faster time resets the count to 1 and an equal time adds 1. Correct, but the number of routes explodes as the town grows.',
    optimal: 'Dijkstra with a second array, ways. Start with time 0 and 1 way at place 0. When a road from settled u gives v a faster time, copy ways[u] into ways[v]; when it ties, add ways[u] to ways[v] modulo 1,000,000,007. The count of n − 1 is the answer.',
    edgeCases: ['n = 1: the trip is already over and the empty route counts once, so the answer is 1.', 'Several ties in a row multiply: two ways into a middle place and two ways out of it make four routes.', 'A slower road that reaches the destination must not be counted.', 'If n − 1 cannot be reached (not possible in the original), the count stays 0.'],
    mistakes: ['Adding to the count when a faster route appears instead of replacing it.', 'Counting a tie before the neighbour\'s time is known to be the shortest (it may still drop later).', 'Forgetting the modulo, so real-size counts overflow.', 'Treating the roads as one-way.'],
    hints: ['When Dijkstra settles a place, are all the fastest routes into it already known?', 'What should happen to v\'s count when a strictly faster way into v is found? And when it ties?', 'How many fastest routes are there into place 0?'],
    interview: 'Present it as "Dijkstra plus a ways array": replace on a strictly shorter time, add on a tie, modulo 1e9+7. Explain why a settled node\'s count is final (positive weights, so all predecessors on shortest routes settle first). Mention O((n + E) log n) with a heap and 64-bit times since the original allows large weights.',
  },
  examples: [
    { name: 'Two fastest routes', raw: { n: '5', roads: '0-1:2, 0-2:3, 1-3:2, 2-3:1, 3-4:3, 1-4:6, 0-4:9' }, why: '0 → 1 → 3 → 4 and 0 → 2 → 3 → 4 both take 7; the routes through 1-4 (8) and 0-4 (9) are slower.' },
    { name: 'Ties multiply', raw: { n: '6', roads: '0-1:1, 0-2:1, 1-3:1, 2-3:1, 3-4:2, 3-5:3, 4-5:1' }, why: 'Two ways reach 3 at time 2, and two ways go from 3 to 5 in 3, so four routes reach 5 at time 5.' },
    { name: 'Already there', raw: { n: '1', roads: '' }, why: 'With one place the trip is over before it starts: exactly 1 way.' },
    { name: 'A place off the map', raw: { n: '4', roads: '0-3:5, 0-1:2, 1-3:3' }, why: 'The direct road and the road through 1 both take 5; place 2 has no roads, so the search stops early when it is all that is left.' },
  ],
  generate(rand) {
    const g = randomWeighted(rand, { minN: 1, maxN: 6, maxEdges: 8, directed: false, lo: 1, hi: rand() < 0.6 ? 3 : 9 });
    return { n: g.n, roads: g.edges };
  },
};

// ───────────────────────────── 408 Bellman Ford ─────────────────────────────

interface BF {
  readonly V: number;
  readonly edges: W[];
  readonly S: number;
}

const BIG = 1e9;
const big = (d: number) => (d === BIG ? '1e9' : S(d));
const bfFn = N(1, 'Declares solve, which returns the shortest distance from S to every vertex, or [-1] if a negative cycle can be reached from S.', 'The playground and the tests call solve with the vertex count, the directed edges and the source.', 'edges holds [u, v, w] triples, an arrow from u to v of weight w (which may be negative).', 'Following the original, an unreachable vertex gets the distance 1e9 and a reachable negative cycle gives [-1].', 'Shortest paths with costs and refunds: currency exchange, arbitrage checks, routing with credits.');

const bfBrute: Approach<BF, number[]> = {
  key: 'brute',
  name: 'Walk every simple path from S and watch for a negative loop',
  idea: 'Depth-first search walks every path from S that never repeats a vertex, keeping the cheapest cost seen at each vertex. Whenever an edge leads back to a vertex already on the current path, it closes a loop whose weight is known; a negative one means [-1]. Correct, but the number of simple paths can grow exponentially.',
  listing: `function solve({ V, edges, S }) {
  const adj = Array.from({ length: V }, () => []);
  for (const [u, v, w] of edges) adj[u].push([v, w]);
  const dist = new Array(V).fill(1e9);
  const costAt = new Array(V).fill(null);
  let negative = false;
  function walk(node, cost) {
    dist[node] = Math.min(dist[node], cost);
    costAt[node] = cost;
    for (const [next, w] of adj[node]) {
      if (costAt[next] !== null) {
        if (cost + w - costAt[next] < 0) negative = true;
      } else walk(next, cost + w);
    }
    costAt[node] = null;
  }
  walk(S, 0);
  return negative ? [-1] : dist;
}`,
  syntaxLines: [14, 16, 19],
  notes: [
    bfFn,
    N(2, 'Creates one empty list of outgoing edges per vertex.', 'The walk needs to know where it can go from each vertex.', 'Array.from with a function makes V separate arrays.', 'Scanning the whole edge list at every vertex would repeat work.', 'Turning an edge list into adjacency lists.'),
    N(3, 'Files every edge under the vertex it leaves.', 'Edges are one-way, so each goes into one list.', 'Pushes [v, w] onto adj[u], keeping the typed order.', 'An undirected graph would also add the reverse edge; here that would be wrong.', 'Directed weighted adjacency lists.'),
    N(4, 'Starts every distance at 1e9, the original\'s mark for "not reachable".', 'Any real path cost is far below it, and unreached vertices keep it.', 'new Array(V).fill(1e9).', 'Infinity would also work but the original asks for 1e9 in the output.', 'Distance arrays with a sentinel.'),
    N(5, 'Records, for vertices on the current path, the cost at which the path reached them; null for the others.', 'When an edge returns to a path vertex, the loop weight is the cost now plus w minus the cost stored there.', 'One null per vertex; set on entry, cleared on the way back.', 'A plain on-path flag would say a loop exists but not what it weighs.', 'Path state in backtracking searches.'),
    N(6, 'Starts with no negative loop found.', 'One negative loop reachable from S is enough to make the answer [-1].', 'A boolean that only ever turns true.', 'Stopping the whole search at the first one would be faster but needs extra exits.', 'Flags collected during a search.'),
    N(7, 'Defines the recursive walk: standing at node after a path of total cost.', 'Each call extends the current path by every edge out of node.', 'A nested function that can read adj, dist, costAt and negative.', 'An explicit stack would avoid recursion but read less clearly.', 'Exhaustive search with backtracking.'),
    N(8, 'Keeps the cheaper of the best distance so far and this path\'s cost.', 'Without negative loops the shortest path to any vertex is a simple path, and every simple path is walked.', 'Math.min updates dist[node].', 'Comparing only at the end would need every cost stored.', 'Running minimums per vertex.'),
    N(9, 'Records the cost at which the path stands on node.', 'Edges that come back to node later on this path use it to weigh the loop.', 'Writes cost into costAt.', 'Storing the whole path would also work but costs more to search.', 'Marking the current path in backtracking.'),
    N(10, 'Tries every edge out of node, in the order typed.', 'Each one extends the path or closes a loop.', 'Destructures [next, w].', 'The order does not change the answer, only the order of the walk.', 'Branching in depth-first search.'),
    N(11, 'Checks whether next is already on the current path.', 'Then the edge closes a loop instead of extending a simple path.', 'costAt[next] is not null only for path vertices.', 'Going on into a path vertex would walk in circles forever.', 'Cycle detection on the current path.'),
    N(12, 'Flags a negative loop when the loop\'s total weight is below 0.', 'Going round such a loop again and again makes the cost fall without limit.', 'Loop weight = cost + w − costAt[next].', 'A zero or positive loop never helps a shortest path, so it is ignored.', 'Weighing a cycle found during a walk.'),
    N(13, 'Otherwise extends the path to next.', 'next is new on this path, so the path stays simple.', 'else plus a recursive call with cost + w.', 'Checking reachability first would not avoid walking the paths.', 'Recursive branching.'),
    N(15, 'Takes node off the path on the way back.', 'Other paths may pass through it at a different cost.', 'Writes null back into costAt.', 'Forgetting this would turn unrelated edges into fake loops.', 'Undoing a choice in backtracking.'),
    N(17, 'Starts the walk at S with cost 0.', 'Every path is measured from the source.', 'One call fills dist and the flag.', 'Walking from every vertex would also find loops not reachable from S, which must not count.', 'Kicking off a recursive search.'),
    N(18, 'Returns [-1] if a negative loop was found, otherwise the distances.', 'A reachable negative loop makes the shortest distances meaningless.', 'A conditional expression picks the result.', 'Returning null would also signal it, but the original asks for [-1].', 'Returning a sentinel for "no answer".'),
  ],
  complexity: { time: 'O(V!) paths in the worst case', space: 'O(V + E)', reason: 'The walk tries every simple path from S, and a dense graph has a number of them that grows like V factorial; each step checks the outgoing edges once. The adjacency lists, two arrays and the recursion depth are the memory.' },
  run({ V, edges, S: src }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: V }, () => []);
    const dist = new Array<number>(V).fill(BIG);
    const costAt = new Array<number | null>(V).fill(null);
    const path: number[] = [];
    let negative = false;
    const pic = (cur: number | null = null, edge: P | null = null) =>
      wViz(V, edges, true, { current: cur, settled: path, dist: finite(dist, BIG), edge, frontier: path.map((v) => `${S(v)} (${S(costAt[v] ?? 0)})`), frontierLabel: 'Path so far (cost there)', treeEdges: path.slice(1).map((v, i) => [path[i] ?? 0, v] as P) });
    t.emit('adj', 2, `Make ${S(V)} empty edge list(s), one per vertex.`, pic(), [['adj', 'empty']]);
    for (const [u, v, w] of edges) adj[u]?.push([v, w]);
    t.emit('adj', 3, edges.length === 0 ? 'There are no edges.' : `Filed ${S(edges.length)} edge(s) under the vertex they leave.`, pic(), [['adj', adj.map((l) => `[${l.map(([v, w]) => `${S(v)}:${S(w)}`).join(',')}]`).join(' ')]]);
    t.emit('dist', 4, 'Every distance starts at 1e9 (not reachable).', pic(), [['dist', dist.map(big).join(',')]]);
    t.emit('costAt', 5, 'No vertex is on the path yet.', pic(), [['costAt', 'all null']]);
    t.emit('flag', 6, 'No negative loop found yet.', pic(), [['negative', 'false']]);
    const walk = (node: number, cost: number, from: number | null): void => {
      path.push(node);
      t.emit('call', 7, `Stand on ${S(node)} after a path of cost ${S(cost)}.`, pic(node, from === null ? null : [from, node]), [['node', node], ['cost', cost]]);
      const old = dist[node] ?? BIG;
      dist[node] = Math.min(old, cost);
      t.emit('best', 8, cost < old ? `${S(cost)} beats ${big(old)}: dist[${S(node)}] = ${S(cost)}.` : `${S(cost)} does not beat ${big(old)}.`, pic(node), [['dist', dist.map(big).join(',')]]);
      costAt[node] = cost;
      t.emit('mark', 9, `${S(node)} is on the path at cost ${S(cost)}.`, pic(node), [['costAt[node]', cost]]);
      const out = adj[node] ?? [];
      t.emit('each', 10, out.length === 0 ? `No edge leaves ${S(node)}.` : `Edges from ${S(node)}: ${out.map(([v, w]) => `to ${S(v)} (${S(w)})`).join(', ')}.`, pic(node), [['node', node]]);
      for (const [next, w] of out) {
        const there = costAt[next] ?? null;
        t.emit('onpath', 11, there !== null ? `${S(next)} is already on the path: this edge closes a loop.` : `${S(next)} is not on the path.`, pic(node, [node, next]), [['next', next], ['w', w]]);
        if (there !== null) {
          const loop = cost + w - there;
          if (loop < 0) negative = true;
          t.emit('loop', 12, loop < 0 ? `The loop weighs ${S(cost)} + ${S(w)} − ${S(there)} = ${S(loop)} < 0: a negative cycle!` : `The loop weighs ${S(cost)} + ${S(w)} − ${S(there)} = ${S(loop)}, not negative.`, pic(node, [node, next]), [['loop', loop], ['negative', S(negative)]]);
        } else {
          t.emit('go', 13, `Extend the path: ${S(node)} → ${S(next)} at cost ${S(cost + w)}.`, pic(node, [node, next]), [['next', next], ['cost', cost + w]]);
          walk(next, cost + w, node);
        }
      }
      costAt[node] = null;
      path.pop();
      t.emit('unmark', 15, `Every edge from ${S(node)} is tried: take it off the path.`, pic(), [['path', path.join('→') || 'empty']]);
    };
    t.emit('start', 17, `Start the walk at ${S(src)} with cost 0.`, pic(src), [['S', src]]);
    walk(src, 0, null);
    const res = negative ? [-1] : dist.slice();
    t.emit('return', 18, negative ? 'A negative cycle is reachable from S: return [-1].' : `Distances: ${dist.map(big).join(', ')}.`, pic(), [['result', `[${res.join(',')}]`]]);
    return res;
  },
};

export const bellmanFord: AlgorithmDef<BF, number[]> = {
  id: 'bellman-ford',
  title: 'Bellman ford algorithm',
  source: credit(118, 'Bellman ford algorithm', 408, 'bellman-ford-algorithm'),
  family: 'graph',
  catalogueIds: ['t0118'],
  fields: [
    { name: 'V', label: 'Number of vertices', hint: 'Vertices are numbered 0 to V − 1. 1 to 6.' },
    { name: 'edges', label: 'Edges', hint: 'Directed edges as from-to:weight, like 0-1:4 or 2-1:-3 (weights −9 to 9). Commas or new lines between them. Up to 8; may be empty.', multiline: true },
    { name: 'S', label: 'Source', hint: 'The vertex every distance is measured from.' },
  ],
  limits: '1–6 vertices, 0–8 directed edges with weights −9 to 9, no self-loops or repeated edges. Unreachable vertices get 1e9; a negative cycle reachable from S gives [-1]. (The original allows 500 vertices.)',
  parse(raw) {
    const V = intValue(raw['V'], 'V', 1, 6);
    if (!V.ok) return V;
    const e = weightedEdges(raw['edges'], 'edges', V.input, { maxEdges: 8, lo: -9, hi: 9, directed: true });
    if (!e.ok) return e;
    const s = intValue(raw['S'], 'S', 0, V.input - 1);
    if (!s.ok) return s;
    return { ok: true, input: { V: V.input, edges: e.input, S: s.input } };
  },
  optimalName: 'Bellman-Ford: V − 1 rounds of relaxing every edge, then one check round',
  approaches: [bfBrute],
  listing: `function solve({ V, edges, S }) {
  const dist = new Array(V).fill(1e9);
  dist[S] = 0;
  for (let round = 1; round < V; round++) {
    for (const [u, v, w] of edges) {
      if (dist[u] !== 1e9 && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  for (const [u, v, w] of edges) {
    if (dist[u] !== 1e9 && dist[u] + w < dist[v]) return [-1];
  }
  return dist;
}`,
  syntaxLines: [7, 8, 11, 13],
  notes: [
    bfFn,
    N(2, 'Starts every distance at 1e9, the original\'s mark for "not reachable".', 'Distances only go down as rounds find cheaper paths.', 'new Array(V).fill(1e9).', 'Infinity would also work, but the output must show 1e9 for unreachable vertices.', 'Distance arrays with a sentinel.'),
    N(3, 'The source is 0 away from itself.', 'Every path is measured from S.', 'Writes 0 at index S.', 'Seeding one vertex is all the rounds need.', 'Seeding a shortest-path search.'),
    N(4, 'Runs V − 1 rounds.', 'A shortest path without a negative cycle has at most V − 1 edges, and each round makes sure one more edge of it is in place.', 'round counts from 1 to V − 1.', 'Stopping early after a round with no change is a common speed-up.', 'Bellman-Ford\'s main loop.'),
    N(5, 'Looks at every edge, in the order typed.', 'Any edge might shorten the path to its end vertex.', 'Destructures [u, v, w].', 'The edge order changes how fast distances settle, never the final answer.', 'Edge scans in Bellman-Ford.'),
    N(6, 'Relaxes the edge: if u is reached and going through it is cheaper, v gets the cheaper distance.', 'This is how better paths spread one edge at a time.', 'Skips u while it is still 1e9, so 1e9 plus a negative weight never looks like a real distance.', 'Without the 1e9 test an unreachable u with a negative edge would corrupt dist[v].', 'The relaxation step of every shortest-path algorithm.'),
    N(9, 'Makes one more pass over every edge.', 'After V − 1 rounds nothing can improve unless a negative cycle is reachable.', 'The same loop as the rounds, run once.', 'Running a V-th round and checking for any change is the same test.', 'Negative-cycle detection.'),
    N(10, 'Returns [-1] if some edge can still shorten a distance.', 'Only a reachable negative cycle can keep lowering distances forever.', 'The same test as line 6, but a success ends the function.', 'Returning the cycle itself would need a parent array.', 'Detecting arbitrage and other negative loops.'),
    N(12, 'Returns the distances.', 'No edge can improve them, so they are the true shortest ones.', 'Returns the array; unreachable vertices still hold 1e9.', 'Copying first would only matter if the caller changed it.', 'Returning the result of a single-source search.'),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'V − 1 rounds each relax all E edges, and the check round reads them once more. Only the distance array is kept.' },
  run({ V, edges, S: src }, t) {
    const dist = new Array<number>(V).fill(BIG);
    const pic = (edge: P | null = null, cur: number | null = null) => wViz(V, edges, true, { current: cur, dist: finite(dist, BIG), edge, frontier: dist.map((d, i) => `${S(i)}: ${big(d)}`), frontierLabel: 'Distances so far' });
    t.emit('init', 2, 'Every distance starts at 1e9 (not reachable).', pic(), [['dist', dist.map(big).join(',')]]);
    dist[src] = 0;
    t.emit('seed', 3, `The source ${S(src)} is 0 away from itself.`, pic(null, src), [['dist', dist.map(big).join(',')]]);
    const relax = (u: number, v: number, w: number, line: number, final: boolean): boolean => {
      const du = dist[u] ?? BIG;
      const dv = dist[v] ?? BIG;
      const better = du !== BIG && du + w < dv;
      if (better && !final) dist[v] = du + w;
      const what = du === BIG ? `${S(u)} is not reached yet, so this edge cannot help.` : better ? (final ? `${S(du)} + ${S(w)} = ${S(du + w)} still beats ${big(dv)}: a negative cycle is reachable.` : `${S(du)} + ${S(w)} = ${S(du + w)} beats ${big(dv)}: dist[${S(v)}] = ${S(du + w)}.`) : `${S(du)} + ${S(w)} = ${S(du + w)} does not beat ${big(dv)}.`;
      t.emit(final ? 'check' : 'relax', line, what, pic([u, v]), [['dist', dist.map(big).join(',')]]);
      return better;
    };
    for (let round = 1; ; round++) {
      t.emit('round', 4, round < V ? `Round ${S(round)} of ${S(V - 1)}: relax every edge.` : `All ${S(V - 1)} round(s) are done.`, pic(), [['round', round]]);
      if (round >= V) break;
      for (const [u, v, w] of edges) {
        t.emit('edge', 5, `Edge ${S(u)} → ${S(v)}, weight ${S(w)}.`, pic([u, v]), [['u', u], ['v', v], ['w', w]]);
        relax(u, v, w, 6, false);
      }
      if (edges.length === 0) t.emit('edge', 5, 'There are no edges to relax.', pic(), []);
    }
    for (const [u, v, w] of edges) {
      t.emit('edge', 9, `Check edge ${S(u)} → ${S(v)}, weight ${S(w)}, once more.`, pic([u, v]), [['u', u], ['v', v], ['w', w]]);
      if (relax(u, v, w, 10, true)) return [-1];
    }
    if (edges.length === 0) t.emit('edge', 9, 'There are no edges to check.', pic(), []);
    t.emit('return', 12, `No edge can improve anything: ${dist.map(big).join(', ')}.`, pic(), [['result', `[${dist.map(big).join(',')}]`]]);
    return dist;
  },
  oracle({ V, edges, S: src }) {
    // Floyd-Warshall: a negative cycle reachable from S shows up as some x with d[S][x] finite and d[x][x] < 0.
    const d = Array.from({ length: V }, (_, i) => Array.from({ length: V }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [u, v, w] of edges) (d[u] ?? [])[v] = Math.min(d[u]?.[v] ?? Infinity, w);
    for (let k = 0; k < V; k++) for (let i = 0; i < V; i++) for (let j = 0; j < V; j++) {
      const via = (d[i]?.[k] ?? Infinity) + (d[k]?.[j] ?? Infinity);
      if (via < (d[i]?.[j] ?? Infinity)) (d[i] ?? [])[j] = via;
    }
    const row = d[src] ?? [];
    for (let x = 0; x < V; x++) if ((row[x] ?? Infinity) < Infinity && (d[x]?.[x] ?? 0) < 0) return [-1];
    return row.map((x) => (x === Infinity ? BIG : x));
  },
  format: (o) => `[${o.join(', ')}]`,
  teaching: {
    statement: 'A directed graph has V vertices and weighted edges, and some weights may be negative. Find the shortest distance from the source S to every vertex. A vertex that cannot be reached gets the distance 1e9. If a cycle of negative total weight can be reached from S, return [-1] instead.',
    inputFormat: 'V (1 to 6), the edges as from-to:weight (weights −9 to 9, up to 8 edges), then the source S.',
    outputFormat: 'A list of V numbers (1e9 printed as 1000000000 for unreachable vertices), or [-1] when a negative cycle is reachable from S.',
    intuition: 'Dijkstra breaks with negative edges because a settled vertex can still get cheaper later. Bellman-Ford makes no such promise: it simply relaxes every edge, again and again. A shortest path uses at most V − 1 edges, so V − 1 rounds are enough; if a further round still improves something, the distances can fall forever, which only a negative cycle allows.',
    bruteForce: 'Walk every simple path from S with depth-first search, keeping the cheapest cost seen at each vertex. When an edge leads back to a vertex on the current path, weigh the loop it closes; a negative loop means [-1]. Correct, but the number of simple paths can grow exponentially.',
    optimal: 'Bellman-Ford: start at 1e9 everywhere and 0 at S, relax all edges V − 1 times (skipping edges out of unreached vertices), then relax once more; any further improvement means a reachable negative cycle and [-1]. O(V × E) time, O(V) space.',
    edgeCases: ['V = 1: the answer is [0].', 'A negative cycle that cannot be reached from S does not matter: the distances are returned as usual.', 'Vertices that cannot be reached keep 1e9, even when a negative edge leaves them.', 'A negative edge without a cycle is fine: 0 → 2 → 1 can beat a direct 0 → 1.'],
    mistakes: ['Relaxing edges out of unreached vertices, so 1e9 plus a negative weight looks like a real distance.', 'Running V rounds and forgetting the separate check, or checking before all V − 1 rounds are done.', 'Using Dijkstra, which can settle a vertex too early when weights are negative.', 'Reporting [-1] for a negative cycle that S cannot reach.'],
    hints: ['How many edges can a shortest path have at most, if it never repeats a vertex?', 'After all those rounds, what could still make a distance go down?', 'Why must an edge from an unreached vertex be skipped?'],
    interview: 'State the V − 1 argument (a shortest simple path has at most V − 1 edges), the extra check round for negative cycles and the O(V × E) cost. Contrast with Dijkstra (faster, but needs non-negative weights) and mention the early-stop optimisation and SPFA. Arbitrage detection is the classic real-world use.',
  },
  examples: [
    { name: 'A negative shortcut', raw: { V: '5', edges: '0-1:6, 0-2:2, 2-1:-3, 1-3:4, 2-3:7, 3-4:-2', S: '0' }, why: 'Going 0 → 2 → 1 costs -1, cheaper than the direct 6, and that cheaper start carries on to 3 and 4.' },
    { name: 'Negative cycle', raw: { V: '4', edges: '0-1:1, 1-2:-4, 2-1:2, 2-3:1', S: '0' }, why: 'The loop 1 → 2 → 1 weighs -2 and can be reached from 0, so the answer is [-1].' },
    { name: 'Unreachable part', raw: { V: '4', edges: '0-1:5, 2-3:-3, 3-2:1', S: '0' }, why: 'Vertices 2 and 3 keep 1e9; their negative loop cannot be reached from 0, so it does not matter.' },
    { name: 'One vertex', raw: { V: '1', edges: '', S: '0' }, why: 'The smallest case: the source alone, at distance 0.' },
  ],
  generate(rand) {
    const neg = rand() < 0.5;
    const g = randomWeighted(rand, { minN: 1, maxN: 6, maxEdges: 8, directed: true, lo: neg ? -5 : 1, hi: 9 });
    return { V: g.n, edges: g.edges, S: S(randInt(rand, 0, Number(g.n) - 1)) };
  },
};
