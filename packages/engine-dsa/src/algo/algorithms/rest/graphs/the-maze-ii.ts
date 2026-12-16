import type { Viz } from '../../../types.js';
import { N, S, doocs, leetcode, problem, restCredit, solveNote, tufPage } from '../kit.js';
import { MAZE_FIELDS, MAZE_MAX, type MazeIn, mazeParse, mazePic, randomMaze, rollFrom } from './the-maze.js';

const header = solveNote(
  'returns the fewest cells the ball rolls through to come to rest on the destination, or -1 if it never can',
  'maze (0 open, 1 wall), start and destination ([row, col] pairs)',
  'A plain function is enough; the rolls are written inline so every step shows on screen.',
  'Shortest routes when each move has a different cost: sliding puzzles, robots that cannot brake.',
);

const grid2 = (v: unknown): number[][] => (Array.isArray(v) ? v.map((row) => (Array.isArray(row) ? row.map((x) => (typeof x === 'number' ? x : -1)) : [])) : []);

function pic(v: Readonly<Record<string, unknown>>, input: MazeIn): Viz {
  const dist = grid2(v['dist']);
  const heap = Array.isArray(v['heap']) ? v['heap'] : [];
  const y = v['y'];
  const x = v['x'];
  return mazePic(
    {
      seen: dist.map((row) => row.map((d) => d >= 0)),
      queue: heap.map((e) => (Array.isArray(e) ? [e[1], e[2]] : null)),
      r: v['r'],
      c: v['c'],
      cur: typeof y === 'number' && typeof x === 'number' ? [y, x] : null,
    },
    input,
    (r, c) => {
      const d = dist[r]?.[c] ?? -1;
      return d >= 0 ? S(d) : '';
    },
  );
}

