import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly grid: string[][];
}

const MAX_SIDE = 6;

const header = solveNote(
  'returns the most enemies one bomb can hit when it is placed on an empty cell',
  'grid, a list of rows of single characters W, E and 0',
  'A plain function is enough: the grid is only read and one number comes back.',
  'Grid questions where a cell scores whatever it can see along its row and column until a blocker.',
);

function parseGrid(raw: string | undefined): Parsed<string[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('grid', 'Enter at least one row made of W (wall), E (enemy) and 0 (empty), rows separated by new lines or semicolons.');
  const rows = text.split(/[;\n]+/).map((r) => r.replace(/[\s,]+/g, '').toUpperCase()).filter((r) => r.length > 0);
  if (rows.length === 0) return err('grid', 'Enter at least one row made of W, E and 0.');
  if (rows.length > MAX_SIDE) return err('grid', `${S(rows.length)} rows is over the limit of ${S(MAX_SIDE)}.`);
  const width = rows[0]?.length ?? 0;
  for (const [k, r] of rows.entries()) {
    if (!/^[WE0]+$/.test(r)) return err('grid', `Row ${S(k + 1)} may only contain W, E and 0.`);
    if (r.length !== width) return err('grid', `Row ${S(k + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > MAX_SIDE) return err('grid', `${S(width)} columns is over the limit of ${S(MAX_SIDE)}.`);
  return { ok: true, input: rows.map((r) => [...r]) };
}

const at = (v: Vars, k: string): number => (typeof v[k] === 'number' ? v[k] : -1);

function draw(v: Vars, input: In): Viz {
  const g = input.grid;
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const i = at(v, 'i');
  const j = at(v, 'j');
  const deps: [number, number][] = [];
  const r = at(v, 'r');
  const c = at(v, 'c');
  const k = at(v, 'k');
  if (i >= 0 && i < m && r >= 0 && r < m && j >= 0 && j < n) deps.push([r, j]);
  if (i >= 0 && i < m && c >= 0 && c < n) deps.push([i, c]);
  if (k >= 0 && i >= 0 && i < m && j >= 0 && j < n) {
    if (k < n) deps.push([i, k]);
    if (k < m) deps.push([k, j]);
  }
  const tones = g.map((row) => row.map((ch) => (ch === 'W' ? ('muted' as const) : ch === 'E' ? ('on' as const) : ('plain' as const))));
  return gridViz(g, {
    tones,
    current: i >= 0 && i < m && j >= 0 && j < n ? [i, j] : null,
    deps,
    depsLabel: 'cells being scanned for enemies',
  });
}

export const bombEnemy = problem<In, number>({
  id: 'bomb-enemy',
  title: 'Bomb Enemy',
  source: restCredit(456, 'Bomb Enemy', [tufPage('bomb-enemy', 'Bomb Enemy'), doocs(361, 'Bomb Enemy'), leetcode('bomb-enemy', 361, 'Bomb Enemy')]),
  family: 'dp',
  catalogueIds: ['t0456'],
  fields: [{ name: 'grid', label: 'Grid', hint: `One row per line (or separated by ;), using W for a wall, E for an enemy and 0 for an empty cell. Up to ${S(MAX_SIDE)} × ${S(MAX_SIDE)}.` }],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns of W, E and 0. (The original allows 500 × 500; six by six keeps every scan readable.)`,
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['grid']);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  oracle({ grid }) {
    const enemies: [number, number][] = [];
    grid.forEach((row, a) => row.forEach((ch, b) => { if (ch === 'E') enemies.push([a, b]); }));
    let top = 0;
    grid.forEach((row, a) => row.forEach((ch, b) => {
      if (ch !== '0') return;
      const hit = enemies.filter(([x, y]) => {
        if (x === a) return row.slice(Math.min(y, b), Math.max(y, b)).every((q) => q !== 'W');
        if (y === b) return grid.slice(Math.min(x, a), Math.max(x, a)).every((q) => q[b] !== 'W');
        return false;
      }).length;
      top = Math.max(top, hit);
    }));
    return top;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'From every empty cell, walk out in four directions',
    idea: 'For each empty cell, walk up, down, left and right until a wall or the edge, counting enemies on the way, and keep the biggest count. Each cell may walk a whole row and column, so the work is m · n · (m + n).',
    watch: ['i', 'j', 'r', 'c', 'kills', 'best'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let best = 0;
  let kills = 0;
  let r = -1;
  let c = -1;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (grid[i][j] !== '0') continue;
      kills = 0;
      for (r = i - 1; r >= 0 && grid[r][j] !== 'W'; r--) {
        if (grid[r][j] === 'E') kills++;
      }
      for (r = i + 1; r < m && grid[r][j] !== 'W'; r++) {
        if (grid[r][j] === 'E') kills++;
      }
      r = -1;
      for (c = j - 1; c >= 0 && grid[i][c] !== 'W'; c--) {
        if (grid[i][c] === 'E') kills++;
      }
      for (c = j + 1; c < n && grid[i][c] !== 'W'; c++) {
        if (grid[i][c] === 'E') kills++;
      }
      c = -1;
      best = Math.max(best, kills);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Every downward walk must stop at the bottom edge, row m - 1.', 'grid.length counts the rows of the grid.', 'Reading grid.length inside every loop works too but repeats the lookup.', 'Naming the sizes of a grid before scanning it.'),
      N(3, 'Reads the number of columns, n.', 'Every rightward walk must stop at the right edge, column n - 1.', 'The first row has the same width as every other row.', 'Rows of different widths are refused by the input parser.', 'Naming the sizes of a grid before scanning it.'),
      N(4, 'Starts best at 0, the answer when no cell can hit anything.', 'A grid with no empty cell, or no reachable enemy, must answer 0.', 'Any real count is at least 0, so it never loses to the start value.', 'Starting at -1 would wrongly answer -1 for a grid with no empty cell.', 'A running maximum with a safe floor.'),
      N(5, 'Declares kills, the count for the cell being tried.', 'It is reset for each empty cell and grows during the four walks.', 'Declared once before the loops so the picture can always read it.', 'A const inside the loop would hide it from the variable panel between cells.', 'Keeping per-candidate scores in one reusable variable.'),
      N(6, 'Declares r, the row the vertical walks are standing on.', 'The up and down walks move r while the column stays j.', '-1 means "not walking right now" and draws nothing.', 'Two separate loop variables would work but crowd the panel.', 'Reusing one cursor for several scans.'),
      N(7, 'Declares c, the column the sideways walks are standing on.', 'The left and right walks move c while the row stays i.', '-1 means "not walking right now".', 'Reusing r for columns too would make the picture ambiguous.', 'Reusing one cursor for several scans.'),
      N(8, 'Picks each row i in turn.', 'Every empty cell is a possible bomb site, wherever it is.', 'i runs from 0 to m - 1.', 'Scanning column by column instead visits the same cells in another order.', 'The outer loop of a full grid scan.'),
      N(9, 'Picks each column j of row i.', 'Together with i it names the cell being tried.', 'j runs from 0 to n - 1.', 'Collecting the empty cells first would need extra memory for no gain.', 'The inner loop of a full grid scan.'),
      N(10, 'Skips walls and enemies: a bomb can only go on an empty cell.', 'Only cells marked 0 may hold the bomb.', 'continue jumps to the next column when the cell is W or E.', 'Wrapping the rest in an if block works but nests deeper.', 'Filtering candidates before scoring them.'),
      N(11, 'Resets kills for this new bomb site.', 'The count of the previous cell must not leak into this one.', 'Sets kills back to 0.', 'Summing four separate walk results would also work.', 'Starting a fresh score for each candidate.'),
      N(12, 'Walks upward from the row above i, stopping at a wall or the top.', 'The blast travels up the column until something blocks it.', 'r starts at i - 1 and goes down to 0 while the cell is not W.', 'A while loop with the same test reads the same.', 'Ray casting from a cell until a blocker.'),
      N(13, 'Counts an enemy on the upward walk.', 'Every enemy the blast reaches is hit.', 'kills grows by one when the cell holds E; empty cells add nothing.', 'Counting walls here would be wrong: the walk already stops at them.', 'Tallying matches during a scan.'),
      N(15, 'Walks downward from the row below i, stopping at a wall or the bottom.', 'The blast also travels down the same column.', 'r starts at i + 1 and goes up to m - 1 while the cell is not W.', 'Walking the whole column and resetting at walls would count enemies the blast cannot reach.', 'Ray casting in the opposite direction.'),
      N(16, 'Counts an enemy on the downward walk.', 'Enemies below the bomb are hit too.', 'kills grows by one for each E passed.', 'A separate down counter would only be added up later.', 'Tallying matches during a scan.'),
      N(18, 'Parks r at -1 now that the vertical walks are done.', 'The picture stops showing a vertical cursor.', 'A plain assignment of the "not walking" value.', 'Leaving r on its last value would draw a stale cell.', 'Clearing a cursor after its scan ends.'),
      N(19, 'Walks left from the column before j, stopping at a wall or the edge.', 'The blast travels along the row as well as the column.', 'c starts at j - 1 and goes down to 0 while the cell is not W.', 'Scanning the row once and splitting it at walls is what the faster versions do.', 'Ray casting along a row.'),
      N(20, 'Counts an enemy on the leftward walk.', 'Enemies to the left are hit until a wall.', 'kills grows by one for each E.', 'Nothing simpler counts them.', 'Tallying matches during a scan.'),
      N(22, 'Walks right from the column after j, stopping at a wall or the edge.', 'The last of the four directions the blast travels.', 'c starts at j + 1 and goes up to n - 1 while the cell is not W.', 'Doing the four walks in another order gives the same total.', 'Ray casting along a row.'),
      N(23, 'Counts an enemy on the rightward walk.', 'Enemies to the right are hit until a wall.', 'kills grows by one for each E.', 'Nothing simpler counts them.', 'Tallying matches during a scan.'),
      N(25, 'Parks c at -1 now that the sideways walks are done.', 'The picture stops showing a horizontal cursor.', 'A plain assignment of the "not walking" value.', 'Leaving c on its last value would draw a stale cell.', 'Clearing a cursor after its scan ends.'),
      N(26, 'Keeps the larger of best and this cell\'s kills.', 'The answer is the best site over all empty cells.', 'Math.max returns the bigger of the two.', 'An if (kills > best) best = kills does the same.', 'Updating a running maximum.'),
      N(29, 'Returns the most enemies any one bomb can hit.', 'Every empty cell has been tried.', 'best stays 0 when no empty cell exists or none sees an enemy.', 'Returning the cell as well would answer "where", a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(m·n·(m + n))', space: 'O(1)', reason: 'Each of the m · n cells may walk its whole column (m cells) and row (n cells); only a few counters are kept.' },
  },
  better: {
    name: 'Two tables of wall-to-wall segment counts',
    idea: 'Every cell sits in one row segment and one column segment between walls, and a bomb there hits exactly the enemies of those two segments. A forward pass builds running counts; a backward pass copies each segment\'s total (held at its far end) back over the whole segment.',
    watch: ['i', 'j', 'row', 'col', 'best'],
    pic(v, input) {
      const g = input.grid;
      const row = Array.isArray(v['row']) ? (v['row'] as number[][]) : [];
      const col = Array.isArray(v['col']) ? (v['col'] as number[][]) : [];
      const cells = g.map((line, a) => line.map((ch, b) => (ch === 'W' ? 'W' : `${ch} ${S(row[a]?.[b] ?? 0)}|${S(col[a]?.[b] ?? 0)}`)));
      const tones = g.map((line) => line.map((ch) => (ch === 'W' ? ('muted' as const) : ch === 'E' ? ('on' as const) : ('plain' as const))));
      const i = at(v, 'i');
      const j = at(v, 'j');
      const ok = i >= 0 && i < g.length && j >= 0 && j < (g[0]?.length ?? 0);
      return gridViz(cells, { tones, current: ok ? [i, j] : null, deps: [], depsLabel: 'each cell shows row count | column count' });
    },
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const row = grid.map((line) => line.map(() => 0));
  const col = grid.map((line) => line.map(() => 0));
  let best = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (grid[i][j] === 'W') continue;
      row[i][j] = (j > 0 ? row[i][j - 1] : 0) + (grid[i][j] === 'E' ? 1 : 0);
      col[i][j] = (i > 0 ? col[i - 1][j] : 0) + (grid[i][j] === 'E' ? 1 : 0);
    }
  }
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (grid[i][j] === 'W') continue;
      if (j + 1 < n && grid[i][j + 1] !== 'W') row[i][j] = row[i][j + 1];
      if (i + 1 < m && grid[i + 1][j] !== 'W') col[i][j] = col[i + 1][j];
      if (grid[i][j] === '0') best = Math.max(best, row[i][j] + col[i][j]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Both passes run over every row, forwards and then backwards.', 'grid.length counts the rows.', 'Reading grid.length in each loop header works too.', 'Naming the sizes of a grid before scanning it.'),
      N(3, 'Reads the number of columns, n.', 'Both passes run over every column of each row.', 'The first row\'s length is every row\'s length.', 'Ragged rows are refused by the input parser.', 'Naming the sizes of a grid before scanning it.'),
      N(4, 'Makes the row table, all zeros, one slot per cell.', 'row[i][j] will end up as the enemies in the row segment holding (i, j).', 'grid.map with an inner map builds an m × n table of 0.', 'new Array(m).fill(new Array(n)) would share one row object for every row, a classic bug.', 'Allocating a dynamic-programming table the shape of the grid.'),
      N(5, 'Makes the column table, all zeros.', 'col[i][j] will end up as the enemies in the column segment holding (i, j).', 'The same m × n construction as the row table.', 'One table of pairs would also work but is harder to read.', 'A second table for the second direction.'),
      N(6, 'Starts best at 0.', 'With no empty cell, or no enemy in sight, the answer is 0.', 'Any real count is at least 0.', 'Starting at -1 would answer -1 for a grid of walls.', 'A running maximum with a safe floor.'),
      N(7, 'Forward pass: visits rows from top to bottom.', 'A column count may lean on the cell above, which must be done first.', 'i runs from 0 to m - 1.', 'Doing rows and columns in separate passes would also work.', 'A top-down fill of a grid table.'),
      N(8, 'Visits columns from left to right.', 'A row count may lean on the cell to the left, which must be done first.', 'j runs from 0 to n - 1.', 'Right-to-left would build suffix counts instead, equally valid.', 'A left-to-right fill of a grid table.'),
      N(9, 'Skips walls: they belong to no segment and stay at 0.', 'A zero in a wall cell restarts the count for the next segment.', 'continue moves on to the next column.', 'Writing 0 explicitly is the same, since the table started at 0.', 'Resetting a running count at a separator.'),
      N(10, 'Running row count: the left neighbour\'s count plus one if this cell is an enemy.', 'Within a segment the count grows from its left end to here.', 'A wall on the left reads as 0, so the count restarts.', 'Counting the whole row each time would be the brute force again.', 'A prefix sum that restarts at separators.'),
      N(11, 'Running column count: the count above plus one if this cell is an enemy.', 'The same running total, down the column.', 'A wall above reads as 0, so the count restarts.', 'A separate pass per column gives the same numbers.', 'A prefix sum that restarts at separators.'),
      N(14, 'Backward pass: visits rows from bottom to top.', 'Each segment\'s total now sits at its bottom end and must flow back up.', 'i runs from m - 1 down to 0.', 'A third and fourth pass, one per direction, would also work.', 'Spreading a segment total back over the segment.'),
      N(15, 'Visits columns from right to left.', 'Each row segment\'s total sits at its right end and must flow back left.', 'j runs from n - 1 down to 0.', 'Going left to right here would copy the wrong value.', 'The mirror of the forward pass.'),
      N(16, 'Skips walls again.', 'A wall ends a segment; nothing is copied into or across it.', 'continue moves on to the next column to the left.', 'Copying into walls would spoil the 0 they hold.', 'Respecting separators in a second pass.'),
      N(17, 'Copies the row total from the right neighbour if it is in the same segment.', 'The rightmost cell of a segment already holds the segment total.', 'Only when the right neighbour exists and is not a wall.', 'Storing a segment id per cell and a total per id is another way.', 'Propagating a final value back across a run.'),
      N(18, 'Copies the column total from the cell below if it is in the same segment.', 'The bottom cell of a column segment already holds its total.', 'Only when the cell below exists and is not a wall.', 'Doing columns in a separate loop gives the same result.', 'Propagating a final value back across a run.'),
      N(19, 'On an empty cell, scores row total plus column total.', 'Those are exactly the enemies a bomb here can reach.', 'The cell itself is empty, so it is never counted twice.', 'Scoring enemy cells as well would break the rule that bombs need an empty cell.', 'Reading the answer off completed tables.'),
      N(22, 'Returns the best score found.', 'Every empty cell was scored once its two totals were final.', 'best is 0 when no empty cell exists.', 'Returning the tables would show every cell\'s score.', 'The end of a table-based dynamic program.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Two passes over the grid with constant work per cell; the two tables hold one number per cell each.' },
  },
  optimal: {
    name: 'One pass, recounting a segment only where it starts',
    idea: 'Walk the grid row by row. When a row segment starts (left edge or a wall on the left), count its enemies once into rowHits; when a column segment starts (top edge or wall above), count it once into colHits[j]. Every empty cell then scores rowHits + colHits[j].',
    watch: ['i', 'j', 'k', 'rowHits', 'colHits', 'best'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const colHits = new Array(n).fill(0);
  let rowHits = 0;
  let best = 0;
  let k = -1;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (j === 0 || grid[i][j - 1] === 'W') {
        rowHits = 0;
        for (k = j; k < n && grid[i][k] !== 'W'; k++) {
          if (grid[i][k] === 'E') rowHits++;
        }
      }
      if (i === 0 || grid[i - 1][j] === 'W') {
        colHits[j] = 0;
        for (k = i; k < m && grid[k][j] !== 'W'; k++) {
          if (grid[k][j] === 'E') colHits[j]++;
        }
      }
      k = -1;
      if (grid[i][j] === '0') best = Math.max(best, rowHits + colHits[j]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'Column segment scans stop at the bottom edge.', 'grid.length counts the rows.', 'Reading it in the loop header works too.', 'Naming the sizes of a grid before scanning it.'),
      N(3, 'Reads the number of columns, n.', 'Row segment scans stop at the right edge, and colHits needs n slots.', 'The first row\'s length is every row\'s length.', 'Ragged rows are refused by the parser.', 'Naming the sizes of a grid before scanning it.'),
      N(4, 'Makes colHits: one count per column for its current segment.', 'A column segment spans many rows, so its count must survive between rows.', 'new Array(n).fill(0) gives n independent zeros.', 'A full m × n table would keep counts no one reads again.', 'Keeping only the state the next rows need.'),
      N(5, 'Declares rowHits, the enemy count of the current row segment.', 'Cells to the right in the same segment share this count.', 'One number is enough because rows are walked one at a time.', 'Keeping a whole row table would cost O(n) more for nothing.', 'A rolling value reused across a run.'),
      N(6, 'Starts best at 0.', 'A grid without a useful empty cell answers 0.', 'Any real score is at least 0.', 'Starting at -1 would answer -1 for a grid of walls.', 'A running maximum with a safe floor.'),
      N(7, 'Declares k, the cursor of the segment scans.', 'Both the row and column scans move it; -1 means "not scanning".', 'Declared before the loops so the panel can always read it.', 'Two cursors would work but crowd the panel.', 'Reusing one cursor for several scans.'),
      N(8, 'Visits rows from top to bottom.', 'A column segment is counted when its top cell is reached first.', 'i runs from 0 to m - 1.', 'Going bottom-up would need the segment test flipped to the row below.', 'A row-major sweep of a grid.'),
      N(9, 'Visits columns from left to right.', 'A row segment is counted when its leftmost cell is reached first.', 'j runs from 0 to n - 1.', 'Right-to-left works with the test flipped to the right neighbour.', 'A row-major sweep of a grid.'),
      N(10, 'Checks whether a new row segment starts here.', 'The left edge or a wall on the left begins a fresh stretch with its own enemies.', 'j === 0 covers the edge; grid[i][j - 1] === \'W\' covers a wall.', 'Recounting at every cell is the brute force; recounting only at starts is the saving.', 'Detecting the start of a run.'),
      N(11, 'Resets rowHits for the new segment.', 'The enemies of the previous segment are behind a wall.', 'Sets rowHits to 0 before counting.', 'Subtracting old enemies would be fiddly and error-prone.', 'Starting a fresh count for a run.'),
      N(12, 'Scans right from j to the next wall or the edge.', 'This stretch is exactly what a blast along the row can reach.', 'k runs from j while the cell is not W and k < n.', 'A while loop with the same test reads the same.', 'Measuring a run once, at its start.'),
      N(13, 'Counts an enemy in the row segment.', 'Every enemy in the stretch is hit from any empty cell inside it.', 'rowHits grows by one for each E.', 'Counting empty cells instead would answer a different question.', 'Tallying matches during a scan.'),
      N(16, 'Checks whether a new column segment starts here.', 'The top edge or a wall above begins a fresh vertical stretch.', 'i === 0 covers the edge; grid[i - 1][j] === \'W\' covers a wall.', 'Recounting every row would cost m times more.', 'Detecting the start of a run.'),
      N(17, 'Resets this column\'s count for the new segment.', 'Enemies above the wall cannot be reached from below it.', 'Sets colHits[j] to 0 before counting.', 'Keeping old counts would double-count across the wall.', 'Starting a fresh count for a run.'),
      N(18, 'Scans down from row i to the next wall or the bottom.', 'This stretch is what a blast along the column can reach.', 'k runs from i while the cell is not W and k < m.', 'Doing all columns up front would need a full table.', 'Measuring a run once, at its start.'),
      N(19, 'Counts an enemy in the column segment.', 'Every enemy in the stretch is hit from any empty cell inside it.', 'colHits[j] grows by one for each E.', 'A separate counter copied in afterwards adds a line for nothing.', 'Tallying matches during a scan.'),
      N(22, 'Parks k at -1 now that any scans for this cell are done.', 'The picture stops highlighting a scan.', 'A plain assignment of the "not scanning" value.', 'Leaving k on its last value would draw a stale cell.', 'Clearing a cursor after its scan ends.'),
      N(23, 'On an empty cell, scores its row segment plus its column segment.', 'Those are exactly the enemies a bomb here would hit.', 'rowHits + colHits[j], kept if larger than best.', 'Scoring E cells too would break the empty-cell rule.', 'Reading a score from cached run totals.'),
      N(26, 'Returns the best score found.', 'Every empty cell was scored with up-to-date segment counts.', 'best stays 0 when no empty cell exists.', 'Also returning the cell would answer "where to place it".', 'The end of a one-pass sweep.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(n)', reason: 'Each cell is scanned at most once by a row segment and once by a column segment, plus the sweep itself; only n column counts are kept.' },
  },
  teaching: {
    statement: 'A grid holds walls (W), enemies (E) and empty cells (0). You may drop one bomb on an empty cell. The blast spreads along the bomb\'s row and column in all four directions and hits every enemy until it meets a wall or the edge; walls stop it. Find the largest number of enemies a single bomb can hit.',
    inputFormat: 'grid: one or more equal-length rows, each a string of the characters W, E and 0.',
    outputFormat: 'One whole number: the most enemies one bomb can hit (0 if none can be hit).',
    intuition: 'Walls cut every row and column into segments. A bomb hits exactly the enemies of its own row segment and its own column segment, so each segment only needs counting once and every empty cell inside it can share that count.',
    bruteForce: 'From every empty cell walk out in four directions until a wall, counting enemies: O(m·n·(m + n)) time, O(1) memory.',
    optimal: 'Sweep row by row, recounting a row segment only at its start and a column segment only at its top, keeping n column counts: O(m·n) time, O(n) memory.',
    edgeCases: ['No empty cell at all → the answer is 0.', 'An empty cell boxed in by walls → it hits nothing.', 'A single cell grid → 0 whatever it holds.', 'An enemy behind a wall in the same row is not hit.'],
    mistakes: ['Letting the blast pass through walls.', 'Placing the bomb on an enemy cell.', 'Recounting the whole row at every cell, which is the slow version.', 'Forgetting to reset a column count when a wall starts a new segment.'],
    hints: ['Which enemies does a bomb hit? Think of the stretch between walls.', 'Two empty cells in the same row stretch share the same row count — can it be counted once?'],
    interview: 'Confirm that the bomb needs an empty cell and that walls stop it. Give the four-direction walk first, then explain segments and caching; mention the O(m·n) table version as the step before the O(n) memory one.',
  },
  examples: [
    { name: 'Walls split the rows and columns', raw: { grid: '0E00\nE0WE\n0EE0\nW0E0' }, why: 'Walls cut segments in both directions, so the best site must be found among different segment pairs.' },
    { name: 'Nothing to hit', raw: { grid: 'WWW\nW0W' }, why: 'The only empty cell is walled in, so the answer is 0.' },
    { name: 'Single enemy cell', raw: { grid: 'E' }, why: 'No empty cell exists, so no bomb can be placed: 0.' },
    { name: 'A wall shields one side', raw: { grid: 'E0WE\n0E0E' }, why: 'The enemy beyond the wall in the top row is out of reach from the left; the best cell (bottom-left) hits three.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const rows: string[] = [];
    for (let a = 0; a < m; a++) {
      let line = '';
      for (let b = 0; b < n; b++) {
        const x = rand();
        line += x < 0.2 ? 'W' : x < 0.5 ? 'E' : '0';
      }
      rows.push(line);
    }
    return { grid: rows.join('\n') };
  },
});
