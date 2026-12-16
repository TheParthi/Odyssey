import { bitGrid } from '../../../inputs.js';
import type { LineNote, Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly room: number[][];
  readonly row: number;
  readonly col: number;
}

const MAX_R = 4;
const MAX_C = 4;
const ARROW = ['^', '>', 'v', '<'];

/** Open cells reachable from (row, col) by up/down/left/right steps. */
function reachable(room: number[][], row: number, col: number): Set<string> {
  const seen = new Set([`${S(row)},${S(col)}`]);
  const queue: Array<[number, number]> = [[row, col]];
  for (let q = 0; q < queue.length; q++) {
    const [r, c] = queue[q] ?? [0, 0];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = r + dr;
      const nc = c + dc;
      if (room[nr]?.[nc] === 1 && !seen.has(`${S(nr)},${S(nc)}`)) {
        seen.add(`${S(nr)},${S(nc)}`);
        queue.push([nr, nc]);
      }
    }
  }
  return seen;
}

/** The class lines (2–26) are the same in both listings: the robot the judge would hand over. */
const ROBOT_CLASS = `  class Robot {
    constructor(grid, startR, startC) {
      this.grid = grid;
      this.r = startR;
      this.c = startC;
      this.dir = 0;
      this.cleaned = [];
    }
    move() {
      const tr = this.r + [-1, 0, 1, 0][this.dir];
      const tc = this.c + [0, 1, 0, -1][this.dir];
      if (tr < 0 || tc < 0 || tr >= this.grid.length || tc >= this.grid[0].length || this.grid[tr][tc] === 0) {
        return false;
      }
      this.r = tr;
      this.c = tc;
      return true;
    }
    turnRight() {
      this.dir = (this.dir + 1) % 4;
    }
    clean() {
      this.cleaned.push([this.r, this.c]);
    }
  }`;

const robotNotes: LineNote[] = [
  N(2, 'Declares Robot, a stand-in for the robot the judge hands over.', 'The cleaning code may only use move, turnRight and clean; the room itself stays hidden inside the robot.', 'A class whose methods are the only way to touch the room.', 'Passing the grid straight to the cleaner would let it cheat by reading the map.', 'Simulating an interactive (black-box) API.'),
  N(3, 'The constructor stores the hidden room and the robot\'s real position.', 'The robot needs to know where it really is to decide whether a move hits a wall.', 'Called once by new Robot(room, row, col).', 'Fields are set here because the listing rules allow only methods in a class body.', 'Setting up an object\'s state.'),
  N(4, 'Keeps the room grid (1 = open, 0 = wall) inside the robot.', 'Only the robot may look at it.', 'Stored as this.grid.', 'A copy is not needed; the robot never changes it.', 'Hiding data behind an interface.'),
  N(5, 'Stores the robot\'s real row.', 'move updates it; the cleaner never reads it.', 'this.r starts at the given start row.', 'The cleaner keeps its own coordinates relative to the start instead.', 'Hidden state of a simulator.'),
  N(6, 'Stores the robot\'s real column.', 'Used with the row to test walls and to record cleaned cells.', 'this.c starts at the given start column.', 'A single index r * width + c would also work.', 'Hidden state of a simulator.'),
  N(7, 'Points the robot up (direction 0).', 'The original robot always starts facing up.', 'Directions 0, 1, 2, 3 are up, right, down, left: turning right adds 1.', 'Storing a (dr, dc) pair would make turning harder.', 'Encoding a compass direction as a number.'),
  N(8, 'Starts the list of cleaned cells empty.', 'It is what the judge inspects at the end.', 'An empty array of [row, col] pairs.', 'A set of strings would also work but needs parsing back.', 'Recording what happened, for checking.'),
  N(10, 'Declares move(): step forward one cell if it is open.', 'This is the only way the cleaner learns about walls: a refused move.', 'Returns true and moves, or returns false and stays.', 'A look-ahead method would make the problem easy; the real robot has none.', 'An action that reports success.'),
  N(11, 'Works out the target row in the facing direction.', 'Up is -1 row, down is +1, left and right keep the row.', 'Looks up the row change for this.dir in a small table.', 'Four if statements would do the same at greater length.', 'Turning a direction number into a step.'),
  N(12, 'Works out the target column in the facing direction.', 'Right is +1 column, left is -1, up and down keep it.', 'Looks up the column change for this.dir.', 'Same table idea as the row.', 'Turning a direction number into a step.'),
  N(13, 'Checks whether the target is outside the room or a wall.', 'The robot may only enter open cells inside the grid.', 'Bounds first, so the grid is never read outside its edges.', 'Surrounding the grid with a wall border would remove the bounds tests.', 'Validating a move on a grid.'),
  N(14, 'Refuses the move.', 'The robot stays where it is and the cleaner learns there is a wall.', 'Returns false without changing anything.', 'Throwing an error would make walls costly to probe.', 'Reporting a blocked move.'),
  N(16, 'Moves the robot\'s real row to the target.', 'The move is allowed.', 'this.r takes tr.', 'Updating before the wall test would need undoing.', 'Applying a move.'),
  N(17, 'Moves the robot\'s real column to the target.', 'Completes the step.', 'this.c takes tc.', 'Same reason as the row.', 'Applying a move.'),
  N(18, 'Reports that the move happened.', 'The cleaner now knows it is in the next cell.', 'Returns true to the caller.', 'Returning the new position would leak the hidden map.', 'Reporting success.'),
  N(20, 'Declares turnRight(): turn 90 degrees clockwise on the spot.', 'Turning is how the cleaner chooses which neighbour to try.', 'Changes only the direction.', 'The original also has turnLeft; turning right three times does the same.', 'An action that changes orientation.'),
  N(21, 'Adds one to the direction, wrapping from left back to up.', 'Up → right → down → left → up.', '(dir + 1) % 4 wraps 3 back to 0.', 'An if (dir === 4) dir = 0 does the same.', 'Cyclic counters.'),
  N(23, 'Declares clean(): clean the cell the robot stands on.', 'Cleaning is the goal; the judge checks which cells were cleaned.', 'Records the real position.', 'Marking the grid would change the hidden room.', 'An action with a side effect the judge can check.'),
  N(24, 'Records the current cell as cleaned.', 'The final answer is built from this record.', 'Pushes [row, col].', 'Counting only would not show which cells were missed.', 'Logging actions for a checker.'),
];

