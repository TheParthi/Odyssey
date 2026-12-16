import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { cellViz, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly maze: number[][];
  readonly ball: [number, number];
  readonly hole: [number, number];
}

const MAX = 4;
const MAX_CELLS = 12;

const header = solveNote(
  'returns the moves ("d", "l", "r", "u") of the shortest way to roll the ball into the hole, the alphabetically first one on a tie, or "impossible"',
  'maze (0 open, 1 wall), ball and hole (each a [row, col] pair)',
  'A plain function is enough; the rolls are written inline so each cell the ball passes shows as a step.',
  'Shortest routes where each move has its own length and ties must be broken in a fixed, readable way.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function cellOf(raw: string | undefined, field: string, maze: number[][], what: string): Parsed<[number, number]> {
  const parts = (raw ?? '').trim().split(/[\s,]+/).filter((x) => x.length > 0);
  if (parts.length !== 2 || !parts.every((x) => /^\d+$/.test(x))) return err(field, `Enter the ${what} as "row, col", two whole numbers counted from 0.`);
  const [r, c] = parts.map(Number) as [number, number];
  if (r >= maze.length || c >= (maze[0]?.length ?? 0)) return err(field, `The ${what} (${S(r)}, ${S(c)}) is outside the maze.`);
  if (maze[r]?.[c] !== 0) return err(field, `The ${what} (${S(r)}, ${S(c)}) is a wall; it must be an empty cell.`);
  return { ok: true, input: [r, c] };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[][]) : null;
  const path = Array.isArray(v['path']) ? (v['path'] as unknown[][]) : null;
  const onPath = Array.isArray(v['onPath']) ? (v['onPath'] as unknown[][]) : null;
  const pq = Array.isArray(v['pq']) ? (v['pq'] as unknown[]) : [];
  const r = num(v['r']);
  const c = num(v['c']);
  const row = num(v['row']);
  const col = num(v['col']);
  const at = (t: unknown[][] | null, y: number, x: number): unknown => t?.[y]?.[x];
  const reached = (y: number, x: number): boolean => {
    const d = at(dist, y, x);
    return typeof d === 'number' && Number.isFinite(d);
  };
  const inside = (y: number | null, x: number | null): y is number => y !== null && x !== null && y >= 0 && x >= 0 && y < input.maze.length && x < (input.maze[0]?.length ?? 0);
  return cellViz(input.maze, {
    text: (val, y, x) => {
      if (val === 1) return '#';
      const tag = y === input.ball[0] && x === input.ball[1] ? 'B' : y === input.hole[0] && x === input.hole[1] ? 'H' : '';
      const moves = at(path, y, x);
      const extra = reached(y, x) ? `${S(at(dist, y, x))}${typeof moves === 'string' && moves !== '' ? ` ${moves}` : ''}` : '';
      return [tag, extra].filter((t) => t !== '').join(' ');
    },
    tone: (val, y, x) => (val === 1 ? 'muted' : onPath?.[y]?.[x] === true ? 'on' : reached(y, x) ? 'done' : 'plain'),
    current: inside(r, c) ? [r, c as number] : inside(row, col) ? [row, col as number] : null,
    waiting: pq.flatMap((e) => (Array.isArray(e) && typeof e[2] === 'number' && typeof e[3] === 'number' ? [[e[2], e[3]] as [number, number]] : [])),
    waitingLabel: 'stops waiting in the queue',
  });
}

