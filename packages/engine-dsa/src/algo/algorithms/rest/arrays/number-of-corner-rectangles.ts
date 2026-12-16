import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_SIDE = 5;

const header = solveNote(
  'returns how many axis-aligned rectangles have a 1 on all four of their corners',
  'grid, a list of rows of 0s and 1s',
  'A plain function fits: the grid is only read and one count comes back.',
  'Counting shapes in a 0/1 matrix: pairs of rows or columns that share marked positions.',
);

/** The grid, with the rows and columns being compared lit up where they cross. */
function gridPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const g = input.grid;
  const m = g.length;
  const n = g[0]?.length ?? 0;
  const rows = ['r1', 'r2', 'r'].map((k) => v[k]).filter((x): x is number => typeof x === 'number' && x >= 0 && x < m);
  const cols = ['c1', 'c2', 'c'].map((k) => v[k]).filter((x): x is number => typeof x === 'number' && x >= 0 && x < n);
  const cells = g.map((row) => row.map((x) => S(x)));
  const tones = g.map((row, i) => row.map((x, j) => (rows.includes(i) && cols.includes(j) ? ('on' as const) : x === 1 ? ('plain' as const) : ('off' as const))));
  const first = rows[0];
  const col = cols[0];
  return gridViz(cells, { tones, current: first !== undefined && col !== undefined ? [first, col] : null, depsLabel: 'corners being compared' });
}

