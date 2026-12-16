import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz, gridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

export interface MazeIn {
  readonly maze: number[][];
  readonly start: [number, number];
  readonly destination: [number, number];
}

export const MAZE_MAX = 5;

/** "row, col" (or "row col") naming an open cell of the maze. */
function cellPos(raw: string | undefined, field: string, maze: number[][], what: string): Parsed<[number, number]> {
  const text = (raw ?? '').trim();
  const m = /^(\d+)\s*[,\s]\s*(\d+)$/.exec(text);
  if (m === null) return err(field, `Enter the ${what} as two whole numbers, row then column, like 0, 3.`);
  const r = Number(m[1]);
  const c = Number(m[2]);
  const rows = maze.length;
  const cols = maze[0]?.length ?? 0;
  if (r >= rows || c >= cols) return err(field, `(${S(r)}, ${S(c)}) is outside the maze: rows 0 to ${S(rows - 1)}, columns 0 to ${S(cols - 1)}.`);
  if (maze[r]?.[c] !== 0) return err(field, `The ${what} (${S(r)}, ${S(c)}) is a wall; it must be an empty cell (0).`);
  return { ok: true, input: [r, c] };
}

/** The maze, start and destination fields with their parser (shared with The Maze II). */
export function mazeParse(raw: Readonly<Record<string, string>>): Parsed<MazeIn> {
  const g = gridOf(raw['maze'], 'maze', { maxR: MAZE_MAX, maxC: MAZE_MAX, lo: 0, hi: 1 });
  if (!g.ok) return g;
  const s = cellPos(raw['start'], 'start', g.input, 'start');
  if (!s.ok) return s;
  const d = cellPos(raw['destination'], 'destination', g.input, 'destination');
  if (!d.ok) return d;
  if (s.input[0] === d.input[0] && s.input[1] === d.input[1]) return err('destination', 'The destination must be a different cell from the start.');
  return { ok: true, input: { maze: g.input, start: s.input, destination: d.input } };
}

export const MAZE_FIELDS = [
  { name: 'maze', label: 'Maze', hint: `One row per line, 0 for an empty cell and 1 for a wall. Up to ${S(MAZE_MAX)} rows and ${S(MAZE_MAX)} columns.`, multiline: true },
  { name: 'start', label: 'Ball start', hint: 'Row and column of an empty cell, counted from 0, like 0, 4.' },
  { name: 'destination', label: 'Destination', hint: 'Row and column of a different empty cell, like 3, 1.' },
];

/** A random maze with two different empty cells chosen as start and destination. */
export function randomMaze(rand: () => number): Readonly<Record<string, string>> {
  let rows = randInt(rand, 1, MAZE_MAX);
  const cols = randInt(rand, rows === 1 ? 2 : 1, MAZE_MAX);
  if (rows * cols < 2) rows = 2;
  const wall = rand() * 0.45;
  const maze = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < wall ? 1 : 0)));
  let open: Cell[] = maze.flatMap((row, r) => row.flatMap((v, c) => (v === 0 ? [[r, c] as Cell] : [])));
  while (open.length < 2) {
    const r = randInt(rand, 0, rows - 1);
    const c = randInt(rand, 0, cols - 1);
    (maze[r] as number[])[c] = 0;
    open = maze.flatMap((row, y) => row.flatMap((v, x) => (v === 0 ? [[y, x] as Cell] : [])));
  }
  const a = randInt(rand, 0, open.length - 1);
  let b = randInt(rand, 0, open.length - 2);
  if (b >= a) b++;
  const [sr, sc] = open[a] as Cell;
  const [dr, dc] = open[b] as Cell;
  return { maze: gridText(maze), start: `${S(sr)}, ${S(sc)}`, destination: `${S(dr)}, ${S(dc)}` };
}

/** Cells the ball stops on, and the place it rests after rolling from (r, c) in direction (dr, dc). */
export function rollFrom(maze: ReadonlyArray<ReadonlyArray<number>>, r: number, c: number, dr: number, dc: number): [number, number, number] {
  let y = r;
  let x = c;
  let moved = 0;
  while (maze[y + dr]?.[x + dc] === 0) {
    y += dr;
    x += dc;
    moved++;
  }
  return [y, x, moved];
}

