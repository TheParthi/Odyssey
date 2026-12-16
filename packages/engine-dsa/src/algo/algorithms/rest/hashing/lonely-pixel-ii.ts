import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly picture: string[];
  readonly target: number;
}

const MAX = 6;

const header = solveNote(
  'counts the black pixels whose row and column both hold exactly target black pixels, with every row through that column identical',
  'picture (rows of B and W) and target',
  'A plain function fits: the picture and one number go in, one count comes out.',
  'Spotting repeated, isolated patterns in a grid, such as identical seat bookings or duplicated records.',
);

function parsePicture(raw: string | undefined): Parsed<string[]> {
  const rows = (raw ?? '').split(/[\s,;]+/).filter((r) => r.length > 0).map((r) => r.toUpperCase());
  if (rows.length === 0) return err('picture', 'Enter the picture: one row per line, using B for black and W for white.');
  if (rows.length > MAX) return err('picture', `${S(rows.length)} rows is over the limit of ${S(MAX)}.`);
  const width = rows[0]?.length ?? 0;
  for (const [k, row] of rows.entries()) {
    if (!/^[BW]+$/.test(row)) return err('picture', `Row ${S(k + 1)} ("${row}") may only contain B and W.`);
    if (row.length !== width) return err('picture', `Row ${S(k + 1)} has ${S(row.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > MAX) return err('picture', `${S(width)} columns is over the limit of ${S(MAX)}.`);
  return { ok: true, input: rows };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const cells = input.picture.map((row) => row.split(''));
  const m = cells.length;
  const n = cells[0]?.length ?? 0;
  const r = typeof v['r'] === 'number' && v['r'] < m ? v['r'] : null;
  const c = typeof v['c'] === 'number' && v['c'] < n ? v['c'] : null;
  const row = typeof v['row'] === 'string' ? v['row'] : r !== null ? (input.picture[r] ?? null) : null;
  const tones = cells.map((line, i) =>
    line.map((ch, j) => (ch === 'W' ? ('muted' as const) : c !== null && j === c ? ('on' as const) : row !== null && input.picture[i] === row ? ('done' as const) : ('plain' as const))),
  );
  const colB = Array.isArray(v['colB']) ? (v['colB'] as number[]) : null;
  return gridViz(cells, {
    tones,
    current: r !== null && c !== null ? [r, c] : null,
    colLabels: Array.from({ length: n }, (_, j) => (colB === null ? S(j) : `${S(j)} (${S(colB[j] ?? 0)}B)`)),
    depsLabel: 'lit: black cells in column c; marked: black cells of rows equal to the current row',
  });
}

export const lonelyPixelII = problem<In, number>({
  id: 'lonely-pixel-ii',
  title: 'Lonely Pixel II',
  source: restCredit(549, 'Lonely Pixel II', [tufPage('lonely-pixel-ii', 'Lonely Pixel II'), doocs(533, 'Lonely Pixel II'), leetcode('lonely-pixel-ii', 533, 'Lonely Pixel II')]),
  family: 'hashing',
  catalogueIds: ['t0549'],
  fields: [
    { name: 'picture', label: 'Picture', hint: `One row per line, B for black and W for white. Up to ${S(MAX)} rows and ${S(MAX)} columns, all rows the same width.` },
    { name: 'target', label: 'Target', hint: 'A whole number from 1 up to the smaller of the row count and the column count.' },
  ],
  limits: `Up to ${S(MAX)} × ${S(MAX)} cells; target from 1 to min(rows, columns). (The original allows 200 × 200; six keeps every row comparison visible.)`,
  parse(raw): Parsed<In> {
    const p = parsePicture(raw['picture']);
    if (!p.ok) return p;
    const limit = Math.min(p.input.length, p.input[0]?.length ?? 1);
    const t = intValue(raw['target'], 'target', 1, limit);
    if (!t.ok) return t;
    return { ok: true, input: { picture: p.input, target: t.input } };
  },
  oracle({ picture, target }) {
    let total = 0;
    const width = picture[0]?.length ?? 0;
    for (let c = 0; c < width; c++) {
      const rows = picture.filter((row) => row[c] === 'B');
      if (rows.length !== target) continue;
      const first = rows[0] ?? '';
      const same = rows.every((row) => row === first);
      const blacks = [...first].filter((ch) => ch === 'B').length;
      if (same && blacks === target) total += target;
    }
    return total;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Check every black pixel against the rules',
    idea: 'Visit every cell. For a black one at (r, c), count the black cells in row r, collect the rows that are black in column c, and accept the pixel only if both counts equal target and every collected row is identical to row r. Simple, but each black pixel rescans its row and column.',
    watch: ['r', 'c', 'inRow', 'rowsWithB', 'count'],
    listing: `function solve({ picture, target }) {
  let count = 0;
  for (let r = 0; r < picture.length; r++) {
    for (let c = 0; c < picture[r].length; c++) {
      if (picture[r][c] !== 'B') {
        continue;
      }
      const inRow = picture[r].split('B').length - 1;
      const rowsWithB = picture.filter((row) => row[c] === 'B');
      if (inRow !== target || rowsWithB.length !== target) {
        continue;
      }
      if (rowsWithB.every((row) => row === picture[r])) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of lonely pixels at 0.', 'Each pixel that passes all three rules adds one.', 'A plain counter, increased with ++.', 'Collecting the pixel positions would only be needed to list them.', 'Counting the items that pass a test.'),
      N(3, 'Picks the row r of the cell to test.', 'Every black cell in the picture is a candidate.', 'r runs over every row index.', 'Visiting columns first gives the same cells in another order.', 'The outer loop of a full grid scan.'),
      N(4, 'Picks the column c of the cell to test.', 'Together with r it names one cell.', 'c runs over every column of row r.', 'Reading the width once into a constant is equivalent.', 'The inner loop of a full grid scan.'),
      N(5, 'Checks whether the cell is white.', 'Only black pixels can be lonely.', 'Compares the character at (r, c) with \'B\'.', 'Wrapping the rest in an if-block nests deeper than an early continue.', 'Filtering out cells that cannot qualify.'),
      N(6, 'Skips the white cell.', 'Nothing more needs to be checked for it.', 'continue moves to the next column.', 'An else block around the rest does the same.', 'Early exit from one loop pass.'),
      N(8, 'Counts the black cells in row r.', 'Rule one: the pixel\'s row must hold exactly target black cells.', 'Splitting the row text at every B leaves one more piece than there are Bs.', 'A small loop over the row counts the same, in more lines.', 'Counting one character in a string.'),
      N(9, 'Collects every row that is black in column c.', 'Rule two needs their number; rule three needs them all to equal row r.', 'filter keeps the rows whose character at c is B.', 'Counting only would not allow the identical-rows check.', 'Selecting the records that share a property.'),
      N(10, 'Checks the two counts against target.', 'If the row or the column has the wrong number of black cells, the pixel is not lonely.', 'Either count differing from target is enough to reject.', 'Checking the row rule first and skipping the filter would save a little work.', 'Rejecting a candidate on a cheap test first.'),
      N(11, 'Skips this pixel.', 'It fails one of the counting rules.', 'continue moves to the next column.', 'An else block does the same with more nesting.', 'Early exit from one loop pass.'),
      N(13, 'Checks that every row black in column c is identical to row r.', 'Rule three: those rows must all match the pixel\'s own row.', 'every returns true only if each collected row equals picture[r].', 'Comparing cell by cell is the same check done by hand.', 'Confirming that a group of records is uniform.'),
      N(14, 'Counts this pixel as lonely.', 'It passed all three rules.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting a match.'),
      N(18, 'Returns the number of lonely pixels.', 'Every cell has been tested.', 'count holds the total.', 'Returning the positions would answer a different question.', 'The end of an exhaustive grid scan.'),
    ],
    complexity: { time: 'O(m · n · (m · n))', space: 'O(m)', reason: 'Each of the m · n cells may rescan its row and filter and compare all m rows of length n; the filtered list holds up to m rows.' },
  },
  optimal: {
    name: 'Count identical rows and black cells per column',
    idea: 'Count how often each row pattern occurs and how many black cells each column has. A row pattern seen exactly target times, with exactly target black cells, makes every one of its black columns whose total is target a column of target lonely pixels: those target copies are then the only black cells in it.',
    watch: ['rowCount', 'row', 'colB', 'r', 'c', 'times', 'count'],
    listing: `function solve({ picture, target }) {
  const rowCount = new Map();
  for (const row of picture) {
    rowCount.set(row, (rowCount.get(row) ?? 0) + 1);
  }
  const colB = new Array(picture[0].length).fill(0);
  for (let r = 0; r < picture.length; r++) {
    for (let c = 0; c < picture[r].length; c++) {
      if (picture[r][c] === 'B') {
        colB[c]++;
      }
    }
  }
  let count = 0;
  for (const [row, times] of rowCount) {
    if (times !== target || row.split('B').length - 1 !== target) {
      continue;
    }
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'B' && colB[c] === target) {
        count += target;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map from a row pattern to how many rows have it.', 'Rule three asks for identical rows, so equal rows are grouped by their text.', 'A Map keyed by the row string, holding a count.', 'Sorting the rows would also group them, at O(m log m) comparisons.', 'Grouping equal records with a hash map.'),
      N(3, 'Takes each row of the picture in turn.', 'Every row adds to its pattern\'s count.', 'for...of walks the rows from top to bottom.', 'An index loop works the same; the index is not needed here.', 'One pass to build a frequency map.'),
      N(4, 'Adds one to this row pattern\'s count.', 'Later, a pattern seen exactly target times can supply lonely pixels.', 'get returns the old count or undefined, which ?? turns into 0.', 'Checking has before get is the same in two lines.', 'Updating a frequency map.'),
      N(6, 'Creates one black-cell counter per column, all 0.', 'Rule two needs each column\'s black count.', 'An array as wide as the picture, filled with zeros.', 'Recounting a column for every pixel is what the brute force does.', 'Precomputing per-column totals.'),
      N(7, 'Picks the row r to count.', 'Every black cell belongs to some column total.', 'r runs over every row index.', 'Reusing the row loop above would mix two jobs in one loop.', 'Outer loop of a counting pass over a grid.'),
      N(8, 'Picks the column c within row r.', 'Each cell is looked at once.', 'c runs over every column.', 'Visiting by columns first gives the same totals.', 'Inner loop of a counting pass over a grid.'),
      N(9, 'Checks whether the cell (r, c) is black.', 'Only black cells add to the column total.', 'Compares the character with \'B\'.', 'Adding a 0/1 value without the if gives the same total.', 'Conditional counting.'),
      N(10, 'Adds one to column c\'s black count.', 'This cell is black.', 'colB[c] grows by one.', 'Nothing simpler records the cell.', 'Updating a per-column tally.'),
      N(14, 'Starts the count of lonely pixels at 0.', 'Whole columns of lonely pixels are added below.', 'A plain counter.', 'Counting pixel by pixel would give the same total, more slowly.', 'Accumulating a total.'),
      N(15, 'Takes each distinct row pattern and how many times it occurs.', 'Only patterns, not single rows, need checking: copies behave the same.', 'for...of over the Map yields [row, times] pairs.', 'Going row by row would repeat the same work for every copy.', 'Iterating the groups of a frequency map.'),
      N(16, 'Checks that the pattern occurs target times and has target black cells.', 'Otherwise none of its black cells can satisfy rules one and three together.', 'times is compared with target; splitting at B counts the black cells.', 'Precomputing each row\'s black count in a second map also works.', 'Filtering groups on their size and content.'),
      N(17, 'Skips this pattern.', 'It cannot supply any lonely pixel.', 'continue moves to the next pattern.', 'An else block does the same with more nesting.', 'Early exit from one loop pass.'),
      N(19, 'Picks the column c within the pattern.', 'Each black column of the pattern may be a column of lonely pixels.', 'c runs over every position of the row text.', 'Listing the B positions first is equivalent.', 'Scanning one record\'s fields.'),
      N(20, 'Checks that the pattern is black at c and column c has exactly target black cells.', 'The target copies are black at c; if that is all of column c, all rows black there are identical.', 'Both conditions must hold; && stops at the first false one.', 'Re-filtering the rows of column c would recheck what the counts already prove.', 'Combining two precomputed counts to prove a property.'),
      N(21, 'Adds target lonely pixels at once.', 'Each of the target identical rows has a lonely pixel in column c.', 'count grows by target.', 'Adding 1 per row would need a loop over the copies.', 'Counting a whole group in one step.'),
      N(25, 'Returns the number of lonely pixels.', 'Every pattern and column has been considered.', 'count holds the total.', 'Returning per-column counts would show where they are.', 'The end of a grouped count.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each cell is read a constant number of times (hashing a row reads its n cells); the map may store up to m distinct rows of length n.' },
  },
  teaching: {
    statement: 'A picture is a grid of cells, each black (B) or white (W), and you are given a number target. A black cell at row r and column c is called lonely when three things hold: row r contains exactly target black cells, column c contains exactly target black cells, and every row that has a black cell in column c is exactly the same as row r. Count the lonely black cells.',
    inputFormat: 'picture: rows of B and W characters, one row per line, all the same width. target: a whole number from 1 to the smaller of the row and column counts.',
    outputFormat: 'One whole number: how many black cells in the picture are lonely by all three rules.',
    intuition: 'Lonely pixels come in blocks: if a row pattern appears exactly target times and has target black cells, then any of its black columns holding exactly target black cells consists of those target copies only, and all target pixels there are lonely. Counting rows by pattern and columns by black cells proves this without comparing rows one by one.',
    bruteForce: 'For each black cell, recount its row, collect the rows black in its column and compare them all with its row: up to O(m · n · m · n) work.',
    optimal: 'One map of row pattern → count and one array of column black counts, then add target for every qualifying (pattern, column): O(m · n) time and memory.',
    edgeCases: ['An all-white picture has no black cells, so the answer is 0.', 'target = 1: a black cell is lonely when it is the only black cell in both its row and its column.', 'A column with target black cells but rows that differ gives no lonely pixel.', 'A single black cell with target 1 gives 1.'],
    mistakes: ['Forgetting rule three and counting every cell whose row and column counts match.', 'Adding 1 per qualifying column instead of target, one for each identical row.', 'Counting a row pattern\'s columns without checking that the pattern itself appears exactly target times.'],
    hints: ['If a pixel is lonely, what can you say about the other black pixels in its column?', 'How many times must the lonely pixel\'s row pattern appear in the picture?'],
    interview: 'Restate the three rules and check with a small grid. The direct per-pixel check is easy; then group identical rows with a hash map and use column counts, explaining why a pattern seen target times with a column total of target proves rule three.',
  },
  examples: [
    { name: 'One column qualifies', raw: { picture: 'BWBW\nBWBW\nWBWB\nWBBW', target: '2' }, why: 'Rows 0 and 1 are identical with two black cells. Column 0 holds just their two black cells, so both are lonely. Column 2 also has row 3, and column 1 has two different rows, so the answer is 2.' },
    { name: 'Diagonal, target 1', raw: { picture: 'WBW\nBWW\nWWB', target: '1' }, why: 'Every row and column has exactly one black cell, so each of the three black cells is lonely.' },
    { name: 'All white', raw: { picture: 'WW\nWW', target: '1' }, why: 'There are no black cells at all, so the answer is 0.' },
    { name: 'Single black cell', raw: { picture: 'B', target: '1' }, why: 'The smallest picture: one black cell, alone in its row and column.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX);
    const n = randInt(rand, 1, MAX);
    const kinds = randInt(rand, 1, 3);
    const patterns = Array.from({ length: kinds }, () => Array.from({ length: n }, () => (rand() < 0.5 ? 'B' : 'W')).join(''));
    const rows = Array.from({ length: m }, () => patterns[randInt(rand, 0, kinds - 1)] ?? 'W'.repeat(n));
    const target = randInt(rand, 1, Math.min(m, n));
    return { picture: rows.join('\n'), target: S(target) };
  },
});
