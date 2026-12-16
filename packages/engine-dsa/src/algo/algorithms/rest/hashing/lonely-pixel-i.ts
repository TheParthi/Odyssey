import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly picture: string[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const MAX_SIDE = 5;

const header = solveNote(
  'returns how many black pixels are the only black pixel in both their row and their column',
  'picture, a list of rows made of W (white) and B (black)',
  'A plain function fits: the picture is only read and one count comes back.',
  'Counting cells that are alone in their row and column, as in seating or rook-placement checks.',
);

function parsePicture(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split('\n')
    .map((l) => l.replace(/[\s,]+/g, '').toUpperCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('picture', 'Enter at least one row of W and B, one row per line.');
  if (lines.length > MAX_SIDE) return err('picture', `${S(lines.length)} rows is over the limit of ${S(MAX_SIDE)}.`);
  const width = lines[0]?.length ?? 0;
  for (const [i, r] of lines.entries()) {
    if (!/^[WB]+$/.test(r)) return err('picture', `Row ${S(i + 1)} may only contain W (white) and B (black).`);
    if (r.length !== width) return err('picture', `Row ${S(i + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > MAX_SIDE) return err('picture', `${S(width)} columns is over the limit of ${S(MAX_SIDE)}.`);
  return { ok: true, input: { picture: lines } };
}

/** The picture: black pixels lit, the current cell marked, row/column counts in the labels once known. */
function picturePic(v: Readonly<Record<string, unknown>>, input: In, dep: readonly [number, number] | null): Viz {
  const pic = input.picture;
  const m = pic.length;
  const n = pic[0]?.length ?? 0;
  const i = typeof v['i'] === 'number' && v['i'] < m ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : null;
  const cells = pic.map((row) => [...row]);
  const tones: Tone[][] = pic.map((row, r) => [...row].map((ch, c) => (r === i && c === j ? 'on' : ch === 'B' ? 'done' : 'muted')));
  const rows = Array.isArray(v['rows']) ? (v['rows'] as number[]) : null;
  const cols = Array.isArray(v['cols']) ? (v['cols'] as number[]) : null;
  const inside = dep !== null && dep[0] < m && dep[1] < n;
  return gridViz(cells, {
    tones,
    rowLabels: pic.map((_, r) => (rows === null ? S(r) : `${S(r)} (${S(rows[r] ?? 0)} B)`)),
    colLabels: (pic[0] ?? '').split('').map((_, c) => (cols === null ? S(c) : `${S(c)} (${S(cols[c] ?? 0)} B)`)),
    current: i !== null && j !== null ? [i, j] : null,
    deps: inside && dep !== null ? [dep] : [],
    depsLabel: 'cell being counted for the current pixel',
  });
}

export const lonelyPixelI = problem<In, number>({
  id: 'lonely-pixel-i',
  title: 'Lonely Pixel I',
  source: restCredit(485, 'Lonely Pixel I', [
    tufPage('lonely-pixel-i', 'Lonely Pixel I'),
    doocs(531, 'Lonely Pixel I'),
    leetcode('lonely-pixel-i', 531, 'Lonely Pixel I'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0485'],
  fields: [{ name: 'picture', label: 'Picture', hint: `One row per line, made of W (white) and B (black), e.g. "WBW". 1 to ${S(MAX_SIDE)} rows and columns, all rows the same width.`, multiline: true }],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns of W and B. (The original allows 500 × 500.)`,
  parse: (raw) => parsePicture(raw['picture']),
  oracle({ picture }) {
    const colText = (c: number): string => picture.map((row) => row.charAt(c)).join('');
    const ones = (s: string): number => s.split('B').length - 1;
    let total = 0;
    for (const row of picture) {
      if (ones(row) === 1 && ones(colText(row.indexOf('B'))) === 1) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: (v, input) => picturePic(v, input, null),
  brute: {
    name: 'Count the row and the column of every black pixel',
    idea: 'For each black pixel, walk its whole row and its whole column and count the black pixels there. It is lonely when both counts are 1. The same rows and columns are recounted again and again: O(m·n·(m + n)).',
    watch: ['m', 'n', 'lonely', 'i', 'j', 'inRow', 'inCol', 'k'],
    pic(v, input, line) {
      const i = v['i'];
      const j = v['j'];
      const k = v['k'];
      if (typeof k !== 'number' || typeof i !== 'number' || typeof j !== 'number') return picturePic(v, input, null);
      if (line >= 12 && line <= 14) return picturePic(v, input, [i, k]);
      if (line >= 17 && line <= 19) return picturePic(v, input, [k, j]);
      return picturePic(v, input, null);
    },
    listing: `function solve({ picture }) {
  const m = picture.length;
  const n = picture[0].length;
  let lonely = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (picture[i][j] !== 'B') {
        continue;
      }
      let inRow = 0;
      let inCol = 0;
      for (let k = 0; k < n; k++) {
        if (picture[i][k] === 'B') {
          inRow++;
        }
      }
      for (let k = 0; k < m; k++) {
        if (picture[k][j] === 'B') {
          inCol++;
        }
      }
      if (inRow === 1 && inCol === 1) {
        lonely++;
      }
    }
  }
  return lonely;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The loops below run over every row.', 'The length of the picture list.', 'Reading picture.length in every loop test works too.', 'Reading the size of a grid.'),
      N(3, 'Reads the number of columns, n.', 'The loops below run over every column.', 'The length of the first row; all rows have this width.', 'Checking each row\'s width here repeats what parsing already ensured.', 'Reading the size of a grid.'),
      N(4, 'Starts the count of lonely pixels at 0.', 'Each lonely pixel found adds one.', 'A plain counter.', 'Collecting the pixels in a list would allow showing them, at extra memory.', 'Counting items that pass a test.'),
      N(5, 'Moves on to row i.', 'Every pixel must be considered.', 'i runs over the rows.', 'Column-first order gives the same count.', 'Walking a grid row by row.'),
      N(6, 'Moves on to column j.', 'Every pixel must be considered.', 'j runs over the columns.', 'Visiting cells in another order gives the same count.', 'Walking a grid row by row.'),
      N(7, 'Checks whether this pixel is not black.', 'Only black pixels can be lonely.', 'Compares the character with \'B\'.', 'Wrapping the rest in if (B) would indent everything one more level.', 'Skipping cells that cannot qualify.'),
      N(8, 'Skips this white pixel.', 'There is nothing to count for it.', 'continue jumps to the next j.', 'Counting its row anyway would only waste time.', 'An early skip inside a loop.'),
      N(10, 'Starts the black count of row i at 0.', 'It is counted afresh for this pixel.', 'A plain counter.', 'Counting each row once in advance is the optimal version.', 'Counting within one line of a grid.'),
      N(11, 'Starts the black count of column j at 0.', 'It is counted afresh for this pixel.', 'A plain counter.', 'Counting each column once in advance is the optimal version.', 'Counting within one line of a grid.'),
      N(12, 'Walks across row i, column k.', 'Every pixel of the row must be counted.', 'k runs over the columns.', 'Stopping once the count reaches 2 would be a small speed-up.', 'Scanning one row of a grid.'),
      N(13, 'Checks whether pixel (i, k) is black.', 'Only black pixels add to the row count.', 'Compares the character with \'B\'.', 'Counting with row.split(\'B\') would hide the step.', 'Testing one cell of a scan.'),
      N(14, 'Adds one to the row count.', 'Another black pixel shares row i.', 'inRow grows by one.', 'A boolean "seen another" would also do, but a count is plainer.', 'Counting matches during a scan.'),
      N(17, 'Walks down column j, row k.', 'Every pixel of the column must be counted.', 'k runs over the rows.', 'Stopping once the count reaches 2 would be a small speed-up.', 'Scanning one column of a grid.'),
      N(18, 'Checks whether pixel (k, j) is black.', 'Only black pixels add to the column count.', 'Compares the character with \'B\'.', 'Building the column as a string first costs extra memory.', 'Testing one cell of a scan.'),
      N(19, 'Adds one to the column count.', 'Another black pixel shares column j.', 'inCol grows by one.', 'A boolean flag would also do, but a count is plainer.', 'Counting matches during a scan.'),
      N(22, 'Checks that the pixel is alone in both its row and its column.', 'Both counts include the pixel itself, so 1 means no other black pixel.', 'Both tests must hold; && stops at the first false one.', 'Testing only the row would count pixels that share a column.', 'Combining two conditions into one verdict.'),
      N(23, 'Counts this lonely pixel.', 'It passed both tests.', 'lonely grows by one.', 'Recording its position as well would let the result be drawn.', 'Counting items that pass a test.'),
      N(27, 'Returns the number of lonely pixels.', 'Every pixel has been examined.', 'lonely is 0 when no pixel qualifies.', 'Returning the positions would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(m·n·(m + n))', space: 'O(1)', reason: 'Each of up to m·n black pixels rescans its row (n cells) and its column (m cells); only counters are stored.' },
  },
  optimal: {
    name: 'Count every row and column once, then check each pixel',
    idea: 'First pass: count the black pixels of each row and each column into two arrays. Second pass: a black pixel is lonely exactly when its row count and its column count are both 1. Two passes over the grid, O(m·n).',
    watch: ['m', 'n', 'rows', 'cols', 'i', 'j', 'lonely'],
    listing: `function solve({ picture }) {
  const m = picture.length;
  const n = picture[0].length;
  const rows = new Array(m).fill(0);
  const cols = new Array(n).fill(0);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (picture[i][j] === 'B') {
        rows[i]++;
        cols[j]++;
      }
    }
  }
  let lonely = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (picture[i][j] === 'B' && rows[i] === 1 && cols[j] === 1) {
        lonely++;
      }
    }
  }
  return lonely;
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'It sizes the row-count array and bounds the loops.', 'The length of the picture list.', 'Reading picture.length everywhere works too but repeats itself.', 'Reading the size of a grid.'),
      N(3, 'Reads the number of columns, n.', 'It sizes the column-count array and bounds the loops.', 'The length of the first row; all rows have this width.', 'Checking each row\'s width here repeats what parsing already ensured.', 'Reading the size of a grid.'),
      N(4, 'Creates rows, one black-pixel counter per row, all 0.', 'Each row\'s count is needed by every pixel in that row.', 'new Array(m).fill(0) makes m zeros.', 'A Map from row to count works too; an array is simpler for 0..m-1.', 'Precomputing per-row totals.'),
      N(5, 'Creates cols, one black-pixel counter per column, all 0.', 'Each column\'s count is needed by every pixel in that column.', 'new Array(n).fill(0) makes n zeros.', 'Recounting the column per pixel is the brute force.', 'Precomputing per-column totals.'),
      N(6, 'First pass: moves to row i.', 'Every pixel must be counted once.', 'i runs over the rows.', 'Counting rows and columns in separate passes costs a third pass.', 'Walking a grid row by row.'),
      N(7, 'First pass: moves to column j.', 'Every pixel must be counted once.', 'j runs over the columns.', 'Visiting cells in another order gives the same totals.', 'Walking a grid row by row.'),
      N(8, 'Checks whether pixel (i, j) is black.', 'Only black pixels add to the counts.', 'Compares the character with \'B\'.', 'Adding (ch === \'B\') as a number would skip the if but reads worse.', 'Testing one cell while building totals.'),
      N(9, 'Adds one to row i\'s count.', 'This black pixel lives in row i.', 'rows[i] grows by one.', 'Storing the pixel\'s column instead would need a list per row.', 'Building a frequency table.'),
      N(10, 'Adds one to column j\'s count.', 'This black pixel lives in column j.', 'cols[j] grows by one.', 'Doing it in a later pass would cost another walk over the grid.', 'Building a frequency table.'),
      N(14, 'Starts the count of lonely pixels at 0.', 'Each lonely pixel found adds one.', 'A plain counter.', 'Collecting positions instead would allow drawing them.', 'Counting items that pass a test.'),
      N(15, 'Second pass: moves to row i.', 'Every black pixel must be judged.', 'i runs over the rows.', 'Skipping rows whose count is not 1 would be a small speed-up.', 'Walking a grid row by row.'),
      N(16, 'Second pass: moves to column j.', 'Every black pixel must be judged.', 'j runs over the columns.', 'Jumping to the only black cell of a count-1 row also works.', 'Walking a grid row by row.'),
      N(17, 'Checks for a black pixel whose row and column each hold exactly one black pixel.', 'Both counts include the pixel itself, so 1 means it is alone.', 'Three tests joined by &&; the counts are O(1) array reads.', 'Testing only rows[i] would count pixels that share a column.', 'Judging a cell with precomputed totals.'),
      N(18, 'Counts this lonely pixel.', 'It passed all three tests.', 'lonely grows by one.', 'Recording its position as well would let the result be drawn.', 'Counting items that pass a test.'),
      N(22, 'Returns the number of lonely pixels.', 'Every black pixel has been judged.', 'lonely is 0 when no pixel qualifies.', 'Returning the positions would answer a different question.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m + n)', reason: 'Two passes over the m·n pixels with O(1) work each; the row and column counters hold m + n numbers.' },
  },
  teaching: {
    statement: 'A picture is a grid of white (W) and black (B) pixels. A black pixel is lonely when no other black pixel is in its row and no other black pixel is in its column. Count the lonely black pixels.',
    inputFormat: 'picture: rows of the letters W and B, one row per line, all the same width.',
    outputFormat: 'One whole number: how many black pixels are lonely (0 if none are).',
    intuition: 'Whether a pixel is lonely depends only on two totals: black pixels in its row and in its column. Count those totals once, and every pixel can be judged with two lookups.',
    bruteForce: 'For each black pixel, rescan its row and its column: O(m·n·(m + n)) time, O(1) memory.',
    optimal: 'Count black pixels per row and per column in one pass, then count black pixels whose row and column totals are both 1: O(m·n) time, O(m + n) memory.',
    edgeCases: ['A 1 × 1 picture "B" has one lonely pixel; "W" has none.', 'An all-white picture gives 0.', 'Two black pixels in the same row are both not lonely, even if their columns are empty otherwise.', 'A black pixel that is alone in its row but shares its column is not lonely.'],
    mistakes: ['Checking only the row or only the column.', 'Comparing counts with 0 instead of 1 (the pixel itself is counted).', 'Rescanning rows and columns for every pixel on a large grid.'],
    hints: ['What two numbers decide whether one pixel is lonely?', 'Can those numbers be computed once for every row and column, before looking at any pixel?'],
    interview: 'State the brute force, then precompute row and column counts. A follow-up is to cut memory to O(1) extra by storing counts in the first row and column, or to note that a row with count 1 has exactly one candidate.',
  },
  examples: [
    { name: 'A diagonal: all lonely', raw: { picture: 'WWB\nWBW\nBWW' }, why: 'Each black pixel has its row and column to itself, so all 3 count.' },
    { name: 'Sharing a row or a column', raw: { picture: 'BB\nBW' }, why: 'Every black pixel shares a row or a column with another, so the answer is 0.' },
    { name: 'One lonely, two sharing a row', raw: { picture: 'WBW\nWWW\nBWB' }, why: 'The pixel at (0, 1) is alone; the two in row 2 spoil each other: answer 1.' },
    { name: 'Smallest picture', raw: { picture: 'B' }, why: 'A 1 × 1 black picture: the single pixel is lonely.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const density = rand() < 0.5 ? 0.2 : 0.45;
    const rows = Array.from({ length: m }, () => Array.from({ length: n }, () => (rand() < density ? 'B' : 'W')).join(''));
    return { picture: rows.join('\n') };
  },
});