export const numberOfCornerRectangles = problem<In, number>({
  id: 'number-of-corner-rectangles',
  title: 'Number Of Corner Rectangles',
  source: restCredit(655, 'Number Of Corner Rectangles', [
    tufPage('number-of-corner-rectangles', 'Number Of Corner Rectangles'),
    doocs(750, 'Number Of Corner Rectangles'),
    leetcode('number-of-corner-rectangles', 750, 'Number Of Corner Rectangles'),
  ]),
  family: 'array',
  catalogueIds: ['t0655'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, made of 0s and 1s, e.g. "101" then "111". 1 to 5 rows and 1 to 5 columns, all rows the same width.', multiline: true }],
  limits: '1–5 rows and 1–5 columns of 0s and 1s. (The original allows 200 × 200 with up to 6,000 ones; five by five keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_SIDE, MAX_SIDE);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const n = grid[0]?.length ?? 0;
    let total = 0;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        const k = grid.filter((row) => row[a] === 1 && row[b] === 1).length;
        total += (k * (k - 1)) / 2;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic: gridPic,
  brute: {
    name: 'Try every pair of rows and every pair of columns',
    idea: 'A rectangle is fixed by choosing two different rows and two different columns. Try every such choice and count those whose four crossing cells all hold 1. About m²n²/4 checks.',
    watch: ['m', 'n', 'r1', 'r2', 'c1', 'c2', 'count'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let count = 0;
  for (let r1 = 0; r1 < m; r1++) {
    for (let r2 = r1 + 1; r2 < m; r2++) {
      for (let c1 = 0; c1 < n; c1++) {
        for (let c2 = c1 + 1; c2 < n; c2++) {
          if (grid[r1][c1] === 1 && grid[r1][c2] === 1 && grid[r2][c1] === 1 && grid[r2][c2] === 1) {
            count++;
          }
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The row loops need to know where the grid ends.', 'grid.length is the count of row arrays.', 'Reading grid.length in every loop test works but says less.', 'Naming the sizes of a matrix before looping over it.'),
      N(3, 'Reads the number of columns, n.', 'The column loops need to know the width of a row.', 'Every row has the same width, so row 0 is enough.', 'Checking every row\'s width belongs in input parsing, not here.', 'Naming the sizes of a matrix before looping over it.'),
      N(4, 'Starts the rectangle count at 0.', 'No choice of rows and columns has been checked yet.', 'It grows by one for each rectangle found.', 'Collecting the rectangles in a list would cost memory for nothing.', 'Counting the candidates that pass a test.'),
      N(5, 'Picks the top row of the rectangle, r1.', 'Every row may be the upper edge of some rectangle.', 'r1 runs over every row index from 0 to m - 1.', 'Fixing columns first and rows second gives the same count.', 'The outer loop of a search over pairs of rows.'),
      N(6, 'Picks the bottom row, r2, strictly below r1.', 'A rectangle needs two different rows, each pair counted once.', 'r2 starts at r1 + 1, so r2 is never equal to or above r1.', 'Starting r2 at 0 would count each rectangle twice and allow flat ones.', 'Enumerating unordered pairs of indices.'),
      N(7, 'Picks the left column of the rectangle, c1.', 'Every column may be the left edge of some rectangle.', 'c1 runs over every column index.', 'Only columns with a 1 in row r1 can work, but this version tries all.', 'The third level of an all-choices search.'),
      N(8, 'Picks the right column, c2, strictly right of c1.', 'A rectangle needs two different columns, each pair counted once.', 'c2 starts at c1 + 1, so the pair is ordered left to right.', 'Starting at 0 would double count and allow zero-width shapes.', 'Enumerating unordered pairs of indices.'),
      N(9, 'Checks that all four corner cells hold a 1.', 'Only rectangles with 1 on every corner are counted.', 'Four tests joined by &&; the first 0 stops the check early.', 'Adding the four cells and comparing with 4 is an equal test.', 'Testing a candidate shape against the matrix.'),
      N(10, 'Counts this rectangle.', 'Its four corners are all 1, so it qualifies.', 'count grows by one for this choice of rows and columns.', 'Recording the corners too would let the shapes be listed.', 'Counting the candidates that pass a test.'),
      N(16, 'Returns the number of corner rectangles.', 'Every pair of rows has met every pair of columns.', 'count holds the total of all successful checks.', 'Returning the list of rectangles would answer "which", not "how many".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(m²·n²)', space: 'O(1)', reason: 'Every pair of rows (about m²/2) meets every pair of columns (about n²/2); only a counter is kept.' },
  },
  better: {
    name: 'For each pair of rows, count shared ones',
    idea: 'Fix two rows and count the columns where both hold a 1; call it k. Any two of those k columns close a rectangle, so this pair of rows adds k(k - 1)/2. The column pairs are never listed one by one.',
    watch: ['m', 'n', 'r1', 'r2', 'c', 'shared', 'count'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let count = 0;
  for (let r1 = 0; r1 < m; r1++) {
    for (let r2 = r1 + 1; r2 < m; r2++) {
      let shared = 0;
      for (let c = 0; c < n; c++) {
        if (grid[r1][c] === 1 && grid[r2][c] === 1) {
          shared++;
        }
      }
      count += shared * (shared - 1) / 2;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The row loops need to know where the grid ends.', 'grid.length is the count of row arrays.', 'Reading grid.length in every loop test works but says less.', 'Naming the sizes of a matrix before looping over it.'),
      N(3, 'Reads the number of columns, n.', 'The column scan needs the width of a row.', 'Every row has the same width, so row 0 is enough.', 'Checking widths belongs to input parsing, not to the solution.', 'Naming the sizes of a matrix before looping over it.'),
      N(4, 'Starts the rectangle count at 0.', 'No pair of rows has contributed yet.', 'Each pair of rows adds its share of rectangles to it.', 'Storing a total per row pair first would only add memory.', 'Summing contributions from many groups.'),
      N(5, 'Picks the top row, r1.', 'Every row may be the upper edge of some rectangle.', 'r1 runs over every row index from 0 to m - 1.', 'Pairing columns instead of rows works the same by symmetry.', 'The outer loop of a search over pairs of rows.'),
      N(6, 'Picks the bottom row, r2, strictly below r1.', 'Each unordered pair of different rows is handled once.', 'r2 starts at r1 + 1.', 'Starting r2 at 0 would count every rectangle twice.', 'Enumerating unordered pairs of indices.'),
      N(7, 'Starts the shared-ones counter for this row pair.', 'Only columns where both rows hold 1 can be rectangle sides.', 'A fresh 0 for every pair of rows.', 'Reusing one counter across pairs would mix their columns.', 'Per-pair state inside a nested loop.'),
      N(8, 'Walks across the columns, c.', 'Each column is checked once for this pair of rows.', 'c runs from 0 to n - 1.', 'Bitmask rows would test all columns at once with an AND.', 'A single pass along a row.'),
      N(9, 'Checks whether both rows hold 1 in column c.', 'Such a column can serve as one vertical side of a rectangle.', 'Two cell tests joined by &&.', 'Multiplying the two cells and testing for 1 is equal but less clear.', 'Finding positions two rows have in common.'),
      N(10, 'Counts one more shared column.', 'This column is a possible rectangle side for the pair.', 'shared grows by one.', 'Storing the columns would allow listing rectangles later.', 'Counting matches during a scan.'),
      N(13, 'Adds every way to choose two of the shared columns.', 'Any two shared columns close one rectangle with these rows.', 'k shared columns give k(k - 1)/2 pairs; k of 0 or 1 adds nothing.', 'A third loop over column pairs gives the same number more slowly.', 'Turning a count into a number of pairs with a formula.'),
      N(16, 'Returns the number of corner rectangles.', 'Every pair of rows has added its rectangles.', 'count holds the sum over all row pairs.', 'Returning the per-pair counts would answer a different question.', 'The end of a sum over groups.'),
    ],
    complexity: { time: 'O(m²·n)', space: 'O(1)', reason: 'About m²/2 pairs of rows, each scanned once across n columns; only two counters are kept.' },
  },
  optimal: {
    name: 'Remember column pairs seen in earlier rows',
    idea: 'Go down the rows once. In each row, list every pair of columns that both hold 1. If that column pair was already seen in some earlier rows, each of those rows closes one rectangle with this row. A map counts how often every column pair has appeared.',
    watch: ['n', 'r', 'row', 'c1', 'c2', 'key', 'before', 'count', 'seen'],
    listing: `function solve({ grid }) {
  const n = grid[0].length;
  const seen = new Map();
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c1 = 0; c1 < n; c1++) {
      if (row[c1] === 1) {
        for (let c2 = c1 + 1; c2 < n; c2++) {
          if (row[c2] === 1) {
            const key = c1 * n + c2;
            const before = seen.get(key) ?? 0;
            count += before;
            seen.set(key, before + 1);
          }
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of columns, n.', 'Column pairs are turned into one number using the width.', 'Every row has the same width, so row 0 gives it.', 'A string key "c1,c2" avoids the width but builds a string each time.', 'Naming the sizes of a matrix before looping over it.'),
      N(3, 'Creates the map from column pair to how many rows had it.', 'An earlier row with the same pair of 1s closes a rectangle with a later one.', 'Keys are column-pair numbers; values are counts of rows so far.', 'An n × n array of counts is just as good and a bit faster.', 'Counting repeated patterns while scanning once.'),
      N(4, 'Starts the rectangle count at 0.', 'No row has been read yet, so nothing can match.', 'Each matching earlier row adds one rectangle.', 'Summing k(k - 1)/2 per pair at the end gives the same total.', 'A running total built during a single pass.'),
      N(5, 'Goes down the rows one at a time, r.', 'Each row is compared only with the rows above it, through the map.', 'r runs from 0 to the last row.', 'for (const row of grid) works too but hides the row number.', 'A single top-to-bottom pass over a matrix.'),
      N(6, 'Names the current row, row.', 'The column loops read this row many times.', 'A reference to grid[r], not a copy.', 'Writing grid[r][c] everywhere does the same but reads worse.', 'Shortening repeated lookups inside loops.'),
      N(7, 'Picks the left column of a pair, c1.', 'Pairs are built from the columns that hold 1 in this row.', 'c1 runs over every column index.', 'Listing the 1 positions first would skip the zeros faster.', 'The outer loop of a pair enumeration.'),
      N(8, 'Checks that this row has a 1 at column c1.', 'A pair needs both its columns to be 1 in this row.', 'A zero here means no pair starts at c1, so the inner loop is skipped.', 'Testing both cells only in the inner loop would waste passes.', 'Skipping work early in a nested loop.'),
      N(9, 'Picks the right column of the pair, c2.', 'Each unordered pair of columns is formed once.', 'c2 starts at c1 + 1, left to right.', 'Starting at 0 would make two keys for the same pair.', 'Enumerating unordered pairs of indices.'),
      N(10, 'Checks that this row also has a 1 at column c2.', 'Only pairs of 1s in the same row can be a rectangle\'s side.', 'A single cell comparison.', 'Nothing simpler decides whether the pair exists in this row.', 'Filtering candidates before counting them.'),
      N(11, 'Turns the column pair into one number, key.', 'A Map compares numbers by value, but arrays by identity.', 'c1 * n + c2 is different for every pair because c2 is below n.', 'A string `${c1},${c2}` is also unique but slower to build.', 'Encoding a pair of small numbers as one key.'),
      N(12, 'Looks up how many earlier rows had this same pair, before.', 'Each of those rows closes a rectangle with the current one.', 'Map.get returns undefined for a new pair, and ?? 0 turns it into 0.', 'Checking seen.has first takes two lookups instead of one.', 'Reading a counter that may not exist yet.'),
      N(13, 'Adds those rectangles to the count.', 'This row plus any earlier row with the same pair forms one rectangle.', 'count grows by before, which may be 0.', 'Adding at the end with a pairs formula gives the same total.', 'Counting pairs as they arrive, one side at a time.'),
      N(14, 'Records that one more row has this column pair.', 'Later rows with the same pair must match this row too.', 'The stored count becomes before + 1.', 'Updating before adding would let the row pair with itself.', 'Updating a frequency map after using it.'),
      N(20, 'Returns the number of corner rectangles.', 'Every row has been matched against all rows above it.', 'count holds every match made through the map.', 'Returning the map would show the pairs, not the answer.', 'The end of a single counting pass.'),
    ],
    complexity: { time: 'O(m·n²)', space: 'O(n²)', reason: 'Each of the m rows forms at most n²/2 column pairs; the map holds at most one entry per column pair.' },
  },
  teaching: {
    statement: 'You are given a grid of 0s and 1s. A corner rectangle is made of four cells that sit on two different rows and two different columns, at the four corners of a rectangle, and all four hold a 1. Only the corners matter: the cells inside or on the edges may be anything. Count the corner rectangles.',
    inputFormat: 'grid: rows of 0s and 1s, all of the same width.',
    outputFormat: 'One number: how many corner rectangles there are.',
    intuition: 'A rectangle is two rows that both have 1s in the same two columns. So look at rows pairwise or, better, keep a tally of the column pairs seen so far: a new row with the same column pair forms one rectangle with every earlier row that had it.',
    bruteForce: 'Try every pair of rows with every pair of columns and test the four corners: O(m²·n²) time, O(1) memory.',
    optimal: 'Scan rows once; for each pair of 1s in a row, add how many earlier rows had that pair, then bump its tally: O(m·n²) time, O(n²) memory. Fixing pairs of rows and counting shared 1s, O(m²·n), is the middle step.',
    edgeCases: ['A single row or a single column → no rectangle is possible: 0.', 'A grid with one 1 → 0.', 'A grid full of 1s → C(m, 2) × C(n, 2) rectangles.', 'With 200 × 200 cells the four-loop version is far too slow.'],
    mistakes: ['Counting each rectangle twice by letting the second row or column start at 0.', 'Updating the column-pair tally before adding it, so a row pairs with itself.', 'Requiring the edges or inside of the rectangle to be 1 as well.'],
    hints: ['A rectangle is decided by two rows and two columns. If two rows share k columns of 1s, how many rectangles do they make?', 'Could you remember, for every pair of columns, how many rows so far had 1s in both?'],
    interview: 'Clarify that only the four corners must be 1. Start with pairs of rows (k shared columns give k(k - 1)/2), then mention the column-pair tally, and choose by shape: iterate over the smaller dimension squared.',
  },
  examples: [
    { name: 'Two rows share three columns', raw: { grid: '10101\n01110\n10101' }, why: 'Rows 0 and 2 have 1s in columns 0, 2 and 4, giving three rectangles; the middle row matches neither in two columns.' },
    { name: 'All ones', raw: { grid: '111\n111\n111' }, why: 'Every choice counts: 3 row pairs × 3 column pairs = 9.' },
    { name: 'One row', raw: { grid: '1101' }, why: 'A single row cannot make a rectangle, so the answer is 0 however many 1s it holds.' },
    { name: 'Single cell', raw: { grid: '1' }, why: 'The smallest grid: no second row or column exists.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const p = rand() < 0.5 ? 0.5 : 0.8;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(''));
    return { grid: rows.join('\n') };
  },
});
