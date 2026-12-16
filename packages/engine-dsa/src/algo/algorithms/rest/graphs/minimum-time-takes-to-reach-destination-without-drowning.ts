import type { Parsed, Viz } from '../../../types.js';
import { type Cell, cellViz, charGridOf, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** S = start, D = destination, . = dry land, * = flooded, X = stone. */
interface In {
  readonly land: string[][];
}

const MAX_R = 5;
const MAX_C = 5;
const NEVER = 99;

const header = solveNote(
  'returns the fewest seconds to walk from S to D while the water spreads, or -1 if the water always wins',
  'land (rows of S, D, ., * and X)',
  'A plain function; the grid is read, never changed.',
  'Escape planning when a hazard spreads at a known speed: floods, fire, contamination.',
);

const cells = (v: unknown): Cell[] => (Array.isArray(v) ? v.filter((x): x is Cell => Array.isArray(x) && x.length >= 2).map((x) => [x[0], x[1]] as Cell) : []);
const num = (v: unknown): number => (typeof v === 'number' ? v : -1);
const table = <T,>(v: unknown): T[][] | null => (Array.isArray(v) && Array.isArray(v[0]) ? (v as T[][]) : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const wet = table<boolean>(v['spread']) ?? table<boolean>(v['wet']);
  const seen = table<boolean>(v['seen']);
  const flood = table<number>(v['flood']);
  const time = table<number>(v['time']);
  const r = num(v['r']);
  const c = num(v['c']);
  const head = num(v['head']);
  const queue = cells(v['queue']);
  const waiting = Array.isArray(v['queue']) ? queue.slice(Math.max(0, head)) : cells(v['here']);
  const isWet = (y: number, x: number): boolean => wet?.[y]?.[x] === true || (flood !== null && (flood[y]?.[x] ?? NEVER) < NEVER);
  return cellViz(input.land, {
    text: (ch, y, x) => {
      const t = time?.[y]?.[x] ?? -1;
      const f = flood?.[y]?.[x] ?? NEVER;
      if (ch !== '.') return S(ch);
      if (flood !== null) return t >= 0 ? `${S(t)} ~${S(f === NEVER ? '-' : f)}` : f === NEVER ? '.' : `~${S(f)}`;
      return isWet(y, x) ? '~' : seen?.[y]?.[x] === true ? 'o' : '.';
    },
    tone: (ch, y, x) => (ch === 'X' ? 'muted' : ch === 'S' || ch === 'D' ? 'on' : (time?.[y]?.[x] ?? -1) >= 0 || seen?.[y]?.[x] === true ? 'done' : isWet(y, x) || ch === '*' ? 'off' : 'plain'),
    current: r >= 0 && c >= 0 ? [r, c] : null,
    waiting,
    waitingLabel: Array.isArray(v['queue']) ? 'waiting in the queue' : 'where you can stand now',
  });
}

export const minimumTimeTakesToReachDestinationWithoutDrowning = problem<In, number>({
  id: 'minimum-time-takes-to-reach-destination-without-drowning',
  title: 'Minimum Time Takes to Reach Destination Without Drowning',
  source: restCredit(762, 'Minimum Time Takes to Reach Destination Without Drowning', [
    tufPage('minimum-time-takes-to-reach-destination-without-drowning', 'Minimum Time Takes to Reach Destination Without Drowning'),
    doocs(2814, 'Minimum Time Takes to Reach Destination Without Drowning'),
    leetcode('minimum-time-takes-to-reach-destination-without-drowning', 2814, 'Minimum Time Takes to Reach Destination Without Drowning'),
  ]),
  family: 'graph',
  catalogueIds: ['t0762'],
  fields: [
    { name: 'land', label: 'Land', hint: `One row per line using S (start), D (destination), . (dry), * (water) and X (stone). Exactly one S and one D. 2 to ${S(MAX_R)} rows of 2 to ${S(MAX_C)} cells.`, multiline: true },
  ],
  limits: `2–${S(MAX_R)} rows and 2–${S(MAX_C)} columns, exactly one S and one D. (The original allows 100 × 100.) Water spreads into dry cells and the start cell, never into stone or the destination.`,
  parse(raw): Parsed<In> {
    const g = charGridOf(raw['land'], 'land', { maxR: MAX_R, maxC: MAX_C, alphabet: 'SD.*X' });
    if (!g.ok) return g;
    const land = g.input;
    if (land.length < 2 || (land[0]?.length ?? 0) < 2) return err('land', 'The grid needs at least 2 rows and 2 columns.');
    const count = (ch: string): number => land.flat().filter((x) => x === ch).length;
    if (count('S') !== 1) return err('land', `The grid has ${S(count('S'))} S cells; it needs exactly one start.`);
    if (count('D') !== 1) return err('land', `The grid has ${S(count('D'))} D cells; it needs exactly one destination.`);
    return { ok: true, input: { land } };
  },
  oracle({ land }) {
    const R = land.length;
    const C = land[0]?.length ?? 0;
    const near = (y: number, x: number): Cell[] => ([[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as Cell[]).filter(([a, b]) => a >= 0 && a < R && b >= 0 && b < C);
    const ch = (y: number, x: number): string => land[y]?.[x] ?? 'X';
    const water = land.map((row) => row.map((x) => (x === '*' ? 0 : Infinity)));
    const arrive = land.map((row) => row.map((x) => (x === 'S' ? 0 : Infinity)));
    for (let changed = true; changed; ) {
      changed = false;
      for (let y = 0; y < R; y++) {
        for (let x = 0; x < C; x++) {
          for (const [a, b] of near(y, x)) {
            const w = (water[y]?.[x] ?? Infinity) + 1;
            if ((ch(a, b) === '.' || ch(a, b) === 'S') && w < (water[a]?.[b] ?? Infinity)) {
              (water[a] as number[])[b] = w;
              changed = true;
            }
          }
        }
      }
    }
    for (let changed = true; changed; ) {
      changed = false;
      for (let y = 0; y < R; y++) {
        for (let x = 0; x < C; x++) {
          const t = (arrive[y]?.[x] ?? Infinity) + 1;
          if (t === Infinity || ch(y, x) === 'D') continue;
          for (const [a, b] of near(y, x)) {
            const ok = ch(a, b) === 'D' || (ch(a, b) === '.' && (water[a]?.[b] ?? Infinity) > t);
            if (ok && t < (arrive[a]?.[b] ?? Infinity)) {
              (arrive[a] as number[])[b] = t;
              changed = true;
            }
          }
        }
      }
    }
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (ch(y, x) === 'D') return (arrive[y]?.[x] ?? Infinity) === Infinity ? -1 : (arrive[y]?.[x] ?? -1);
    return -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Simulate second by second, scanning the whole grid for the water',
    idea: 'Each second, find every dry cell next to water by scanning the whole grid, then step from every newly reached cell into neighbours that are dry and will still be dry after this second\'s spread. Stop when D is stepped on or no new cell can be reached.',
    watch: ['rows', 'cols', 'wet', 'spread', 'seen', 'here', 'next', 'time', 'r', 'c', 'y', 'x'],
    listing: `function solve({ land }) {
  const rows = land.length;
  const cols = land[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let wet = land.map((line) => line.map((ch) => ch === '*'));
  const seen = land.map((line) => line.map((ch) => ch === 'S'));
  let here = land.flatMap((line, i) => line.flatMap((ch, j) => (ch === 'S' ? [[i, j]] : [])));
  let spread = [];
  let next = [];
  let time = 0;
  let r = 0;
  let c = 0;
  let y = 0;
  let x = 0;
  let dr = 0;
  let dc = 0;
  while (here.length > 0) {
    time++;
    spread = wet.map((line) => line.slice());
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        if (!wet[r][c] && (land[r][c] === '.' || land[r][c] === 'S') && dirs.some(([a, b]) => wet[r + a]?.[c + b] === true)) {
          spread[r][c] = true;
        }
      }
    }
    next = [];
    for ([r, c] of here) {
      for ([dr, dc] of dirs) {
        y = r + dr;
        x = c + dc;
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) {
          continue;
        }
        if (land[y][x] === 'D') {
          return time;
        }
        if (land[y][x] === '.' && !spread[y][x]) {
          seen[y][x] = true;
          next.push([y, x]);
        }
      }
    }
    wet = spread;
    here = next;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the grid\'s height.', 'land.length counts the row arrays.', 'Reading land.length in every check works but is noisier.', 'Caching grid dimensions before a scan.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the grid\'s width.', 'Every row has the same length, so row 0 tells.', 'Reading each row\'s own length is only needed for ragged grids.', 'Caching grid dimensions before a scan.'),
      N(4, 'Lists the four steps: down, up, right, left.', 'A walker and the water both move to side-by-side cells only.', 'Each pair is a row change and a column change.', 'Writing the four neighbours out by hand repeats code four times.', 'Four-direction grid movement.'),
      N(5, 'Marks which cells are under water now.', 'At second 0 only the * cells are wet.', 'A true/false copy of the grid built with map.', 'Changing land itself would lose the original letters.', 'Keeping simulation state beside the input.'),
      N(6, 'Marks which cells the walker has already reached.', 'A cell reached once never needs to be reached again later, since later is never better.', 'Only S starts as reached.', 'Without it, the walker would bounce between cells forever.', 'Visited flags in a level-by-level search.'),
      N(7, 'Lists the cells reached at the latest second: just S at first.', 'Only newly reached cells can lead to new cells next second.', 'flatMap collects the position of the single S.', 'A loop over the grid would find S with more steps.', 'Seeding a breadth-first frontier.'),
      N(8, 'Declares spread, the water after this second.', 'The walker must avoid cells that flood during the move.', 'Rebuilt every second from wet.', 'Updating wet in place while scanning would let water race several cells in one second.', 'Double-buffering a simulation step.'),
      N(9, 'Declares next, the cells reached in the coming second.', 'They become the frontier for the second after.', 'Refilled every second.', 'Pushing into here while reading it would mix two seconds.', 'Separating BFS levels.'),
      N(10, 'Starts the clock at 0.', 'The answer is the second at which D is entered.', 'Grows by one per pass of the loop.', 'Storing a time per cell is what the optimal version does.', 'Counting rounds of a simulation.'),
      N(11, 'Declares r, a row index.', 'The scan and the frontier loop both use it.', 'Assigned by the loops below.', 'A let in each loop header would hide it from the picture.', 'Keeping a loop variable visible for tracing.'),
      N(12, 'Declares c, a column index.', 'The scan and the frontier loop both use it.', 'Assigned by the loops below.', 'Same reason as r.', 'Keeping a loop variable visible for tracing.'),
      N(13, 'Declares y, the row of a neighbour.', 'Each step tries a cell next to (r, c).', 'Set from r plus a row change.', 'Computing it inside every condition would repeat the addition.', 'Naming a neighbour\'s position.'),
      N(14, 'Declares x, the column of a neighbour.', 'Each step tries a cell next to (r, c).', 'Set from c plus a column change.', 'Same reason as y.', 'Naming a neighbour\'s position.'),
      N(15, 'Declares dr, the row change of a step.', 'The direction loop reads it from dirs.', 'Assigned by destructuring.', 'Reading d[0] each time works too.', 'Unpacking a direction pair.'),
      N(16, 'Declares dc, the column change of a step.', 'The direction loop reads it from dirs.', 'Assigned by destructuring.', 'Reading d[1] each time works too.', 'Unpacking a direction pair.'),
      N(17, 'Runs one pass per second while some new cell was reached.', 'With no new cells nothing further can ever be reached, so D is out of reach.', 'Checks the frontier\'s length.', 'Looping a fixed rows × cols times would also end, with wasted passes.', 'The main loop of a round-based simulation.'),
      N(18, 'Moves the clock one second on.', 'Every step taken in this pass happens during this second.', 'time grows by one.', 'Counting at the end of the pass gives the same numbers shifted.', 'Advancing simulated time.'),
      N(19, 'Copies the water map for this second\'s spread.', 'Cells must flood based on the water at the start of the second only.', 'map with slice copies every row.', 'Flooding in place would let water move several cells at once.', 'Double-buffering a grid update.'),
      N(20, 'Scans every row of the grid.', 'Any dry cell could be next to water.', 'r runs over all rows.', 'Spreading only from the newest wet cells is the optimal version\'s trick.', 'Full-grid scans in cellular simulations.'),
      N(21, 'Scans every column of that row.', 'Together the two loops visit each cell once per second.', 'c runs over all columns.', 'Same as the row loop.', 'Full-grid scans in cellular simulations.'),
      N(22, 'Checks whether this dry land cell touches water.', 'Water spreads into dry land and the start cell, never into stone or the destination.', 'some tests the four neighbours; ?. turns an off-grid row into undefined.', 'Four separate bounds checks would make the line much longer.', 'One step of a spreading process on a grid.'),
      N(23, 'Floods the cell from this second on.', 'It touched water at the start of the second.', 'Writes into the copy, not into wet.', 'Writing into wet would chain floods within one second.', 'Applying one round of spread.'),
      N(27, 'Starts an empty list of cells reached this second.', 'They will form the next frontier.', 'Assigns a fresh array.', 'Reusing here would erase cells still being expanded.', 'Starting a new BFS level.'),
      N(28, 'Takes each cell (r, c) reached last second.', 'The walker could be standing on any of them.', 'Destructures each position.', 'Scanning the whole grid for reached cells would cost more.', 'Expanding a BFS frontier.'),
      N(29, 'Tries each of the four steps.', 'The walker must move to a side-by-side cell each second.', 'Destructures each direction into dr and dc.', 'Diagonal steps are not allowed here.', 'Four-direction moves.'),
      N(30, 'Works out the neighbour\'s row.', 'It is the row the walker would step into.', 'Adds the row change to r.', 'Inline r + dr in each check would repeat it.', 'Computing a neighbour position.'),
      N(31, 'Works out the neighbour\'s column.', 'It is the column the walker would step into.', 'Adds the column change to c.', 'Inline c + dc in each check would repeat it.', 'Computing a neighbour position.'),
      N(32, 'Checks whether the neighbour is off the grid or already reached.', 'Neither kind of cell can give anything new.', 'Four bounds tests, then the seen flag.', 'Checking bounds first keeps seen[y] from being read off the grid.', 'Filtering moves in a grid search.'),
      N(33, 'Skips this step.', 'It leads nowhere new.', 'continue moves to the next direction.', 'An else block would nest the rest deeper.', 'Early skip in a loop.'),
      N(35, 'Checks whether the step lands on the destination.', 'Water never covers D, so reaching it is always safe.', 'Compares the letter with D.', 'Checking D after the water test would wrongly refuse it.', 'Goal test in a search.'),
      N(36, 'Returns the current second.', 'All earlier seconds were tried first, so this is the fewest.', 'Leaves the function with time.', 'Finishing the whole simulation first would give the same answer later.', 'Early exit when a breadth-first search hits its goal.'),
      N(38, 'Checks that the neighbour is dry land that stays dry this second.', 'Stepping onto water, or a cell that floods as you arrive, drowns you.', 'Reads the letter and the spread map.', 'Checking wet instead of spread would allow stepping into rising water.', 'Moving only into safe cells in a timed hazard.'),
      N(39, 'Marks the neighbour as reached.', 'It must not be added again from another cell.', 'Sets seen[y][x] to true.', 'Marking it later would add duplicates to next.', 'Recording a visited cell.'),
      N(40, 'Adds the neighbour to next second\'s frontier.', 'The walker can continue from here.', 'push appends the position.', 'Adding it to here would let it move twice in one second.', 'Growing the next BFS level.'),
      N(44, 'Makes this second\'s spread the current water.', 'The next second starts from the flooded map.', 'Assigns spread to wet.', 'Copying again is not needed; spread is rebuilt next pass.', 'Swapping simulation buffers.'),
      N(45, 'Makes the new cells the frontier.', 'Only they can lead to new cells next second.', 'Assigns next to here.', 'Keeping old cells too would repeat work.', 'Advancing to the next BFS level.'),
      N(47, 'Returns -1: D can never be reached.', 'No new cell could be reached, so the water or the stones cut D off.', 'The loop ended without finding D.', 'Throwing an error would not match the asked answer.', 'Reporting an impossible search.'),
    ],
    complexity: { time: 'O((m · n)²)', space: 'O(m · n)', reason: 'There can be up to m · n seconds, and each one rescans all m · n cells for the water. The maps take m · n cells each.' },
  },
  optimal: {
    name: 'Two breadth-first searches: flood times first, then the walk',
    idea: 'A multi-source BFS from every water cell gives the second each cell floods. A second BFS from S then walks the grid one second per level, entering a cell only if it is D or dry land that floods strictly later than the walker arrives.',
    watch: ['rows', 'cols', 'flood', 'time', 'queue', 'head', 'r', 'c', 'y', 'x'],
    listing: `function solve({ land }) {
  const rows = land.length;
  const cols = land[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const NEVER = 99;
  const flood = land.map((line) => line.map((ch) => (ch === '*' ? 0 : NEVER)));
  const time = land.map((line) => line.map(() => -1));
  let queue = land.flatMap((line, i) => line.flatMap((ch, j) => (ch === '*' ? [[i, j]] : [])));
  let head = 0;
  let r = 0;
  let c = 0;
  let y = 0;
  let x = 0;
  let dr = 0;
  let dc = 0;
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    for ([dr, dc] of dirs) {
      y = r + dr;
      x = c + dc;
      if (y >= 0 && y < rows && x >= 0 && x < cols && flood[y][x] === NEVER && (land[y][x] === '.' || land[y][x] === 'S')) {
        flood[y][x] = flood[r][c] + 1;
        queue.push([y, x]);
      }
    }
  }
  queue = land.flatMap((line, i) => line.flatMap((ch, j) => (ch === 'S' ? [[i, j]] : [])));
  head = 0;
  [r, c] = queue[0];
  time[r][c] = 0;
  while (head < queue.length) {
    [r, c] = queue[head];
    head++;
    if (land[r][c] === 'D') {
      return time[r][c];
    }
    for ([dr, dc] of dirs) {
      y = r + dr;
      x = c + dc;
      if (y < 0 || y >= rows || x < 0 || x >= cols || time[y][x] !== -1) {
        continue;
      }
      if (land[y][x] === 'D' || (land[y][x] === '.' && flood[y][x] > time[r][c] + 1)) {
        time[y][x] = time[r][c] + 1;
        queue.push([y, x]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows.', 'Bounds checks need the grid\'s height.', 'land.length counts the row arrays.', 'Reading land.length in every check is noisier.', 'Caching grid dimensions before a search.'),
      N(3, 'Reads the number of columns.', 'Bounds checks need the grid\'s width.', 'Every row has the same length, so row 0 tells.', 'Per-row lengths matter only for ragged grids.', 'Caching grid dimensions before a search.'),
      N(4, 'Lists the four steps: down, up, right, left.', 'Both the water and the walker move to side-by-side cells.', 'Each pair is a row change and a column change.', 'Writing four neighbour checks by hand repeats code.', 'Four-direction grid movement.'),
      N(5, 'Names the "never floods" time, 99.', 'Stone, D and cells the water cannot reach never flood.', 'Any real flood time in a 5 × 5 grid is far below 99.', 'Infinity would print as null in the variables panel.', 'A sentinel for "unreached" in distance tables.'),
      N(6, 'Starts the flood-time table: 0 for water cells, NEVER elsewhere.', 'Water cells are wet from second 0; the BFS fills in the rest.', 'A map over the grid.', 'Storing times in a Map keyed by "r,c" works but is clumsier.', 'Distance tables for a multi-source BFS.'),
      N(7, 'Starts the arrival-time table at -1 everywhere.', '-1 means the walker has not reached the cell yet.', 'A map over the grid.', 'A separate seen table plus times would duplicate information.', 'Distance tables for a single-source BFS.'),
      N(8, 'Puts every water cell in the queue.', 'All water spreads at once, so the BFS starts from all of it together.', 'flatMap collects each * position in reading order.', 'One BFS per water cell would repeat work and need a minimum at the end.', 'Seeding a multi-source BFS.'),
      N(9, 'Points head at the front of the queue.', 'Reading by index avoids the cost of shift.', 'Starts at index 0 of the queue.', 'queue.shift() is O(length) per call in JavaScript arrays.', 'An array used as a queue.'),
      N(10, 'Declares r, the row of the cell being expanded.', 'Both searches read cells off the queue into r and c.', 'Assigned by destructuring below.', 'A const inside the loop would hide it from the trace.', 'Keeping a loop variable visible for tracing.'),
      N(11, 'Declares c, the column of the cell being expanded.', 'It pairs with r to name a cell.', 'Assigned by destructuring below.', 'Same reason as r.', 'Keeping a loop variable visible for tracing.'),
      N(12, 'Declares y, the row of a neighbour.', 'Each direction gives one neighbour.', 'Set from r plus a row change.', 'Inline r + dr would repeat the addition.', 'Naming a neighbour\'s position.'),
      N(13, 'Declares x, the column of a neighbour.', 'Each direction gives one neighbour.', 'Set from c plus a column change.', 'Inline c + dc would repeat the addition.', 'Naming a neighbour\'s position.'),
      N(14, 'Declares dr, the row change of a step.', 'The direction loops read it from dirs.', 'Assigned by destructuring.', 'Reading d[0] works too.', 'Unpacking a direction pair.'),
      N(15, 'Declares dc, the column change of a step.', 'The direction loops read it from dirs.', 'Assigned by destructuring.', 'Reading d[1] works too.', 'Unpacking a direction pair.'),
      N(16, 'Spreads the water while cells wait in the queue.', 'An empty queue means every reachable cell has its flood time.', 'Compares head with the queue length.', 'A while over a shrinking array with shift is slower.', 'The main loop of a BFS.'),
      N(17, 'Reads the next wet cell (r, c).', 'Cells leave the queue in order of flood time.', 'Array destructuring of the position at head.', 'Storing the time in the queue too would avoid reading flood[r][c].', 'Dequeuing in a BFS.'),
      N(18, 'Moves head past that cell.', 'It is now being expanded.', 'head grows by one.', 'shift would remove it at a higher cost.', 'Advancing an index-based queue.'),
      N(19, 'Tries each of the four directions from the wet cell.', 'Water flows into side-by-side cells.', 'Destructures each direction.', 'Diagonals are not part of this problem.', 'Four-direction expansion.'),
      N(20, 'Works out the neighbour\'s row.', 'It is the row the water would flow into.', 'Adds the row change dr to r.', 'Inline r + dr in the condition would repeat it.', 'Computing a neighbour position.'),
      N(21, 'Works out the neighbour\'s column.', 'It is the column the water would flow into.', 'Adds the column change dc to c.', 'Inline c + dc in the condition would repeat it.', 'Computing a neighbour position.'),
      N(22, 'Checks the neighbour is on the grid, not yet timed, and land the water can enter.', 'Water enters dry land and the start, never stone or the destination, and each cell is timed once.', 'Bounds first, then the NEVER test, then the letter.', 'Allowing D here would make the destination flood, which the problem forbids.', 'Filtering moves in a grid BFS.'),
      N(23, 'Records the neighbour\'s flood time: one second after this cell.', 'BFS order means this is the earliest the water can get there.', 'flood[r][c] + 1.', 'Taking a minimum is unnecessary; the first write is already the smallest.', 'Distance relaxation in an unweighted BFS.'),
      N(24, 'Queues the neighbour so the water spreads on from it.', 'It becomes a source of water one second later.', 'push appends the position.', 'Spreading recursively would not keep the time order.', 'Enqueuing in a BFS.'),
      N(28, 'Restarts the queue with only the start cell.', 'The second search is the walker\'s, from S.', 'flatMap finds the single S position.', 'Remembering S\'s position from the parser would also work.', 'Seeding a single-source BFS.'),
      N(29, 'Points head back at the front.', 'The new queue is read from its first entry.', 'Sets head back to 0.', 'A second head variable would also work.', 'Reusing an index-based queue.'),
      N(30, 'Reads the start position into r and c.', 'Its arrival time must be set before the search begins.', 'Destructures the first queue entry.', 'Hard-coding a loop to find S again would cost a scan.', 'Reading a seed position.'),
      N(31, 'Marks the start as reached at second 0.', 'The walker stands on S when the clock starts.', 'Writes 0 into the time table.', 'Leaving it at -1 would let a neighbour re-enter S.', 'Seeding distances in a BFS.'),
      N(32, 'Walks while cells wait in the queue.', 'An empty queue means every safe cell has been tried.', 'Compares head with the queue length.', 'Stopping at a fixed time bound would be less exact.', 'The main loop of a BFS.'),
      N(33, 'Reads the next reached cell (r, c).', 'Cells leave in order of arrival time.', 'Destructures the position at head.', 'Storing the time with the position works too.', 'Dequeuing in a BFS.'),
      N(34, 'Moves head past that cell.', 'It is now being expanded.', 'head grows by one.', 'shift would remove it at a higher cost.', 'Advancing an index-based queue.'),
      N(35, 'Checks whether this cell is the destination.', 'The first time D leaves the queue, its time is the smallest.', 'Compares the letter with D.', 'Checking when D is pushed gives the same time a little earlier.', 'Goal test in a BFS.'),
      N(36, 'Returns the second the walker reached D.', 'BFS reaches cells in order of time, so nothing earlier exists.', 'Reads the arrival time of D.', 'Continuing the search would only find later times.', 'Early exit when a BFS hits its goal.'),
      N(38, 'Tries each of the four directions from the walker\'s cell.', 'The walker must step to a side-by-side cell each second.', 'Destructures each direction.', 'Staying still is not allowed and never helps.', 'Four-direction expansion.'),
      N(39, 'Works out the neighbour\'s row.', 'It is the row the walker would step into.', 'Adds the row change dr to r.', 'Inline r + dr would repeat the addition.', 'Computing a neighbour position.'),
      N(40, 'Works out the neighbour\'s column.', 'It is the column the walker would step into.', 'Adds the column change dc to c.', 'Inline c + dc would repeat the addition.', 'Computing a neighbour position.'),
      N(41, 'Checks whether the neighbour is off the grid or already reached.', 'Neither can give an earlier arrival.', 'Bounds first, then the time table.', 'Checking bounds first keeps time[y] from being read off the grid.', 'Filtering moves in a grid BFS.'),
      N(42, 'Skips this direction.', 'It leads nowhere new.', 'continue moves to the next direction.', 'An else block would nest the rest deeper.', 'Early skip in a loop.'),
      N(44, 'Checks that the step is safe: D, or dry land that floods after the walker arrives.', 'Arriving at second t + 1 needs the cell to be dry at t + 1, so its flood time must be bigger.', 'Compares flood[y][x] with the arrival time time[r][c] + 1.', 'Using >= would let the walker step in as the water arrives, which drowns.', 'Time-dependent edges in a BFS.'),
      N(45, 'Records the arrival time at the neighbour.', 'One second after the current cell.', 'Writes time[r][c] + 1.', 'Taking a minimum is unnecessary in BFS order.', 'Distance relaxation in an unweighted BFS.'),
      N(46, 'Queues the neighbour so the walk continues from it.', 'From here the walker can go on next second.', 'push appends the position.', 'A stack would break the time order.', 'Enqueuing in a BFS.'),
      N(50, 'Returns -1: the walker can never reach D.', 'Every safe cell was tried and D was not among them.', 'The queue emptied without returning.', 'Returning the closest approach answers a different question.', 'Reporting an impossible search.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each BFS puts every cell in the queue at most once and looks at its four neighbours. The two time tables and the queue hold m · n entries.' },
  },
  teaching: {
    statement: 'You are given a grid of land. S is where you stand, D is where you must go, . is dry land, * is water and X is stone. Every second you must step to a side-by-side cell; then the water spreads into every dry cell next to water. You can never stand on water or stone, and you cannot step onto a cell that floods in that same second. The destination never floods. Return the fewest seconds to reach D, or -1 if it cannot be done.',
    inputFormat: 'land: rows of the letters S, D, ., * and X, one row per line, with exactly one S and one D.',
    outputFormat: 'One whole number: the fewest seconds to stand on D, or -1 when the water or the stones make it impossible.',
    intuition: 'The water ignores you, so the second each cell floods can be worked out first, with one BFS from all water cells together. Then you walk with a normal BFS, treating a dry cell as open only if you would arrive strictly before its flood second.',
    bruteForce: 'Simulate second by second: rescan the whole grid to spread the water, then step from every newly reached cell into cells that stay dry: O((m · n)²).',
    optimal: 'Multi-source BFS from the water for flood times, then a BFS from S that enters a cell only if it is D or floods later than the arrival: O(m · n).',
    edgeCases: [
      'No water at all → a plain shortest path, or -1 if stones block it.',
      'A cell that floods exactly when you would arrive is off limits.',
      'Water next to D cannot enter D, so D stays a safe last step.',
      'Water may cover S after you leave; that does not matter.',
    ],
    mistakes: [
      'Allowing a step onto a cell whose flood time equals the arrival time (>= instead of >).',
      'Letting the water spread into D.',
      'Running a separate BFS from each water cell instead of one from all of them.',
    ],
    hints: [
      'Does your path change when the water floods? Can you compute the flood times without knowing your path?',
      'When is it safe to be on a cell at second t?',
      'Which search gives the earliest flood time of every cell from many water sources at once?',
    ],
    interview: 'Separate the independent hazard from the walker: multi-source BFS for flood times, then BFS with the rule "arrival < flood time". State the strict inequality and that D never floods; both searches are O(m · n). Mention that waiting in place is not allowed and would not help.',
  },
  examples: [
    { name: 'Racing the water along the top', raw: { land: 'S...\n.XX.\n*..D' }, why: 'The bottom route floods at once, but the long way round stays dry just long enough: 5 seconds.' },
    { name: 'Cut off at the first step', raw: { land: 'S.*\nX.X\n..D' }, why: 'The only dry step from S floods in the very first second, so the walker is stuck: -1.' },
    { name: 'No water at all', raw: { land: 'S.X\n..D' }, why: 'Without water it is a plain shortest path around the stone: 3 seconds.' },
    { name: 'Water rising from below', raw: { land: 'S..\n.X.\n..D\n*..' }, why: 'The left path floods before the walker gets there; the right path around the stone is safe: 4 seconds.' },
  ],
  generate(rand) {
    const big = rand() < 0.4;
    const rows = randInt(rand, 2, big ? MAX_R : 3);
    const cols = randInt(rand, 2, big ? MAX_C : 4);
    const pick = (): string => {
      const p = rand();
      return p < 0.65 ? '.' : p < 0.85 ? 'X' : '*';
    };
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, pick));
    const s = randInt(rand, 0, rows * cols - 1);
    let d = randInt(rand, 0, rows * cols - 2);
    if (d >= s) d++;
    (g[Math.floor(s / cols)] as string[])[s % cols] = 'S';
    (g[Math.floor(d / cols)] as string[])[d % cols] = 'D';
    return { land: gridText(g).replace(/ /g, '') };
  },
});