export const theMazeIII = problem<In, string>({
  id: 'the-maze-iii',
  title: 'The Maze III',
  source: restCredit(719, 'The Maze III', [
    tufPage('the-maze-iii', 'The Maze III'),
    doocs(499, 'The Maze III'),
    leetcode('the-maze-iii', 499, 'The Maze III'),
  ]),
  family: 'graph',
  catalogueIds: ['t0719'],
  fields: [
    { name: 'maze', label: 'Maze', hint: `One row per line, 0 for an empty cell and 1 for a wall. Up to ${S(MAX)} rows and ${S(MAX)} columns, at most ${S(MAX_CELLS)} cells in all (so 3 × 4 or 4 × 3).`, multiline: true },
    { name: 'ball', label: 'Ball', hint: 'Row and column of the ball\'s empty cell, counted from 0, like 0, 2.' },
    { name: 'hole', label: 'Hole', hint: 'Row and column of the hole, a different empty cell, like 3, 1.' },
  ],
  limits: `Mazes up to ${S(MAX)} rows and ${S(MAX)} columns with at most ${S(MAX_CELLS)} cells; ball and hole on different empty cells. (The original allows 100 × 100; on an open 4 × 4 floor the try-every-route search already runs past the step budget, so this size keeps it watchable.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['maze'], 'maze', MAX, MAX);
    if (!g.ok) return g;
    const cells = g.input.length * (g.input[0]?.length ?? 0);
    if (cells > MAX_CELLS) return err('maze', `${S(cells)} cells is over the limit of ${S(MAX_CELLS)}; use at most 3 × 4 or 4 × 3.`);
    const ball = cellOf(raw['ball'], 'ball', g.input, 'ball');
    if (!ball.ok) return ball;
    const hole = cellOf(raw['hole'], 'hole', g.input, 'hole');
    if (!hole.ok) return hole;
    if (ball.input[0] === hole.input[0] && ball.input[1] === hole.input[1]) return err('hole', 'The hole must be a different cell from the ball.');
    return { ok: true, input: { maze: g.input, ball: ball.input, hole: hole.input } };
  },
  oracle({ maze, ball, hole }) {
    const R = maze.length;
    const C = maze[0]?.length ?? 0;
    const better = (a: [number, string], b: [number, string] | undefined): boolean => b === undefined || a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const best = new Map<string, [number, string]>([[`${S(ball[0])},${S(ball[1])}`, [0, '']]]);
    const moves: Array<[number, number, string]> = [[1, 0, 'd'], [0, -1, 'l'], [0, 1, 'r'], [-1, 0, 'u']];
    let again = true;
    while (again) {
      again = false;
      for (const [key, [d0, p0]] of [...best]) {
        const [y0, x0] = key.split(',').map(Number) as [number, number];
        if (y0 === hole[0] && x0 === hole[1]) continue;
        for (const [dy, dx, ch] of moves) {
          let y = y0;
          let x = x0;
          let k = 0;
          while (y + dy >= 0 && y + dy < R && x + dx >= 0 && x + dx < C && maze[y + dy]?.[x + dx] === 0) {
            y += dy;
            x += dx;
            k += 1;
            if (y === hole[0] && x === hole[1]) break;
          }
          if (k === 0) continue;
          const cand: [number, string] = [d0 + k, p0 + ch];
          const at = `${S(y)},${S(x)}`;
          if (better(cand, best.get(at))) {
            best.set(at, cand);
            again = true;
          }
        }
      }
    }
    return best.get(`${S(hole[0])},${S(hole[1])}`)?.[1] ?? 'impossible';
  },
  format: (o) => o,
  pic,
  brute: {
    name: 'Try every route of stops',
    idea: 'From the ball, try each of the four rolls, then each roll from where it stops, never stopping twice on the same cell in one route. Whenever a route drops into the hole, keep it if it is shorter, or equally short and alphabetically earlier, than the best so far.',
    watch: ['onPath', 'row', 'col', 'dist', 'path', 'letter', 'r', 'c', 'steps', 'best', 'bestPath'],
    listing: `function solve({ maze, ball, hole }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0, 'd'], [0, -1, 'l'], [0, 1, 'r'], [-1, 0, 'u']];
  const onPath = maze.map((line) => line.map(() => false));
  let best = Infinity;
  let bestPath = 'impossible';
  let r = 0;
  let c = 0;
  let steps = 0;
  function roll(row, col, dist, path) {
    if (row === hole[0] && col === hole[1]) {
      if (dist < best || (dist === best && path < bestPath)) {
        best = dist;
        bestPath = path;
      }
      return;
    }
    onPath[row][col] = true;
    for (const [dr, dc, letter] of dirs) {
      r = row;
      c = col;
      steps = 0;
      while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0 && !(r === hole[0] && c === hole[1])) {
        r += dr;
        c += dc;
        steps += 1;
      }
      if (steps > 0 && !onPath[r][c] && dist + steps <= best) {
        roll(r, c, dist + steps, path + letter);
      }
    }
    onPath[row][col] = false;
  }
  roll(ball[0], ball[1], 0, '');
  return bestPath;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'The rolling loop must stop at the edge of the maze.', 'Reads maze.length once.', 'Reading it in every test gives the same number.', 'Bounds of a grid search.'),
      N(3, 'Stores the number of columns.', 'Same reason, for the left and right edges.', 'All rows have this width.', 'Reading it in every test gives the same number.', 'Bounds of a grid search.'),
      N(4, 'Lists the four rolls with their letters, in alphabetical order: d, l, r, u.', 'Each roll adds its letter to the route, and ties are broken alphabetically.', 'Each entry is [row change, column change, letter].', 'Any order finds the same answer; alphabetical makes the search easier to follow.', 'Direction tables for grid moves.'),
      N(5, 'Marks every cell as not a stop on the current route.', 'Stopping twice on one cell makes a loop, which is never shorter.', 'One false flag per cell, same shape as the maze.', 'A Set of "r,c" strings works too.', 'Backtracking without loops.'),
      N(6, 'Starts best at Infinity: no route into the hole yet.', 'The first route found must replace it.', 'Every real length is smaller than Infinity.', 'Starting at -1 would need an extra test.', 'Running minimum.'),
      N(7, 'Starts bestPath as "impossible".', 'If no route reaches the hole, that is the answer to return.', 'Replaced together with best.', 'Returning a separate flag would need converting at the end.', 'Default answer for an unreachable goal.'),
      N(8, 'Declares r, the row while rolling.', 'Declared once so every step can show it.', 'Reset to the stop\'s row before each roll.', 'A local in each call would vanish from the trace.', 'Scratch values in a recursive search.'),
      N(9, 'Declares c, the column while rolling.', 'Same reason as r.', 'Reset to the stop\'s column before each roll.', 'A local in each call would vanish from the trace.', 'Scratch values in a recursive search.'),
      N(10, 'Declares steps, how many cells one roll covers.', 'The length of a route is the total cells rolled.', 'Counted inside the rolling loop.', 'Measuring the distance afterwards would need the start again.', 'Counting a move\'s length.'),
      N(11, 'Defines roll: the ball rests at (row, col) after dist cells along route path.', 'Recursion tries each roll from here, then backs out.', 'Each call is one stop on the route.', 'An explicit stack would avoid recursion but hide the idea.', 'Depth-first search over routes.'),
      N(12, 'Checks whether the ball has dropped into the hole.', 'A finished route can be compared with the best.', 'Compares the stop with the hole\'s position.', 'Nothing simpler.', 'Goal test of a search.'),
      N(13, 'Checks whether this route beats the best: shorter, or as short and alphabetically earlier.', 'The problem asks for the shortest route, with ties broken by the moves\' letters.', 'Compares lengths first, then the strings with <.', 'Comparing strings first would prefer a long "d…" route over a short "u".', 'Ordering by two keys.'),
      N(14, 'Records the new best length.', 'It is the best route found so far.', 'best becomes dist.', 'Nothing simpler.', 'Updating a running minimum.'),
      N(15, 'Records the new best moves.', 'They are what the problem returns.', 'bestPath becomes path.', 'Nothing simpler.', 'Updating a running minimum.'),
      N(17, 'Stops this route.', 'The ball is in the hole; it cannot roll on.', 'A bare return to the caller.', 'Continuing would invent moves after the ball is gone.', 'Leaving a recursive call at a goal.'),
      N(19, 'Marks this stop as used on the current route.', 'Deeper rolls must not stop here again.', 'Sets onPath at the stop to true.', 'Marking later would allow an immediate loop.', 'Entering a node in backtracking.'),
      N(20, 'Tries the four rolls in letter order.', 'Each roll leads to a different stop (or nowhere).', 'Destructuring gives the row step, column step and letter.', 'Nothing simpler.', 'Branching in depth-first search.'),
      N(21, 'Starts the roll at the stop\'s row.', 'The ball sets off from where it rests.', 'Copies row into r.', 'Nothing simpler.', 'Simulating a slide.'),
      N(22, 'Starts the roll at the stop\'s column.', 'Same reason as the row.', 'Copies col into c.', 'Nothing simpler.', 'Simulating a slide.'),
      N(23, 'Resets the cell count for this roll.', 'Each roll is measured on its own.', 'Sets steps back to 0.', 'Nothing simpler.', 'Simulating a slide.'),
      N(24, 'Keeps rolling while the next cell is inside, empty, and the ball has not dropped into the hole.', 'The ball only stops at a wall or edge, or by falling into the hole on the way.', 'Checks bounds, the next cell, and whether the ball sits on the hole now.', 'Rolling first and checking after would roll through the hole.', 'Sliding until blocked.'),
      N(25, 'Moves one row in the roll\'s direction.', 'The ball passes this cell.', 'Adds dr (-1, 0 or 1) to r.', 'Nothing simpler.', 'Simulating a slide.'),
      N(26, 'Moves one column in the roll\'s direction.', 'Same move, column part.', 'Adds dc (-1, 0 or 1) to c.', 'Nothing simpler.', 'Simulating a slide.'),
      N(27, 'Counts the cell passed.', 'The route\'s length is the number of cells rolled.', 'Adds 1 to steps.', 'Nothing simpler.', 'Counting a move\'s length.'),
      N(29, 'Continues only if the ball moved, stopped somewhere new on this route, and is not already longer than the best.', 'A roll into a wall goes nowhere, a repeated stop makes a loop, and a route longer than the best can never win.', 'steps > 0, the stop\'s flag is false, and dist + steps is at most best (equal may still win the tie).', 'Dropping the length test gives the same answer after many more routes.', 'Pruning (branch and bound) in backtracking.'),
      N(30, 'Continues the route from the new stop.', 'Every route that starts this way is tried inside this call.', 'Adds the roll\'s length and letter.', 'Nothing simpler.', 'The recursive step of depth-first search.'),
      N(33, 'Frees this stop again.', 'Other routes may stop here in a different order.', 'Resets its flag.', 'Leaving it set would block valid routes.', 'Leaving a node in backtracking.'),
      N(35, 'Starts from the ball with no moves.', 'Every route starts there.', 'One call tries every route.', 'Nothing simpler.', 'Launching a recursive search.'),
      N(36, 'Returns the best moves, or "impossible".', 'Every route has been tried.', 'bestPath was only replaced by real routes into the hole.', 'Returning best would give the length, not the moves.', 'End of an exhaustive search.'),
    ],
    complexity: { time: 'O(P · (m + n))', space: 'O(m · n)', reason: 'P routes of distinct stops (exponential in the worst case, fewer with the length bound), each roll crossing at most m + n cells; the flags and the recursion take O(m · n).' },
  },
  optimal: {
    name: 'Dijkstra on stops, ties by moves',
    idea: 'Each stop (and the hole) is a node; a roll is an edge whose weight is the cells crossed. Run Dijkstra where the key is the pair (distance, moves string): a smaller distance wins, and on equal distance the alphabetically smaller string wins. The first time the hole leaves the queue, its moves are the answer.',
    watch: ['dist', 'path', 'pq', 'd', 'p', 'row', 'col', 'letter', 'r', 'c', 'steps'],
    listing: `function solve({ maze, ball, hole }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0, 'd'], [0, -1, 'l'], [0, 1, 'r'], [-1, 0, 'u']];
  const dist = maze.map((line) => line.map(() => Infinity));
  const path = maze.map((line) => line.map(() => ''));
  dist[ball[0]][ball[1]] = 0;
  const pq = [[0, '', ball[0], ball[1]]];
  let d = 0;
  let p = '';
  let row = 0;
  let col = 0;
  let r = 0;
  let c = 0;
  let steps = 0;
  while (pq.length > 0) {
    pq.sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
    [d, p, row, col] = pq.shift();
    if (row === hole[0] && col === hole[1]) {
      return p;
    }
    if (d > dist[row][col] || (d === dist[row][col] && p > path[row][col])) {
      continue;
    }
    for (const [dr, dc, letter] of dirs) {
      r = row;
      c = col;
      steps = 0;
      while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0 && !(r === hole[0] && c === hole[1])) {
        r += dr;
        c += dc;
        steps += 1;
      }
      if (d + steps < dist[r][c] || (d + steps === dist[r][c] && p + letter < path[r][c])) {
        dist[r][c] = d + steps;
        path[r][c] = p + letter;
        pq.push([d + steps, p + letter, r, c]);
      }
    }
  }
  return 'impossible';
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'Rolls stop at the maze\'s edge.', 'Reads maze.length once.', 'Reading it in every test gives the same number.', 'Bounds of a grid search.'),
      N(3, 'Stores the number of columns.', 'Same reason, for the left and right edges.', 'All rows share this width.', 'Reading it in every test gives the same number.', 'Bounds of a grid search.'),
      N(4, 'Lists the four rolls with their letters: d, l, r, u.', 'Each roll adds its letter to the moves string.', 'Each entry is [row change, column change, letter].', 'The order does not change the answer, since ties are settled by comparing strings.', 'Direction tables for grid moves.'),
      N(5, 'Starts the best known distance of every cell at Infinity.', 'Nothing is reached yet except the ball.', 'Same shape as the maze.', 'A Map of reached cells works too.', 'Distance table of Dijkstra.'),
      N(6, 'Starts the best known moves of every cell as empty.', 'Equal distances are compared by these strings.', 'Same shape as the maze.', 'Storing parent links and rebuilding strings would save memory but add code.', 'Tie-break table next to the distances.'),
      N(7, 'The ball\'s own cell is reached at distance 0.', 'It is where every route starts.', 'Writes 0 into dist at the ball.', 'Nothing simpler.', 'The source of Dijkstra.'),
      N(8, 'Puts the start in the queue as [distance, moves, row, col].', 'Dijkstra always expands the best waiting entry next.', 'An array sorted before each pick.', 'A heap with the same two-key order is faster.', 'The priority queue of Dijkstra.'),
      N(9, 'Declares d, the distance of the entry being expanded.', 'Declared before the loop so each step can show it.', 'Filled from the queue.', 'A const in the loop would hide it between passes.', 'Loop variables in a trace.'),
      N(10, 'Declares p, the moves of the entry being expanded.', 'Same reason as d.', 'Filled from the queue.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(11, 'Declares row, where the ball rests.', 'Same reason as d.', 'Filled from the queue.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(12, 'Declares col, where the ball rests.', 'Same reason as d.', 'Filled from the queue.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(13, 'Declares r, the row while rolling.', 'Each roll moves it cell by cell.', 'Reset before every roll.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(14, 'Declares c, the column while rolling.', 'Same reason as r.', 'Reset before every roll.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(15, 'Declares steps, the cells one roll covers.', 'It is the weight of that roll.', 'Counted inside the rolling loop.', 'A const in the loop would hide it too.', 'Loop variables in a trace.'),
      N(16, 'Keeps going while some entry waits.', 'An empty queue means the hole cannot be reached.', 'Checks the queue length.', 'Nothing simpler.', 'Main loop of Dijkstra.'),
      N(17, 'Orders the queue: shorter first, then alphabetically smaller moves.', 'The best waiting entry by both keys must come out next.', 'Compares distances, then strings with < and >.', 'localeCompare could differ from < for some characters; plain < matches the rule.', 'A priority queue with a tie-break.'),
      N(18, 'Takes the best entry off the queue.', 'It is the one to expand now.', 'shift removes the first entry; destructuring fills d, p, row and col.', 'Nothing simpler.', 'Popping the minimum.'),
      N(19, 'Checks whether this entry is the hole.', 'Entries leave in (distance, moves) order, so the first hole entry is the answer.', 'Compares the cell with the hole.', 'Waiting for the queue to empty also works with more work.', 'Early exit in single-target Dijkstra.'),
      N(20, 'Returns the moves into the hole.', 'Nothing waiting is shorter or alphabetically earlier.', 'Returns the moves string p.', 'Returning d would give the length, not the moves.', 'Answer of the search.'),
      N(22, 'Checks whether this entry is out of date.', 'A better (distance, moves) for this cell may have been found after it was queued.', 'Compares with the tables using the same two-key rule.', 'Expanding it anyway is correct but wasteful.', 'Lazy deletion in Dijkstra.'),
      N(23, 'Skips the out-of-date entry.', 'The cell was already expanded with something better.', 'continue goes to the next pass.', 'Nothing simpler.', 'Lazy deletion in Dijkstra.'),
      N(25, 'Tries the four rolls from this stop.', 'Each roll is an edge to another stop or into the hole.', 'Destructuring gives dr, dc and the letter.', 'Nothing simpler.', 'Relaxing a node\'s edges.'),
      N(26, 'Starts the roll at the stop\'s row.', 'The ball sets off from where it rests.', 'Copies row into r.', 'Nothing simpler.', 'Simulating a slide.'),
      N(27, 'Starts the roll at the stop\'s column.', 'Same reason as the row.', 'Copies col into c.', 'Nothing simpler.', 'Simulating a slide.'),
      N(28, 'Resets the cell count for this roll.', 'Each roll is measured on its own.', 'Sets steps back to 0.', 'Nothing simpler.', 'Simulating a slide.'),
      N(29, 'Keeps rolling while the next cell is inside and empty, and the ball is not in the hole.', 'The ball stops only at a wall or edge, or by falling into the hole on the way.', 'Checks bounds, the next cell, and the hole.', 'Rolling first and checking after would roll through the hole.', 'Sliding until blocked.'),
      N(30, 'Moves one row in the roll\'s direction.', 'The ball passes this cell.', 'Adds dr (-1, 0 or 1) to r.', 'Nothing simpler.', 'Simulating a slide.'),
      N(31, 'Moves one column in the roll\'s direction.', 'Same move, column part.', 'Adds dc (-1, 0 or 1) to c.', 'Nothing simpler.', 'Simulating a slide.'),
      N(32, 'Counts the cell passed.', 'It adds to the roll\'s length.', 'Adds 1 to steps.', 'Nothing simpler.', 'Counting a move\'s length.'),
      N(34, 'Checks whether this roll gives the stop a better (distance, moves) pair.', 'Only an improvement is recorded and queued; a roll into a wall never improves anything.', 'Shorter wins; equal length wins if the new moves are alphabetically smaller.', 'Keeping distance only would lose the tie-break the problem asks for.', 'Relaxation with a two-key order.'),
      N(35, 'Records the better distance.', 'It is the best known way to rest at (r, c).', 'Writes into dist.', 'Nothing simpler.', 'Edge relaxation.'),
      N(36, 'Records the matching moves.', 'Ties at this cell will be compared against them.', 'Writes into path.', 'Nothing simpler.', 'Edge relaxation.'),
      N(37, 'Queues the stop with its new pair.', 'It must be expanded later in order.', 'push adds [distance, moves, row, col].', 'Nothing simpler.', 'Feeding a priority queue.'),
      N(41, 'Returns "impossible".', 'The queue emptied without the hole coming out.', 'A constant reached only when the hole is out of reach.', 'Nothing simpler.', 'The unreachable answer.'),
    ],
    complexity: { time: 'O(m · n · (m + n) · log(m · n))', space: 'O(m · n · L)', reason: 'Each of the m · n stops is expanded about once, each of its four rolls crosses up to m + n cells, and queue operations cost a log factor (string comparisons add the length L). The tables store a moves string per cell.' },
  },
  teaching: {
    statement: 'A ball sits in a maze of empty cells (0) and walls (1). You can push it up (u), down (d), left (l) or right (r); it then rolls until a wall or the maze edge stops it, except that if it passes over the hole it drops in. The distance of a route is the number of cells rolled across. Return the moves of the shortest route into the hole; if several are equally short, the alphabetically smallest string; if there is none, "impossible".',
    inputFormat: 'maze: rows of 0s and 1s. ball: "row, col" of the ball. hole: "row, col" of the hole (a different empty cell).',
    outputFormat: 'A string of the letters d, l, r and u for the moves, or the word "impossible" when the hole cannot be reached.',
    intuition: 'Where the ball can rest is a small set of cells; each roll is an edge with a length. That is a weighted graph, so Dijkstra fits. The twist is the tie: compare (distance, moves) pairs instead of distances alone, and stop a roll early when it passes the hole.',
    bruteForce: 'Depth-first search over every route of distinct stops, keeping the best by length then by string. Exponential.',
    optimal: 'Dijkstra over stops with the key (distance, moves string); the first time the hole is popped, its moves are the answer.',
    edgeCases: ['The hole is in the middle of a corridor: the ball must drop in, not roll past.', 'Two routes of equal length: return the alphabetically smaller.', 'The hole cannot be reached: "impossible".', 'A roll toward an adjacent wall moves nothing and must be ignored.'],
    mistakes: ['Only checking the hole where the ball stops, not on the way.', 'Breaking ties by fewer moves instead of alphabetical order.', 'Counting moves instead of cells for the distance.', 'BFS by number of rolls: rolls have different lengths.'],
    hints: ['Which cells can the ball actually rest on? Treat them as nodes.', 'What does a roll cost, and are all costs equal?', 'How would you compare two routes of the same length?'],
    interview: 'Model stops as nodes and rolls as weighted edges, mention the early stop at the hole, then run Dijkstra with a two-part key (distance, string). Explain that the string comparison is consistent with extending routes, so Dijkstra stays correct, and note the stale-entry check.',
  },
  examples: [
    { name: 'Drops in on the way', raw: { maze: '0 0 0 0\n1 1 0 1\n0 1 0 0', ball: '2, 3', hole: '0, 1' }, why: 'Left 1 cell, up 2 cells, then left: the ball falls into the hole at (0, 1) before reaching the edge. "lul", 4 cells.' },
    { name: 'Tie broken by letters', raw: { maze: '0 0 0\n0 1 0\n0 0 0', ball: '0, 0', hole: '2, 2' }, why: 'Down-right and right-down both roll 4 cells; "dr" comes first alphabetically.' },
    { name: 'Hole out of reach', raw: { maze: '0 0 1 0\n1 1 1 0', ball: '0, 0', hole: '1, 3' }, why: 'Walls cut the ball off from the right column: "impossible".' },
    { name: 'One roll, middle of a corridor', raw: { maze: '0 0 0 0', ball: '0, 0', hole: '0, 2' }, why: 'Rolling right reaches the hole after 2 cells and drops in instead of rolling on to the end: "r".' },
    { name: 'Around the block, stale entry', raw: { maze: '0 0 0 0\n0 0 1 0', ball: '1, 0', hole: '1, 3' }, why: 'The block at (1, 2) forces a detour over the top. A stop is first queued with a worse pair and later improved, so its old entry comes out stale and is skipped. "rurd".' },
    { name: 'Winding route', raw: { maze: '0 0 0\n0 0 0\n1 0 0\n1 0 1', ball: '0, 0', hole: '2, 1' }, why: 'Four rolls: down 1 (a wall below), right 2, down 1, then left 1 into the hole. "drdl", 5 cells.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX);
    const cols = randInt(rand, rows === 1 ? 2 : 1, Math.min(MAX, Math.floor(MAX_CELLS / rows)));
    const wall = rand() * 0.4;
    const maze = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < wall ? 1 : 0)));
    let open: Array<[number, number]> = maze.flatMap((line, r) => line.flatMap((x, c) => (x === 0 ? [[r, c] as [number, number]] : [])));
    while (open.length < 2) {
      (maze[randInt(rand, 0, rows - 1)] as number[])[randInt(rand, 0, cols - 1)] = 0;
      open = maze.flatMap((line, r) => line.flatMap((x, c) => (x === 0 ? [[r, c] as [number, number]] : [])));
    }
    const a = randInt(rand, 0, open.length - 1);
    let b = randInt(rand, 0, open.length - 2);
    if (b >= a) b += 1;
    const ball = open[a] as [number, number];
    const hole = open[b] as [number, number];
    return { maze: gridText(maze), ball: `${S(ball[0])}, ${S(ball[1])}`, hole: `${S(hole[0])}, ${S(hole[1])}` };
  },
});
