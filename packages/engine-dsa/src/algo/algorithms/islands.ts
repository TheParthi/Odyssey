import { bitGrid, randInt } from '../inputs.js';
import { gridViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit } from './sources.js';

interface In {
  readonly grid: number[][];
}

const listing = `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) continue;
      islands++;
      grid[r][c] = 2;
      const queue = [[r, c]];
      while (queue.length > 0) {
        const [y, x] = queue.shift();
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === 1) {
            grid[ny][nx] = 2;
            queue.push([ny, nx]);
          }
        }
      }
    }
  }
  return islands;
}`;

const S = String;

/** Odyssey counts 4-direction islands (LeetCode 200); the TakeUForward page also joins diagonals. */
const tufIslands8 = {
  label: 'TakeUForward practice page: "Number of islands" — related, not the same: it also joins land that touches diagonally (8 directions); Odyssey\'s version joins only up, down, left and right',
  url: 'https://takeuforward.org/practice/dsa/number-of-islands',
  relation: 'related' as const,
};

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Spread the smallest label until nothing changes',
  idea: 'Give every land cell its own label (its cell number). Sweep the map again and again; each land cell takes the smallest label of its land neighbours. When a whole sweep changes nothing, every island carries the label of its first cell, and the islands are the cells still holding their own label. A long winding island needs many sweeps, so this can cost O((R × C)²).',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const label = grid.map((row, r) => row.map((v, c) => (v === 1 ? r * cols + c : -1)));
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (label[r][c] === -1) continue;
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (y >= 0 && y < rows && x >= 0 && x < cols && label[y][x] !== -1 && label[y][x] < label[r][c]) {
            label[r][c] = label[y][x];
            changed = true;
          }
        }
      }
    }
  }
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (label[r][c] === r * cols + c) islands++;
    }
  }
  return islands;
}`,
  syntaxLines: [14, 15, 16, 17, 18, 23, 24, 26],
  notes: [
    N(1, 'Declares solve, which returns the number of islands.', 'The playground and the tests call solve with the map.', 'grid is an array of rows of 1 (land) and 0 (water); this version never writes into it.', 'Keeping labels in a separate table leaves the map as typed.', 'Region labelling in images and maps.'),
    N(2, 'Reads the size of the map.', 'Every neighbour must be checked against the edges.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length in every test.', 'Any grid algorithm.'),
    N(3, 'Gives every land cell its own label, its cell number r × cols + c; water gets -1.', 'At the start every land cell is its own little group.', 'Two nested map calls build a table the same shape as the map.', 'Cell numbers are unique and ordered, so "smallest label" is well defined.', 'Initial labels in connected-component labelling.'),
    N(4, 'Sets changed to true so the first sweep runs.', 'The loop below repeats until a sweep changes nothing.', 'A flag tested by the while loop.', 'A do...while loop would avoid the starting true.', 'Repeat-until-stable loops.'),
    N(5, 'Sweeps again while the last sweep changed some label.', 'An unchanged sweep means every label has settled.', 'The flag is reset at the start of each sweep.', 'This repetition is the cost: a winding island needs one sweep per bend.', 'Fixed-point iteration, relaxation passes, Bellman–Ford.'),
    N(6, 'Assumes this sweep will change nothing.', 'Any update below sets it back to true.', 'Resets the flag.', 'Counting updates would give the same signal.', 'Detecting that an iteration has converged.'),
    N(7, 'Walks the rows top to bottom.', 'Every land cell gets a chance to lower its label.', 'Together with the next line, a row-major sweep.', 'The order affects how many sweeps are needed, not the result.', 'Sweeping a grid.'),
    N(8, 'Walks the columns left to right.', 'Together with the row loop this reaches every cell.', 'rows × cols cells per sweep.', 'Nothing simpler.', 'Inner loop of a grid sweep.'),
    N(9, 'Skips water cells.', 'Water belongs to no island and has no label to lower.', 'continue moves to the next cell when the label is -1.', 'Nothing simpler.', 'Filtering cells in a sweep.'),
    N(10, 'Looks at the four cells beside this one.', 'Land connects only up, down, left and right.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Add the four diagonals for the 8-direction version of the problem.', 'Grid neighbour enumeration.'),
    N(11, 'Checks for a land neighbour inside the map whose label is smaller.', 'A smaller label belongs to the same island and must win.', 'Bounds first, then water, then the comparison, so nothing is read out of range.', 'Taking the minimum of all four first gives the same result in one write.', 'Label propagation, min-label spreading.'),
    N(12, 'Copies the smaller label onto this cell.', 'Labels only ever go down, towards the island\'s smallest cell number.', 'An assignment into the label table.', 'Nothing simpler.', 'Relaxation steps.'),
    N(13, 'Records that this sweep changed something.', 'Another sweep is needed, since the new label may spread further.', 'Sets the flag to true.', 'Nothing simpler.', 'Convergence flags.'),
    N(19, 'Starts the island count at zero.', 'Labels are settled; now count the islands.', 'A plain counter.', 'Nothing simpler.', 'Counting groups.'),
    N(20, 'Walks the rows again for the count.', 'Every cell must be checked once.', 'The same row-major order as the sweeps.', 'Nothing simpler.', 'Sweeping a grid.'),
    N(21, 'Walks the columns of that row.', 'Together with the row loop this reaches every cell.', 'rows × cols checks.', 'Nothing simpler.', 'Inner loop of a grid sweep.'),
    N(22, 'Counts the cells that still carry their own number.', 'Only the first cell of each island keeps its own label; every other cell took a smaller one.', 'Compares the label with r × cols + c; water (-1) never matches.', 'Collecting the distinct labels in a Set would give the same count.', 'Counting groups by their representative.'),
    N(25, 'Returns the number of islands.', 'Each island has exactly one cell that kept its own label.', 'The counter built above.', 'Nothing else to compute.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each sweep reads every cell and its four neighbours, and a winding island can need about one sweep per cell along its path; the label table is the size of the map.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const pic = (label: number[][], cur: [number, number] | null) =>
      gridViz(
        label.map((row) => row.map((v) => (v === -1 ? '·' : S(v)))),
        { tones: label.map((row, r) => row.map((v, c) => (v === -1 ? 'off' : v === r * cols + c ? 'on' : 'done'))), current: cur },
      );
    const blank = grid.map((row) => row.map(() => -1));
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(blank, null), [['rows', rows], ['cols', cols]]);
    const label = grid.map((row, r) => row.map((v, c) => (v === 1 ? r * cols + c : -1)));
    t.emit('label', 3, 'Every land cell starts with its own cell number as its label; water is -1.', pic(label, null), [['label', 'own numbers']]);
    let changed = true;
    t.emit('flag', 4, 'changed starts true so the first sweep runs.', pic(label, null), [['changed', true]]);
    let sweep = 0;
    for (;;) {
      t.emit('sweep', 5, changed ? `changed is true: run sweep ${S(sweep + 1)}.` : `Sweep ${S(sweep)} changed nothing: every label is settled.`, pic(label, null), [['changed', changed]]);
      if (!changed) break;
      sweep++;
      changed = false;
      t.emit('reset', 6, 'Assume this sweep changes nothing until a label drops.', pic(label, null), [['changed', false]]);
      for (let r = 0; r < rows; r++) {
        t.emit('row', 7, `Sweep ${S(sweep)}, row ${S(r)}.`, pic(label, null), [['r', r]]);
        t.emit('cols', 8, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(label, null), [['r', r]]);
        for (let c = 0; c < cols; c++) {
          const row = label[r] ?? [];
          if (row[c] === -1) {
            t.emit('skip', 9, `(${S(r)}, ${S(c)}) is water: skip it.`, pic(label, [r, c]), [['r', r], ['c', c]]);
            continue;
          }
          t.emit('land', 9, `(${S(r)}, ${S(c)}) is land with label ${S(row[c])}.`, pic(label, [r, c]), [['r', r], ['c', c]]);
          const before = row[c] ?? 0;
          const near = ([[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Array<[number, number]>);
          let any = false;
          for (const [y, x] of near) {
            const lv = y >= 0 && y < rows && x >= 0 && x < cols ? (label[y]?.[x] ?? -1) : -1;
            if (lv !== -1 && lv < (row[c] ?? 0)) {
              if (!any) t.emit('around', 10, `Look at the four neighbours of (${S(r)}, ${S(c)}).`, pic(label, [r, c]), [['label', before]]);
              any = true;
              t.emit('smaller', 11, `Neighbour (${S(y)}, ${S(x)}) is land with the smaller label ${S(lv)}.`, pic(label, [y, x]), [['y', y], ['x', x]]);
              row[c] = lv;
              t.emit('copy', 12, `(${S(r)}, ${S(c)}) takes label ${S(lv)}.`, pic(label, [r, c]), [['label', lv]]);
              changed = true;
              t.emit('changed', 13, 'A label dropped, so another sweep will be needed.', pic(label, [r, c]), [['changed', true]]);
            }
          }
          if (!any) t.emit('around', 10, `No land neighbour of (${S(r)}, ${S(c)}) has a label below ${S(before)}.`, pic(label, [r, c]), [['label', before]]);
        }
      }
    }
    let islands = 0;
    t.emit('init', 19, `Labels settled after ${S(sweep)} sweep(s). Count the cells that kept their own number.`, pic(label, null), [['islands', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 20, `Count in row ${S(r)}.`, pic(label, null), [['r', r]]);
      t.emit('cols', 21, `Check the ${S(cols)} cell(s) of row ${S(r)}.`, pic(label, null), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const v = label[r]?.[c] ?? -1;
        const own = v === r * cols + c;
        if (own) islands++;
        t.emit('check', 22, v === -1 ? `(${S(r)}, ${S(c)}) is water.` : own ? `(${S(r)}, ${S(c)}) kept its own label ${S(v)}: the first cell of island ${S(islands)}.` : `(${S(r)}, ${S(c)}) carries label ${S(v)}, an island already counted.`, pic(label, [r, c]), [['islands', islands]]);
      }
    }
    t.emit('return', 25, `${S(islands)} island(s).`, pic(label, null), [['islands', islands]]);
    return islands;
  },
};

export const islands: AlgorithmDef<In, number> = {
  id: 'islands',
  title: 'Number of islands',
  source: tufCredit(6, 'Number of islands', 382, [tufIslands8, leetcode('number-of-islands', 200, 'Number of Islands')]),
  family: 'graph',
  catalogueIds: [], // t0006 (TUF, 8 directions) is islands-8dir; this is the 4-direction LeetCode 200 version
  fields: [{ name: 'grid', label: 'Map', hint: 'One row per line, 1 for land and 0 for water. Up to 7 rows of 8.', multiline: true }],
  limits: '1–7 rows, 1–8 columns, every row the same width. (The original allows up to 300 × 300.)',
  optimalName: 'Scan, and flood each new island with a queue',
  approaches: [brute],
  parse(raw) {
    const grid = bitGrid(raw['grid'], 'grid', 7, 8);
    if (!grid.ok) return grid;
    return { ok: true, input: { grid: grid.input } };
  },
  run({ grid: input }, t) {
    // The listing marks visited land by writing 2 into the grid; the run does the same on its own
    // copy, so the input stays as typed for the independent check.
    const grid = input.map((row) => [...row]);
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const owner: Array<Array<number>> = grid.map((row) => row.map(() => 0));
    let count = 0;
    let queue: Array<[number, number]> = [];
    const pic = (cur: [number, number] | null): Viz =>
      gridViz(
        grid.map((row, r) => row.map((v, c) => (v === 0 ? '·' : v === 1 ? '1' : `#${String(owner[r]?.[c] ?? 0)}`))),
        {
          tones: grid.map((row) => row.map((v) => (v === 0 ? 'off' : v === 1 ? 'on' : 'done'))),
          current: cur,
          deps: queue.map(([y, x]) => [y, x] as const),
          depsLabel: 'waiting in the queue',
        },
      );
    t.emit('size', 2, `The map is ${String(rows)} × ${String(cols)}.`, pic(null), [['rows', rows], ['cols', cols]]);
    t.emit('init', 3, 'No islands found yet.', pic(null), [['islands', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 4, `Start scanning row ${String(r)}.`, pic(null), [['r', r], ['islands', count]]);
      for (let c = 0; c < cols; c++) {
        const v = grid[r]?.[c] ?? 0;
        t.emit('cell', 5, `Cell (${String(r)}, ${String(c)}) is ${v === 0 ? 'water' : v === 1 ? 'land nobody has visited' : `land already counted in island #${String(owner[r]?.[c] ?? 0)}`}.`, pic([r, c]), [['r', r], ['c', c]]);
        if (v !== 1) {
          t.emit('skip', 6, v === 0 ? 'Water: nothing to do.' : 'Already part of an island: skip it, or it would be counted twice.', pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        count++;
        t.emit('count', 7, `Unvisited land: this is the first cell of a new island, number ${String(count)}.`, pic([r, c]), [['islands', count]]);
        (grid[r] ?? [])[c] = 2;
        (owner[r] ?? [])[c] = count;
        t.emit('mark', 8, 'Mark it visited before exploring, so no path can queue it twice.', pic([r, c]), [['islands', count]]);
        queue = [[r, c]];
        t.emit('queue', 9, `Start a flood from (${String(r)}, ${String(c)}).`, pic([r, c]), [['queue', queue.length]]);
        while (queue.length > 0) {
          t.emit('check', 10, `${String(queue.length)} cell(s) of this island are waiting to have their neighbours checked.`, pic(null), [['queue', queue.length]]);
          const [y, x] = queue.shift() ?? [0, 0];
          t.emit('dequeue', 11, `Take (${String(y)}, ${String(x)}) from the front.`, pic([y, x]), [['y', y], ['x', x]]);
          const land = ([[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as Array<[number, number]>).filter(([ny, nx]) => ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny]?.[nx] === 1);
          t.emit('neighbours', 12, land.length === 0 ? 'Check its four neighbours (down, up, right, left): none is unvisited land.' : `Check its four neighbours (down, up, right, left): ${land.map(([a, b]) => `(${String(a)}, ${String(b)})`).join(', ')} unvisited land.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [ny, nx] of land) {
            t.emit('found', 13, `(${String(ny)}, ${String(nx)}) is inside the map and unvisited land: it belongs to island ${String(count)}.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            (grid[ny] ?? [])[nx] = 2;
            (owner[ny] ?? [])[nx] = count;
            t.emit('mark', 14, `Mark (${String(ny)}, ${String(nx)}) visited now, at the moment it is found.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            queue.push([ny, nx]);
            t.emit('enqueue', 15, `Queue (${String(ny)}, ${String(nx)}) to check its neighbours later.`, pic([ny, nx]), [['queue', queue.length]]);
          }
        }
      }
    }
    t.emit('done', 21, `Every cell was looked at. ${String(count)} island(s).`, pic(null), [['islands', count]]);
    return count;
  },
  oracle({ grid }) {
    // Union-find over land cells: count the cells that end up as their own root.
    const cols = grid[0]?.length ?? 0;
    const parent = new Map<number, number>();
    const find = (a: number): number => {
      let x = a;
      while (parent.get(x) !== x) x = parent.get(x) ?? x;
      return x;
    };
    grid.forEach((row, r) => row.forEach((v, c) => v === 1 && parent.set(r * cols + c, r * cols + c)));
    grid.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v !== 1) return;
        if (grid[r]?.[c + 1] === 1) parent.set(find(r * cols + c), find(r * cols + c + 1));
        if (grid[r + 1]?.[c] === 1) parent.set(find(r * cols + c), find((r + 1) * cols + c));
      }),
    );
    let roots = 0;
    for (const [k] of parent) if (find(k) === k) roots++;
    return roots;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [16, 17, 18, 19, 20, 22],
  notes: [
    { line: 1, what: 'Declares the function and takes the map.', why: 'The map is a grid of 1s (land) and 0s (water).', how: '`grid` is an array of rows. This version writes into it to mark visits.', choice: 'Marking in the grid saves a separate visited array; copy the grid first if the caller needs it unchanged.', when: 'Flood-fill on grids: islands, paint bucket, regions in images.' },
    { line: 2, what: 'Reads the size of the map.', why: 'Every neighbour must be checked against the edges.', how: 'All rows are the same width, so row 0 gives the column count.', choice: 'Caching the sizes in constants rather than reading `.length` in every check.', when: 'Any grid algorithm.' },
    { line: 3, what: 'Starts the island count at zero.', why: 'It goes up once per island, at the island’s first cell.', how: 'Incremented on line 7.', choice: 'Counting starts of floods: each flood covers exactly one island.', when: 'Counting connected components.' },
    { line: 4, what: 'Walks the rows top to bottom.', why: 'Every cell must be looked at, so no island is missed.', how: 'Together with line 5, a row-major scan.', choice: 'A plain scan; the order does not change the count.', when: 'Visiting every cell of a grid.' },
    { line: 5, what: 'Walks the columns left to right.', why: 'Together with line 4, this reaches every cell.', how: 'rows × cols cells in total.', choice: 'Row-major order matches how the grid is stored.', when: 'Inner loop of a grid scan.' },
    { line: 6, what: 'Skips cells that are not unvisited land.', why: 'Water is not an island; visited land already belongs to a counted island.', how: '`continue` jumps to the next cell. Visited land holds 2, so `!== 1` skips it.', choice: 'Using one marker value (2) for "visited land" lets one test do both jobs.', when: 'Filtering the start points of a search.' },
    { line: 7, what: 'Counts a new island.', why: 'Unvisited land reached by the scan cannot belong to any island seen so far — that flood would have marked it.', how: 'Adds one to the running count.', choice: 'Counting at the start of a flood rather than at the end.', when: 'Connected-component counting.' },
    { line: 8, what: 'Marks the first cell visited.', why: 'So it is never queued again by its own neighbours.', how: 'Writes 2 into the grid.', choice: 'Marking when a cell is queued, not when it is taken out: marking late lets the same cell be queued several times.', when: 'Every BFS: mark on enqueue.' },
    { line: 9, what: 'Starts a queue with that cell.', why: 'The flood spreads outward from it, nearest cells first.', how: 'Each queue entry is a `[row, column]` pair.', choice: 'Breadth-first with a queue; depth-first recursion is shorter to write but can overflow the call stack on a large island.', when: 'Flood-fill, and any shortest-steps search on a grid.' },
    { line: 10, what: 'Repeats while cells of this island are waiting.', why: 'When the queue is empty, the whole island has been marked.', how: 'Each land cell enters and leaves the queue once.', choice: 'Running each flood to completion before the scan moves on.', when: 'The main loop of any breadth-first search.' },
    { line: 11, what: 'Takes the oldest waiting cell.', why: 'Its neighbours are checked next.', how: '`shift` removes the front; destructuring names its row and column.', choice: '`shift` is O(n) on arrays; at grid sizes like this it does not matter, but a head index is faster for big grids.', when: 'Taking the next item in any BFS.' },
    { line: 12, what: 'Looks at the four cells beside it.', why: 'Land connects only up, down, left and right — not diagonally.', how: 'Builds the four neighbour coordinates.', choice: 'Four directions per the usual definition; add the four diagonals for 8-connectivity.', when: 'Grid neighbour enumeration.' },
    { line: 13, what: 'Keeps only neighbours that are inside the map and unvisited land.', why: 'Off-map coordinates do not exist; water and visited land are not part of this flood.', how: 'Bounds first, so `grid[ny][nx]` is never read out of range.', choice: 'Checking bounds before reading — the order of the `&&` matters.', when: 'Any grid neighbour test.' },
    { line: 14, what: 'Marks the neighbour visited.', why: 'So no other cell queues it again.', how: 'Writes 2 into that cell of the grid.', choice: 'Same as line 8: mark as soon as it is found.', when: 'Mark on enqueue.' },
    { line: 15, what: 'Queues the neighbour.', why: 'Its own neighbours must be checked too.', how: 'Added at the back.', choice: 'Queue for breadth-first; a stack here would make it depth-first with the same count.', when: 'Expanding a search.' },
    { line: 21, what: 'Returns the number of islands.', why: 'Every land cell was marked by exactly one flood, and each flood was counted once.', how: '0 for a map with no land.', choice: 'Returning the count only; return the sizes too if the question asks for the largest island.', when: 'End of component counting.' },
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'The scan looks at every cell once, and each land cell enters and leaves a queue once, checking four neighbours. The queue can hold up to R × C cells in the worst case.' },
  teaching: {
    statement: 'A map is a grid of land (1) and water (0). Land cells that touch up, down, left or right belong to the same island. Count the islands.',
    inputFormat: 'A grid of 0s and 1s, one row per line.',
    outputFormat: 'The number of islands.',
    intuition: 'Scan the map. The first time you step on land nobody has visited, you have found a new island: count it, then flood the whole island so you never count it again.',
    bruteForce: 'Give every land cell its own label, then sweep the map again and again, letting each land cell take the smallest label among its land neighbours, until a sweep changes nothing. Count the cells that kept their own label. Correct, but a winding island needs many sweeps. (Union-find over the land cells is another route, also O(R × C); Odyssey uses it to check the answers.)',
    optimal: 'Scan with a flood fill (BFS or DFS) from each unvisited land cell, marking every cell it reaches. Each cell is handled a constant number of times.',
    edgeCases: ['All water: the answer is 0.', 'All land: the whole map is one island.', 'Diagonal neighbours are separate islands.', 'A single row or a single column.'],
    mistakes: ['Marking cells visited when they are dequeued rather than queued, which queues the same cell many times.', 'Counting diagonal cells as connected.', 'Reading `grid[ny][nx]` before checking that `ny` is a valid row.'],
    hints: ['When you find unvisited land, what do you know about it?', 'How can you make sure the rest of that island is never counted again?', 'Which four cells can a land cell connect to?'],
    interview: 'Say "connected components on a grid", give the flood-fill, and ask whether diagonal cells connect: the TakeUForward version of this problem joins all 8 directions, which only changes the neighbour list. Mention the variants: largest island, perimeter, closed islands, and union-find when land is added over time.',
  },
  examples: [
    { name: 'Three islands', raw: { grid: '0 1 1 0 0\n0 1 0 0 1\n0 0 0 1 1\n1 0 0 0 0' }, why: 'An L of three at the top, a bent group of three on the right, and a lone cell in the corner.' },
    { name: 'Diagonals are separate', raw: { grid: '1 0 1\n0 1 0\n1 0 1' }, why: 'Five cells touch only at corners: five islands.' },
    { name: 'All water', raw: { grid: '0 0\n0 0' }, why: 'Every cell is skipped.' },
    { name: 'One winding island', raw: { grid: '1 1 1\n0 0 1\n1 1 1' }, why: 'The flood follows the bend; the scan later meets marked cells and skips them.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, 6);
    const cols = randInt(rand, 1, 7);
    return { grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < 0.45 ? '1' : '0')).join(' ')).join('\n') };
  },
};
