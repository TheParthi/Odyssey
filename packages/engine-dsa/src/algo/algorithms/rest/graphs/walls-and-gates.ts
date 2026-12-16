import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** Walls and Gates: -1 is a wall, 0 a gate, 99 an empty room (standing in for the original's 2^31 − 1). */
interface In {
  readonly rooms: number[][];
}

const EMPTY = 99;
const MAX_GATES = 3;

const header = solveNote(
  'fills every empty room (99) with its step distance to the nearest gate (0) and returns the grid; walls (-1) and unreachable rooms stay as they are',
  'rooms (rows of -1, 0 and 99)',
  'A plain function that changes the grid it is given, as the original asks, and also returns it.',
  'Precomputing "distance to the nearest exit" for every room of a building plan.',
);

const cells = (v: unknown): Cell[] => (Array.isArray(v) ? v.filter((x): x is Cell => Array.isArray(x) && x.length >= 2).map((x) => [x[0], x[1]] as Cell) : []);
const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const grid = Array.isArray(v['rooms']) ? (v['rooms'] as number[][]) : input.rooms;
  const head = num(v['head']);
  const r = num(v['r']);
  const c = num(v['c']);
  return cellViz(grid, {
    tone: (x) => (x === -1 ? 'muted' : x === 0 ? 'on' : x === EMPTY ? 'plain' : 'done'),
    current: r >= 0 && c >= 0 ? [r, c] : null,
    waiting: cells(v['queue']).slice(Math.max(0, head)),
  });
}