export const theMazeII = problem<MazeIn, number>({
  id: 'the-maze-ii',
  title: 'The Maze II',
  source: restCredit(433, 'The Maze II', [
    tufPage('the-maze-ii', 'The Maze II'),
    doocs(505, 'The Maze II'),
    leetcode('the-maze-ii', 505, 'The Maze II'),
  ]),
  family: 'graph',
  catalogueIds: ['t0433'],
  fields: MAZE_FIELDS,
  limits: `Mazes of 1–${S(MAZE_MAX)} rows and 1–${S(MAZE_MAX)} columns with at least two empty cells; start and destination are different empty cells. (The original allows up to 100 × 100; this size keeps every roll visible.)`,
  parse: mazeParse,
  oracle({ maze, start, destination }) {
    const key = (r: number, c: number): string => `${S(r)},${S(c)}`;
    const best = new Map<string, number>([[key(start[0], start[1]), 0]]);
    const done = new Set<string>();
    for (;;) {
      let pick: string | null = null;
      for (const [k, d] of best) if (!done.has(k) && (pick === null || d < (best.get(pick) ?? 0))) pick = k;
      if (pick === null) return -1;
      done.add(pick);
      const [r, c] = pick.split(',').map(Number) as [number, number];
      const d0 = best.get(pick) ?? 0;
      if (r === destination[0] && c === destination[1]) return d0;
      for (const [dr, dc] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
        const [y, x, moved] = rollFrom(maze, r, c, dr, dc);
        const k = key(y, x);
        const old = best.get(k);
        if (old === undefined || d0 + moved < old) best.set(k, d0 + moved);
      }
    }
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Relax every roll until no distance improves',
    idea: 'Keep a best-known roll count per cell (-1 for unknown), 0 at the start. Sweep the whole maze: from every cell with a known count, roll four ways and lower the count where the ball stops if this route is shorter. Repeat sweeps until one improves nothing, like Bellman-Ford.',
    watch: ['dist', 'changed', 'i', 'j', 'dr', 'dc', 'r', 'c', 'steps'],
    listing: `function solve({ maze, start, destination }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dist = maze.map((row) => row.map(() => -1));
  dist[start[0]][start[1]] = 0;
  let changed = true;
  let i = 0;
  let j = 0;
  let dr = 0;
  let dc = 0;
  let r = 0;
  let c = 0;
  let steps = 0;
  while (changed) {
    changed = false;
    for (i = 0; i < rows; i++) {
      for (j = 0; j < cols; j++) {
        if (dist[i][j] === -1) {
          continue;
        }
        for ([dr, dc] of dirs) {
          r = i;
          c = j;
          steps = 0;
          while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0) {
            r += dr;
            c += dc;
            steps++;
          }
          if (dist[r][c] === -1 || dist[i][j] + steps < dist[r][c]) {
            dist[r][c] = dist[i][j] + steps;
            changed = true;
          }
        }
      }
    }
  }
  return dist[destination[0]][destination[1]];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'A roll must stop before it leaves the maze, so the edges must be known.', 'maze.length counts the row arrays.', 'Testing maze[r + dr] for undefined works but reads less clearly.', 'Any grid walk that checks bounds.'),
      N(3, 'Reads the number of columns.', 'The side edges stop a roll just like walls.', 'Every row has the same width, so row 0 gives it.', 'Same choice as for the rows.', 'Any grid walk that checks bounds.'),
      N(4, 'Lists the four push directions: down, up, right, left.', 'From any resting place the ball can be pushed these four ways.', 'Each pair is a row change and a column change for one step.', 'Four copies of the roll code would hide that they share one rule.', 'Four-way movement on any grid.'),
      N(5, 'Makes a grid of best-known roll counts, all -1.', '-1 means "no route found yet"; the sweeps fill in and lower the counts.', 'map builds a fresh grid the shape of the maze.', 'Infinity also works but prints badly; -1 is checked explicitly.', 'Distance tables in shortest-path search.'),
      N(6, 'Sets the start\'s count to 0.', 'The ball is already resting there without rolling.', 'Writes 0 at the start\'s row and column.', 'Leaving it at -1 would stop every sweep from rolling anywhere.', 'Seeding a shortest-path table.'),
      N(7, 'Sets changed so the first sweep runs.', 'Sweeps repeat only while the last one improved a count.', 'true forces the while loop to enter once.', 'A fixed number of m·n sweeps would also be enough.', 'Relaxing until nothing changes.'),
      N(8, 'Declares i, the sweep\'s row.', 'Declared once so the picture can show it at every step.', 'Reset to 0 by the for loop.', 'A let in the for header would vanish between sweeps.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares j, the sweep\'s column.', 'With i it names the cell being rolled from.', 'Reset to 0 by the inner for loop.', 'Same reason as i.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares dr, the row change of the current push.', 'The roll adds it to the row on every step.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] works but reads worse.', 'Direction vectors on a grid.'),
      N(11, 'Declares dc, the column change of the current push.', 'The roll adds it to the column on every step.', 'Filled by the for…of over dirs.', 'Same reason as dr.', 'Direction vectors on a grid.'),
      N(12, 'Declares r, the rolling ball\'s row.', 'It moves step by step during a roll.', 'Reset to i before each roll.', 'A helper function would hide the steps.', 'Simulating a slide on a grid.'),
      N(13, 'Declares c, the rolling ball\'s column.', 'With r it is the ball\'s position mid-roll.', 'Reset to j before each roll.', 'Same reason as r.', 'Simulating a slide on a grid.'),
      N(14, 'Declares steps, the cells passed in the current roll.', 'The answer counts cells rolled through, so each roll must be measured.', 'Reset to 0 before each roll and raised once per step.', 'Computing it as |r - i| + |c - j| afterwards works too.', 'Weighting an edge by its length.'),
      N(15, 'Sweeps again while the last sweep improved a count.', 'A lower count somewhere may give lower counts further on.', 'Reads changed, which any improvement sets.', 'A priority queue avoids re-sweeping; that is the Dijkstra version.', 'Bellman-Ford style relaxation rounds.'),
      N(16, 'Clears changed before the sweep.', 'If nothing improves in this sweep, the counts are final.', 'Assigns false; any improvement sets it back.', 'Comparing a copy of the grid before and after would do the same.', 'Detecting that a round made no progress.'),
      N(17, 'Walks every row.', 'Any cell with a known count may offer shorter routes.', 'i runs from 0 to rows - 1.', 'Visiting only improved cells is what a queue would do.', 'Scanning a whole grid.'),
      N(18, 'Walks every column of the row.', 'Each cell (i, j) is considered in turn.', 'j runs from 0 to cols - 1.', 'Same as the row loop.', 'Scanning a whole grid.'),
      N(19, 'Checks whether (i, j) has no known route yet.', 'Rolls can only start from places the ball can actually rest.', 'Compares the count with -1.', 'Rolling from every cell would invent routes from places never reached.', 'Skipping unreached states.'),
      N(20, 'Skips this cell for now.', 'A later sweep may give it a count.', 'continue jumps to the next column.', 'An else block around the rest would nest deeper.', 'Early skip in a scan.'),
      N(22, 'Tries each of the four pushes from (i, j).', 'Each push ends at some resting place, maybe more cheaply than known.', 'Destructures each pair into dr and dc.', 'An index loop over dirs does the same.', 'Relaxing every edge out of a node.'),
      N(23, 'Starts the roll on row i.', 'Every roll begins at the cell being swept.', 'Copies i into r.', 'Without the reset the rolls would chain together.', 'Resetting a simulation between tries.'),
      N(24, 'Starts the roll on column j.', 'Same reset for the column.', 'Copies j into c.', 'Same reason as the row reset.', 'Resetting a simulation between tries.'),
      N(25, 'Starts counting this roll\'s length at 0.', 'Each roll is measured on its own.', 'Assigns 0 to steps.', 'Carrying the old count over would overstate the distance.', 'Measuring one edge\'s weight.'),
      N(26, 'Keeps rolling while the next cell is inside and open.', 'The ball stops only at a wall or the edge.', 'Checks bounds and maze value one step ahead.', 'Checking the current cell would let the ball enter a wall.', 'Sliding until blocked.'),
      N(27, 'Moves one row in the push direction.', 'The next cell was free, so the ball enters it.', 'Adds dr to r, one row further.', 'A precomputed wall table could jump straight there.', 'One step of a slide.'),
      N(28, 'Moves one column in the push direction.', 'With the row change this is one step.', 'Adds dc to c, one column further.', 'Same as the row step.', 'One step of a slide.'),
      N(29, 'Counts the cell just entered.', 'The distance is the number of cells rolled through.', 'steps grows by one.', 'Counting cells rather than pushes is what the question asks.', 'Accumulating an edge weight.'),
      N(31, 'Checks whether this route to (r, c) is new or shorter.', 'Only an improvement is worth recording and sweeping again.', 'Either no count yet (-1) or the old count is larger than this route\'s.', 'Comparing without the -1 test would treat -1 as a very short route.', 'The relaxation test of every shortest-path algorithm.'),
      N(32, 'Records the shorter count for (r, c).', 'It is the best route to that resting place found so far.', 'The count at (i, j) plus this roll\'s length.', 'Storing the previous cell too would let the route be printed.', 'Relaxing an edge.'),
      N(33, 'Notes that this sweep improved something.', 'Cells reached from (r, c) may now improve too, so another sweep runs.', 'Sets changed to true.', 'Without it, the loop would stop after one sweep with wrong counts.', 'Signalling progress in a relaxation loop.'),
      N(39, 'Returns the destination\'s count, or -1 if no route ends there.', 'No sweep improves anything any more, so every count is final.', 'Reads the destination\'s cell of dist.', 'Rolling across the destination does not count; only resting there does.', 'Reading the answer off a finished distance table.'),
    ],
    complexity: { time: 'O((m·n)² · (m + n))', space: 'O(m·n)', reason: 'A sweep visits all m·n cells and rolls up to m + n cells four times from each known one; as in Bellman-Ford, up to m·n sweeps may each improve something. The distance grid takes m·n memory.' },
  },
  optimal: {
    name: 'Dijkstra over stop cells',
    idea: 'Rolls have different lengths, so plain BFS is not enough. Always expand the waiting resting place with the smallest roll count: when it comes out, its count is final. From it, try four rolls and offer each stopping place a shorter count if this route gives one.',
    watch: ['dist', 'heap', 'd', 'y', 'x', 'dr', 'dc', 'r', 'c', 'steps'],
    listing: `function solve({ maze, start, destination }) {
  const rows = maze.length;
  const cols = maze[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dist = maze.map((row) => row.map(() => -1));
  dist[start[0]][start[1]] = 0;
  const heap = [[0, start[0], start[1]]];
  let d = 0;
  let y = 0;
  let x = 0;
  let dr = 0;
  let dc = 0;
  let r = 0;
  let c = 0;
  let steps = 0;
  while (heap.length > 0) {
    heap.sort((p, q) => p[0] - q[0]);
    [d, y, x] = heap.shift();
    if (d > dist[y][x]) {
      continue;
    }
    if (y === destination[0] && x === destination[1]) {
      return d;
    }
    for ([dr, dc] of dirs) {
      r = y;
      c = x;
      steps = 0;
      while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] === 0) {
        r += dr;
        c += dc;
        steps++;
      }
      if (dist[r][c] === -1 || d + steps < dist[r][c]) {
        dist[r][c] = d + steps;
        heap.push([d + steps, r, c]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'A roll must stop before it leaves the maze, so the edges must be known.', 'maze.length counts the row arrays.', 'Testing maze[r + dr] for undefined works but reads less clearly.', 'Any grid walk that checks bounds.'),
      N(3, 'Reads the number of columns.', 'The side edges stop a roll just like walls.', 'Every row has the same width, so row 0 gives it.', 'Same choice as for the rows.', 'Any grid walk that checks bounds.'),
      N(4, 'Lists the four push directions: down, up, right, left.', 'From any resting place the ball can be pushed these four ways.', 'Each pair is a row change and a column change for one step.', 'The order only affects ties, never the shortest count.', 'Four-way movement on any grid.'),
      N(5, 'Makes a grid of best-known roll counts, all -1.', '-1 means "no route found yet".', 'map builds a fresh grid the shape of the maze.', 'Infinity also works but prints badly; -1 is checked explicitly.', 'Distance tables in Dijkstra\'s algorithm.'),
      N(6, 'Sets the start\'s count to 0.', 'The ball rests there before any roll.', 'Writes 0 at the start\'s row and column.', 'Leaving it at -1 would let a longer route overwrite the start.', 'Seeding Dijkstra\'s algorithm.'),
      N(7, 'Creates the waiting list with the start at count 0.', 'Entries are [count, row, col]; the smallest count is expanded next.', 'A plain array, sorted before each take.', 'A binary heap gives the smallest in O(log n); the sort keeps the listing short.', 'The priority queue of Dijkstra\'s algorithm.'),
      N(8, 'Declares d, the count of the entry taken out.', 'Declared before the loop so the picture shows it at every step.', 'Filled by the destructuring on each pass.', 'A const inside the loop would hide it between passes.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares y, the row of the entry taken out.', 'It is the resting place being expanded.', 'Filled by the destructuring on each pass.', 'Same reason as d.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares x, the column of the entry taken out.', 'With y it names the resting place.', 'Filled by the destructuring on each pass.', 'Same reason as d.', 'Keeping a loop variable visible for tracing.'),
      N(11, 'Declares dr, the row change of the current push.', 'The roll adds it to the row each step.', 'Filled by the for…of over dirs.', 'Reading dirs[k][0] works but reads worse.', 'Direction vectors on a grid.'),
      N(12, 'Declares dc, the column change of the current push.', 'The roll adds it to the column each step.', 'Filled by the for…of over dirs.', 'Same reason as dr.', 'Direction vectors on a grid.'),
      N(13, 'Declares r, the rolling ball\'s row.', 'It moves step by step during a roll.', 'Reset to y before each roll.', 'A helper function would hide the steps.', 'Simulating a slide on a grid.'),
      N(14, 'Declares c, the rolling ball\'s column.', 'With r it is the ball\'s position mid-roll.', 'Reset to x before each roll.', 'Same reason as r.', 'Simulating a slide on a grid.'),
      N(15, 'Declares steps, the cells passed in the current roll.', 'Each roll\'s length is its cost.', 'Reset to 0 before each roll.', 'Computing |r - y| + |c - x| afterwards works too.', 'Weighting an edge by its length.'),
      N(16, 'Keeps going while entries wait.', 'An empty list means every reachable resting place was settled.', 'Checks the length of heap.', 'Stopping only at the destination would hang when it is unreachable.', 'The main loop of Dijkstra\'s algorithm.'),
      N(17, 'Orders the waiting entries by count, smallest first.', 'Dijkstra must always expand the closest unsettled place.', 'sort with p[0] - q[0] compares the counts.', 'A binary heap does this in O(log n) per entry instead of a sort.', 'Choosing the next node in Dijkstra\'s algorithm.'),
      N(18, 'Takes the entry with the smallest count.', 'Nothing waiting is closer, so this count can no longer improve.', 'shift removes the first entry; destructuring fills d, y, x.', 'Picking the minimum by a scan avoids sorting, at O(n) per take.', 'Settling a node in Dijkstra\'s algorithm.'),
      N(19, 'Checks whether this entry is out of date.', 'A shorter route to the same place was found after this entry was added.', 'Compares d with the best count stored in dist.', 'A heap with decrease-key avoids stale entries but is harder to write.', 'Lazy deletion in a priority queue.'),
      N(20, 'Skips the stale entry.', 'The place was or will be expanded with its better count.', 'continue goes back to the loop test.', 'Expanding it anyway gives the same answer with wasted work.', 'Ignoring outdated queue entries.'),
      N(22, 'Checks whether the place taken out is the destination.', 'Its count is final the moment it is taken out.', 'Compares y and x with the destination.', 'Testing when it is first offered would be wrong: a shorter route may come later.', 'Early exit in Dijkstra\'s algorithm.'),
      N(23, 'Returns d, the fewest cells rolled to rest on the destination.', 'Every other route is at least as long as anything still waiting.', 'Leaves the function at once.', 'Finishing the search and reading dist gives the same value.', 'Stopping Dijkstra at the target.'),
      N(25, 'Tries each of the four pushes from (y, x).', 'Each push ends at a resting place that may get a shorter count.', 'Destructures each pair into dr and dc.', 'An index loop over dirs does the same.', 'Relaxing the edges out of a node.'),
      N(26, 'Starts the roll on row y.', 'Every roll begins at the place being expanded.', 'Copies y into r.', 'Without the reset the rolls would chain together.', 'Resetting a simulation between tries.'),
      N(27, 'Starts the roll on column x.', 'Same reset for the column.', 'Copies x into c.', 'Same reason as the row reset.', 'Resetting a simulation between tries.'),
      N(28, 'Starts counting this roll at 0 cells.', 'Each roll is measured on its own.', 'Assigns 0 to steps.', 'Carrying the old count over would overstate the cost.', 'Measuring one edge\'s weight.'),
      N(29, 'Keeps rolling while the next cell is inside and open.', 'The ball stops only at a wall or the edge.', 'Checks bounds and maze value one step ahead.', 'Checking the current cell would let the ball enter a wall.', 'Sliding until blocked.'),
      N(30, 'Moves one row in the push direction.', 'The next cell was free, so the ball enters it.', 'Adds dr to r, one row further.', 'A precomputed wall table could jump straight there.', 'One step of a slide.'),
      N(31, 'Moves one column in the push direction.', 'With the row change this is one step.', 'Adds dc to c, one column further.', 'Same as the row step.', 'One step of a slide.'),
      N(32, 'Counts the cell just entered.', 'The answer counts cells rolled through.', 'steps grows by one.', 'Counting pushes instead would answer a different question.', 'Accumulating an edge weight.'),
      N(34, 'Checks whether this route to (r, c) is new or shorter.', 'Only an improvement is worth offering to the queue.', 'No count yet (-1), or d + steps beats the stored count.', 'Dropping the -1 test would treat -1 as a very short route.', 'The relaxation test of Dijkstra\'s algorithm.'),
      N(35, 'Records the shorter count for (r, c).', 'It is the best route to that resting place so far.', 'Writes d + steps into dist.', 'Storing the previous place too would let the route be printed.', 'Relaxing an edge.'),
      N(36, 'Offers (r, c) to the waiting list with its new count.', 'It will be expanded when it is the closest waiting place.', 'push appends [count, row, col]; the next sort puts it in order.', 'Updating an existing entry in place needs a decrease-key heap.', 'Enqueuing in Dijkstra\'s algorithm.'),
      N(40, 'Returns -1: the destination is never a resting place.', 'Every reachable resting place was settled without meeting it.', 'Reached only after the waiting list empties.', 'Returning dist at the destination would also give -1 here.', 'The "unreachable" answer of a shortest-path search.'),
    ],
    complexity: { time: 'O(m·n · (m + n + log(m·n)))', space: 'O(m·n)', reason: 'Each resting place is expanded once with four rolls of up to m + n cells; with a binary heap each of the O(m·n) offers costs O(log(m·n)). The listing re-sorts a small array instead of a heap for readability, which is slower on big mazes. The grid and queue take O(m·n).' },
  },
  teaching: {
    statement: 'A ball sits in a grid maze of open cells (0) and walls (1); the grid\'s border also acts as a wall. Pushed up, down, left or right, the ball keeps rolling until the next cell is a wall or outside. Find the smallest total number of cells the ball rolls through (the start not counted, the destination counted) to come to rest on the destination, or -1 if it can never rest there.',
    inputFormat: 'maze: rows of 0s and 1s, one row per line. start and destination: "row, col" of two different open cells, counted from 0.',
    outputFormat: 'One whole number: the fewest cells rolled through to stop on the destination, or -1 when that is impossible.',
    intuition: 'Resting places are nodes and rolls are edges, as in The Maze, but now each edge has a length: the cells it rolls through. Fewest pushes is not fewest cells, so BFS by levels is wrong; a weighted shortest path, Dijkstra, is the right tool.',
    bruteForce: 'Bellman-Ford style: sweep the whole maze repeatedly, rolling from every cell with a known count and lowering counts where a shorter route stops, until a sweep improves nothing.',
    optimal: 'Dijkstra over resting places: always expand the waiting place with the smallest count, relax its four rolls, skip stale entries. O(m·n · (m + n + log(m·n))) with a binary heap.',
    edgeCases: [
      'The destination is only crossed, never stopped on: the answer is -1.',
      'Two pushes can beat one long detour of fewer pushes; the count of cells decides, not the count of pushes.',
      'A blocked push rolls zero cells and changes nothing.',
      'A one-row maze: only the two ends (or walls) are resting places.',
    ],
    mistakes: [
      'Using plain BFS and counting pushes; rolls have different lengths.',
      'Stopping when the destination is first offered to the queue rather than when it is taken out with the smallest count.',
      'Counting the start cell, or forgetting to count the destination cell, in the roll length.',
    ],
    hints: [
      'Between pushes the ball rests somewhere. What are the nodes and edges of this graph, and what does an edge cost?',
      'Why does BFS by number of pushes give the wrong answer here?',
      'Which algorithm finds shortest paths when edge weights differ but are never negative?',
    ],
    interview: 'Start from The Maze\'s graph of resting places, then point out the weighted edges and switch BFS for Dijkstra with a min-heap of (distance, row, col). Mention lazy deletion of stale entries and the O(m·n · (m + n + log(m·n))) bound; a Bellman-Ford sweep is the fallback without a heap.',
  },
  examples: [
    { name: 'Reached after several pushes', raw: { maze: '0 0 0 1 0\n1 1 0 0 0\n0 0 0 1 0\n0 1 0 0 0\n0 1 1 0 1', start: '4, 0', destination: '0, 4' }, why: 'Up 2, right 2, down 1, right 2, up 3: five rolls through 10 cells in all, the shortest way to rest in the top-right corner.' },
    { name: 'An out-of-date entry is skipped', raw: { maze: '0 0 0 0 0\n0 1 0 0 0\n0 0 0 0 1', start: '2, 1', destination: '0, 2' }, why: 'A resting place is first offered with a long count and later with a shorter one, so its old entry comes out of the queue stale and is skipped. The answer is 9.' },
    { name: 'Destination in mid-corridor', raw: { maze: '0 0 0\n0 0 0\n0 0 0', start: '0, 0', destination: '1, 1' }, why: 'An open 3 × 3 room: the centre can be rolled across but never rested on, so the answer is -1.' },
    { name: 'Two cells in a row', raw: { maze: '00', start: '0, 1', destination: '0, 0' }, why: 'The smallest maze: one push left rolls through one cell and stops on the destination, so the answer is 1.' },
  ],
  generate: randomMaze,
});
