import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly path: string;
}

const MAX_LEN = 8;

const header = solveNote(
  'returns how many fence segments must get a gate so that every region the fence cuts the field into can reach every other',
  'path (the moves N, S, E and W, starting from the point 0,0)',
  'A plain function over one string; the fence is rebuilt from the moves.',
  'Planning doors in a floor plan drawn as one continuous wall line.',
);

const step = (c: string): [number, number] => (c === 'E' ? [1, 0] : c === 'W' ? [-1, 0] : c === 'N' ? [0, 1] : [0, -1]);

/** The fence on a doubled grid: corners on even cells, fence pieces between them, field cells on odd-odd cells. */
interface Frame {
  readonly x0: number;
  readonly yTop: number;
  readonly width: number;
  readonly height: number;
  readonly rowLabels: ReadonlyArray<string>;
  readonly colLabels: ReadonlyArray<string>;
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const frames = new Map<string, Frame>();

/** The padded box around the whole path, worked out once per path (the picture is drawn at every step). */
function frameOf(path: string): Frame {
  const known = frames.get(path);
  if (known !== undefined) return known;
  let px = 0;
  let py = 0;
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const c of path) {
    const [dx, dy] = step(c);
    px += dx;
    py += dy;
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  const x0 = minX - 1;
  const yTop = maxY + 1;
  const width = 2 * (maxX - minX + 2) + 1;
  const height = 2 * (maxY - minY + 2) + 1;
  const rowLabels = Array.from({ length: height }, (_, r): string => (r % 2 === 0 ? `y=${String(yTop - r / 2)}` : ''));
  const colLabels = Array.from({ length: width }, (_, c): string => (c % 2 === 0 ? `x=${String(x0 + c / 2)}` : ''));
  const f: Frame = { x0, yTop, width, height, rowLabels, colLabels };
  if (frames.size > 500) frames.clear();
  frames.set(path, f);
  return f;
}

function fencePicture(v: Readonly<Record<string, unknown>>, path: string): Viz {
  const { x0, yTop, width, height, rowLabels, colLabels } = frameOf(path);
  const cells: string[][] = [];
  const tones: Tone[][] = [];
  for (let r = 0; r < height; r++) {
    cells.push(new Array<string>(width).fill(''));
    tones.push(new Array<Tone>(width).fill('plain'));
  }
  const put = (r: number, c: number, text: string, tone: Tone): void => {
    const row = cells[r];
    const trow = tones[r];
    if (row === undefined || trow === undefined || c < 0 || c >= width) return;
    if (text !== '') row[c] = text;
    trow[c] = tone;
  };
  const built = v['fence'] instanceof Set ? (v['fence'] as Set<string>) : v['edges'] instanceof Set ? (v['edges'] as Set<string>) : new Set<string>();
  for (const key of built) {
    const [a, b] = key.slice(1).split(',').map(Number) as [number, number];
    if (key.startsWith('h')) put(2 * (yTop - b), 2 * (a - x0) + 1, '─', 'muted');
    else put(2 * (yTop - (b + 1)) + 1, 2 * (a - x0), '│', 'muted');
  }
  const seen = v['seen'] instanceof Set ? (v['seen'] as Set<string>) : new Set<string>();
  for (const key of seen) {
    const [a, b] = key.split(',').map(Number) as [number, number];
    put(2 * (yTop - (b + 1)) + 1, 2 * (a - x0) + 1, '·', 'done');
  }
  let current: [number, number] | null = null;
  if (typeof v['qx'] === 'number' && typeof v['qy'] === 'number' && seen.size > 0) {
    current = [2 * (yTop - (v['qy'] + 1)) + 1, 2 * (v['qx'] - x0) + 1];
    put(current[0], current[1], '·', 'on');
  }
  if (typeof v['x'] === 'number' && typeof v['y'] === 'number' && seen.size === 0) {
    current = [2 * (yTop - v['y']), 2 * (v['x'] - x0)];
    put(current[0], current[1], '●', 'on');
  }
  const originRow = cells[2 * yTop];
  if (originRow !== undefined && originRow[-2 * x0] === '') originRow[-2 * x0] = 'o';
  return gridViz(cells, {
    tones,
    current,
    rowLabels,
    colLabels,
    depsLabel: 'fence pieces (─ │), o = start, · = field square reached',
  });
}

export const minimumGatesToConnectAllRegions = problem<In, number>({
  id: 'minimum-gates-to-connect-all-regions',
  title: 'Minimum Gates to Connect All Regions',
  source: restCredit(1313, 'Minimum Gates to Connect All Regions', [
    tufPage('minimum-gates-to-connect-all-regions', 'Minimum Gates to Connect All Regions'),
  ]),
  family: 'graph',
  catalogueIds: ['t1313'],
  fields: [{ name: 'path', label: 'Moves', hint: `The letters N, S, E and W, 1 to ${String(MAX_LEN)} of them, e.g. ENWSSEN.` }],
  limits: `1–${String(MAX_LEN)} moves, each N, S, E or W. (The original allows 1,000 moves; eight keep the field small enough to flood square by square.)`,
  parse(raw): Parsed<In> {
    const p = word((raw['path'] ?? '').toUpperCase(), 'path', { min: 1, max: MAX_LEN, alphabet: /^[NSEW]+$/, describe: 'the letters N, S, E and W' });
    if (!p.ok) return p;
    return { ok: true, input: { path: p.input } };
  },
  oracle({ path }) {
    const walls = new Set<string>();
    let px = 0;
    let py = 0;
    const xs: number[] = [0];
    const ys: number[] = [0];
    for (const c of path) {
      const [dx, dy] = step(c);
      const a = `${String(px)}:${String(py)}`;
      const b = `${String(px + dx)}:${String(py + dy)}`;
      walls.add(a < b ? `${a}/${b}` : `${b}/${a}`);
      px += dx;
      py += dy;
      xs.push(px);
      ys.push(py);
    }
    const lx = Math.min(...xs) - 1;
    const hx = Math.max(...xs);
    const ly = Math.min(...ys) - 1;
    const hy = Math.max(...ys);
    const w = hx - lx + 1;
    const h = hy - ly + 1;
    const parent: number[] = Array.from({ length: w * h }, (_, k): number => k);
    const find = (k: number): number => {
      let r = k;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    const joined = (p1: string, p2: string): boolean => walls.has(p1 < p2 ? `${p1}/${p2}` : `${p2}/${p1}`);
    let groups = w * h;
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        const cx = lx + i;
        const cy = ly + j;
        if (i + 1 < w && !joined(`${String(cx + 1)}:${String(cy)}`, `${String(cx + 1)}:${String(cy + 1)}`)) {
          const r1 = find(i * h + j);
          const r2 = find((i + 1) * h + j);
          if (r1 !== r2) {
            parent[r1] = r2;
            groups--;
          }
        }
        if (j + 1 < h && !joined(`${String(cx)}:${String(cy + 1)}`, `${String(cx + 1)}:${String(cy + 1)}`)) {
          const r1 = find(i * h + j);
          const r2 = find(i * h + j + 1);
          if (r1 !== r2) {
            parent[r1] = r2;
            groups--;
          }
        }
      }
    }
    return groups - 1;
  },
  format: (o) => S(o),
  pic: (v, input) => fencePicture(v, input.path),
  brute: {
    name: 'Build the fence, then flood the field',
    idea: 'Walk the path and record every unit fence piece. Then cover a box of field squares one larger than the path on every side, and flood-fill it: a breadth-first search moves between neighbouring squares unless a fence piece lies between them. Each flood is one region (the outer ring is the outside). Connecting r regions needs r - 1 gates.',
    watch: ['fence', 'seen', 'x', 'y', 'nx', 'ny', 'box', 'regions', 'queue', 'qx', 'qy', 'ax', 'ay', 'c', 'cx', 'cy', 'mx', 'my', 'wall'],
    listing: `function solve({ path }) {
  const fence = new Set();
  const seen = new Set();
  let x = 0;
  let y = 0;
  let nx = 0;
  let ny = 0;
  let box = [0, 0, 0, 0];
  let regions = 0;
  let queue = [];
  let qx = 0;
  let qy = 0;
  let ax = 0;
  let ay = 0;
  for (const c of path) {
    nx = c === 'E' ? x + 1 : c === 'W' ? x - 1 : x;
    ny = c === 'N' ? y + 1 : c === 'S' ? y - 1 : y;
    fence.add(nx === x ? \`v\${x},\${Math.min(y, ny)}\` : \`h\${Math.min(x, nx)},\${y}\`);
    x = nx;
    y = ny;
    box = [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], y), Math.max(box[3], y)];
  }
  for (let cx = box[0] - 1; cx <= box[1]; cx++) {
    for (let cy = box[2] - 1; cy <= box[3]; cy++) {
      if (seen.has(\`\${cx},\${cy}\`)) continue;
      regions++;
      seen.add(\`\${cx},\${cy}\`);
      queue = [[cx, cy]];
      while (queue.length > 0) {
        [qx, qy] = queue.shift();
        for (const [mx, my, wall] of [[1, 0, \`v\${qx + 1},\${qy}\`], [-1, 0, \`v\${qx},\${qy}\`], [0, 1, \`h\${qx},\${qy + 1}\`], [0, -1, \`h\${qx},\${qy}\`]]) {
          ax = qx + mx;
          ay = qy + my;
          if (ax < box[0] - 1 || ax > box[1] || ay < box[2] - 1 || ay > box[3] || fence.has(wall) || seen.has(\`\${ax},\${ay}\`)) continue;
          seen.add(\`\${ax},\${ay}\`);
          queue.push([ax, ay]);
        }
      }
    }
  }
  return regions - 1;
}`,
    notes: [
      header,
      N(2, 'Opens an empty set of fence pieces.', 'Walking over the same piece twice must not count it twice.', 'Each piece is a text key: "h" + left end for a horizontal piece, "v" + lower end for a vertical one.', 'Storing both end points also works but needs them in a fixed order.', 'Storing grid edges in a set.'),
      N(3, 'Opens an empty set of field squares already reached.', 'Each square must be flooded once, by the region that owns it.', 'A square is named by its lower-left corner "cx,cy".', 'A 2D boolean array works with an offset for negative coordinates.', 'Visited sets for grid searches.'),
      N(4, 'Starts the walker at x = 0.', 'The path begins at the point 0,0.', 'x changes on E and W moves.', 'Keeping a list of points would also work but uses more memory.', 'Simulating a walk on a grid.'),
      N(5, 'Starts the walker at y = 0.', 'The path begins at the point 0,0.', 'y changes on N and S moves.', 'Keeping a list of points would also work but uses more memory.', 'Simulating a walk on a grid.'),
      N(6, 'Declares nx, the x the walker moves to next.', 'Each move needs the old and the new point to name the fence piece.', 'Declared once here and reused by every move.', 'A const inside the loop works the same; one shared name is easier to follow.', 'Keeping the previous and next position.'),
      N(7, 'Declares ny, the y the walker moves to next.', 'Each move needs the old and the new point to name the fence piece.', 'Declared once here and reused by every move.', 'A const inside the loop works the same; one shared name is easier to follow.', 'Keeping the previous and next position.'),
      N(8, 'Starts the bounding box at the single point 0,0.', 'The flood only needs the area around the fence, plus a margin.', 'box holds [smallest x, largest x, smallest y, largest y].', 'A fixed large field would work but floods many empty squares.', 'Limiting a search to the area that matters.'),
      N(9, 'Starts the region count at 0.', 'Each new flood found below is one more region.', 'regions grows by one per flood.', 'Using a union-find on squares would also count regions.', 'Counting connected components.'),
      N(10, 'Declares the queue of squares waiting to be flooded.', 'Breadth-first search handles squares in the order they were found.', 'An array of [cx, cy] pairs, used first in, first out; refilled for each flood.', 'A recursive depth-first flood works too but can grow the call stack.', 'Holding the frontier of a search.'),
      N(11, 'Declares qx, the column of the square being flooded.', 'Its four neighbours are worked out from it.', 'Set each time a square leaves the queue.', 'Reading queue[0][0] everywhere would be harder to follow.', 'Naming the current cell of a grid search.'),
      N(12, 'Declares qy, the row of the square being flooded.', 'Its four neighbours are worked out from it.', 'Set each time a square leaves the queue.', 'Reading queue[0][1] everywhere would be harder to follow.', 'Naming the current cell of a grid search.'),
      N(13, 'Declares ax, the column of the neighbour being tried.', 'Each of the four moves leads to a different neighbour.', 'Set for every move from the current square.', 'Storing whole neighbour squares in the move list would save it.', 'Neighbour coordinates in a grid search.'),
      N(14, 'Declares ay, the row of the neighbour being tried.', 'Each of the four moves leads to a different neighbour.', 'Set for every move from the current square.', 'Storing whole neighbour squares in the move list would save it.', 'Neighbour coordinates in a grid search.'),
      N(15, 'Takes each move c in order.', 'Every move adds one unit fence piece.', 'A for...of loop reads the letters of path one by one.', 'Indexing with path[i] works the same.', 'Replaying a list of moves.'),
      N(16, 'Works out the new x after the move.', 'E moves one step right, W one step left, N and S keep x.', 'A chained conditional picks the change for the letter.', 'A lookup object of steps per letter works too.', 'Turning direction letters into coordinates.'),
      N(17, 'Works out the new y after the move.', 'N moves one step up, S one step down, E and W keep y.', 'A chained conditional picks the change for the letter.', 'A lookup object of steps per letter works too.', 'Turning direction letters into coordinates.'),
      N(18, 'Records the fence piece just walked.', 'The same piece must get the same key whichever way it was walked.', 'Vertical pieces use the lower end, horizontal ones the left end.', 'Keying by "from → to" would store one piece twice.', 'Giving undirected edges one canonical name.'),
      N(19, 'Moves the walker to the new x.', 'The next move starts where this one ended.', 'x takes the value nx.', 'Updating x before building the key would lose the old end.', 'Advancing a simulated position.'),
      N(20, 'Moves the walker to the new y.', 'The next move starts where this one ended.', 'y takes the value ny.', 'Updating y before building the key would lose the old end.', 'Advancing a simulated position.'),
      N(21, 'Widens the bounding box to include the new point.', 'The flood must cover every square the fence could enclose.', 'Min and max of each side with the new x and y.', 'Computing the box after the walk would need the points stored.', 'Tracking the extent of a shape.'),
      N(23, 'Takes each column of squares cx in the box plus a margin.', 'The margin column is outside every fence, so it belongs to the outside region.', 'cx runs from one left of the box to its right edge (a square spans cx..cx+1).', 'Without the margin the outside could split into separate pieces.', 'Scanning every cell to start floods.'),
      N(24, 'Takes each row of squares cy in the box plus a margin.', 'Together with cx this visits every square in the padded box.', 'cy runs from one below the box to its top edge.', 'Without the margin the outside could split into separate pieces.', 'Scanning every cell to start floods.'),
      N(25, 'Skips a square that an earlier flood already reached.', 'It already belongs to a counted region.', 'continue moves to the next square.', 'Starting a flood here would count a region twice.', 'Finding the next unvisited cell.'),
      N(26, 'Counts a new region.', 'No earlier flood reached this square, so it starts a new region.', 'regions grows by one.', 'Counting after the flood gives the same number.', 'Counting connected components.'),
      N(27, 'Marks the starting square as reached.', 'It must not be added again by its neighbours.', 'Set.add with the square\'s key.', 'Marking when taken out of the queue would let it be queued twice.', 'Marking on enqueue in a breadth-first search.'),
      N(28, 'Fills the queue with just the starting square.', 'Breadth-first search spreads from it to every reachable square.', 'The previous flood left the queue empty, so it is simply replaced.', 'A recursive depth-first flood works too but can grow the call stack.', 'Starting a flood fill.'),
      N(29, 'Keeps flooding while squares wait in the queue.', 'An empty queue means the whole region has been reached.', 'Each pass handles one square.', 'A stack instead of a queue gives depth-first order, same result.', 'The main loop of a breadth-first search.'),
      N(30, 'Takes the oldest waiting square into qx, qy.', 'Its neighbours are tried next.', 'shift removes the first array item; the pair is unpacked into qx and qy.', 'An index pointer into the array avoids the cost of shift.', 'Dequeuing in a breadth-first search.'),
      N(31, 'Tries each of the four neighbours, with the fence piece between.', 'Moving to a neighbour crosses exactly one unit piece of the grid.', 'Each entry is [step in x, step in y, key of the piece crossed].', 'Checking the four directions in four separate ifs repeats code.', 'Grid moves that also name the edge they cross.'),
      N(32, 'Works out the neighbour\'s column ax.', 'It is the square being considered.', 'ax is qx plus the step mx.', 'Storing whole neighbour squares in the list would save this line.', 'Neighbour coordinates in a grid search.'),
      N(33, 'Works out the neighbour\'s row ay.', 'It is the square being considered.', 'ay is qy plus the step my.', 'Storing whole neighbour squares in the list would save this line.', 'Neighbour coordinates in a grid search.'),
      N(34, 'Skips a neighbour outside the box, behind a fence, or already reached.', 'Only open, new squares inside the padded box belong to this flood.', 'The tests stop at the first true one; fence.has checks the piece between.', 'Checking the fence of the target square instead would test the wrong piece.', 'Filtering moves in a grid search.'),
      N(35, 'Marks the neighbour as reached.', 'It must not be queued twice.', 'Set.add with its key.', 'Marking on dequeue allows duplicates in the queue.', 'Marking on enqueue.'),
      N(36, 'Puts the neighbour in the queue.', 'Its own neighbours must be tried later.', 'push adds to the back of the queue.', 'Visiting it right away would turn this into a depth-first search.', 'Enqueuing in a breadth-first search.'),
      N(41, 'Returns the number of regions minus one.', 'Each gate joins two regions; joining r regions into one needs r - 1 joins.', 'regions includes the outside region.', 'Returning regions itself would count the regions, not the gates.', 'Connecting components with the fewest links.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'The padded box can hold about (n/2 + 2)² squares for n moves, and the flood visits each once with four neighbour checks; the visited set has one entry per square.' },
  },
  optimal: {
    name: 'Count corners and fence pieces (Euler\'s formula)',
    idea: 'The fence is one connected drawing on the plane. For such a drawing, Euler\'s formula says corners - pieces + regions = 2, counting the outside as a region. So regions = pieces - corners + 2, and the gates needed are regions - 1 = pieces - corners + 1. Only the distinct points and distinct unit pieces have to be counted.',
    watch: ['points', 'edges', 'x', 'y', 'c', 'nx', 'ny'],
    listing: `function solve({ path }) {
  const points = new Set(['0,0']);
  const edges = new Set();
  let x = 0;
  let y = 0;
  for (const c of path) {
    const nx = c === 'E' ? x + 1 : c === 'W' ? x - 1 : x;
    const ny = c === 'N' ? y + 1 : c === 'S' ? y - 1 : y;
    edges.add(nx === x ? \`v\${x},\${Math.min(y, ny)}\` : \`h\${Math.min(x, nx)},\${y}\`);
    points.add(\`\${nx},\${ny}\`);
    x = nx;
    y = ny;
  }
  return edges.size - points.size + 1;
}`,
    notes: [
      header,
      N(2, 'Opens a set of distinct fence corners, holding the start 0,0.', 'Euler\'s formula needs the number of different points the fence touches.', 'A point is the text key "x,y"; the set ignores repeat visits.', 'A 2D array with an offset works but must be sized in advance.', 'Counting distinct grid points.'),
      N(3, 'Opens a set of distinct unit fence pieces.', 'Walking a piece twice must not count it twice.', 'Vertical pieces are keyed by their lower end, horizontal ones by their left end.', 'Keying by "from → to" would count one piece twice when walked back.', 'Counting distinct undirected edges.'),
      N(4, 'Starts the walker at x = 0.', 'The path begins at the point 0,0.', 'x changes on E and W moves.', 'Keeping a list of points is not needed; the sets hold what matters.', 'Simulating a walk on a grid.'),
      N(5, 'Starts the walker at y = 0.', 'The path begins at the point 0,0.', 'y changes on N and S moves.', 'Keeping a list of points is not needed; the sets hold what matters.', 'Simulating a walk on a grid.'),
      N(6, 'Takes each move c in order.', 'Every move adds one unit piece and reaches one point.', 'A for...of loop reads the letters of path one by one.', 'Indexing with path[i] works the same.', 'Replaying a list of moves.'),
      N(7, 'Works out the new x after the move.', 'E moves one step right, W one step left, N and S keep x.', 'A chained conditional picks the change for the letter.', 'A lookup object of steps per letter works too.', 'Turning direction letters into coordinates.'),
      N(8, 'Works out the new y after the move.', 'N moves one step up, S one step down, E and W keep y.', 'A chained conditional picks the change for the letter.', 'A lookup object of steps per letter works too.', 'Turning direction letters into coordinates.'),
      N(9, 'Adds the piece just walked to the set of pieces.', 'Every distinct piece is one edge in Euler\'s formula.', 'The same canonical key is produced whichever way the piece is walked.', 'Counting moves instead of distinct pieces overcounts retraced fence.', 'Giving undirected edges one canonical name.'),
      N(10, 'Adds the point reached to the set of corners.', 'Every distinct point is one vertex in Euler\'s formula.', 'Set.add ignores a point visited before.', 'Counting moves + 1 would overcount revisited points.', 'Counting distinct grid points.'),
      N(11, 'Moves the walker to the new x.', 'The next move starts where this one ended.', 'x takes the value nx.', 'Updating x before building the key would lose the old end.', 'Advancing a simulated position.'),
      N(12, 'Moves the walker to the new y.', 'The next move starts where this one ended.', 'y takes the value ny.', 'Updating y before building the key would lose the old end.', 'Advancing a simulated position.'),
      N(14, 'Returns pieces - corners + 1, the number of gates.', 'Regions = pieces - corners + 2 for one connected drawing; the gates are regions - 1.', 'Set.size gives each count directly.', 'Flooding the field gives the same number with far more work.', 'Using a formula instead of a search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the n moves with constant-time set insertions; the two sets hold at most n + 1 points and n pieces.' },
  },
  teaching: {
    statement: 'A fence is built by starting at the point 0,0 and walking a list of unit moves (N, S, E, W), laying fence along every step. The walk may cross itself, retrace old fence or come back to old points, so the fence can cut the field into several separate regions (the endless outside counts as one). A gate can be put in any unit piece of fence. Find the fewest gates so that every region can reach every other region.',
    inputFormat: 'path: a string of the letters N, S, E and W.',
    outputFormat: 'One number: the fewest gates needed.',
    intuition: 'One gate in a piece that separates two regions merges them, so with r regions you need exactly r - 1 gates. The work is counting regions. Because the fence is one connected drawing, Euler\'s formula ties regions to the counts of distinct points and distinct pieces.',
    bruteForce: 'Record the fence pieces, then flood-fill the squares of a box one larger than the path; each flood is a region: about O(n²) squares to visit.',
    optimal: 'Count distinct points V and distinct unit pieces E while walking. Regions = E - V + 2, so the answer is E - V + 1: O(n) time.',
    edgeCases: ['One move → a single piece encloses nothing: 0 gates.', 'Walking back and forth over the same piece (EWEW) encloses nothing: 0.', 'Retracing a closed loop does not create new regions: distinct pieces matter, not moves.', 'Two squares sharing a side make three regions (two squares and the outside): 2 gates.'],
    mistakes: ['Counting moves instead of distinct pieces, so retraced fence counts twice.', 'Forgetting the outside region (answer one too small) or counting gates as regions (one too big).', 'Flooding without a margin around the fence, which can split the outside into pieces.'],
    hints: ['If there are r regions, how many gates connect them all?', 'Is there a formula linking points, fence pieces and regions of a connected drawing?'],
    interview: 'First reduce to "count regions, answer regions - 1". The flood fill on a padded grid is the safe baseline; Euler\'s formula V - E + F = 2 for a connected planar drawing gives the O(n) answer. Mention that it needs the fence to be connected, which one continuous walk guarantees.',
  },
  examples: [
    { name: 'Two squares side by side', raw: { path: 'ENWSSEN' }, why: 'The walk closes a square above and one below the x axis: 3 regions with the outside, so 2 gates.' },
    { name: 'Back and forth', raw: { path: 'EWEW' }, why: 'Only one fence piece is ever built; nothing is enclosed, so 0 gates.' },
    { name: 'One move', raw: { path: 'S' }, why: 'The smallest input: a single piece of fence, no enclosed region.' },
    { name: 'Rectangle with a tail', raw: { path: 'NNESSWW' }, why: 'A 1-by-2 rectangle plus a dangling piece: the tail adds a point and a piece but no region, so 1 gate.' },
  ],
  generate(rand) {
    const shapes = ['NESW', 'ENWSSEN', 'NESWS', 'EWEW', 'WSEN'];
    if (rand() < 0.15) return { path: shapes[randInt(rand, 0, shapes.length - 1)] ?? 'NESW' };
    const n = rand() < 0.7 ? randInt(rand, 1, 3) : randInt(rand, 4, MAX_LEN);
    let path = '';
    for (let k = 0; k < n; k++) path += 'NSEW'[randInt(rand, 0, 3)] ?? 'N';
    return { path };
  },
});
