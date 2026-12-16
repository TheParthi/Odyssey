import { bitGrid } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly mat: number[][];
}

const MAX_SIDE = 6;
const TITLE = 'Longest Line of Consecutive One in Matrix';
const SLUG = 'longest-line-of-consecutive-one-in-matrix';

const header = solveNote(
  'returns the length of the longest straight run of 1s across a row, down a column, or along either diagonal',
  'mat, a list of rows of 0s and 1s',
  'A plain function is enough: the matrix is only read and one number comes back.',
  'Grid questions about unbroken runs in several fixed directions, like checking a board game for a winning line.',
);

const at = (v: Vars, k: string): number => (typeof v[k] === 'number' ? v[k] : -1);

function drawWalk(v: Vars, input: In): Viz {
  const g = input.mat;
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const r = at(v, 'r');
  const c = at(v, 'c');
  const dr = at(v, 'dr');
  const dc = typeof v['dc'] === 'number' ? v['dc'] : 0;
  const len = Math.max(0, at(v, 'len'));
  const cur = r >= 0 && r < m && c >= 0 && c < n;
  const deps: [number, number][] = [];
  if (cur && dr >= 0) for (let s = 0; s < len; s++) deps.push([r + s * dr, c + s * dc]);
  return gridViz(
    g.map((row) => row.map((x) => S(x))),
    {
      tones: g.map((row) => row.map((x) => (x === 1 ? ('on' as const) : ('plain' as const)))),
      current: cur ? [r, c] : null,
      deps,
      depsLabel: 'the run of 1s walked so far from the outlined start cell',
    },
  );
}

function drawTables(v: Vars, input: In): Viz {
  const g = input.mat;
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const r = at(v, 'r');
  const c = at(v, 'c');
  const tabs = ['hor', 'ver', 'dia', 'anti'].map((k) => (Array.isArray(v[k]) ? (v[k] as number[][]) : null));
  const done = (a: number, b: number): boolean => r > a || (r === a && c > b);
  const top = (a: number, b: number): number => Math.max(0, ...tabs.map((t) => t?.[a]?.[b] ?? 0));
  const cells = g.map((row, a) => row.map((x, b) => (tabs[0] !== null && done(a, b) ? S(top(a, b)) : S(x))));
  const tones = g.map((row, a) => row.map((x, b) => (tabs[0] !== null && done(a, b) ? (x === 1 ? ('done' as const) : ('muted' as const)) : x === 1 ? ('on' as const) : ('plain' as const))));
  const cur = r >= 0 && r < m && c >= 0 && c < n;
  const deps: [number, number][] = [];
  if (cur) {
    if (c > 0) deps.push([r, c - 1]);
    if (r > 0) deps.push([r - 1, c]);
    if (r > 0 && c > 0) deps.push([r - 1, c - 1]);
    if (r > 0 && c + 1 < n) deps.push([r - 1, c + 1]);
  }
  return gridViz(cells, {
    tones,
    current: cur ? [r, c] : null,
    deps,
    depsLabel: 'left, up, up-left and up-right neighbours, whose runs this cell extends; finished cells show their longest run',
  });
}

function longestByLines(g: number[][]): number {
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const lines: string[] = [];
  for (let a = 0; a < m; a++) lines.push((g[a] ?? []).join(''));
  for (let b = 0; b < n; b++) lines.push(g.map((row) => S(row[b])).join(''));
  for (let s = -(m - 1); s < n; s++) {
    let d = '';
    let e = '';
    for (let a = 0; a < m; a++) {
      const b = a + s;
      if (b >= 0 && b < n) d += S(g[a]?.[b]);
      const b2 = s + m - 1 - a;
      if (b2 >= 0 && b2 < n) e += S(g[a]?.[b2]);
    }
    lines.push(d, e);
  }
  return Math.max(0, ...lines.flatMap((l) => l.split('0').map((p) => p.length)));
}

