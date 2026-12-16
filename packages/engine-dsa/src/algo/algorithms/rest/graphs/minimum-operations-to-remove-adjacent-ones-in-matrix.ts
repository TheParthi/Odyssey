import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { cellViz, gridText } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_R = 4;
const MAX_C = 4;
const MAX_ONES = 9;

const header = solveNote(
  'returns the fewest 1s that must be turned into 0s so that no two remaining 1s touch side by side',
  'grid, a small matrix of 0s and 1s',
  'A plain function is enough; the matching only needs two arrays and one helper.',
  'Breaking every conflict between neighbours with the fewest removals: guards, sensors, seats that must not touch.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function brutePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const ones = Array.isArray(v['ones']) ? (v['ones'] as Array<[number, number]>) : [];
  const mask = num(v['mask']);
  const flipped = new Set(mask === null ? [] : ones.flatMap(([r, c], x) => (((mask >> x) & 1) === 1 ? [`${S(r)},${S(c)}`] : [])));
  const r = num(v['r']);
  const c = num(v['c']);
  return cellViz(input.grid, {
    text: (val, y, x) => (flipped.has(`${S(y)},${S(x)}`) ? '×' : S(val)),
    tone: (val, y, x) => (val === 0 ? 'muted' : flipped.has(`${S(y)},${S(x)}`) ? 'off' : 'on'),
    current: mask === null && r !== null && c !== null && r < input.grid.length && c < (input.grid[0]?.length ?? 0) ? [r, c] : null,
    waiting: [],
    waitingLabel: '× = a 1 turned off in this subset',
  });
}

function matchPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const cols = input.grid[0]?.length ?? 1;
  const owner = Array.isArray(v['owner']) ? (v['owner'] as number[]) : [];
  const seen = Array.isArray(v['seen']) ? (v['seen'] as unknown[]) : [];
  const owners = new Set(owner.filter((o) => o >= 0));
  const cell = num(v['cell']);
  const next = num(v['next']);
  const at = (k: number): [number, number] => [Math.floor(k / cols), k % cols];
  return cellViz(input.grid, {
    text: (val, y, x) => {
      const k = y * cols + x;
      if (val === 0) return '0';
      const o = owner[k] ?? -1;
      return o >= 0 ? `1↔${S(Math.floor(o / cols))},${S(o % cols)}` : '1';
    },
    tone: (val, y, x) => {
      const k = y * cols + x;
      if (val === 0) return 'muted';
      if ((owner[k] ?? -1) >= 0 || owners.has(k)) return 'done';
      return seen[k] === true ? 'on' : 'plain';
    },
    current: cell !== null && cell >= 0 && cell < input.grid.length * cols ? at(cell) : null,
    waiting: next !== null && next >= 0 && next < input.grid.length * cols ? [at(next)] : [],
    waitingLabel: 'neighbour being tried',
  });
}

function countOnes(g: ReadonlyArray<ReadonlyArray<number>>): number {
  return g.reduce((s, row) => s + row.filter((x) => x === 1).length, 0);
}

