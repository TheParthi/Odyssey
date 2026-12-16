import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly room: number[][];
}

const MAX_SIDE = 6;
const ARROWS = ['→', '↓', '←', '↑'];

const header = solveNote(
  'returns how many free cells a robot cleans when it drives straight and turns right at every wall or obstacle',
  'room, a grid of 0 (free) and 1 (obstacle)',
  'A plain function fits: the robot\'s whole state is a position and a heading.',
  'Simulating a machine with a finite number of states until it starts repeating: robots, cellular automata, state machines.',
);

/** The room with obstacles, cleaned cells and the robot drawn on it. */
function roomViz(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const room = input.room;
  const r = typeof v['r'] === 'number' ? v['r'] : null;
  const c = typeof v['c'] === 'number' ? v['c'] : null;
  const d = typeof v['d'] === 'number' ? v['d'] : 0;
  const cleanSet = v['clean'] instanceof Set ? (v['clean'] as Set<string>) : null;
  const cleanGrid = Array.isArray(v['clean']) ? (v['clean'] as boolean[][]) : null;
  const isClean = (i: number, j: number): boolean => (cleanSet !== null ? cleanSet.has(`${S(i)},${S(j)}`) : cleanGrid?.[i]?.[j] === true);
  const cells = room.map((row, i) => row.map((x, j) => (x === 1 ? '#' : i === r && j === c ? (ARROWS[d] ?? '→') : isClean(i, j) ? '*' : '.')));
  const tones = room.map((row, i) => row.map((x, j) => (x === 1 ? ('muted' as const) : i === r && j === c ? ('on' as const) : isClean(i, j) ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, { tones, current: r !== null && c !== null ? [r, c] : null, depsLabel: 'cells cleaned so far (*); # is an obstacle' });
}

export const numberOfSpacesCleaningRobotCleaned = problem<In, number>({
  id: 'number-of-spaces-cleaning-robot-cleaned',
  title: 'Number of Spaces Cleaning Robot Cleaned',
  source: restCredit(476, 'Number of Spaces Cleaning Robot Cleaned', [
    tufPage('number-of-spaces-cleaning-robot-cleaned', 'Number of Spaces Cleaning Robot Cleaned'),
    doocs(2061, 'Number of Spaces Cleaning Robot Cleaned'),
    leetcode('number-of-spaces-cleaning-robot-cleaned', 2061, 'Number of Spaces Cleaning Robot Cleaned'),
  ]),
  family: 'array',
  catalogueIds: ['t0476'],
  fields: [{ name: 'room', label: 'Room', hint: 'One row per line, 0 for a free cell and 1 for an obstacle, e.g. "000" then "010". Up to 6 rows and 6 columns; the top-left cell must be 0.', multiline: true }],
  limits: '1–6 rows and 1–6 columns of 0s and 1s, top-left cell 0. (The original allows 300 × 300; six by six keeps every move of the robot visible.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['room'], 'room', MAX_SIDE, MAX_SIDE);
    if (!g.ok) return g;
    if (g.input[0]?.[0] !== 0) return err('room', 'The robot starts in the top-left cell, so that cell must be 0 (free).');
    return { ok: true, input: { room: g.input } };
  },
  oracle({ room }) {
    const m = room.length;
    const n = room[0]?.length ?? 0;
    const states = new Uint8Array(m * n * 4);
    const cleaned = new Uint8Array(m * n);
    const moves: ReadonlyArray<readonly [number, number]> = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let [row, col, dir] = [0, 0, 0];
    while (states[(row * n + col) * 4 + dir] === 0) {
      states[(row * n + col) * 4 + dir] = 1;
      cleaned[row * n + col] = 1;
      const [dy, dx] = moves[dir] ?? [0, 1];
      const ty = row + dy;
      const tx = col + dx;
      if (room[ty]?.[tx] === 0) [row, col] = [ty, tx];
      else dir = (dir + 1) % 4;
    }
    return cleaned.reduce((s, x) => s + x, 0);
  },
  format: (o) => S(o),
  pic: roomViz,
  brute: {
    name: 'Simulate a fixed number of moves',
    idea: 'The robot\'s situation is its cell plus its heading, so there are at most 4 × m × n situations. After that many moves it must have seen every situation it will ever reach. Simply run exactly that many moves, marking every cell it stands on, and count the marks.',
    watch: ['move', 'r', 'c', 'd', 'nr', 'nc', 'count', 'clean'],
    listing: `function solve({ room }) {
  const m = room.length;
  const n = room[0].length;
  const dr = [0, 1, 0, -1];
  const dc = [1, 0, -1, 0];
  const clean = room.map((row) => row.map(() => false));
  let r = 0;
  let c = 0;
  let d = 0;
  let count = 0;
  for (let move = 0; move < 4 * m * n; move++) {
    if (!clean[r][c]) {
      clean[r][c] = true;
      count++;
    }
    const nr = r + dr[d];
    const nc = c + dc[d];
    if (nr >= 0 && nr < m && nc >= 0 && nc < n && room[nr][nc] === 0) {
      r = nr;
      c = nc;
    } else {
      d = (d + 1) % 4;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Moves must stay inside the room, and the move budget depends on its size.', 'The length of the outer array.', 'Reading room.length at every use works but repeats itself.', 'Naming grid sizes once before a simulation.'),
      N(3, 'Reads the number of columns, n.', 'Every row has the same width, so the first row gives it.', 'The length of row 0, which always exists.', 'Checking each row\'s own length is only needed for ragged grids.', 'Naming grid sizes once before a simulation.'),
      N(4, 'Lists the row change for each heading: right, down, left, up.', 'Turning right is then just moving to the next heading number.', 'Heading 0 is right, 1 down, 2 left, 3 up, so +1 is a clockwise turn.', 'A switch on the heading would work but needs many more lines.', 'Direction tables for grid walks.'),
      N(5, 'Lists the column change for each heading, in the same order.', 'Paired with dr, one index gives the full step for a heading.', 'Right adds 1 to the column, left subtracts 1, up and down leave it.', 'One array of [dr, dc] pairs is an equal choice.', 'Direction tables for grid walks.'),
      N(6, 'Makes a grid of false marks, one per cell.', 'A cell is counted the first time the robot stands on it and never again.', 'map over the rows and over each row builds a fresh same-shaped grid.', 'A Set of "row,col" strings would also work; a grid is the plainest.', 'Marking visited cells in a grid.'),
      N(7, 'Puts the robot in row 0.', 'The robot always starts in the top-left corner.', 'r is the current row.', 'Nothing to choose: the start is fixed by the problem.', 'Setting a simulation\'s start state.'),
      N(8, 'Puts the robot in column 0.', 'The top-left corner is row 0, column 0.', 'c is the current column.', 'Storing the position as one number r * n + c works too.', 'Setting a simulation\'s start state.'),
      N(9, 'Points the robot right (heading 0).', 'The robot starts facing right.', 'd indexes into dr and dc.', 'Storing the step itself instead of an index makes turning harder.', 'Setting a simulation\'s start state.'),
      N(10, 'Starts the count of cleaned cells at 0.', 'Nothing has been cleaned before the first move.', 'It grows by one each time a cell is marked for the first time.', 'Counting the true marks at the end works too, at the cost of a final pass.', 'Counting as you go.'),
      N(11, 'Runs exactly 4 × m × n moves.', 'There are at most that many (cell, heading) situations, so by then every reachable one has occurred.', 'move counts the moves; a turn counts as a move too.', 'Stopping as soon as a situation repeats saves work; that is the optimal approach.', 'Bounding a simulation by its number of possible states.'),
      N(12, 'Checks whether the current cell is still unmarked.', 'Each cell must be counted only once, however often it is visited.', 'Reads the mark at [r][c] and negates it.', 'Counting marks at the end would make this check unnecessary.', 'Counting distinct things during a walk.'),
      N(13, 'Marks the current cell as cleaned.', 'Later visits to it must not count again.', 'Sets the mark to true.', 'Writing 2 into a copy of room works but mixes two meanings in one grid.', 'Marking a cell visited.'),
      N(14, 'Adds the cell to the count.', 'It has just been cleaned for the first time.', 'count grows by one.', 'Nothing simpler keeps a running total.', 'Counting distinct things during a walk.'),
      N(16, 'Works out the row the robot would move into.', 'Before moving, the robot must check the cell ahead.', 'Adds the heading\'s row change to r.', 'Moving first and undoing on a wall is harder to read.', 'Looking one step ahead in a grid.'),
      N(17, 'Works out the column the robot would move into.', 'The cell ahead is given by both changes together.', 'Adds the heading\'s column change to c.', 'Same reason as the row: look before moving.', 'Looking one step ahead in a grid.'),
      N(18, 'Checks that the cell ahead is inside the room and free.', 'The robot only moves forward into a free cell; anything else makes it turn.', 'The bounds come first so room[nr][nc] is never read outside the grid.', 'Padding the grid with a wall of 1s would remove the bound checks.', 'Bounds and obstacle checks before a grid move.'),
      N(19, 'Moves the robot to the new row.', 'The way ahead is clear.', 'r takes the value of nr.', 'Assigning both coordinates at once with destructuring is an equal choice.', 'Advancing a grid walker.'),
      N(20, 'Moves the robot to the new column.', 'Together with the row this completes the step.', 'c takes the value of nc.', 'Same as the row: a plain assignment.', 'Advancing a grid walker.'),
      N(22, 'Turns the robot 90 degrees clockwise.', 'The way ahead is a wall or an obstacle, so the robot turns right and stays put.', 'Adding 1 and wrapping with % 4 goes right → down → left → up → right.', 'Subtracting 1 would turn left, which the problem does not allow.', 'Rotating a heading stored as an index.'),
      N(25, 'Returns how many cells were cleaned.', 'After 4 × m × n moves nothing new can be reached.', 'count is the number of cells ever marked.', 'Returning the marks would answer "which cells" instead of "how many".', 'The end of a bounded simulation.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Always exactly 4 × m × n moves of constant work, even when the robot starts looping early; the mark grid takes m × n cells.' },
  },
  optimal: {
    name: 'Simulate until a situation repeats',
    idea: 'The robot is deterministic: once it is back in the same cell with the same heading, it will repeat the same moves forever. So simulate, remember every (cell, heading) seen, and stop the moment one comes back. The cleaned cells are the distinct cells seen.',
    watch: ['r', 'c', 'd', 'nr', 'nc', 'seen', 'clean'],
    listing: `function solve({ room }) {
  const m = room.length;
  const n = room[0].length;
  const dr = [0, 1, 0, -1];
  const dc = [1, 0, -1, 0];
  const seen = new Set();
  const clean = new Set();
  let r = 0;
  let c = 0;
  let d = 0;
  while (!seen.has(r + ',' + c + ',' + d)) {
    seen.add(r + ',' + c + ',' + d);
    clean.add(r + ',' + c);
    const nr = r + dr[d];
    const nc = c + dc[d];
    if (nr >= 0 && nr < m && nc >= 0 && nc < n && room[nr][nc] === 0) {
      r = nr;
      c = nc;
    } else {
      d = (d + 1) % 4;
    }
  }
  return clean.size;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Moves must stay inside the room.', 'The length of the outer array.', 'Reading room.length each time works but repeats itself.', 'Naming grid sizes once before a simulation.'),
      N(3, 'Reads the number of columns, n.', 'All rows share one width, so row 0 gives it.', 'The length of the first row.', 'Each row\'s own length only matters for ragged grids.', 'Naming grid sizes once before a simulation.'),
      N(4, 'Lists the row change for each heading: right, down, left, up.', 'A clockwise turn is then just the next heading number.', 'Heading 0 is right, 1 down, 2 left, 3 up.', 'A switch on the heading needs far more lines.', 'Direction tables for grid walks.'),
      N(5, 'Lists the column change for each heading, in the same order.', 'One index into dr and dc gives the whole step.', 'Right adds 1 to the column, left subtracts 1.', 'An array of [dr, dc] pairs is an equal choice.', 'Direction tables for grid walks.'),
      N(6, 'Starts an empty set of seen situations.', 'A situation seen twice means the robot is in a loop and nothing new will be cleaned.', 'Each entry is "row,col,heading" as text.', 'A boolean array of size m × n × 4 is faster but harder to read.', 'Cycle detection in a deterministic simulation.'),
      N(7, 'Starts an empty set of cleaned cells.', 'The same cell is often visited with different headings; it counts once.', 'Each entry is "row,col" as text, so duplicates collapse.', 'A grid of marks plus a counter works too.', 'Counting distinct cells visited.'),
      N(8, 'Puts the robot in row 0.', 'The robot always starts in the top-left corner.', 'r is the current row.', 'Nothing to choose: the start is fixed.', 'Setting a simulation\'s start state.'),
      N(9, 'Puts the robot in column 0.', 'The top-left corner is row 0, column 0.', 'c is the current column.', 'One combined number r * n + c would also do.', 'Setting a simulation\'s start state.'),
      N(10, 'Points the robot right (heading 0).', 'The robot starts facing right.', 'd indexes into dr and dc.', 'Storing the step vector makes turning harder.', 'Setting a simulation\'s start state.'),
      N(11, 'Keeps going while the current situation is new.', 'A repeated (cell, heading) means every later move is a repeat too.', 'Builds the situation\'s text key and looks it up; the lookup changes nothing.', 'A fixed budget of 4 × m × n moves also works but always runs to the end.', 'Stopping a simulation at its first repeated state.'),
      N(12, 'Records the current situation as seen.', 'If the robot ever returns to it, the loop stops.', 'Adds "row,col,heading" to the set.', 'Storing a move number per situation would also give the loop length.', 'Remembering states for cycle detection.'),
      N(13, 'Records the current cell as cleaned.', 'The robot cleans every cell it stands on.', 'Adds "row,col"; adding a cell twice has no effect.', 'A grid of marks with a counter is an equal choice.', 'Collecting distinct items in a set.'),
      N(14, 'Works out the row the robot would move into.', 'The cell ahead decides between moving and turning.', 'Adds the heading\'s row change to r.', 'Moving first and undoing on a wall is harder to follow.', 'Looking one step ahead in a grid.'),
      N(15, 'Works out the column the robot would move into.', 'The cell ahead needs both coordinates.', 'Adds the heading\'s column change to c.', 'Same reason as the row: look before moving.', 'Looking one step ahead in a grid.'),
      N(16, 'Checks that the cell ahead is inside the room and free.', 'Only a free cell inside the room can be entered.', 'Bounds are tested first so room[nr][nc] is only read inside the grid.', 'A border of 1s around the grid would remove the bound checks.', 'Bounds and obstacle checks before a grid move.'),
      N(17, 'Moves the robot to the new row.', 'The cell ahead is free.', 'r takes the value of nr.', 'Destructuring both coordinates at once is an equal choice.', 'Advancing a grid walker.'),
      N(18, 'Moves the robot to the new column.', 'Together with the row this completes the step.', 'c takes the value of nc.', 'A plain assignment is the clearest.', 'Advancing a grid walker.'),
      N(20, 'Turns the robot 90 degrees clockwise.', 'A wall or obstacle is ahead, so the robot turns right on the spot.', 'Adding 1 and wrapping with % 4 cycles right, down, left, up.', 'Subtracting 1 would be a left turn, which the problem never does.', 'Rotating a heading stored as an index.'),
      N(23, 'Returns how many different cells were cleaned.', 'The robot is now looping, so no new cell will ever be cleaned.', 'The size of the set of "row,col" keys.', 'Counting during the walk would need a separate check for repeats.', 'The end of a simulation with cycle detection.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'There are at most 4 × m × n situations and each is processed once before a repeat stops the loop; the two sets hold up to 4 × m × n and m × n entries.' },
  },
  teaching: {
    statement: 'A robot starts in the top-left cell of a room, facing right. The room is a grid where 0 is free floor and 1 is an obstacle. The robot drives straight ahead; when the next cell is outside the room or an obstacle, it turns 90 degrees clockwise instead. It cleans every cell it stands on and never stops. Return how many cells end up cleaned.',
    inputFormat: 'room: a grid of 0s and 1s, at least 1 × 1; the top-left cell is 0.',
    outputFormat: 'One number: how many different cells the robot ever cleans.',
    intuition: 'The robot never stops, but it has only finitely many situations (a cell plus a heading), and the next move depends only on the situation. So it must eventually repeat a situation and from then on loop forever. Everything it will ever clean is cleaned before the first repeat.',
    bruteForce: 'Run a fixed 4 × m × n moves, enough to reach every reachable situation, marking cells: O(m·n) time, but always the full budget.',
    optimal: 'Simulate while remembering each (cell, heading); stop at the first repeat and count the distinct cells: O(m·n) time and memory, usually stopping much earlier.',
    edgeCases: ['A 1 × 1 room → the robot spins on the spot; the answer is 1.', 'An obstacle right next to the start → the robot turns immediately and may never leave the first cells.', 'An empty room → it circles the border, so the middle cells stay dirty.', 'A free cell the robot can never reach stays dirty even though it is 0.'],
    mistakes: ['Stopping when a cell repeats instead of a (cell, heading) pair: the robot can pass a cell going a different way and still clean new cells.', 'Counting a cell each time it is visited instead of once.', 'Reading room[nr][nc] before checking that nr and nc are inside the grid.'],
    hints: ['The robot never stops, so what can tell you that nothing new will ever be cleaned?', 'How many different situations can the robot be in, if a situation is a cell plus a heading?'],
    interview: 'Say up front that the simulation needs a stopping rule, and that the state is cell plus heading, not just the cell. Then the visited-set loop follows; mention the 4 × m × n bound as the worst case.',
  },
  examples: [
    { name: 'Obstacle in the way', raw: { room: '000\n110\n000' }, why: 'The robot clears the top row, goes down the right column, crosses the bottom row and then loops back: 7 cells.' },
    { name: 'Open room', raw: { room: '000\n000\n000' }, why: 'It circles the border and the centre cell is never cleaned: 8 cells.' },
    { name: 'A single cell', raw: { room: '0' }, why: 'The smallest room: the robot turns four times on the spot and repeats; the answer is 1.' },
    { name: 'Boxed in', raw: { room: '01\n11' }, why: 'Every way out is blocked, so only the start cell is cleaned.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const p = rand() * 0.4;
    const rows = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (i === 0 && j === 0 ? '0' : rand() < p ? '1' : '0')).join(''));
    return { room: rows.join('\n') };
  },
});
