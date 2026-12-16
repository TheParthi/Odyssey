import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Query = [number, number, number, number];

interface In {
  readonly forest: string[];
  readonly queries: Query[];
}

const MAX_N = 6;
const MAX_Q = 5;
const INT = /^\d+$/;

const header = solveNote(
  'returns, for each rectangle query, how many trees (*) lie inside it',
  'forest (rows of * and .) and queries (a list of [r1, c1, r2, c2])',
  'A plain function fits: the grid and the queries are read and one list of counts comes back.',
  'Many rectangle-count questions on a fixed grid: images, maps, game boards.',
);

function parseForest(raw: string | undefined): Parsed<string[]> {
  const rows = (raw ?? '').split(/[\s,;]+/).filter((r) => r.length > 0);
  if (rows.length === 0) return err('forest', 'Enter the grid: one row per line, using * for a tree and . for empty ground.');
  if (rows.length > MAX_N) return err('forest', `${S(rows.length)} rows is over the limit of ${S(MAX_N)}.`);
  for (const [k, row] of rows.entries()) {
    if (!/^[*.]+$/.test(row)) return err('forest', `Row ${S(k + 1)} ("${row}") may only contain * and . characters.`);
    if (row.length !== rows.length) return err('forest', `Row ${S(k + 1)} has ${S(row.length)} cells, but the grid must be square: ${S(rows.length)} × ${S(rows.length)}.`);
  }
  return { ok: true, input: rows };
}

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query as "r1 c1 r2 c2", one per line.');
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const [k, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Query ${S(k + 1)} ("${line}")`;
    if (t.length !== 4 || !t.every((x) => INT.test(x))) return err('queries', `${at} should be four whole numbers: r1 c1 r2 c2.`);
    const [r1, c1, r2, c2] = t.map(Number) as Query;
    if ([r1, c1, r2, c2].some((x) => x < 1 || x > n)) return err('queries', `${at}: every number must be from 1 to ${S(n)}.`);
    if (r1 > r2 || c1 > c2) return err('queries', `${at}: the top-left corner must come first (r1 ≤ r2 and c1 ≤ c2).`);
    out.push([r1, c1, r2, c2]);
  }
  return { ok: true, input: out };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.forest.length;
  const inQuery = typeof v['r1'] === 'number';
  if (Array.isArray(v['pre']) && !inQuery) {
    const pre = v['pre'] as number[][];
    const size = n + 1;
    const cells = Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => (pre[r]?.[c] === undefined ? '' : S(pre[r]?.[c]))));
    const r = v['r'];
    const c = v['c'];
    const cur: [number, number] | null = typeof r === 'number' && typeof c === 'number' && r >= 1 && r <= n && c >= 1 && c <= n ? [r, c] : null;
    return gridViz(cells, {
      current: cur,
      deps: cur === null ? [] : [[cur[0] - 1, cur[1]], [cur[0], cur[1] - 1], [cur[0] - 1, cur[1] - 1]],
      depsLabel: 'prefix counts above, left and diagonal, read to fill the current one',
    });
  }
  const box = inQuery ? ([v['r1'], v['c1'], v['r2'], v['c2']] as number[]) : null;
  const inside = (r: number, c: number): boolean => box !== null && r + 1 >= (box[0] ?? 0) && r + 1 <= (box[2] ?? 0) && c + 1 >= (box[1] ?? 0) && c + 1 <= (box[3] ?? 0);
  const cells = input.forest.map((row) => row.split(''));
  const tones = cells.map((row, r) => row.map((ch, c) => (inside(r, c) ? (ch === '*' ? ('on' as const) : ('done' as const)) : ch === '*' ? ('plain' as const) : ('muted' as const))));
  const r = v['r'];
  const c = v['c'];
  const cur: [number, number] | null = inQuery && typeof r === 'number' && typeof c === 'number' && r >= 1 && r <= n && c >= 1 && c <= n ? [r - 1, c - 1] : null;
  return gridViz(cells, {
    tones,
    current: cur,
    rowLabels: cells.map((_, k) => S(k + 1)),
    colLabels: cells.map((_, k) => S(k + 1)),
    depsLabel: 'cells inside the current rectangle are lit',
  });
}

export const forestQueries = problem<In, number[]>({
  id: 'forest-queries',
  title: 'Forest Queries',
  source: restCredit(1099, 'Forest Queries', [
    tufPage('forest-queries', 'Forest Queries'),
    page('CSES Problem Set 1652 "Forest Queries"', 'https://cses.fi/problemset/task/1652'),
  ]),
  family: 'array',
  catalogueIds: ['t1099'],
  fields: [
    { name: 'forest', label: 'Forest grid', hint: 'An n × n grid, n from 1 to 6: one row per line, * for a tree and . for empty ground.', multiline: true },
    { name: 'queries', label: 'Queries', hint: 'One per line: r1 c1 r2 c2 (rows and columns counted from 1, top-left corner first). 1 to 5 queries.', multiline: true },
  ],
  limits: 'n from 1 to 6; 1–5 queries with 1 ≤ r1 ≤ r2 ≤ n and 1 ≤ c1 ≤ c2 ≤ n. (The original allows n up to 1000 and 200,000 queries; six keeps every cell drawable.)',
  parse(raw): Parsed<In> {
    const f = parseForest(raw['forest']);
    if (!f.ok) return f;
    const q = parseQueries(raw['queries'], f.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { forest: f.input, queries: q.input } };
  },
  oracle({ forest, queries }) {
    return queries.map(([r1, c1, r2, c2]) =>
      forest
        .slice(r1 - 1, r2)
        .map((row) => row.slice(c1 - 1, c2))
        .join('')
        .split('')
        .filter((ch) => ch === '*').length,
    );
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic,
  brute: {
    name: 'Count the cells of each rectangle',
    idea: 'For every query, walk every cell of its rectangle and count the trees. Simple and obviously right, but a query covering the whole grid costs n² steps, so q queries can cost q·n².',
    watch: ['r1', 'c1', 'r2', 'c2', 'r', 'c', 'count', 'out'],
    listing: `function solve({ forest, queries }) {
  const out = [];
  for (const [r1, c1, r2, c2] of queries) {
    let count = 0;
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (forest[r - 1][c - 1] === '*') {
          count++;
        }
      }
    }
    out.push(count);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list, out, for the answers.', 'There is one count per query, in query order.', 'Each finished query pushes its count.', 'Mapping over queries would build the same list in one call.', 'Collecting one answer per query.'),
      N(3, 'Takes the next query\'s corners r1, c1, r2, c2.', 'Each query is answered on its own.', 'Array destructuring splits the four numbers.', 'Indexing q[0] to q[3] works but reads worse.', 'Answering a list of queries in order.'),
      N(4, 'Starts this rectangle\'s tree count at 0.', 'Counts from earlier queries must not leak in.', 'A fresh counter per query.', 'One shared counter would mix the answers together.', 'Per-query state in a nested loop.'),
      N(5, 'Walks the rows of the rectangle, r.', 'Every row from r1 to r2 is inside the rectangle.', 'r is 1-based, like the query; both ends are included.', 'Walking every row and testing bounds would waste steps.', 'Iterating over a sub-range of rows.'),
      N(6, 'Walks the columns of the rectangle, c.', 'Every column from c1 to c2 is inside the rectangle.', 'c is 1-based too; both ends are included.', 'Slicing each row and counting stars hides the same loop.', 'Iterating over a sub-range of columns.'),
      N(7, 'Checks whether cell (r, c) holds a tree.', 'Only * cells count towards the answer.', 'The 1-based position is turned into 0-based indices with - 1.', 'Forgetting the - 1 would read the wrong cell or run off the grid.', 'Testing one cell of a grid.'),
      N(8, 'Counts one more tree.', 'The cell is inside the rectangle and holds a tree.', 'count grows by one.', 'Adding a 0/1 value per cell does the same without the if.', 'Counting cells that pass a test.'),
      N(12, 'Saves this query\'s count.', 'The rectangle is fully counted.', 'push appends it at the query\'s place in the list.', 'Printing it would leave nothing to return.', 'Recording one answer per query.'),
      N(14, 'Returns the list of counts.', 'Every query has been answered.', 'out holds one count per query, in order.', 'Returning only the total of all counts would answer a different question.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q·n²)', space: 'O(1)', reason: 'A query may cover the whole n × n grid, and each of the q queries is counted cell by cell; only counters are kept besides the answers.' },
  },
  optimal: {
    name: '2-D prefix sums',
    idea: 'Build pre[r][c] = trees in the rectangle from (1, 1) to (r, c) once, each from three neighbours. Then any rectangle\'s count is four lookups: the big corner, minus the strip above, minus the strip to the left, plus the overlap removed twice. O(n²) once, then O(1) per query.',
    watch: ['n', 'r', 'c', 'tree', 'pre', 'r1', 'c1', 'r2', 'c2', 'count', 'out'],
    listing: `function solve({ forest, queries }) {
  const n = forest.length;
  const pre = [];
  for (let r = 0; r <= n; r++) {
    pre.push(new Array(n + 1).fill(0));
  }
  for (let r = 1; r <= n; r++) {
    for (let c = 1; c <= n; c++) {
      const tree = forest[r - 1][c - 1] === '*' ? 1 : 0;
      pre[r][c] = tree + pre[r - 1][c] + pre[r][c - 1] - pre[r - 1][c - 1];
    }
  }
  const out = [];
  for (const [r1, c1, r2, c2] of queries) {
    const count = pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1];
    out.push(count);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Stores the grid size as n.', 'The prefix table has n + 1 rows and columns.', 'forest.length is the number of rows; the grid is square.', 'Reading forest[0].length gives the same number here.', 'Naming a size used by several loops.'),
      N(3, 'Starts the prefix table, pre, as an empty list of rows.', 'pre[r][c] will hold the tree count of the top-left r × c block.', 'Rows are pushed by the next loop.', 'A flat array of (n + 1)² numbers works with index arithmetic.', 'Building a 2-D table row by row.'),
      N(4, 'Adds rows 0 to n to the table, r.', 'Row 0 and column 0 stay zero so the formula needs no edge checks.', 'r runs from 0 to n inclusive: n + 1 rows.', 'Using an n × n table needs if-tests at the top and left edges.', 'Padding a table with a zero border.'),
      N(5, 'Pushes a row of n + 1 zeros.', 'Every prefix count starts at 0 before it is filled.', 'new Array(n + 1).fill(0) makes a fresh row each pass.', 'Reusing one row object for all rows would link them together.', 'Allocating one row of a table.'),
      N(7, 'Walks the grid rows from 1 to n, r.', 'Each prefix row needs the row above it already filled.', 'r is 1-based so pre[r - 1] is the padded row above.', 'Walking bottom-up would read rows not filled yet.', 'Filling a 2-D table in order.'),
      N(8, 'Walks the grid columns from 1 to n, c.', 'Each cell needs the cell to its left already filled.', 'c is 1-based so pre[r][c - 1] is the padded cell to the left.', 'Walking right to left would read cells not filled yet.', 'Filling a 2-D table in order.'),
      N(9, 'Turns the cell into 1 for a tree, 0 for empty ground.', 'The table adds numbers, so each cell must be a number.', 'The 1-based (r, c) reads forest[r - 1][c - 1].', 'Converting the whole grid to numbers first costs another n² table.', 'Mapping symbols to counts.'),
      N(10, 'Fills pre[r][c] from the cell and three neighbours.', 'Above plus left counts the overlap twice, so the diagonal is taken away once.', 'This cell + block above + block to the left − block above-left.', 'Summing the whole block again each time would cost O(n²) per cell.', 'Inclusion–exclusion when building 2-D prefix sums.'),
      N(13, 'Starts an empty list, out, for the answers.', 'There is one count per query, in query order.', 'Each query pushes its count.', 'Mapping over queries would build the same list in one call.', 'Collecting one answer per query.'),
      N(14, 'Takes the next query\'s corners r1, c1, r2, c2.', 'Each query is now answered in constant time.', 'Array destructuring splits the four numbers.', 'Indexing q[0] to q[3] works but reads worse.', 'Answering a list of queries in order.'),
      N(15, 'Counts the rectangle\'s trees with four lookups.', 'Big block, minus the rows above r1, minus the columns left of c1, plus the corner removed twice.', 'r1 - 1 and c1 - 1 land on the zero border when the rectangle touches the edge.', 'Counting cells directly is the brute force, O(n²) per query.', 'A rectangle sum from a 2-D prefix table.'),
      N(16, 'Saves this query\'s count.', 'The answer for this rectangle is final.', 'push appends it at the query\'s place in the list.', 'Printing it would leave nothing to return.', 'Recording one answer per query.'),
      N(18, 'Returns the list of counts.', 'Every query has been answered.', 'out holds one count per query, in order.', 'Returning the table would leave the work to the caller.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n² + q)', space: 'O(n²)', reason: 'The (n + 1) × (n + 1) prefix table is filled once, each cell from three neighbours; every query then needs four lookups.' },
  },
  teaching: {
    statement: 'A square forest of n × n cells is given, each cell either a tree (*) or empty ground (.). Rows and columns count from 1. Each query names a rectangle by its top-left corner (r1, c1) and bottom-right corner (r2, c2), both included. For every query, return how many trees lie inside its rectangle.',
    inputFormat: 'forest: n rows of n characters, * or . each. queries: one "r1 c1 r2 c2" per line, with r1 ≤ r2 and c1 ≤ c2.',
    outputFormat: 'A list with one count per query, in the order given.',
    intuition: 'If you knew, for every cell, how many trees lie in the block from the top-left corner to that cell, any rectangle would be a big block with two strips cut off — and the corner where the strips overlap added back once.',
    bruteForce: 'Count each rectangle cell by cell: O(n²) per query, O(q·n²) in all.',
    optimal: '2-D prefix sums with a zero border: build in O(n²), then answer each query with four lookups in O(1).',
    edgeCases: ['n = 1 → the only query is the single cell; the answer is 0 or 1.', 'A rectangle touching the top or left edge reads the zero border (row 0 or column 0).', 'A rectangle of a single cell is allowed (r1 = r2 and c1 = c2).', 'With n = 1000 and 200,000 queries, the cell-by-cell count is far too slow.'],
    mistakes: ['Forgetting to add the overlap back, so trees in the top-left corner block are subtracted twice.', 'Mixing 1-based queries with 0-based indices without a zero border.', 'Subtracting pre[r1][c2] instead of pre[r1 - 1][c2], which drops the rectangle\'s own first row.'],
    hints: ['How would you answer "how many trees from (1, 1) to (r, c)" for every cell, reusing earlier answers?', 'Draw the rectangle inside the big block from (1, 1) to (r2, c2). Which pieces must be removed, and what got removed twice?'],
    interview: 'Say "2-D prefix sum" and state the inclusion–exclusion formula for both building and querying. Mention the zero border trick for the edges and the O(n² + q) total.',
  },
  examples: [
    { name: 'Whole grid', raw: { forest: '*.\n.*', queries: '1 1 2 2' }, why: 'The rectangle is the whole 2 × 2 grid with its 2 trees.' },
    { name: 'Two overlapping rectangles', raw: { forest: '**.\n.*.\n*..', queries: '1 1 2 2\n2 2 3 3' }, why: 'The top-left 2 × 2 block holds 3 trees; the bottom-right one holds 1.' },
    { name: 'One cell', raw: { forest: '*', queries: '1 1 1 1' }, why: 'The smallest grid (n = 1): the single query covers one tree.' },
    { name: 'Inner rectangle and strips', raw: { forest: '.*..\n**.*\n.*.*\n*..*', queries: '2 2 3 4\n1 2 4 2\n3 1 3 1' }, why: 'The inner block needs all four lookups (answer 4); a full column gives 3; a single empty cell gives 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const density = rand();
    const forest = Array.from({ length: n }, () => Array.from({ length: n }, () => (rand() < density ? '*' : '.')).join(''));
    const q = randInt(rand, 1, MAX_Q);
    const queries = Array.from({ length: q }, () => {
      const a = randInt(rand, 1, n);
      const b = randInt(rand, a, n);
      const c = randInt(rand, 1, n);
      const d = randInt(rand, c, n);
      return `${S(a)} ${S(c)} ${S(b)} ${S(d)}`;
    });
    return { forest: forest.join('\n'), queries: queries.join('\n') };
  },
});