export const wallsAndGates = problem<In, number[][]>({
  id: 'walls-and-gates',
  title: 'Walls and Gates',
  source: restCredit(223, 'Walls and Gates', [
    tufPage('walls-and-gates', 'Walls and Gates'),
    doocs(286, 'Walls and Gates'),
    leetcode('walls-and-gates', 286, 'Walls and Gates'),
  ]),
  family: 'graph',
  catalogueIds: ['t0223'],
  fields: [
    { name: 'rooms', label: 'Rooms', hint: 'One row per line, numbers separated by spaces: -1 = wall, 0 = gate (at most 3), 99 = empty room. Up to 5 rows of up to 5 cells.', multiline: true },
  ],
  limits: 'Up to 5 × 5 cells, at most 3 gates. An empty room is written 99 instead of the original\'s 2147483647 (2^31 − 1); no real distance in a 5 × 5 grid comes near 99. (The original allows 250 × 250.)',
  parse(raw): Parsed<In> {
    const lines = (raw['rooms'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('rooms', 'Enter at least one row, like "0 99 -1".');
    if (lines.length > 5) return err('rooms', `${S(lines.length)} rows is over the limit of 5.`);
    const grid: number[][] = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
      const bad = parts.find((p) => p !== '-1' && p !== '0' && p !== '99');
      if (bad !== undefined) return err('rooms', `Row ${S(i + 1)}: "${bad}" is not allowed; use -1 (wall), 0 (gate) or 99 (empty room).`);
      if (parts.length > 5) return err('rooms', `Row ${S(i + 1)} has ${S(parts.length)} cells; the limit is 5.`);
      if (grid.length > 0 && parts.length !== grid[0]?.length) return err('rooms', `Row ${S(i + 1)} has ${S(parts.length)} cells; row 1 has ${S(grid[0]?.length ?? 0)}. Every row must be the same width.`);
      grid.push(parts.map(Number));
    }
    const gates = grid.flat().filter((x) => x === 0).length;
    if (gates > MAX_GATES) return err('rooms', `${S(gates)} gates is over the limit of ${S(MAX_GATES)} here.`);
    return { ok: true, input: { rooms: grid } };
  },
  oracle({ rooms }) {
    const g = rooms.map((row) => row.slice());
    let moved = true;
    while (moved) {
      moved = false;
      g.forEach((row, y) => {
        row.forEach((x, k) => {
          if (x <= 0) return;
          const near = [g[y - 1]?.[k], g[y + 1]?.[k], row[k - 1], row[k + 1]].filter((z): z is number => z !== undefined && z >= 0);
          const best = Math.min(EMPTY, ...near.map((z) => z + 1));
          if (best < x) {
            row[k] = best;
            moved = true;
          }
        });
      });
    }
    return g;
  },
  format: (o) => o.map((row) => row.join(' ')).join('\n'),
  pic,
  brute: {
    name: 'A separate search from each gate',
    idea: 'Run a breadth-first search from one gate at a time over the whole building. Every room the search reaches gets the smaller of its current value and its distance from this gate. After the last gate, each room holds its distance to the nearest one.',
    watch: ['rooms', 'rows', 'cols', 'dirs', 'gr', 'gc', 'seen', 'queue', 'head', 'r', 'c', 'd', 'dr', 'dc', 'nr', 'nc'],
    listing: `function solve({ rooms }) {
  const rows = rooms.length;
  const cols = rooms[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let queue = [];
  let seen = [];
  let head = 0;
  let r = -1;
  let c = -1;
  let d = 0;
  let nr = -1;
  let nc = -1;
  let dr = 0;
  let dc = 0;
  for (let gr = 0; gr < rows; gr++) {
    for (let gc = 0; gc < cols; gc++) {
      if (rooms[gr][gc] !== 0) {
        continue;
      }
      seen = rooms.map((row) => row.map(() => false));
      seen[gr][gc] = true;
      queue = [[gr, gc, 0]];
      head = 0;
      while (head < queue.length) {
        [r, c, d] = queue[head];
        head++;
        if (d < rooms[r][c]) {
          rooms[r][c] = d;
        }
        for ([dr, dc] of dirs) {
          nr = r + dr;
          nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
            continue;
          }
          if (rooms[nr][nc] <= 0 || seen[nr][nc]) {
            continue;
          }
          seen[nr][nc] = true;
          queue.push([nr, nc, d + 1]);
        }
      }
    }
  }
  return rooms;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need to know where the building ends.', 'rooms.length counts the row arrays.', 'Reading rooms.length inside every check works but repeats itself.', 'Any grid walk that must stay inside the edges.'),
      N(3, 'Reads the number of columns.', 'Every row has the same width, so row 0 tells it.', 'rooms[0].length; the parser guarantees at least one row.', 'A ragged grid would need each row\'s own length.', 'Any grid walk that must stay inside the edges.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'You may step to a side neighbour, never diagonally.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same tests.', 'Moving on a grid with 4-way steps.'),
      N(5, 'Declares queue, the cells found but not yet expanded.', 'Each gate\'s search keeps its own queue, replaced per gate.', 'Entries are [row, column, distance] triples.', 'Keeping distances in a separate table would avoid the third number.', 'Breadth-first search on a grid.'),
      N(6, 'Declares seen, the visited marks of the current search.', 'Each gate needs fresh marks, because rooms were reached by other gates too.', 'Replaced by a new table for every gate.', 'Using the room values as marks fails here: an earlier gate already wrote them.', 'Visited marks for repeated searches.'),
      N(7, 'Declares head, the index of the next cell to expand.', 'Reading at head instead of removing the front keeps each step O(1).', 'A plain index into queue.', 'Array.shift is simpler to read but O(length) each time.', 'A fast array-backed queue.'),
      N(8, 'Declares r, the row of the cell being expanded.', 'All loop variables are declared up front so the trace shows them at every step.', 'Starts at -1, meaning "none yet".', 'A const inside the loop would vanish between steps.', 'Keeping loop variables visible for tracing.'),
      N(9, 'Declares c, the column of the cell being expanded.', 'Paired with r to name the current cell.', 'Starts at -1, meaning "none yet".', 'Same choice as for r.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares d, the distance of the current cell from this gate.', 'It is carried in each queue entry and compared with the room\'s value.', 'Starts at 0, the gate\'s own distance.', 'A separate distance table per gate would use more memory.', 'Carrying the level along in BFS.'),
      N(11, 'Declares nr, the row of the neighbour being tried.', 'Each move produces a candidate neighbour cell.', 'Starts at -1, meaning "none yet".', 'Computing r + dr inside every test would repeat it.', 'Keeping loop variables visible for tracing.'),
      N(12, 'Declares nc, the column of the neighbour being tried.', 'Paired with nr to name the neighbour.', 'Starts at -1, meaning "none yet".', 'Same choice as for nr.', 'Keeping loop variables visible for tracing.'),
      N(13, 'Declares dr, the row change of the current move.', 'The move loop unpacks each pair into dr and dc.', 'Starts at 0, meaning no move yet.', 'for (const [dr, dc] of dirs) is the usual form; it hides them between steps.', 'Keeping loop variables visible for tracing.'),
      N(14, 'Declares dc, the column change of the current move.', 'Paired with dr to describe one move.', 'Starts at 0, meaning no move yet.', 'Same choice as for dr.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Scans the rows, gr, looking for gates.', 'Every gate gets its own search.', 'gr runs from 0 to rows − 1.', 'Collecting the gates into a list first would separate finding from searching.', 'Visiting every cell of a grid.'),
      N(16, 'Scans the columns, gc, of row gr.', 'Together with gr this visits every cell once.', 'gc runs from 0 to cols − 1.', 'A single index over rows × cols would also work.', 'Visiting every cell of a grid.'),
      N(17, 'Checks whether this cell is not a gate.', 'Only gates start a search.', 'Compares the value with 0.', 'Searching from every room toward the gates is the other brute force; it costs more.', 'Filtering cells by type.'),
      N(18, 'Skips to the next cell.', 'Walls and rooms are not search origins.', 'continue jumps to the next gc.', 'Wrapping the search in an if block reads the same.', 'Skipping items that do not qualify.'),
      N(20, 'Makes fresh visited marks, all false.', 'This gate\'s search must be able to visit rooms that earlier gates reached.', 'map over rows and cells builds a new 2D array.', 'Reusing the old marks would block this search at once.', 'Resetting state between independent searches.'),
      N(21, 'Marks the gate itself as visited.', 'So no neighbour queues it again.', 'Sets seen[gr][gc] to true.', 'Marking on dequeue would let cells be queued twice.', 'Seeding a breadth-first search.'),
      N(22, 'Starts the queue with the gate at distance 0.', 'The search grows outward from this gate in rings.', 'One triple [gr, gc, 0].', 'Seeding all gates at once is exactly the optimal idea.', 'Seeding a breadth-first search.'),
      N(23, 'Resets head to the front of the new queue.', 'The new queue starts at index 0.', 'Assigns 0 to head again.', 'Forgetting this would skip cells of the new search.', 'Resetting a queue index.'),
      N(24, 'Keeps going while some found cell is not yet expanded.', 'When head passes the end, this gate has reached every room it can.', 'Compares head with the queue length.', 'queue.length > 0 with shift is the textbook form.', 'The main loop of breadth-first search.'),
      N(25, 'Reads the next cell and its distance into r, c and d.', 'Cells come out in order of their distance from this gate.', 'Destructuring assigns the triple to existing variables.', 'queue.shift() would remove it instead of moving an index.', 'Dequeuing in breadth-first search.'),
      N(26, 'Moves head past that cell.', 'The next pass reads the following cell.', 'head++ adds one to the index.', 'Doing this before reading would skip the first cell.', 'Advancing an array-backed queue.'),
      N(27, 'Checks whether this gate is closer than any before it.', 'The room keeps the smallest distance seen across all gates.', 'Compares d with the value already stored.', 'Writing Math.min every time does the same without a branch.', 'Keeping a minimum across several passes.'),
      N(28, 'Writes the shorter distance into the room.', 'This gate is the nearest found so far for this room.', 'Assigns d to rooms[r][c].', 'A separate answer table would keep the input unchanged.', 'Updating a running minimum per cell.'),
      N(30, 'Tries each of the four moves from (r, c).', 'Every open side neighbour is one step further from the gate.', 'Destructuring assigns each pair to the existing dr and dc.', 'Writing the four neighbours out by hand repeats the same tests.', 'Expanding a cell on a grid.'),
      N(31, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to r: r + dr.', 'A precomputed neighbour list per cell would avoid the arithmetic.', 'Grid neighbour arithmetic.'),
      N(32, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to c: c + dc.', 'Same as for the row.', 'Grid neighbour arithmetic.'),
      N(33, 'Checks whether the neighbour lies outside the building.', 'Cells off the grid do not exist.', 'Four comparisons joined with ||.', 'Padding the grid with walls would remove this test.', 'Bounds checking in grid walks.'),
      N(34, 'Skips a move that leaves the grid.', 'There is nothing to visit there.', 'continue jumps to the next move.', 'Nesting the rest inside an if block reads the same.', 'Skipping invalid moves.'),
      N(36, 'Checks for a wall, another gate, or a cell already visited.', 'Walls block; another gate is nearer to itself; a visited cell already has this gate\'s distance.', 'Value -1 or 0 is ≤ 0; visited cells are marked in seen.', 'Walking through other gates would only produce larger distances.', 'The blocked and visited check of grid BFS.'),
      N(37, 'Skips that neighbour.', 'Nothing useful can come from visiting it now.', 'continue jumps to the next move.', 'Same pattern as the bounds skip.', 'Skipping visited or blocked cells.'),
      N(39, 'Marks the neighbour visited for this gate.', 'So it is queued once per search.', 'Sets seen[nr][nc] to true.', 'Marking on dequeue would allow duplicates in the queue.', 'Marking a cell in breadth-first search.'),
      N(40, 'Queues the neighbour one step further from the gate.', 'Its distance from this gate is d + 1.', 'push appends the triple [nr, nc, d + 1].', 'Writing the room value here instead of on dequeue works too.', 'Enqueuing in breadth-first search.'),
      N(45, 'Returns the filled grid.', 'Every gate\'s search has run, so each room holds its nearest distance.', 'The same rooms array, changed in place.', 'Returning nothing matches the original; returning it lets the playground show it.', 'The end of an in-place grid update.'),
    ],
    complexity: { time: 'O(G × R × C)', space: 'O(R × C)', reason: 'Each of the G gates runs a breadth-first search over up to R × C cells; one visited table and queue of R × C cells exist at a time.' },
  },
  optimal: {
    name: 'One search from all gates at once',
    idea: 'Put every gate in the queue before searching. The search then grows rings around all gates together, so the first time a room is reached, it is reached from its nearest gate. Each room is filled once and never revisited.',
    watch: ['rooms', 'rows', 'cols', 'dirs', 'queue', 'head', 'r', 'c', 'nr', 'nc', 'dr', 'dc', 'i', 'j'],
    listing: `function solve({ rooms }) {
  const rows = rooms.length;
  const cols = rooms[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const queue = [];
  let head = 0;
  let r = -1;
  let c = -1;
  let nr = -1;
  let nc = -1;
  let dr = 0;
  let dc = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < rows; i++) {
    for (j = 0; j < cols; j++) {
      if (rooms[i][j] === 0) {
        queue.push([i, j]);
      }
    }
  }
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    for ([dr, dc] of dirs) {
      nr = r + dr;
      nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        continue;
      }
      if (rooms[nr][nc] !== 99) {
        continue;
      }
      rooms[nr][nc] = rooms[r][c] + 1;
      queue.push([nr, nc]);
    }
  }
  return rooms;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need to know where the building ends.', 'rooms.length counts the row arrays.', 'Reading rooms.length inside every check works but repeats itself.', 'Any grid walk that must stay inside the edges.'),
      N(3, 'Reads the number of columns.', 'Every row has the same width, so row 0 tells it.', 'rooms[0].length; the parser guarantees at least one row.', 'A ragged grid would need each row\'s own length.', 'Any grid walk that must stay inside the edges.'),
      N(4, 'Lists the four moves: down, up, right, left.', 'You may step to a side neighbour, never diagonally.', 'Each pair is a row change and a column change.', 'Four separate if blocks would repeat the same tests.', 'Moving on a grid with 4-way steps.'),
      N(5, 'Creates one queue shared by all gates.', 'Every gate starts the search together, so rings grow around all of them at once.', 'An empty array filled by the scan below.', 'One queue per gate is the brute force, and costs a full search per gate.', 'Multi-source breadth-first search.'),
      N(6, 'Declares head, the index of the next cell to expand.', 'Reading at head instead of removing the front keeps each step O(1).', 'A plain index into queue.', 'Array.shift is simpler to read but O(length) each time.', 'A fast array-backed queue.'),
      N(7, 'Declares r, the row of the cell being expanded.', 'All loop variables are declared up front so the trace shows them at every step.', 'Starts at -1, meaning "none yet".', 'A const inside the loop would vanish between steps.', 'Keeping loop variables visible for tracing.'),
      N(8, 'Declares c, the column of the cell being expanded.', 'Paired with r to name the current cell.', 'Starts at -1, meaning "none yet".', 'Same choice as for r.', 'Keeping loop variables visible for tracing.'),
      N(9, 'Declares nr, the row of the neighbour being tried.', 'Each move produces a candidate neighbour cell.', 'Starts at -1, meaning "none yet".', 'Computing r + dr inside every test would repeat it.', 'Keeping loop variables visible for tracing.'),
      N(10, 'Declares nc, the column of the neighbour being tried.', 'Paired with nr to name the neighbour.', 'Starts at -1, meaning "none yet".', 'Same choice as for nr.', 'Keeping loop variables visible for tracing.'),
      N(11, 'Declares dr, the row change of the current move.', 'The move loop unpacks each pair into dr and dc.', 'Starts at 0, meaning no move yet.', 'for (const [dr, dc] of dirs) is the usual form; it hides them between steps.', 'Keeping loop variables visible for tracing.'),
      N(12, 'Declares dc, the column change of the current move.', 'Paired with dr to describe one move.', 'Starts at 0, meaning no move yet.', 'Same choice as for dr.', 'Keeping loop variables visible for tracing.'),
      N(13, 'Declares i, the row being scanned for gates.', 'Declared up front so it stays visible during the whole run.', 'Starts at 0, the first row.', 'for (let i = 0; …) is the usual form; it hides i after the scan.', 'Keeping loop variables visible for tracing.'),
      N(14, 'Declares j, the column being scanned for gates.', 'Paired with i to name the cell being scanned.', 'Starts at 0, the first column.', 'Same choice as for i.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Scans the rows for gates.', 'Every gate must be in the queue before the search starts.', 'i runs from 0 to rows − 1.', 'Collecting gates while parsing would skip this scan.', 'Visiting every cell of a grid.'),
      N(16, 'Scans the columns of row i.', 'Together with i this visits every cell once.', 'j runs from 0 to cols − 1.', 'A single index over rows × cols would also work.', 'Visiting every cell of a grid.'),
      N(17, 'Checks whether this cell is a gate.', 'Gates are the search\'s starting points, at distance 0.', 'Compares the value with 0.', 'Starting from rooms and searching for gates is the slower direction.', 'Finding the sources of a multi-source search.'),
      N(18, 'Adds the gate to the queue.', 'Every gate begins at distance 0, the first ring.', 'push appends [i, j].', 'A gate\'s own value 0 already serves as its distance, so nothing else is stored.', 'Seeding a multi-source search.'),
      N(22, 'Keeps going while some reached cell is not yet expanded.', 'When head passes the end, every reachable room has its distance.', 'Compares head with the queue length.', 'queue.length > 0 with shift is the textbook form.', 'The main loop of breadth-first search.'),
      N(23, 'Reads the next cell into r and c.', 'Cells come out in order of distance from their nearest gate.', 'Destructuring assigns the pair to the existing r and c.', 'queue.shift() would remove it instead of moving an index.', 'Dequeuing in breadth-first search.'),
      N(24, 'Moves head past that cell.', 'The next pass reads the following cell.', 'head++ adds one to the index.', 'Doing this before reading would skip the first cell.', 'Advancing an array-backed queue.'),
      N(25, 'Tries each of the four moves from (r, c).', 'Every empty side neighbour is one step further from a gate.', 'Destructuring assigns each pair to the existing dr and dc.', 'Writing the four neighbours out by hand repeats the same tests.', 'Expanding a cell on a grid.'),
      N(26, 'Computes the neighbour\'s row.', 'The move changes the row by dr.', 'Adds dr to r: r + dr.', 'A precomputed neighbour list per cell would avoid the arithmetic.', 'Grid neighbour arithmetic.'),
      N(27, 'Computes the neighbour\'s column.', 'The move changes the column by dc.', 'Adds dc to c: c + dc.', 'Same as for the row.', 'Grid neighbour arithmetic.'),
      N(28, 'Checks whether the neighbour lies outside the building.', 'Cells off the grid do not exist.', 'Four comparisons joined with ||.', 'Padding the grid with walls would remove this test.', 'Bounds checking in grid walks.'),
      N(29, 'Skips a move that leaves the grid.', 'There is nothing to fill there.', 'continue jumps to the next move.', 'Nesting the rest inside an if block reads the same.', 'Skipping invalid moves.'),
      N(31, 'Checks whether the neighbour is anything but an unfilled room.', 'Walls and gates never change, and a filled room already holds its shortest distance.', 'Only the value 99 means "empty and not reached yet".', 'A separate visited table would work, but the room value already says it.', 'Using the data itself as the visited mark.'),
      N(32, 'Skips that neighbour.', 'Reaching it again could only give an equal or larger distance.', 'continue jumps to the next move.', 'Same pattern as the bounds skip.', 'Skipping visited or blocked cells.'),
      N(34, 'Fills the room with one more than the current cell\'s distance.', 'It is reached first from (r, c), so its nearest gate is (r, c)\'s nearest gate, one step further.', 'Reads rooms[r][c] and adds 1.', 'Storing which gate it came from would answer "nearest gate" as well.', 'Distance labelling in breadth-first search.'),
      N(35, 'Queues the room so its neighbours get filled next.', 'Rooms beyond it are one more step away.', 'push appends [nr, nc].', 'Pushing to the front would break the distance order.', 'Enqueuing in breadth-first search.'),
      N(38, 'Returns the filled grid.', 'The search has reached every room a gate can reach.', 'The same rooms array, changed in place.', 'Returning nothing matches the original; returning it lets the playground show it.', 'The end of an in-place grid update.'),
    ],
    complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Every cell is scanned once to find gates and queued at most once; each tries four moves. The queue can hold up to R × C cells.' },
  },
  teaching: {
    statement: 'A building is drawn as a grid: -1 is a wall, 0 is a gate and 99 is an empty room (the original uses 2147483647 for an empty room). Moving one cell up, down, left or right costs one step, and walls cannot be crossed. Replace every empty room\'s 99 with the number of steps to its nearest gate. A room that no gate can reach keeps 99.',
    inputFormat: 'rooms: one row per line, values -1, 0 or 99 separated by spaces. Up to 5 × 5 here, with at most 3 gates.',
    outputFormat: 'The same grid with every reachable room replaced by its distance to the nearest gate, one row per line.',
    intuition: 'Instead of asking every room "where is my nearest gate?", let all gates flood outward together, one step at a time. Whichever flood reaches a room first comes from the nearest gate, so the room can be filled the moment it is reached.',
    bruteForce: 'Run one breadth-first search from each gate and keep the smaller distance in every room: O(G × R × C) for G gates. Searching from each room toward the gates is worse still.',
    optimal: 'Multi-source breadth-first search: queue every gate first, then fill each empty room the first time the search reaches it: O(R × C) time and space.',
    edgeCases: ['No gates at all → the grid comes back unchanged.', 'A room walled off from every gate keeps 99.', 'A grid that is a single gate or a single wall.', 'Two gates equally far from a room: either gives the same number.'],
    mistakes: ['Running a separate search per gate and overwriting rooms with a later, larger distance.', 'Treating gates or walls as passable rooms and changing their values.', 'Marking rooms visited only when dequeued, so they get queued twice.'],
    hints: ['What happens if all gates start the search at the same moment?', 'Once a room has a number, can a later visit ever lower it in breadth-first order?'],
    interview: 'Name it multi-source BFS. Explain why seeding every gate at distance 0 gives each room its nearest gate, mention that the room values double as the visited marks, and compare with the per-gate search.',
  },
  examples: [
    { name: 'Two gates share the work', raw: { rooms: '0 99 99 -1 99\n99 -1 99 99 99\n99 99 -1 0 99\n-1 99 99 99 -1' }, why: 'Rooms on the left are nearer the top-left gate, rooms on the right nearer the middle one; the brute force overwrites some rooms with the second gate\'s shorter distance.' },
    { name: 'A sealed-off corner', raw: { rooms: '0 -1 99\n-1 99 99' }, why: 'Walls cut three rooms off from the only gate, so they keep 99.' },
    { name: 'No gates', raw: { rooms: '99 -1\n99 99' }, why: 'Nothing starts a search; the grid comes back unchanged.' },
    { name: 'A single gate', raw: { rooms: '0' }, why: 'The smallest grid: one cell, nothing to fill.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 4);
    const cols = randInt(rand, 1, 4);
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < 0.25 ? -1 : EMPTY)));
    const gates = randInt(rand, 0, Math.min(MAX_GATES, rows * cols));
    for (let k = 0; k < gates; k++) {
      const row = g[randInt(rand, 0, rows - 1)] as number[];
      row[randInt(rand, 0, cols - 1)] = 0;
    }
    return { rooms: g.map((row) => row.join(' ')).join('\n') };
  },
});