const pos = (v: unknown): Cell | null => (Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number' ? [v[0], v[1]] : null);
const flags2 = (v: unknown): boolean[][] => (Array.isArray(v) ? v.map((row) => (Array.isArray(row) ? row.map((x) => x === true) : [])) : []);

/** The maze picture: walls dark, S and D marked, reached cells done, the rolling ball current, queued cells waiting. */
export function mazePic(v: Readonly<Record<string, unknown>>, input: MazeIn, label?: (r: number, c: number) => string): Viz {
  const marks = flags2(v['seen'] ?? v['reach']);
  const r = v['r'];
  const c = v['c'];
  const current: Cell | null = typeof r === 'number' && typeof c === 'number' && input.maze[r]?.[c] === 0 ? [r, c] : pos(v['cur']);
  const queue = Array.isArray(v['queue']) ? v['queue'].map(pos).filter((x): x is Cell => x !== null) : [];
  return cellViz(input.maze, {
    text: (x, y, z) => {
      if (x === 1) return '#';
      const extra = label?.(y, z) ?? '';
      if (y === input.start[0] && z === input.start[1]) return `S${extra === '' ? '' : ` ${extra}`}`;
      if (y === input.destination[0] && z === input.destination[1]) return `D${extra === '' ? '' : ` ${extra}`}`;
      return extra;
    },
    tone: (x, y, z) => (x === 1 ? 'muted' : marks[y]?.[z] === true ? 'done' : 'plain'),
    current,
    waiting: queue,
    waitingLabel: 'stop cells waiting in the queue',
  });
}

const header = solveNote(
  'returns true when the rolling ball can come to rest exactly on the destination, false otherwise',
  'maze (0 open, 1 wall), start and destination ([row, col] pairs)',
  'A plain function is enough; the rolling rule is written inline so every move shows on screen.',
  'Puzzles and robots that cannot brake: sliding-ice levels, marble mazes, tilt games.',
);

export const theMaze = problem<MazeIn, boolean>({
  id: 'the-maze',
  title: 'The Maze',
  source: restCredit(338, 'The Maze', [
    tufPage('the-maze', 'The Maze'),
    doocs(490, 'The Maze'),
    leetcode('the-maze', 490, 'The Maze'),
  ]),
  family: 'graph',
  catalogueIds: ['t0338'],
  fields: MAZE_FIELDS,
  limits: `Mazes of 1–${S(MAZE_MAX)} rows and 1–${S(MAZE_MAX)} columns with at least two empty cells; start and destination are different empty cells. (The original allows up to 100 × 100; this size keeps every roll visible.)`,
  parse: mazeParse,
  oracle({ maze, start, destination }) {
    const visited = new Set<string>();
    const dive = (r: number, c: number): boolean => {
      const key = `${S(r)},${S(c)}`;
      if (visited.has(key)) return false;
      visited.add(key);
      if (r === destination[0] && c === destination[1]) return true;
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
        const [y, x] = rollFrom(maze, r, c, dr, dc);
        if (dive(y, x)) return true;
      }
      return false;
    };
    return dive(start[0], start[1]);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: (v, input) => mazePic(v, input),
  brute: {
    name: 'Repeat full sweeps until nothing new is reached',
    idea: 'Keep a "can rest here" flag per cell, starting with the ball\'s cell. Sweep the whole maze: from every flagged cell, roll in all four directions and flag where the ball stops. Repeat sweeps until one adds nothing, then read the destination\'s flag.',
    watch: ['reach', 'changed', 'i', 'j', 'dr', 'dc', 'r', 'c'],
    listing: `function solve({ maze, start, destination }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const reach = maze.map((row) => row.map(() => false));
  reach[start[0]][start[1]] = true;
  let changed = true;
  let i = 0;
  let j = 0;
  let dr = 0;
  let dc = 0;
  let r = 0;
  let c = 0;
  while (changed) {
    changed = false;
    for (i = 0; i < rows; i++) {
      for (j = 0; j < cols; j++) {
        if (!reach[i][j]) {
          continue;
        }
        for ([dr, dc] of dirs) {
          r = i;
          c = j;
          while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0) {
            r += dr;
            c += dc;
          }
          if (!reach[r][c]) {
            reach[r][c] = true;
            changed = true;
          }
        }
      }
    }
  }
  return reach[destination[0]][destination[1]];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Every roll must stop before it leaves the maze, so the edges must be known.', 'maze.length is the count of row arrays.', 'Reading maze.length inside every test would work but repeats the lookup.', 'Any grid walk that checks bounds.'),
      N(3, 'Reads the number of columns.', 'The left and right edges of the maze stop a roll just like walls.', 'All rows are the same width, so row 0 tells the width.', 'Checking maze[r + dr] for undefined would avoid it but reads less clearly.', 'Any grid walk that checks bounds.'),
      N(4, 'Lists the four roll directions: down, up, right, left.', 'The ball can be pushed in exactly these four ways from any resting place.', 'Each pair is the change in row and the change in column for one step.', 'Writing four copies of the roll code would hide that they are the same rule.', 'Four-way movement on any grid.'),
      N(5, 'Makes a grid of "can rest here" flags, all false.', 'The sweeps fill it in; at the end the destination\'s flag is the answer.', 'map over rows and cells gives a fresh grid the same shape as the maze.', 'A Set of "r,c" strings works too; a grid of booleans is easier to draw.', 'Marking reachable states on a grid.'),
      N(6, 'Flags the start cell: the ball is resting there now.', 'Every other resting place is found by rolling from flagged cells.', 'Sets reach at the start\'s row and column.', 'Flagging nothing and special-casing the start would complicate every sweep.', 'Seeding a reachability search.'),
      N(7, 'Sets changed so the first sweep runs.', 'Sweeps repeat only while the previous sweep flagged something new.', 'true forces the while loop to enter once.', 'A fixed count of m·n sweeps would also be enough but wastes work.', 'Repeating relaxation until a fixed point.'),
      N(8, 'Declares i, the row the sweep is on.', 'Declared once so the picture can show it on every step.', 'Starts at 0 and is reset by the for loop.', 'A let inside the for header would vanish between sweeps.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares j, the column the sweep is on.', 'Together with i it names the cell being rolled from.', 'Starts at 0 and is reset by the inner for loop.', 'Same reason as i above.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares dr, the row change of the current direction.', 'The roll adds dr to the row on every step.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] each time works but is harder to read.', 'Direction vectors on a grid.'),
      N(11, 'Declares dc, the column change of the current direction.', 'The roll adds dc to the column on every step.', 'Filled by the for…of over dirs.', 'Same reason as dr above.', 'Direction vectors on a grid.'),
      N(12, 'Declares r, the row the rolling ball is on.', 'It moves step by step until the next step is blocked.', 'Reset to i at the start of every roll.', 'A separate roll function would hide the movement from the trace.', 'Simulating a slide on a grid.'),
      N(13, 'Declares c, the column the rolling ball is on.', 'Together with r it is the ball\'s position during a roll.', 'Reset to j at the start of every roll.', 'Same reason as r above.', 'Simulating a slide on a grid.'),
      N(14, 'Sweeps again while the last sweep found a new resting place.', 'A new flag may open new rolls, so the maze must be swept once more.', 'Reads changed, which the sweep sets when it flags a cell.', 'A queue of new cells avoids re-sweeping old ones; that is the optimal version.', 'Iterating to a fixed point.'),
      N(15, 'Clears changed before the sweep.', 'If this sweep flags nothing, the loop must stop.', 'Assigns false; any new flag sets it back to true.', 'Counting flags before and after the sweep would do the same.', 'Detecting that an iteration made no progress.'),
      N(16, 'Walks every row of the maze.', 'Any flagged cell, wherever it is, may lead somewhere new.', 'i runs from 0 to rows - 1.', 'Visiting only newly flagged cells is exactly what a BFS queue does.', 'Scanning a whole grid.'),
      N(17, 'Walks every column of the current row.', 'Each cell (i, j) is checked in turn.', 'j runs from 0 to cols - 1.', 'Same as the row loop.', 'Scanning a whole grid.'),
      N(18, 'Checks whether the ball cannot rest on (i, j) yet.', 'Rolls start only from places the ball can actually rest.', 'Reads the flag and negates it.', 'Rolling from every cell would invent resting places the ball never reaches.', 'Skipping states not yet reachable.'),
      N(19, 'Skips this cell.', 'It is not reachable yet; a later sweep may flag it.', 'continue jumps to the next column.', 'Wrapping the rest in an else block would nest the code deeper.', 'Early skip in a scan.'),
      N(21, 'Tries each of the four push directions from (i, j).', 'The ball may be pushed any way, and each push ends somewhere.', 'Destructures each pair of dirs into dr and dc.', 'Looping over an index k and reading dirs[k] is the same thing.', 'Expanding a state in all directions.'),
      N(22, 'Puts the ball back on row i for this roll.', 'Each roll starts from the resting cell, not where the last roll ended.', 'Copies the sweep row i into r.', 'Forgetting this reset makes the next roll start in the wrong place.', 'Resetting a simulation between tries.'),
      N(23, 'Puts the ball back on column j for this roll.', 'Same reset as the row.', 'Copies the sweep column j into c.', 'Same reason as the line above.', 'Resetting a simulation between tries.'),
      N(24, 'Keeps rolling while the next cell is inside the maze and open.', 'The ball cannot brake: it only stops at a wall or the edge.', 'Checks the cell one step ahead: in bounds and equal to 0.', 'Checking the current cell instead would let the ball enter the wall.', 'Sliding until blocked.'),
      N(25, 'Moves the ball one row in the roll direction.', 'The next cell was open, so the ball enters it.', 'Adds dr to r, one row further.', 'Jumping straight to the wall needs a precomputed table, more code than this.', 'One step of a slide.'),
      N(26, 'Moves the ball one column in the roll direction.', 'Together with the row change this is one step.', 'Adds dc to c, one column further.', 'Same as the row step.', 'One step of a slide.'),
      N(28, 'Checks whether this stopping place is new.', 'Only new resting places can lead to more rolls.', 'Reads the flag at (r, c) and negates it.', 'Flagging without the test would set changed forever and never stop.', 'Detecting progress in a fixed-point loop.'),
      N(29, 'Flags (r, c): the ball can rest here.', 'Rolls from here will be tried in this or a later sweep.', 'Sets the flag to true.', 'Recording the roll count too would answer the Maze II question.', 'Marking a newly reached state.'),
      N(30, 'Notes that this sweep made progress.', 'Another sweep is needed to roll from the new place.', 'Sets changed to true.', 'Returning early when the destination is flagged would also be correct.', 'Signalling that the fixed point is not reached yet.'),
      N(36, 'Returns whether the ball can rest on the destination.', 'The sweeps stopped finding new places, so the flags are final.', 'Reads the destination\'s flag.', 'Passing over the destination without stopping does not count, and the flags reflect that.', 'Reading the answer off a finished reachability grid.'),
    ],
    complexity: { time: 'O((m·n)² · (m + n))', space: 'O(m·n)', reason: 'Each sweep visits all m·n cells and rolls up to m + n cells four times from each flagged one; a sweep may add only one new stop cell, so up to m·n sweeps can run. The flag grid takes m·n memory.' },
  },
  optimal: {
    name: 'Breadth-first search over stop cells',
    idea: 'Treat each place the ball can come to rest as a node. From a node, the four rolls lead to at most four other nodes. Breadth-first search from the start visits each stop cell once; the answer is whether the destination is ever taken out of the queue.',
    watch: ['seen', 'queue', 'cur', 'dr', 'dc', 'r', 'c'],
    listing: `function solve({ maze, start, destination }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const seen = maze.map((row) => row.map(() => false));
  const queue = [start];
  seen[start[0]][start[1]] = true;
  let cur = start;
  let dr = 0;
  let dc = 0;
  let r = 0;
  let c = 0;
  while (queue.length > 0) {
    cur = queue.shift();
    if (cur[0] === destination[0] && cur[1] === destination[1]) {
      return true;
    }
    for ([dr, dc] of dirs) {
      r = cur[0];
      c = cur[1];
      while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0) {
        r += dr;
        c += dc;
      }
      if (!seen[r][c]) {
        seen[r][c] = true;
        queue.push([r, c]);
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'A roll must stop before it leaves the maze, so the edges must be known.', 'maze.length counts the row arrays.', 'Testing maze[r + dr] for undefined works but reads less clearly.', 'Any grid walk that checks bounds.'),
      N(3, 'Reads the number of columns.', 'The side edges stop a roll just like walls do.', 'Every row is the same width, so row 0 gives it.', 'Same choice as for the rows.', 'Any grid walk that checks bounds.'),
      N(4, 'Lists the four push directions: down, up, right, left.', 'From any resting place the ball can be pushed these four ways.', 'Each pair is a row change and a column change for one step.', 'The order only changes which cells enter the queue first, not the answer.', 'Four-way movement on any grid.'),
      N(5, 'Makes a grid of "already queued" flags, all false.', 'Each resting place must enter the queue once, or the search could loop forever.', 'map builds a fresh false grid the same shape as the maze.', 'A Set of "r,c" strings works too; a grid is easy to draw.', 'The visited marks of any grid search.'),
      N(6, 'Starts the queue with the ball\'s cell.', 'The search grows outward from where the ball rests now.', 'An array used first-in, first-out.', 'A stack (depth-first) finds the same set of places.', 'Seeding a breadth-first search.'),
      N(7, 'Marks the start as queued.', 'No roll should put the start into the queue a second time.', 'Sets seen at the start\'s row and column.', 'Marking when taken out instead could queue a cell twice.', 'The first step of every BFS.'),
      N(8, 'Declares cur, the resting place being expanded.', 'Declared before the loop so the picture shows it at every step.', 'Starts as the start cell.', 'A const inside the loop would be out of view between passes.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares dr, the row change of the current push.', 'The roll adds it to the row on every step.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] works too, less readably.', 'Direction vectors on a grid.'),
      N(10, 'Declares dc, the column change of the current push.', 'The roll adds it to the column on every step.', 'Filled by the for…of over dirs.', 'Same reason as dr.', 'Direction vectors on a grid.'),
      N(11, 'Declares r, the rolling ball\'s row.', 'It changes step by step during a roll.', 'Reset from cur before each roll.', 'A helper function would hide the steps from the trace.', 'Simulating a slide on a grid.'),
      N(12, 'Declares c, the rolling ball\'s column.', 'With r it is the ball\'s position mid-roll.', 'Reset from cur before each roll.', 'Same reason as r.', 'Simulating a slide on a grid.'),
      N(13, 'Keeps going while resting places wait to be expanded.', 'An empty queue means every reachable resting place was tried.', 'Checks the queue length.', 'Recursion would replace the queue with the call stack.', 'The main loop of breadth-first search.'),
      N(14, 'Takes the oldest waiting resting place.', 'Its four rolls are tried next.', 'shift removes the first entry.', 'A head index avoids shift\'s O(length) cost on big queues.', 'Dequeuing in breadth-first order.'),
      N(15, 'Checks whether this resting place is the destination.', 'Reaching it as a resting place is exactly the question.', 'Compares row and column with the destination\'s.', 'Testing when a cell is queued would answer one step sooner; both are correct.', 'The goal test of a search.'),
      N(16, 'Returns true: the ball can stop on the destination.', 'A sequence of pushes ending here exists, so no more search is needed.', 'Leaves the function at once.', 'Finishing the search first would waste work.', 'Stopping a search at the goal.'),
      N(18, 'Tries each of the four pushes from cur.', 'Every push leads to some resting place, maybe a new one.', 'Destructures each pair into dr and dc.', 'An index loop over dirs does the same.', 'Expanding a node in a graph search.'),
      N(19, 'Starts the roll on cur\'s row.', 'Every roll begins at the resting place being expanded.', 'Copies cur[0] into r.', 'Forgetting the reset would chain rolls together.', 'Resetting a simulation between tries.'),
      N(20, 'Starts the roll on cur\'s column.', 'Same reset for the column.', 'Copies cur[1] into c.', 'Same reason as the row reset.', 'Resetting a simulation between tries.'),
      N(21, 'Keeps rolling while the next cell is inside and open.', 'The ball only stops when the next step hits a wall or the edge.', 'Checks bounds and maze value one step ahead.', 'Checking the current cell would let the ball enter a wall.', 'Sliding until blocked.'),
      N(22, 'Moves one row in the push direction.', 'The next cell was free, so the ball enters it.', 'Adds dr to r, one row further.', 'A precomputed "next wall" table would skip the steps, with more code.', 'One step of a slide.'),
      N(23, 'Moves one column in the push direction.', 'Together with the row change this is one step.', 'Adds dc to c, one column further.', 'Same as the row step.', 'One step of a slide.'),
      N(25, 'Checks whether the ball\'s new resting place is unseen.', 'Only unseen places need expanding; seen ones are already queued or done.', 'Reads seen at (r, c) and negates it.', 'Pushing a roll that went nowhere (r, c equals cur) is avoided by this test too.', 'The visited check of every search.'),
      N(26, 'Marks the new resting place as seen.', 'It must not be queued again by another roll.', 'Sets seen at (r, c).', 'Marking only when dequeued can put it in the queue many times.', 'Marking a node in breadth-first search.'),
      N(27, 'Queues the new resting place.', 'Its own rolls will be tried later.', 'push appends the pair [r, c].', 'unshift would turn this into depth-first order.', 'Enqueuing in breadth-first search.'),
      N(31, 'Returns false: the destination is never a resting place.', 'Every reachable resting place was expanded and none was the destination.', 'Reached only after the queue empties.', 'Rolling through the destination does not count, so it may be passed but never reached.', 'The "not found" end of a search.'),
    ],
    complexity: { time: 'O(m·n · (m + n))', space: 'O(m·n)', reason: 'Each of the m·n cells is taken from the queue at most once, and from it four rolls of up to m + n cells are made. The seen grid and the queue hold at most m·n entries.' },
  },
  teaching: {
    statement: 'A ball sits in a grid maze of open cells (0) and walls (1); the border of the grid also acts as a wall. You may push the ball up, down, left or right, but once pushed it keeps rolling until the next cell is a wall or outside, and only then can it be pushed again. Decide whether some sequence of pushes leaves the ball resting exactly on the destination cell.',
    inputFormat: 'maze: rows of 0s and 1s, one row per line. start and destination: "row, col" of two different open cells, counted from 0.',
    outputFormat: 'true when the ball can come to rest on the destination, false when it never can (rolling across it does not count).',
    intuition: 'Only resting places matter: between pushes the ball always sits at one, and each resting place has at most four next resting places. That is a graph with an edge per roll, and the question becomes plain reachability in it.',
    bruteForce: 'Flag the start, then sweep the whole maze again and again, rolling four ways from every flagged cell and flagging where the ball stops, until a sweep adds nothing: up to (m·n)² · (m + n) work.',
    optimal: 'Breadth-first search over resting places with a seen grid, so each one is expanded once and each expansion costs four rolls: O(m·n · (m + n)) time, O(m·n) memory.',
    edgeCases: [
      'The destination lies in the middle of a corridor: the ball rolls past it and cannot stop there, so the answer is false.',
      'A push that is blocked at once leaves the ball where it is; that roll leads nowhere new.',
      'A one-row maze: only left and right pushes move the ball, ending at the row\'s two ends or at walls.',
      'The ball starts boxed in by walls on every side: no push moves it, so only the start is reachable.',
    ],
    mistakes: [
      'Treating it like an ordinary grid walk that moves one cell at a time; the ball cannot stop mid-roll.',
      'Checking "did the ball pass through the destination" instead of "did it stop there".',
      'Marking cells passed over during a roll as visited, which wrongly blocks other rolls that should stop there.',
    ],
    hints: [
      'Between pushes, where can the ball be? Do the cells it rolls over matter at all?',
      'Each resting place leads to at most four others. What familiar structure is that?',
      'What stops the search from rolling back and forth between two walls forever?',
    ],
    interview: 'Clarify that the border counts as a wall and that only stopping on the destination counts. Name the graph: nodes are resting places, edges are rolls. Then BFS or DFS with a visited set; state O(m·n·(m + n)). Expect a follow-up asking for the fewest cells rolled, which is The Maze II (Dijkstra).',
  },
  examples: [
    {
      name: 'Reached after several pushes',
      raw: { maze: '0 0 0 1 0\n1 1 0 0 0\n0 0 0 1 0\n0 1 0 0 0\n0 1 1 0 1', start: '4, 0', destination: '0, 4' },
      why: 'Up, right, down, right, up: the ball rests at (2, 0), (2, 2), (3, 2) and (3, 4) on the way before rolling up into the top-right corner.',
    },
    {
      name: 'Destination in mid-corridor',
      raw: { maze: '0 0 0\n0 0 0\n0 0 0', start: '0, 0', destination: '1, 1' },
      why: 'An open 3 × 3 room: every roll ends at an edge, so the centre cell can be crossed but never rested on. The answer is false.',
    },
    {
      name: 'Two cells in a row',
      raw: { maze: '00', start: '0, 1', destination: '0, 0' },
      why: 'The smallest maze: one push to the left stops at the edge on the destination.',
    },
    {
      name: 'Boxed-in start',
      raw: { maze: '0 1 0\n1 0 1\n0 1 0', start: '1, 1', destination: '0, 0' },
      why: 'Walls surround the start on all four sides, so every push is blocked and only the start is ever reached.',
    },
  ],
  generate: randomMaze,
});