const header = solveNote(
  'cleans every open cell of a hidden room using only a robot that can move, turn right and clean',
  'room, row and col (handed to the robot only, never read by the cleaning code)',
  'The robot is a small class so that the cleaner really is blind, as in the original.',
  'Exploring an unknown space through local actions only: maze robots, crawlers, game agents.',
);

export const robotRoomCleaner = problem<In, number[][]>({
  id: 'robot-room-cleaner',
  title: 'Robot Room Cleaner',
  source: restCredit(337, 'Robot Room Cleaner', [tufPage('robot-room-cleaner', 'Robot Room Cleaner'), doocs(489, 'Robot Room Cleaner'), leetcode('robot-room-cleaner', 489, 'Robot Room Cleaner')]),
  family: 'recursion',
  catalogueIds: ['t0337'],
  fields: [
    { name: 'room', label: 'Room (hidden from the cleaner)', hint: `Rows of 0 and 1, one row per line or separated by semicolons; 1 is open floor, 0 is a wall. Up to ${S(MAX_R)} rows of up to ${S(MAX_C)} cells.` },
    { name: 'row', label: 'Start row', hint: 'Row of the robot\'s start cell, counting from 0. The cell must be open.' },
    { name: 'col', label: 'Start column', hint: 'Column of the robot\'s start cell, counting from 0.' },
  ],
  limits: `A room of 1–${S(MAX_R)} rows and 1–${S(MAX_C)} columns; the start cell is open and every open cell can be reached from it. (The original allows 100 × 200 rooms; a small room keeps every robot action visible.)`,
  parse(raw): Parsed<In> {
    const room = bitGrid((raw['room'] ?? '').replace(/;/g, '\n'), 'room', MAX_R, MAX_C);
    if (!room.ok) return room;
    const g = room.input;
    const row = intValue(raw['row'], 'row', 0, g.length - 1);
    if (!row.ok) return row;
    const col = intValue(raw['col'], 'col', 0, (g[0]?.length ?? 1) - 1);
    if (!col.ok) return col;
    if (g[row.input]?.[col.input] !== 1) return err('row', `The start cell (${S(row.input)}, ${S(col.input)}) is a wall; the robot must start on an open cell (1).`);
    const open = g.flat().filter((x) => x === 1).length;
    if (reachable(g, row.input, col.input).size !== open) return err('room', 'Some open cells cannot be reached from the start cell; every open cell must be connected to it.');
    return { ok: true, input: { room: g, row: row.input, col: col.input } };
  },
  oracle({ room }) {
    return room.flatMap((r, i) => r.flatMap((x, j) => (x === 1 ? [[i, j]] : [])));
  },
  format: (o) => `${S(o.length)} cells cleaned: ${o.map(([r, c]) => `(${S(r ?? 0)},${S(c ?? 0)})`).join(' ')}`,
  pic(v, input) {
    const rr = typeof v['robot.r'] === 'number' ? v['robot.r'] : input.row;
    const rc = typeof v['robot.c'] === 'number' ? v['robot.c'] : input.col;
    const dir = typeof v['robot.dir'] === 'number' ? v['robot.dir'] : 0;
    const done = new Set((Array.isArray(v['robot.cleaned']) ? (v['robot.cleaned'] as number[][]) : []).map((p) => `${S(p[0] ?? 0)},${S(p[1] ?? 0)}`));
    const cells = input.room.map((r, i) => r.map((x, j) => (i === rr && j === rc ? ARROW[dir] ?? '^' : x === 0 ? '#' : done.has(`${S(i)},${S(j)}`) ? '*' : '.')));
    const tones = input.room.map((r, i) => r.map((x, j) => (i === rr && j === rc ? ('on' as const) : x === 0 ? ('off' as const) : done.has(`${S(i)},${S(j)}`) ? ('done' as const) : ('plain' as const))));
    return gridViz(cells, { tones, current: [rr, rc], depsLabel: 'robot (arrow = facing), cleaned (*), walls (#)' });
  },
  brute: {
    name: 'Walk home after every cell (breadth-first by remembered routes)',
    idea: 'Keep, for every open cell found, the list of moves that reaches it from the start. Take the cells in the order they were found: walk there from the start, clean, probe the four neighbours (step in and straight back), then retrace the route home. Correct and simple, but every cell costs a walk there and back.',
    watch: ['robot.r', 'robot.c', 'robot.dir', 'robot.cleaned', 'tr', 'tc', 'heading', 'head', 'path', 'pr', 'pc', 'd', 'key', 'moved', 's'],
    listing: `function solve({ room, row, col }) {
${ROBOT_CLASS}
  const robot = new Robot(room, row, col);
  const DR = [-1, 0, 1, 0];
  const DC = [0, 1, 0, -1];
  const seen = new Set(['0,0']);
  const paths = [[]];
  let heading = 0;
  let head = 0;
  let path = [];
  let pr = 0;
  let pc = 0;
  let key = '';
  let moved = false;
  function face(d) {
    while (heading !== d) {
      robot.turnRight();
      heading = (heading + 1) % 4;
    }
  }
  while (head < paths.length) {
    path = paths[head];
    head++;
    pr = 0;
    pc = 0;
    for (const d of path) {
      face(d);
      robot.move();
      pr += DR[d];
      pc += DC[d];
    }
    robot.clean();
    for (let d = 0; d < 4; d++) {
      key = (pr + DR[d]) + ',' + (pc + DC[d]);
      if (!seen.has(key)) {
        seen.add(key);
        face(d);
        moved = robot.move();
        if (moved) {
          paths.push([...path, d]);
          face((d + 2) % 4);
          robot.move();
        }
      }
    }
    for (let s = path.length - 1; s >= 0; s--) {
      face((path[s] + 2) % 4);
      robot.move();
    }
  }
  return robot.cleaned.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}`,
    notes: [
      header,
      ...robotNotes,
      N(27, 'Hands the hidden room to a new robot at the start cell.', 'From here on the cleaner talks only to the robot.', 'new Robot(room, row, col).', 'The judge does this step in the original; the cleaner receives the robot.', 'Setting up a black-box interface.'),
      N(28, 'Row change for each direction: up, right, down, left.', 'The cleaner tracks its own position relative to the start.', 'Indexed by direction number.', 'Four if statements would do the same.', 'Direction tables on grids.'),
      N(29, 'Column change for each direction.', 'Pairs with DR to give a full step.', 'Indexed by direction number.', 'A single array of pairs would also work.', 'Direction tables on grids.'),
      N(30, 'Marks the start, (0, 0) in the cleaner\'s own coordinates, as found.', 'The cleaner never learns the real coordinates; positions are relative to the start.', 'A Set of "row,col" strings.', 'A grid cannot be used because its size is unknown.', 'Visited sets keyed by text.'),
      N(31, 'Stores the route to each found cell; the start\'s route is empty.', 'A route lets the robot walk to a cell from the start.', 'An array of direction lists, used as a queue.', 'Storing positions alone would not tell the robot how to get there.', 'Breadth-first search with stored paths.'),
      N(32, 'Tracks which way the robot faces, as the cleaner believes.', 'The robot cannot be asked; the cleaner must count its own turns.', 'Starts at 0, up.', 'Turning the robot to a known direction after each step would also work.', 'Dead reckoning of the heading.'),
      N(33, 'Points at the next route to process.', 'Routes are taken in the order found.', 'An index into paths, instead of removing from the front.', 'shift() would cost a copy each time.', 'An array used as a queue.'),
      N(34, 'Holds the route being processed.', 'It is walked out and then walked back.', 'Set from paths[head].', 'Declared outside the loop for speed.', 'A working variable.'),
      N(35, 'The robot\'s row relative to the start, while walking a route.', 'Needed to name neighbour cells.', 'Reset to 0 for each route.', 'The robot\'s real row is not available to the cleaner.', 'Dead reckoning of position.'),
      N(36, 'The robot\'s column relative to the start.', 'Pairs with pr for the column.', 'Reset to 0 for each route.', 'Same reason as pr.', 'Dead reckoning of position.'),
      N(37, 'Holds the text key of a neighbour cell.', 'Used to look it up in seen.', 'Built as "row,col".', 'A number like row * 100 + col breaks with negative rows.', 'Keys for a set of positions.'),
      N(38, 'Holds whether the last probe move succeeded.', 'Moves change the robot, so the result is stored instead of tested inside an if.', 'A boolean set from robot.move().', 'Calling move inside a condition would move the robot twice when re-checked.', 'Separating actions from tests.'),
      N(39, 'Declares face(d): turn right until facing direction d.', 'The robot only turns right, so facing a direction may take up to three turns.', 'Loops while heading is not d.', 'Turning left (if allowed) would save turns.', 'Steering with a limited set of actions.'),
      N(40, 'Keeps turning while the robot faces the wrong way.', 'Each turn moves the heading one step clockwise.', 'Compares the believed heading with d.', 'Computing the number of turns first does the same.', 'Repeat-until loops.'),
      N(41, 'Turns the robot right.', 'Changes the real direction.', 'Calls robot.turnRight().', 'There is no way to set a direction directly.', 'Acting through an API.'),
      N(42, 'Updates the believed heading to match.', 'The cleaner must mirror every turn it makes.', '(heading + 1) % 4.', 'Forgetting this would desynchronise the cleaner and the robot.', 'Dead reckoning of direction.'),
      N(45, 'Repeats while some found cell is still unprocessed.', 'Each pass handles one cell.', 'head < paths.length.', 'Recursion would replace the queue.', 'The main loop of a breadth-first search.'),
      N(46, 'Takes the next route.', 'Cells are processed in the order found.', 'path = paths[head].', 'A stack instead of a queue would give depth-first order.', 'Dequeuing the next item.'),
      N(47, 'Advances the queue pointer.', 'The route is now being handled.', 'head grows by one.', 'shift() would copy the array.', 'Dequeuing by index.'),
      N(48, 'Resets the relative row: the robot is at the start.', 'Every route begins from the start cell.', 'pr is set back to 0.', 'Keeping the robot where it is would need routes between cells.', 'Resetting position at home.'),
      N(49, 'Resets the relative column.', 'Pairs with pr for the column.', 'pc is set back to 0.', 'Same reason as pr.', 'Resetting position at home.'),
      N(50, 'Follows the route one move at a time.', 'This brings the robot to the cell being processed.', 'for…of over the direction list.', 'Remembering only positions would need path-finding here.', 'Replaying a stored route.'),
      N(51, 'Turns to face the next move of the route.', 'move always goes the way the robot faces.', 'Calls face(d), which turns right as needed.', 'Recording turns in the route would also work.', 'Steering before a move.'),
      N(52, 'Moves one cell along the route.', 'The route was recorded from successful moves, so it succeeds.', 'Calls robot.move() once.', 'Checking the result is not needed here.', 'Replaying a move.'),
      N(53, 'Updates the relative row.', 'The cleaner tracks where the robot is.', 'pr += DR[d] adds the row step.', 'Reading the real row is not allowed.', 'Dead reckoning of position.'),
      N(54, 'Updates the relative column.', 'Pairs with pr for the column.', 'pc += DC[d] adds the column step.', 'Same reason as pr.', 'Dead reckoning of position.'),
      N(56, 'Cleans the cell the route led to.', 'Each found open cell is reached exactly once this way.', 'Calls robot.clean() once.', 'Cleaning on every pass through a cell would repeat work.', 'Acting at a visited node.'),
      N(57, 'Probes the four neighbours in turn.', 'Unknown neighbours may be open cells not yet found.', 'd runs over up, right, down, left.', 'Any fixed order works.', 'Expanding a search node.'),
      N(58, 'Builds the neighbour\'s relative key.', 'It is looked up in seen.', 'Relative row and column plus the direction step.', 'A pair array cannot be looked up in a Set by value.', 'Keys for a set of positions.'),
      N(59, 'Checks whether the neighbour is still unknown.', 'Known cells (open or wall) need no probe.', 'A Set lookup by the text key.', 'Probing again would waste moves.', 'Visited checks in a search.'),
      N(60, 'Marks the neighbour as known.', 'Whether it turns out open or a wall, it is never probed again.', 'seen.add(key) records the key.', 'Marking only open cells would re-probe walls.', 'Marking on discovery.'),
      N(61, 'Faces the neighbour.', 'move goes the way the robot faces.', 'Calls face(d), which turns right as needed.', 'There is no sideways move.', 'Steering before a move.'),
      N(62, 'Tries to step into the neighbour.', 'Success means it is open; failure means a wall.', 'Stores robot.move()\'s answer.', 'There is no way to look without trying.', 'Probing an unknown cell.'),
      N(63, 'Checks whether the probe succeeded.', 'Only open cells get a route and a step back.', 'Reads the stored result.', 'Testing robot.move() here would move again.', 'Branching on an action\'s result.'),
      N(64, 'Stores the route to the new cell: this route plus one move.', 'The cell will be processed later from the start.', 'A copy of path with d appended.', 'Pushing onto path itself would change routes shared by others.', 'Enqueuing with a path.'),
      N(65, 'Turns to face back.', 'The robot must return to the cell being processed.', 'face((d + 2) % 4): the opposite direction.', 'Two right turns would do the same, then two more to restore.', 'Undoing a probe.'),
      N(66, 'Steps back into the cell being processed.', 'The robot is again on the cell being processed.', 'Calls robot.move() once.', 'Staying would leave the robot off its route.', 'Undoing a probe.'),
      N(70, 'Retraces the route backwards, last move first.', 'The next route starts from the start cell.', 's runs from the last move down to the first.', 'Walking straight to the next cell would need path-finding.', 'Returning home along a route.'),
      N(71, 'Faces the opposite of that move.', 'Undoing a move means moving the other way.', 'face((path[s] + 2) % 4).', 'There is no reverse gear.', 'Reversing a move.'),
      N(72, 'Moves one step back towards the start.', 'After the loop the robot is home.', 'Calls robot.move() once.', 'The move always succeeds: it is the way the robot came.', 'Replaying a move backwards.'),
      N(75, 'Returns the cleaned cells in row-then-column order.', 'This is what the judge checks: every open cell must be in it.', 'Sorts the robot\'s record by row, then column.', 'Returning only a count would hide which cells were missed.', 'Producing a checkable answer.'),
    ],
    complexity: { time: 'O(N²)', space: 'O(N²)', reason: 'N is the number of cells. Each of the up to N open cells is reached by walking its route (up to N moves) there and back; the stored routes can total O(N²) moves.' },
  },  optimal: {
    name: 'Depth-first cleaning with a go-back move',
    idea: 'Clean the current cell, then try the four directions in clockwise order starting from the way the robot faces. For each unvisited neighbour the robot can enter, clean everything reachable from there recursively, then go back: turn around, step, turn around again, so the robot is in the same cell facing the same way as before. Turning right after each try sweeps all four directions.',
    watch: ['robot.r', 'robot.c', 'robot.dir', 'robot.cleaned', 'tr', 'tc', 'r', 'c', 'dir', 'k', 'nd', 'nr', 'nc', 'moved'],
    listing: `function solve({ room, row, col }) {
${ROBOT_CLASS}
  const robot = new Robot(room, row, col);
  const seen = new Set();
  const DR = [-1, 0, 1, 0];
  const DC = [0, 1, 0, -1];
  function goBack() {
    robot.turnRight();
    robot.turnRight();
    robot.move();
    robot.turnRight();
    robot.turnRight();
  }
  function explore(r, c, dir) {
    let nd = 0;
    let nr = 0;
    let nc = 0;
    let moved = false;
    seen.add(r + ',' + c);
    robot.clean();
    for (let k = 0; k < 4; k++) {
      nd = (dir + k) % 4;
      nr = r + DR[nd];
      nc = c + DC[nd];
      if (!seen.has(nr + ',' + nc)) {
        moved = robot.move();
        if (moved) {
          explore(nr, nc, nd);
          goBack();
        }
      }
      robot.turnRight();
    }
  }
  explore(0, 0, 0);
  return robot.cleaned.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}`,
    notes: [
      header,
      ...robotNotes,
      N(27, 'Hands the hidden room to a new robot at the start cell.', 'From here on the cleaner talks only to the robot.', 'new Robot(room, row, col).', 'The judge does this step in the original; the cleaner receives the robot.', 'Setting up a black-box interface.'),
      N(28, 'Creates seen, the cells already visited, in the cleaner\'s own coordinates.', 'The real position is hidden, so the start is called (0, 0) and everything is relative to it.', 'A Set of "row,col" strings.', 'A grid cannot be used because the room\'s size is unknown.', 'Visited sets on an unknown map.'),
      N(29, 'Row change for each direction: up, right, down, left.', 'Lets the cleaner work out a neighbour\'s relative position.', 'Indexed by direction number; matches the robot\'s turning order.', 'Four if statements would do the same.', 'Direction tables on grids.'),
      N(30, 'Column change for each direction.', 'Pairs with DR to give a full step.', 'Indexed by direction number.', 'A single array of pairs would also work.', 'Direction tables on grids.'),
      N(31, 'Declares goBack(): return to the previous cell, facing the same way as before.', 'After a neighbour\'s area is cleaned, the robot must be exactly where it was to keep sweeping.', 'Turn around, step, turn around again.', 'Remembering and replaying the whole route home (the brute force) costs far more moves.', 'Undoing a move in backtracking with a physical agent.'),
      N(32, 'First right turn of the turn-around.', 'Two right turns face the opposite way.', 'robot.turnRight().', 'Two left turns would do the same if available.', 'Turning around with right turns only.'),
      N(33, 'Second right turn: now facing back where the robot came from.', 'The step back must go the opposite way of the step in.', 'robot.turnRight().', 'Skipping it would step sideways.', 'Turning around with right turns only.'),
      N(34, 'Steps back into the previous cell.', 'It is the cell the robot came from, so it is open.', 'Calls robot.move() once.', 'Its result need not be checked.', 'Retracing one move.'),
      N(35, 'Third right turn of the restore.', 'The robot must face the same way as before it left.', 'robot.turnRight().', 'Leaving it facing backwards would scramble the sweep order.', 'Restoring orientation.'),
      N(36, 'Fourth right turn: facing the original direction again.', 'The caller\'s loop assumes the heading it had before the move.', 'robot.turnRight().', 'Tracking the heading instead would need more bookkeeping.', 'Restoring orientation.'),
      N(38, 'Declares explore(r, c, dir): clean everything reachable from here.', 'r, c is the relative position and dir the way the robot faces on entry.', 'A recursive depth-first search driven through the robot.', 'A queue (breadth-first) would make the robot jump between distant cells.', 'Depth-first search with a physical agent.'),
      N(39, 'Declares nd, the direction being tried.', 'Each of four tries uses a different absolute direction.', 'Set in the loop.', 'Declared here so the watch list stays cheap.', 'A working variable.'),
      N(40, 'Declares nr, the row of the neighbour being tried.', 'Needed to look it up in seen.', 'Set in the loop.', 'Declared before the loop.', 'A working variable.'),
      N(41, 'Declares nc, the column of the neighbour being tried.', 'Pairs with nr for the column.', 'Set in the loop.', 'Declared before the loop.', 'A working variable.'),
      N(42, 'Declares moved, the result of the last move attempt.', 'A move changes the robot, so its result is stored, not tested inside an if.', 'A boolean, false until a move succeeds.', 'Calling move in a condition would move again when re-checked.', 'Separating actions from tests.'),
      N(43, 'Marks this cell as visited.', 'No path should enter it again.', 'seen.add with the relative key.', 'Marking after the loop would let neighbours re-enter it.', 'Marking on entry in a depth-first search.'),
      N(44, 'Cleans the cell.', 'Each open cell is entered once, so it is cleaned once.', 'Calls robot.clean() once.', 'Cleaning on leaving works too.', 'Acting at a visited node.'),
      N(45, 'Tries four directions, one after another.', 'Every neighbour must be considered.', 'k counts the right turns made so far.', 'Trying them in any fixed order works as long as heading is tracked.', 'Expanding a search node.'),
      N(46, 'Works out the absolute direction now faced.', 'After k right turns from dir, the robot faces dir + k.', '(dir + k) % 4 wraps past left back to up.', 'Tracking a heading variable would do the same.', 'Dead reckoning of direction.'),
      N(47, 'Works out the neighbour\'s relative row.', 'Needed to check whether it was visited.', 'r + DR[nd] adds the row step.', 'Asking the robot is impossible.', 'Dead reckoning of position.'),
      N(48, 'Works out the neighbour\'s relative column.', 'Pairs with nr for the column.', 'c + DC[nd] adds the column step.', 'Same reason as nr.', 'Dead reckoning of position.'),
      N(49, 'Checks whether the neighbour is not yet visited.', 'Visited cells are already cleaned, with all they lead to.', 'A Set lookup by the text key.', 'Without it the robot would walk in circles forever.', 'Visited checks in a depth-first search.'),
      N(50, 'Tries to step into the neighbour.', 'Success means open floor; failure means a wall and the robot stays.', 'Stores robot.move()\'s answer.', 'There is no way to look without trying.', 'Probing an unknown cell.'),
      N(51, 'Checks whether the step succeeded.', 'Only an open neighbour is explored.', 'Reads the stored result.', 'Testing robot.move() here would move twice.', 'Branching on an action\'s result.'),
      N(52, 'Cleans everything reachable from the neighbour.', 'The same procedure applies there; it starts facing nd.', 'A recursive call with the new position and heading.', 'A stack of positions would need the robot to travel between them.', 'The recursive step of a depth-first search.'),
      N(53, 'Comes back to this cell, facing nd again.', 'The loop continues from here with the right heading.', 'Calls goBack(): turn, turn, move, turn, turn.', 'Without it the robot would be in the wrong cell for the next try.', 'The undo step of backtracking.'),
      N(56, 'Turns right to face the next direction.', 'Four right turns bring the robot back to dir, so the caller sees no change.', 'robot.turnRight().', 'Turning only when the move failed would break the k-to-direction rule.', 'Sweeping directions clockwise.'),
      N(59, 'Starts at (0, 0) facing up (direction 0).', 'The robot starts facing up, and the start is the origin of the cleaner\'s coordinates.', 'One call to explore.', 'Any start label works; (0, 0) is natural.', 'Starting a depth-first search.'),
      N(60, 'Returns the cleaned cells in row-then-column order.', 'This is what the judge checks: every open cell must be in it.', 'Sorts the robot\'s record by row, then column.', 'Returning only a count would hide which cells were missed.', 'Producing a checkable answer.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'N is the number of cells: each open cell is entered once and tries four directions, with a constant number of moves and turns per try. The visited set and the recursion stack hold up to N entries.' },
  },
  teaching: {
    statement: 'A cleaning robot is placed somewhere in a room laid out as a grid of open floor (1) and walls (0). You cannot see the grid or the robot\'s position. You can only tell the robot to move one cell forward (it answers whether it moved or hit a wall), turn right by 90 degrees, or clean its current cell. It starts facing up. Write the routine that makes it clean every open cell. Here the room is given so the robot can be simulated; the answer is the list of cells the robot cleaned.',
    inputFormat: 'room: rows of 0 and 1 (hidden from the cleaning code). row, col: the robot\'s start cell, which is open. Every open cell can be reached from it.',
    outputFormat: 'The cleaned cells in row-then-column order, with their count; a correct routine cleans every open cell.',
    intuition: 'This is depth-first search where the searcher is a body that has to walk. Coordinates relative to the start replace the hidden map. The only new problem is backtracking: after exploring a neighbour, the robot must physically return. Turn around, step, turn around: the robot is back in the same cell, facing the same way.',
    bruteForce: 'Remember a route from the start to every open cell found; process cells in order by walking there from the start, probing the four neighbours, and walking home again: O(N²) moves.',
    optimal: 'Depth-first search with relative coordinates, a visited set, a fixed clockwise sweep, and the go-back move after each explored neighbour: O(N) moves and O(N) memory.',
    edgeCases: ['A single open cell: the robot cleans it, every move fails, done.', 'A one-row or one-column room: the robot sweeps a straight line and comes back.', 'Open cells that form a loop: the visited set stops the robot from going round forever.', 'Walls on every side of a corridor: most probes fail and the robot stays put.'],
    mistakes: ['Using the real coordinates, which the cleaner is not given; positions must be relative to the start.', 'Forgetting to restore the heading after going back, which scrambles the direction bookkeeping.', 'Calling move inside an if condition that runs twice.', 'Marking cells visited only after exploring them, which lets the robot re-enter a cell it is still exploring.'],
    hints: ['Without a map, how can you still name cells so you can remember which are done?', 'After exploring a neighbour, what exact sequence of moves and turns puts the robot back where it was, facing the same way?'],
    interview: 'Clarify the API and that the robot starts facing up. Say it is depth-first search on an unknown grid, with coordinates relative to the start. Spend the time on the go-back move and the heading arithmetic (dir + k) % 4; mention the naive walk-home version as the baseline and why it costs O(N²) moves.',
  },
  examples: [
    { name: 'Room with an inner wall', raw: { room: '1110; 1011; 1111', row: '1', col: '0' }, why: 'The robot starts on the left edge and must go round the walls in both directions; some probes fail and some neighbours are already cleaned.' },
    { name: 'Cross-shaped room', raw: { room: '010; 111; 010', row: '0', col: '1' }, why: 'From the top cell the robot can only go down; the cross shape makes it come back through the centre several times.' },
    { name: 'One cell room', raw: { room: '1', row: '0', col: '0' }, why: 'The smallest room: one row and one column, so every move fails.' },
    { name: 'One column', raw: { room: '1; 1; 1; 0', row: '2', col: '0' }, why: 'A single column with a wall at the bottom: n = 1, the robot sweeps up and returns.' },
  ],
  generate(rand) {
    const h = randInt(rand, 1, MAX_R);
    const w = randInt(rand, 1, MAX_C);
    const g = Array.from({ length: h }, () => Array.from({ length: w }, () => 0));
    const row = randInt(rand, 0, h - 1);
    const col = randInt(rand, 0, w - 1);
    let r = row;
    let c = col;
    const steps = randInt(rand, 0, h * w);
    (g[r] ?? [])[c] = 1;
    for (let k = 0; k < steps; k++) {
      const d = randInt(rand, 0, 3);
      const nr = r + ([-1, 0, 1, 0][d] ?? 0);
      const nc = c + ([0, 1, 0, -1][d] ?? 0);
      if (nr >= 0 && nr < h && nc >= 0 && nc < w) {
        r = nr;
        c = nc;
        (g[r] ?? [])[c] = 1;
      }
    }
    return { room: g.map((x) => x.join('')).join('; '), row: S(row), col: S(col) };
  },
});