export const minimumOperationsToRemoveAdjacentOnesInMatrix = problem<In, number>({
  id: 'minimum-operations-to-remove-adjacent-ones-in-matrix',
  title: 'Minimum Operations to Remove Adjacent Ones in Matrix',
  source: restCredit(675, 'Minimum Operations to Remove Adjacent Ones in Matrix', [
    tufPage('minimum-operations-to-remove-adjacent-ones-in-matrix', 'Minimum Operations to Remove Adjacent Ones in Matrix'),
    doocs(2123, 'Minimum Operations to Remove Adjacent Ones in Matrix'),
    leetcode('minimum-operations-to-remove-adjacent-ones-in-matrix', 2123, 'Minimum Operations to Remove Adjacent Ones in Matrix'),
  ]),
  family: 'graph',
  catalogueIds: ['t0675'],
  fields: [
    { name: 'grid', label: 'Grid', hint: `Rows of 0s and 1s, one row per line, up to ${S(MAX_R)} × ${S(MAX_C)}, with at most ${S(MAX_ONES)} ones.`, multiline: true },
  ],
  limits: `Up to ${S(MAX_R)} × ${S(MAX_C)} cells with at most ${S(MAX_ONES)} ones. (The original allows 300 × 300; the cap on ones keeps the subset search within the step budget.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_R, MAX_C);
    if (!g.ok) return g;
    const ones = countOnes(g.input);
    if (ones > MAX_ONES) return err('grid', `${S(ones)} ones is over the limit of ${S(MAX_ONES)}; turn some into 0s.`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const cells: Array<[number, number]> = [];
    grid.forEach((row, r) => row.forEach((x, c) => { if (x === 1) cells.push([r, c]); }));
    const links: Array<[number, number]> = [];
    for (let a = 0; a < cells.length; a++) {
      for (let b = a + 1; b < cells.length; b++) {
        const [ra, ca] = cells[a] as [number, number];
        const [rb, cb] = cells[b] as [number, number];
        if (Math.abs(ra - rb) + Math.abs(ca - cb) === 1) links.push([a, b]);
      }
    }
    const cover = (gone: ReadonlySet<number>): number => {
      const open = links.find(([a, b]) => !gone.has(a) && !gone.has(b));
      if (open === undefined) return 0;
      return 1 + Math.min(cover(new Set([...gone, open[0]])), cover(new Set([...gone, open[1]])));
    };
    return cover(new Set());
  },
  format: (o) => S(o),
  pic: matchPic,
  brute: {
    name: 'Try every set of 1s to turn off',
    idea: 'List the 1s and the touching pairs among them. Try every subset of 1s to switch off (a bitmask); a subset works when every touching pair loses at least one of its two cells. Keep the smallest subset that works.',
    watch: ['r', 'c', 'ones', 'i', 'j', 'pairs', 'mask', 'size', 'ok', 'best'],
    pic: brutePic,
    listing: `function solve({ grid }) {
  const ones = [];
  let r = 0;
  let c = 0;
  for (r = 0; r < grid.length; r++) {
    for (c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === 1) {
        ones.push([r, c]);
      }
    }
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  for (i = 0; i < ones.length; i++) {
    for (j = i + 1; j < ones.length; j++) {
      if (Math.abs(ones[i][0] - ones[j][0]) + Math.abs(ones[i][1] - ones[j][1]) === 1) {
        pairs.push([i, j]);
      }
    }
  }
  let best = ones.length;
  let mask = 0;
  let size = 0;
  let ok = false;
  for (mask = 0; mask < (1 << ones.length); mask++) {
    size = ones.filter((_, x) => ((mask >> x) & 1) === 1).length;
    if (size >= best) {
      continue;
    }
    ok = pairs.every(([x, y]) => ((mask >> x) & 1) === 1 || ((mask >> y) & 1) === 1);
    if (ok) {
      best = size;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the list of positions that hold a 1.', 'Only 1s can be switched off, so the search works on them alone.', 'Each entry will be a [row, column] pair.', 'Working on all cells would multiply the subsets for nothing.', 'Collecting the interesting items before a search.'),
      N(3, 'Declares r, the row being scanned.', 'Declared before the loop so the trace can show it.', 'Counts rows from 0.', 'let r inside the for header also works.', 'Scanning a grid row by row.'),
      N(4, 'Declares c, the column being scanned.', 'Same reason as r.', 'Counts columns from 0.', 'let c inside the for header also works.', 'Scanning a grid row by row.'),
      N(5, 'Walks every row of the grid.', 'Every 1 must be found, wherever it is.', 'r runs from 0 to the last row.', 'Reading the grid as one flat list would work too.', 'Full scan of a matrix.'),
      N(6, 'Walks every column of the row.', 'Together with the row loop, this visits each cell once.', 'c runs from 0 to the last column.', 'All rows have the same width, so grid[0].length is safe.', 'Full scan of a matrix.'),
      N(7, 'Checks whether this cell holds a 1.', 'Only 1s take part in conflicts.', 'Compares the cell with 1.', 'Testing truthiness would also work for 0/1 values.', 'Filtering cells during a scan.'),
      N(8, 'Records the 1\'s position.', 'Its index in ones becomes its bit in the masks below.', 'push appends [r, c].', 'Storing r * cols + c would save memory but read worse.', 'Numbering the items of a subset search.'),
      N(12, 'Starts the list of touching pairs of 1s.', 'Each pair is a conflict that the chosen subset must break.', 'Each entry will be [index, index] into ones.', 'Rechecking neighbours for each subset would repeat this work many times.', 'Precomputing constraints before a search.'),
      N(13, 'Declares i, the first 1 of a pair.', 'Declared before the loop so the trace can show it.', 'An index into ones.', 'let i inside the for header also works.', 'Nested pair loops.'),
      N(14, 'Declares j, the second 1 of a pair.', 'Same reason as i.', 'An index into ones, always after i.', 'let j inside the for header also works.', 'Nested pair loops.'),
      N(15, 'Takes each 1 as the first of a pair.', 'Every pair of 1s must be checked once.', 'i runs over the indices of ones.', 'Checking only the right and down neighbours of each cell is faster.', 'All pairs of a small list.'),
      N(16, 'Takes each later 1 as the second of the pair.', 'Starting after i lists each pair once.', 'j runs from i + 1.', 'Starting from 0 would list every pair twice.', 'All pairs of a small list.'),
      N(17, 'Checks whether the two 1s sit side by side.', 'Only 1s sharing an edge conflict; diagonal ones do not.', 'Their row gap plus column gap equals 1 exactly for edge neighbours.', 'Comparing four directions explicitly is longer and says the same.', 'Detecting grid adjacency with the Manhattan distance.'),
      N(18, 'Records the touching pair.', 'Every subset will be tested against this list.', 'push appends [i, j].', 'An adjacency matrix would also work for so few 1s.', 'Building the conflict list.'),
      N(22, 'Starts best at the number of 1s.', 'Switching off every 1 always works, so the answer is never larger.', 'ones.length is that safe upper bound.', 'Infinity would work too but is a weaker start.', 'Running minimum with a known upper bound.'),
      N(23, 'Declares mask, the subset of 1s switched off.', 'Bit x of mask set means ones[x] becomes 0.', 'The for loop below counts it up.', 'A list of booleans per subset is clearer but much longer to build.', 'Bitmask enumeration of subsets.'),
      N(24, 'Declares size, how many 1s the subset switches off.', 'That count is the price of the subset.', 'Set from the mask each pass.', 'Counting bits by a loop would add many steps.', 'Measuring a candidate.'),
      N(25, 'Declares ok, whether the subset breaks every conflict.', 'Only a working subset may become the answer.', 'Set by a test over all pairs.', 'Checking inside the loop line by line would add many steps.', 'Validating a candidate.'),
      N(26, 'Tries every subset of the 1s.', 'The best answer is one of these subsets, so trying all of them finds it.', 'mask runs from 0 to 2^count - 1; 1 << count is 2^count.', 'Recursion choosing "keep / switch off" for each 1 gives the same subsets.', 'Exhaustive search over subsets.'),
      N(27, 'Counts how many 1s this subset switches off.', 'It is the number of operations this subset costs.', 'filter keeps the 1s whose bit is set; length counts them.', 'A popcount trick is shorter but less readable.', 'Measuring a bitmask.'),
      N(28, 'Checks whether this subset is already no better than the best.', 'A subset at least as large cannot improve the answer.', 'Compares size with best.', 'Testing it anyway would be correct, only slower.', 'Pruning in a brute-force search.'),
      N(29, 'Skips the subset without testing it.', 'It cannot lower the answer.', 'continue moves on to the next mask.', 'Nothing is lost by skipping.', 'Pruning in a brute-force search.'),
      N(31, 'Tests whether every touching pair loses at least one of its cells.', 'If some pair keeps both 1s, they still touch and the subset fails.', 'every checks each pair\'s two bits; one set bit is enough.', 'Rebuilding the grid and scanning it would be slower.', 'Checking a vertex cover.'),
      N(32, 'Checks whether the subset worked.', 'Only a working subset may become the answer.', 'Reads the flag just computed.', 'Merging this with the line above would hide the test result.', 'Accepting a valid candidate.'),
      N(33, 'Records the smaller working subset.', 'It is the cheapest fix found so far.', 'best becomes size.', 'Keeping the mask too would show which 1s to switch off.', 'Updating a running minimum.'),
      N(36, 'Returns the fewest operations.', 'Every subset has been tried.', 'best holds the smallest working size.', 'Returning the mask would answer which cells, not how many.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^k · (k + p))', space: 'O(k + p)', reason: 'k is the number of 1s and p the number of touching pairs; each of the 2^k subsets is counted and checked against every pair.' },
  },
  optimal: {
    name: 'Maximum matching on a chessboard colouring',
    idea: 'Colour the cells like a chessboard: touching cells always have different colours, so the conflicts form a bipartite graph. Switching off the fewest 1s that break every conflict is a minimum vertex cover, and in a bipartite graph that equals the size of a maximum matching (Kőnig\'s theorem). Find the matching with augmenting paths from each dark 1.',
    watch: ['owner', 'seen', 'cell', 'c', 'next', 'freed', 'found', 'matched'],
    listing: `function solve({ grid }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const owner = new Array(rows * cols).fill(-1);
  let seen = [];
  function augment(cell) {
    const c = cell % cols;
    let freed = false;
    for (const next of [cell + cols, cell - cols, c + 1 < cols ? cell + 1 : -1, c > 0 ? cell - 1 : -1]) {
      if (next < 0 || next >= rows * cols || grid[Math.floor(next / cols)][next % cols] !== 1 || seen[next]) {
        continue;
      }
      seen[next] = true;
      if (owner[next] === -1) {
        owner[next] = cell;
        return true;
      }
      freed = augment(owner[next]);
      if (freed) {
        owner[next] = cell;
        return true;
      }
    }
    return false;
  }
  let matched = 0;
  let found = false;
  let cell = 0;
  for (cell = 0; cell < rows * cols; cell++) {
    if (grid[Math.floor(cell / cols)][cell % cols] === 1 && (Math.floor(cell / cols) + (cell % cols)) % 2 === 0) {
      seen = new Array(rows * cols).fill(false);
      found = augment(cell);
      if (found) {
        matched += 1;
      }
    }
  }
  return matched;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows.', 'Cells are numbered row * cols + column, so both sizes are needed.', 'Reads grid.length once.', 'Recomputing it each time gives the same number.', 'Flattening a grid into cell numbers.'),
      N(3, 'Stores the number of columns.', 'It turns a cell number back into a row and a column.', 'All rows have this width.', 'Same reason as rows.', 'Flattening a grid into cell numbers.'),
      N(4, 'Starts owner: for each light cell, the dark cell matched to it, or -1.', 'The matching is stored from the light side, which is the side augmenting paths look up.', 'One slot per cell, all -1 (free).', 'A Map from cell to cell works too.', 'Storing a bipartite matching.'),
      N(5, 'Declares seen, the light cells already tried in the current search.', 'Without it one search could try the same cell forever.', 'Reset before each dark cell\'s search.', 'Keeping it across searches would wrongly block later paths.', 'Visited marks for augmenting-path search.'),
      N(6, 'Defines augment, which tries to match the dark cell given.', 'If every touching light cell is taken, it asks their partners to move elsewhere.', 'A depth-first search along an alternating path.', 'Hopcroft–Karp finds many paths at once; this one-at-a-time version is simpler.', 'Kuhn\'s algorithm for bipartite matching.'),
      N(7, 'Works out the column of the cell.', 'The left and right neighbours must stay in the same row.', 'cell % cols is the column.', 'Comparing rows of cell and neighbour also works.', 'Grid neighbours with flattened indices.'),
      N(8, 'Starts freed as false.', 'It records whether a neighbour\'s partner found another cell.', 'A local flag, set after the recursive call.', 'Using the call inside the if would hide its result from the trace.', 'Recording the result of a recursive call.'),
      N(9, 'Tries the four neighbours: down, up, right, left.', 'A dark cell can only be matched to a light 1 touching it.', 'Off-grid sideways moves become -1; up and down are checked by range below.', 'A list of [dr, dc] pairs is the more usual way to write directions.', 'Visiting grid neighbours.'),
      N(10, 'Checks whether this neighbour is unusable.', 'It must be inside the grid, hold a 1, and not be tried already in this search.', 'Four tests joined by ||; any one rules the neighbour out.', 'Separate ifs would say the same in more lines.', 'Filtering neighbours.'),
      N(11, 'Skips the unusable neighbour.', 'Nothing can be matched there.', 'continue goes to the next neighbour.', 'Nothing else needs doing for it.', 'Filtering neighbours.'),
      N(13, 'Marks the neighbour as tried in this search.', 'If its partner cannot move now, trying it again later in the same search will not help.', 'Sets its seen flag.', 'Marking after the recursive call could loop.', 'Visited marks in Kuhn\'s algorithm.'),
      N(14, 'Checks whether the neighbour is still free.', 'A free light 1 can be matched straight away.', 'owner is -1 for free cells.', 'Nothing simpler.', 'Finding the end of an augmenting path.'),
      N(15, 'Matches the neighbour to this cell.', 'It was free, so taking it grows the matching.', 'Writes the dark cell\'s number into owner.', 'Nothing simpler.', 'Growing a matching.'),
      N(16, 'Reports success to the caller.', 'The caller can now take the light cell this cell used to hold, if any.', 'Returns true to the caller.', 'Continuing would look for a path that is not needed.', 'Ending an augmenting path.'),
      N(18, 'Asks the neighbour\'s current partner to find another light cell.', 'If it can, the neighbour is freed for this cell and the matching grows by one.', 'A recursive call on owner[next].', 'Giving up here would miss the longer alternating paths.', 'The recursive step of Kuhn\'s algorithm.'),
      N(19, 'Checks whether the partner moved.', 'Only then is the neighbour free for this cell.', 'Reads the flag the call returned.', 'Nothing simpler.', 'Following an augmenting path back.'),
      N(20, 'Hands the neighbour to this cell.', 'Its old partner now holds a different light cell.', 'Overwrites owner[next].', 'Nothing simpler.', 'Flipping an augmenting path.'),
      N(21, 'Reports success up the chain.', 'Every cell on the alternating path has swapped partners.', 'Returns true to the caller.', 'Nothing simpler.', 'Ending an augmenting path.'),
      N(24, 'Reports that no partner could be found.', 'Every touching light 1 is taken by a cell that cannot move.', 'Returns false to the caller.', 'Throwing would be wrong: failing is normal.', 'A failed augmenting search.'),
      N(26, 'Starts the matching size at 0.', 'Each successful search adds one pair.', 'A plain counter.', 'Counting owner entries at the end gives the same number.', 'Size of a matching.'),
      N(27, 'Declares found, the result of the latest search.', 'Declared before the loop so the trace can show it.', 'Set by each augment call.', 'A const inside the loop would hide it.', 'Recording a function\'s result.'),
      N(28, 'Declares cell, the cell being scanned.', 'Declared before the loop so the trace can show it.', 'Counts flat cell numbers from 0.', 'let cell in the for header also works.', 'Scanning a flattened grid.'),
      N(29, 'Walks every cell of the grid.', 'Each dark 1 gets one chance to grow the matching.', 'cell runs from 0 to rows * cols - 1.', 'Two nested loops would say the same.', 'Main loop of Kuhn\'s algorithm.'),
      N(30, 'Checks whether this cell is a dark 1.', 'Searches start only from one side of the bipartite graph.', '(row + column) even is dark; the cell must also hold a 1.', 'Starting from both colours would count pairs twice.', 'Choosing the left side of a bipartite graph.'),
      N(31, 'Clears the tried marks for a fresh search.', 'A new search may use any light cell again.', 'A new array of false flags.', 'Using a search counter instead of booleans avoids the refill.', 'Resetting visited marks per search.'),
      N(32, 'Searches for a partner for this dark cell.', 'Success grows the matching by one.', 'Calls augment and keeps its answer.', 'Nothing simpler.', 'Running one augmenting search.'),
      N(33, 'Checks whether the search succeeded.', 'Only a success grows the matching.', 'Reads the flag that augment returned.', 'Nothing simpler.', 'Counting augmentations.'),
      N(34, 'Counts the new matched pair.', 'Each pair forces one switch-off, and the matching size is exactly the answer.', 'Adds 1 to matched.', 'Nothing simpler.', 'Counting augmentations.'),
      N(38, 'Returns the size of the maximum matching.', 'By Kőnig\'s theorem it equals the fewest 1s that break every conflict.', 'Returns matched.', 'Building the cover itself is possible but not asked for.', 'Min vertex cover = max matching in bipartite graphs.'),
    ],
    complexity: { time: 'O(V · E)', space: 'O(m · n)', reason: 'One augmenting search per dark 1 (V of them), each visiting up to every conflict edge E once; with at most 4 neighbours per cell this is about O((mn)²) in the worst case. owner and seen take one slot per cell.' },
  },
  teaching: {
    statement: 'You are given a matrix of 0s and 1s. In one operation you may change any single 1 into a 0. The matrix is settled when no 1 has another 1 directly above, below, left or right of it (diagonal neighbours are fine). Find the fewest operations that settle the matrix.',
    inputFormat: 'grid: rows of 0s and 1s, one row per line, all the same width.',
    outputFormat: 'One whole number: the least number of 1s that must be turned into 0s so no two 1s touch.',
    intuition: 'Treat each 1 as a node and each touching pair as an edge. You must remove at least one end of every edge: that is a vertex cover. On a chessboard colouring, touching cells always differ in colour, so the graph is bipartite, and in bipartite graphs the smallest vertex cover has exactly as many nodes as the largest matching.',
    bruteForce: 'Try every subset of 1s to switch off and keep the smallest one that leaves no touching pair: O(2^k) for k ones.',
    optimal: 'Build the bipartite conflict graph (dark cells against light cells) and find a maximum matching with augmenting paths (Kuhn), or faster with Hopcroft–Karp. The matching size is the answer.',
    edgeCases: ['No 1s at all: 0.', 'No two 1s touch already: 0.', 'A full block of 1s.', 'A single row or column: a simple path of 1s.', 'An augmenting path is needed: a greedy first match must be undone.'],
    mistakes: ['Greedily switching off the 1 with the most neighbours: it can overshoot.', 'Counting diagonal neighbours as touching.', 'Starting augmenting searches from both colours and double-counting.', 'Forgetting to reset the tried marks before each new search.'],
    hints: ['Draw an edge between every pair of touching 1s. What must happen to each edge?', 'Colour the grid like a chessboard. What do you notice about the two ends of every edge?', 'In a bipartite graph, what equals the smallest vertex cover?'],
    interview: 'Name the reduction out loud: conflicts form a bipartite graph via the chessboard colouring, the answer is a minimum vertex cover, and Kőnig\'s theorem makes it a maximum matching. Then code Kuhn\'s augmenting paths and mention Hopcroft–Karp for the 300 × 300 limit.',
  },
  examples: [
    { name: 'A match must move', raw: { grid: '1 1\n1 0\n1 0' }, why: 'The top-left 1 first takes the cell below it; the bottom 1 needs that cell too, so the top-left moves to its right neighbour. Matching 2, answer 2.' },
    { name: 'Full block', raw: { grid: '1 1 1\n1 1 1\n1 1 1' }, why: 'Nine 1s in a 3 × 3 block: the largest matching has 4 pairs, so 4 switch-offs (keep the 5 corner-and-centre cells).' },
    { name: 'Already settled', raw: { grid: '1 0 1\n0 1 0' }, why: 'Only diagonal neighbours, which do not count: 0 operations.' },
    { name: 'No ones', raw: { grid: '0 0\n0 0' }, why: 'Nothing to switch off: 0.' },
    { name: 'A bent line', raw: { grid: '1 1 1 1\n0 0 0 1' }, why: 'Five 1s form one bent chain of four touching pairs; switching off 2 of them breaks every pair.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, 1, MAX_C);
    const p = rand() * 0.8 + 0.1;
    let left = MAX_ONES;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => {
      if (left > 0 && rand() < p) {
        left -= 1;
        return 1;
      }
      return 0;
    }));
    return { grid: gridText(g) };
  },
});