export const longestLineOfConsecutiveOneInMatrix = problem<In, number>({
  id: SLUG,
  title: TITLE,
  source: restCredit(622, TITLE, [tufPage(SLUG, TITLE), doocs(562, TITLE), leetcode(SLUG, 562, TITLE)]),
  family: 'dp',
  catalogueIds: ['t0622'],
  fields: [{ name: 'mat', label: 'Matrix', hint: `One row per line, each a run of 0s and 1s (spaces or commas allowed). Up to ${S(MAX_SIDE)} × ${S(MAX_SIDE)}.` }],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns of 0s and 1s. (The original allows up to 10,000 cells; six by six keeps every walk readable.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['mat'], 'mat', MAX_SIDE, MAX_SIDE);
    return g.ok ? { ok: true, input: { mat: g.input } } : g;
  },
  oracle({ mat }) {
    return longestByLines(mat);
  },
  format: (o) => S(o),
  pic: drawTables,
  brute: {
    name: 'Walk from every cell in four directions',
    idea: 'From every cell, walk right, down, down-right and down-left for as long as the cells hold 1, and keep the longest walk. Every line has a first cell, so walking forward from every start finds every run.',
    watch: ['r', 'c', 'd', 'dr', 'dc', 'len', 'best'],
    pic: drawWalk,
    listing: `function solve({ mat }) {
  const m = mat.length;
  const n = mat[0].length;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let best = 0;
  let r = 0;
  let c = 0;
  let d = 0;
  let dr = 0;
  let dc = 0;
  let len = 0;
  for (r = 0; r < m; r++) {
    for (c = 0; c < n; c++) {
      for (d = 0; d < 4; d++) {
        dr = dirs[d][0];
        dc = dirs[d][1];
        len = 0;
        while (r + len * dr < m && c + len * dc >= 0 && c + len * dc < n && mat[r + len * dr][c + len * dc] === 1) {
          len++;
        }
        best = Math.max(best, len);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'Walks must stop at the bottom edge.', 'Reads the outer array length once.', 'A short name keeps the bound checks readable.', 'Naming grid sizes before a search.'),
      N(3, 'Stores the number of columns as n.', 'Walks must stop at the left and right edges.', 'Every row has the same length, so row 0 is enough.', 'Reading mat[r].length each time gives the same number.', 'Naming grid sizes before a search.'),
      N(4, 'Lists the four directions as (row step, column step).', 'Right, down, down-right and down-left cover every kind of line once.', 'Each pair is added to the position once per step.', 'Also listing left, up and the other two would find every run twice.', 'Direction vectors for grid walks.'),
      N(5, 'Starts best, the longest run found, at 0.', 'A matrix of only 0s has no run at all.', 'A plain number that only grows.', 'Starting at 1 would be wrong for an all-zero matrix.', 'A running maximum that begins at the empty answer.'),
      N(6, 'Declares r, the start row.', 'Declaring it before the loop lets the picture follow it.', 'let, reused by the outer for loop.', 'A let in the for header would hide it between passes.', 'Loop counters that the trace has to watch.'),
      N(7, 'Declares c, the start column.', 'The picture outlines the start cell (r, c).', 'let, reused by the middle for loop.', 'Same choice as r.', 'Loop counters that the trace has to watch.'),
      N(8, 'Declares d, which of the four directions is being walked.', 'The trace shows which direction each walk takes.', 'let, reused by the inner for loop.', 'Same choice as r.', 'Loop counters that the trace has to watch.'),
      N(9, 'Declares dr, the row step of the current direction.', 'Naming the step keeps the walk condition readable.', 'let, set from dirs for each direction.', 'Writing dirs[d][0] inside the condition works but is hard to read.', 'Unpacking a direction vector.'),
      N(10, 'Declares dc, the column step of the current direction.', 'The down-left direction needs a negative column step.', 'let, set from dirs for each direction.', 'Same choice as dr.', 'Unpacking a direction vector.'),
      N(11, 'Declares len, the length of the current walk.', 'The walk grows it one cell at a time.', 'let, reset for every start and direction.', 'Moving a separate (row, column) pair works too.', 'A counter for an extend-while-true walk.'),
      N(12, 'Picks every start row.', 'A run may begin in any row.', 'r runs from 0 to m - 1.', 'Only starts are enumerated; the walk finds the end.', 'The outer loop of an all-starts search.'),
      N(13, 'Picks every start column.', 'A run may begin in any column.', 'c runs from 0 to n - 1.', 'Same as for rows.', 'The middle loop of an all-starts search.'),
      N(14, 'Tries each of the four directions from this cell.', 'The longest run may go any of the four ways.', 'd runs from 0 to 3.', 'Four copies of the walk would repeat the same code.', 'Looping over direction vectors.'),
      N(15, 'Reads the row step of direction d.', 'The walk adds it once per cell.', 'The first number of the pair.', 'Nothing simpler unpacks the pair.', 'Unpacking a direction vector.'),
      N(16, 'Reads the column step of direction d.', 'The walk adds it once per cell; it is -1 for down-left.', 'The second number of the pair.', 'Nothing simpler unpacks the pair.', 'Unpacking a direction vector.'),
      N(17, 'Resets the walk length for this start and direction.', 'Each walk is measured from scratch.', 'Sets len back to 0 before the walk.', 'Forgetting it carries over the previous walk.', 'Resetting a counter at the top of each attempt.'),
      N(18, 'Keeps walking while the next cell is inside the matrix and holds a 1.', 'A run ends at the edge or at the first 0.', 'Checks the bottom, left and right edges before reading the cell.', 'Reading the cell first could read outside the matrix.', 'Extend-while-true walk with bounds checks first.'),
      N(19, 'Counts one more 1 in this run.', 'The cell len steps away holds a 1.', 'len grows by one.', 'Collecting the cells would let the run be drawn, using more memory.', 'Growing a run during a walk.'),
      N(21, 'Keeps the longest run so far.', 'Only the longest walk matters for the answer.', 'Math.max of best and len.', 'An if comparison does the same.', 'Keeping a running maximum.'),
      N(25, 'Returns the longest run found.', 'Every start and every direction has been walked.', 'Returns the running maximum best.', 'Returning the direction too would be a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(m·n·max(m, n))', space: 'O(1)', reason: 'Each of the m·n cells starts four walks of up to max(m, n) cells; only a few counters are stored.' },
  },
  optimal: {
    name: 'Four run-length tables',
    idea: 'For each cell holding a 1, the run ending there in each direction is one more than the run ending at the previous cell in that direction: left for rows, above for columns, up-left for diagonals, up-right for anti-diagonals. Fill four tables in one top-to-bottom pass and keep the largest value.',
    watch: ['r', 'c', 'hor', 'ver', 'dia', 'anti', 'best'],
    listing: `function solve({ mat }) {
  const m = mat.length;
  const n = mat[0].length;
  const hor = Array.from({ length: m }, () => new Array(n).fill(0));
  const ver = Array.from({ length: m }, () => new Array(n).fill(0));
  const dia = Array.from({ length: m }, () => new Array(n).fill(0));
  const anti = Array.from({ length: m }, () => new Array(n).fill(0));
  let best = 0;
  let r = 0;
  let c = 0;
  for (r = 0; r < m; r++) {
    for (c = 0; c < n; c++) {
      if (mat[r][c] === 1) {
        hor[r][c] = c > 0 ? hor[r][c - 1] + 1 : 1;
        ver[r][c] = r > 0 ? ver[r - 1][c] + 1 : 1;
        dia[r][c] = r > 0 && c > 0 ? dia[r - 1][c - 1] + 1 : 1;
        anti[r][c] = r > 0 && c + 1 < n ? anti[r - 1][c + 1] + 1 : 1;
        best = Math.max(best, hor[r][c], ver[r][c], dia[r][c], anti[r][c]);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows as m.', 'The tables have one row per matrix row.', 'Reads the outer array length once.', 'A short name keeps the table setup readable.', 'Naming grid sizes before filling tables.'),
      N(3, 'Stores the number of columns as n.', 'The tables have one column per matrix column; the anti-diagonal needs the right edge.', 'Every row has the same length, so row 0 is enough.', 'Reading mat[r].length each time gives the same number.', 'Naming grid sizes before filling tables.'),
      N(4, 'Builds hor: the run of 1s ending at each cell, along its row.', 'A row run ending here continues the run ending just to the left.', 'Array.from makes m separate rows of n zeros.', 'Filling with one shared row would make every row the same object.', 'Setting up a run-length DP table.'),
      N(5, 'Builds ver: the run ending at each cell, down its column.', 'A column run ending here continues the run ending just above.', 'Same shape as hor, separate rows.', 'One table of four-number cells would hold the same data.', 'Setting up a run-length DP table.'),
      N(6, 'Builds dia: the run ending at each cell, along the down-right diagonal.', 'Such a run continues the run ending up-left of this cell.', 'Same shape as hor, separate rows.', 'Same choice as ver.', 'Setting up a run-length DP table.'),
      N(7, 'Builds anti: the run ending at each cell, along the down-left diagonal.', 'Such a run continues the run ending up-right of this cell.', 'Same shape as hor, separate rows.', 'Same choice as ver.', 'Setting up a run-length DP table.'),
      N(8, 'Starts best, the longest run seen, at 0.', 'A matrix of only 0s has no run.', 'A plain number that only grows.', 'Scanning the finished tables for their maximum is a second pass this avoids.', 'Tracking the answer while filling tables.'),
      N(9, 'Declares r, the row being filled.', 'Declaring it before the loop lets the picture follow it.', 'let, reused by the outer for loop.', 'A let in the for header would hide it between passes.', 'Loop counters that the trace has to watch.'),
      N(10, 'Declares c, the column being filled.', 'The picture outlines the current cell (r, c).', 'let, reused by the inner for loop.', 'Same choice as r.', 'Loop counters that the trace has to watch.'),
      N(11, 'Visits rows top to bottom.', 'Three of the four neighbours a cell needs are in the row above, already filled.', 'r runs from 0 to m - 1.', 'Bottom to top works if the directions are mirrored.', 'Row-major filling of grid tables.'),
      N(12, 'Visits columns left to right.', 'The left neighbour, needed by hor, is filled just before.', 'c runs from 0 to n - 1.', 'Right to left would leave hor\'s neighbour unfilled.', 'Row-major filling of grid tables.'),
      N(13, 'Checks whether this cell holds a 1.', 'A 0 ends every run through it, so all four tables stay 0 here.', 'Compares the cell with 1.', 'Writing 0s explicitly in an else branch is the same as the zero-filled tables.', 'Skipping cells that break a run.'),
      N(14, 'Row run: one more than the run to the left, or 1 at the left edge.', 'This 1 extends whatever row run ended just before it.', 'A conditional guards the edge column.', 'Padding the tables with a zero column would remove the guard.', 'Run-length DP: extend the neighbour\'s run.'),
      N(15, 'Column run: one more than the run above, or 1 in the top row.', 'This 1 extends whatever column run ended just above it.', 'A conditional guards the top row.', 'Same choice as the row run.', 'Run-length DP: extend the neighbour\'s run.'),
      N(16, 'Diagonal run: one more than the run up-left, or 1 at the top or left edge.', 'This 1 extends the down-right diagonal that ended up-left of it.', 'Both guards are needed for the up-left cell to exist.', 'Same choice as the row run.', 'Run-length DP along a diagonal.'),
      N(17, 'Anti-diagonal run: one more than the run up-right, or 1 at the top or right edge.', 'This 1 extends the down-left diagonal that ended up-right of it.', 'Checks the top row and the right edge before reading the up-right cell.', 'Filling right to left would not help: the neighbour is in the row above, already filled.', 'Run-length DP along an anti-diagonal.'),
      N(18, 'Keeps the longest of the four runs ending here, and of everything before.', 'Every run ends at some cell, so the largest cell value is the answer.', 'Math.max over best and the four new values.', 'One max per table works too, with more lines.', 'Tracking a maximum while filling tables.'),
      N(22, 'Returns the longest run found in any direction.', 'Every cell has been filled, so every run has been measured.', 'Returns the running maximum best.', 'Returning the four table maxima separately would answer a different question.', 'The end of a table fill.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each cell is filled once in constant time from at most four neighbours; the four tables hold m·n numbers each (keeping only the previous row would reduce this to O(n)).' },
  },
  teaching: {
    statement: 'You get a rectangular matrix of 0s and 1s. A line is a straight, unbroken run of 1s going across a row, down a column, along a diagonal (down-right) or along an anti-diagonal (down-left). Return the length of the longest such line, or 0 if the matrix has no 1 at all.',
    inputFormat: 'mat: m rows of n cells, each 0 or 1.',
    outputFormat: 'One whole number: the most 1s in a row along any of the four line directions.',
    intuition: 'Every run ends at some cell. The run ending at a cell, in a given direction, is the run ending at the previous cell in that direction plus one, or 0 if the cell is 0. Four small tables, filled top to bottom, give every run length in one pass.',
    bruteForce: 'From every cell, walk in each of the four directions while the cells are 1: O(m·n·max(m, n)).',
    optimal: 'Fill four run-length tables (row, column, diagonal, anti-diagonal) in one pass, each cell from one neighbour: O(m·n) time.',
    edgeCases: ['A single cell → 1 if it holds a 1, else 0.', 'No 1s anywhere → 0.', 'The longest line lies on the anti-diagonal, which is the direction most often forgotten.', 'A single row or a single column: only one direction can be longer than 1.'],
    mistakes: ['Forgetting the anti-diagonal, or reading its neighbour from up-left instead of up-right.', 'Reading neighbours outside the matrix at the edges.', 'Counting the total number of 1s in a row instead of the longest unbroken run.'],
    hints: ['If you knew the run ending at the cell to the left, how long is the row run ending here?', 'Which neighbour does a down-left diagonal come from?'],
    interview: 'Describe the four-direction walk, then the four DP tables. Mention that only the previous row of each table is needed, so memory drops to O(n) — a common follow-up.',
  },
  examples: [
    { name: 'Anti-diagonal wins', raw: { mat: '0001\n0110\n0100\n1001' }, why: 'The four 1s from the top-right corner to the bottom-left corner form the longest line: 4.' },
    { name: 'No ones', raw: { mat: '000\n000' }, why: 'Nothing to count, so the answer is 0 and no run table is ever written.' },
    { name: 'Single cell', raw: { mat: '1' }, why: 'The smallest matrix: one 1 is a line of length 1.' },
    { name: 'A row wins', raw: { mat: '11101\n01011' }, why: 'Three 1s across the top row beat the diagonal and column runs of 2.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const p = rand() < 0.5 ? 0.7 : 0.4;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(''));
    return { mat: rows.join('\n') };
  },
});
