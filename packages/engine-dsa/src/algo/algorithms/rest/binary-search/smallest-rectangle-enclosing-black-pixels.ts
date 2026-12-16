import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly image: string[];
  readonly x: number;
  readonly y: number;
}

const MAX_R = 6;
const MAX_C = 8;

const header = solveNote(
  'returns the area of the smallest upright rectangle that covers every black pixel (a "1") of the image',
  'image, x and y (one black pixel the caller already knows)',
  'A plain function fits: a grid and one known pixel go in, one area comes out.',
  'Cropping a scanned shape or a sprite to its bounding box before storing or comparing it.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** True when every black pixel is reachable from (x, y) through up/down/left/right steps. */
function oneComponent(g: ReadonlyArray<string>, x: number, y: number): boolean {
  const m = g.length;
  const n = (g[0] ?? '').length;
  const seen = new Set<number>([x * n + y]);
  const todo: Array<[number, number]> = [[x, y]];
  while (todo.length > 0) {
    const cell = todo.pop();
    if (cell === undefined) break;
    const [r, c] = cell;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr >= m || cc < 0 || cc >= n || seen.has(rr * n + cc) || g[rr]?.[cc] !== '1') continue;
      seen.add(rr * n + cc);
      todo.push([rr, cc]);
    }
  }
  const black = g.reduce((t, row) => t + [...row].filter((ch) => ch === '1').length, 0);
  return black === seen.size;
}

/** The brute force: the current cell and the box found so far. */
function brutePic(v: Vars, input: In): Viz {
  const r = numOr(v['r']);
  const c = numOr(v['c']);
  const top = numOr(v['top']);
  const bottom = numOr(v['bottom']);
  const left = numOr(v['left']);
  const right = numOr(v['right']);
  const boxed = (i: number, j: number): boolean => top !== null && bottom !== null && left !== null && right !== null && i >= top && i <= bottom && j >= left && j <= right;
  const tones = input.image.map((row, i) => [...row].map((ch, j): Tone => (boxed(i, j) ? (ch === '1' ? 'done' : 'off') : ch === '1' ? 'on' : 'plain')));
  const cur: readonly [number, number] | null = r !== null && c !== null && r < input.image.length && c < (input.image[0] ?? '').length ? [r, c] : null;
  return gridViz(input.image.map((row) => [...row]), { tones, current: cur, depsLabel: 'inside the box found so far' });
}

/** The binary searches: the column (or row) range still open, and the line being tested. */
function searchPic(v: Vars, input: In, line: number): Viz {
  const m = input.image.length;
  const n = (input.image[0] ?? '').length;
  const lo = numOr(v['lo']);
  const hi = numOr(v['hi']);
  const mid = numOr(v['mid']);
  const r = numOr(v['r']);
  const cols = line >= 9 && line <= 26;
  const rows = line >= 27 && line <= 37;
  const left = numOr(v['left']);
  const right = numOr(v['right']);
  const top = numOr(v['top']);
  const bottom = numOr(v['bottom']);
  const tones = input.image.map((row, i) =>
    [...row].map((ch, j): Tone => {
      if (left !== null && right !== null && top !== null && bottom !== null && i >= top && i < bottom && j >= left && j < right) return ch === '1' ? 'done' : 'off';
      const k = cols ? j : i;
      if ((cols || rows) && lo !== null && hi !== null && (k < lo || k >= hi)) return ch === '1' ? 'on' : 'muted';
      return ch === '1' ? 'on' : 'plain';
    }),
  );
  const deps: Array<readonly [number, number]> = [];
  if (mid !== null && cols && mid < n) for (let i = 0; i < m; i++) deps.push([i, mid]);
  if (mid !== null && rows && mid < m) for (let j = 0; j < n; j++) deps.push([mid, j]);
  const cur: readonly [number, number] | null = cols && r !== null && mid !== null && r < m && mid < n ? [r, mid] : null;
  return gridViz(input.image.map((row) => [...row]), { tones, deps, current: cur, depsLabel: cols ? 'the column being tested' : 'the row being tested' });
}

export const smallestRectangleEnclosingBlackPixels = problem<In, number>({
  id: 'smallest-rectangle-enclosing-black-pixels',
  title: 'Smallest Rectangle Enclosing Black Pixels',
  source: restCredit(610, 'Smallest Rectangle Enclosing Black Pixels', [
    tufPage('smallest-rectangle-enclosing-black-pixels', 'Smallest Rectangle Enclosing Black Pixels'),
    doocs(302, 'Smallest Rectangle Enclosing Black Pixels'),
    leetcode('smallest-rectangle-enclosing-black-pixels', 302, 'Smallest Rectangle Enclosing Black Pixels'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0610'],
  fields: [
    { name: 'image', label: 'Image (one row per line)', hint: '1 to 6 rows of 0s and 1s, each 1 to 8 cells wide, all the same width. The 1s must form one connected shape.' },
    { name: 'x', label: 'Row x of a black pixel', hint: 'A row number, counted from 0.' },
    { name: 'y', label: 'Column y of a black pixel', hint: 'A column number, counted from 0. image[x][y] must be 1.' },
  ],
  limits: '1–6 rows, 1–8 columns, one connected black shape, (x, y) on a black pixel. (The original allows 100 × 100; a small grid keeps every tested column readable.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['image'], 'image', MAX_R, MAX_C);
    if (!g.ok) return g;
    const image = g.input.map((row) => row.join(''));
    const x = intValue(raw['x'], 'x', 0, image.length - 1);
    if (!x.ok) return x;
    const y = intValue(raw['y'], 'y', 0, (image[0] ?? '').length - 1);
    if (!y.ok) return y;
    if (image[x.input]?.[y.input] !== '1') return err('y', `image[${S(x.input)}][${S(y.input)}] is 0; (x, y) must be a black pixel.`);
    if (!oneComponent(image, x.input, y.input)) return err('image', 'The 1s must form one connected shape (joined up, down, left or right).');
    return { ok: true, input: { image, x: x.input, y: y.input } };
  },
  oracle({ image }) {
    const rows = image.flatMap((row, i) => (row.includes('1') ? [i] : []));
    const cols = [...(image[0] ?? '')].flatMap((_, j) => (image.some((row) => row[j] === '1') ? [j] : []));
    const h = Math.max(...rows) - Math.min(...rows) + 1;
    const w = Math.max(...cols) - Math.min(...cols) + 1;
    return h * w;
  },
  format: (o) => S(o),
  pic: searchPic,
  brute: {
    name: 'Scan every pixel',
    idea: 'Look at every pixel once and, for each black one, stretch a box (top, bottom, left, right) so it covers that pixel. After the scan the box is the answer. Simple and always right, but it reads all m × n pixels even when the shape is small, and it never uses the known pixel (x, y).',
    watch: ['r', 'c', 'top', 'bottom', 'left', 'right'],
    pic: brutePic,
    listing: `function solve({ image }) {
  let top = image.length;
  let bottom = -1;
  let left = image[0].length;
  let right = -1;
  for (let r = 0; r < image.length; r++) {
    for (let c = 0; c < image[0].length; c++) {
      if (image[r][c] === '1') {
        top = Math.min(top, r);
        bottom = Math.max(bottom, r);
        left = Math.min(left, c);
        right = Math.max(right, c);
      }
    }
  }
  return (bottom - top + 1) * (right - left + 1);
}`,
    notes: [
      header,
      N(2, 'Starts top below the last row.', 'Any black pixel\'s row is smaller, so the first one found replaces it.', 'image.length is one past the last row index.', 'Infinity would work too; the grid size is a tighter sentinel.', 'Starting a running minimum with a value every real one beats.'),
      N(3, 'Starts bottom above the first row, at -1.', 'Any black pixel\'s row is larger, so the first one found replaces it.', 'Row indices start at 0, so -1 is below all of them.', '-Infinity would work the same way.', 'Starting a running maximum with a value every real one beats.'),
      N(4, 'Starts left past the last column.', 'The first black pixel\'s column will be smaller and replace it.', 'image[0].length is one past the last column index.', 'Every row has the same width, so row 0 gives the width.', 'Starting a running minimum with a sentinel.'),
      N(5, 'Starts right at -1, before the first column.', 'The first black pixel\'s column will be larger and replace it.', 'Column indices start at 0.', 'A flag "seen a black pixel" would be another way to start.', 'Starting a running maximum with a sentinel.'),
      N(6, 'Takes each row r from top to bottom.', 'Every row may hold black pixels, and this version checks them all.', 'r runs from 0 to the last row.', 'Stopping early is impossible without knowing where the shape ends.', 'The outer loop of a full grid scan.'),
      N(7, 'Takes each column c of row r.', 'Every pixel of the row is looked at once.', 'c runs from 0 to the last column.', 'row.indexOf(\'1\') would find only the first black pixel of a row.', 'The inner loop of a full grid scan.'),
      N(8, 'Checks whether pixel (r, c) is black.', 'Only black pixels push the box outwards.', 'The image rows are strings, so image[r][c] is the character \'0\' or \'1\'.', 'Comparing with the number 1 would never match a character.', 'Filtering cells of a grid by colour.'),
      N(9, 'Pulls top up to r if r is higher.', 'The box must reach the highest black row.', 'Math.min keeps the smaller row number.', 'Since rows come in order, the first black row is already the top; min keeps the line simple.', 'Running minimum of a coordinate.'),
      N(10, 'Pushes bottom down to r if r is lower.', 'The box must reach the lowest black row.', 'Math.max keeps the larger row number.', 'Assigning bottom = r would also work, as rows only increase.', 'Running maximum of a coordinate.'),
      N(11, 'Pulls left to c if c is further left.', 'The box must reach the leftmost black column.', 'Math.min keeps the smaller column number.', 'Columns do not come in order across rows, so min is needed here.', 'Running minimum of a coordinate.'),
      N(12, 'Pushes right to c if c is further right.', 'The box must reach the rightmost black column.', 'Math.max keeps the larger column number.', 'A plain assignment would be wrong: a later row may have a smaller c.', 'Running maximum of a coordinate.'),
      N(16, 'Returns the box\'s height times its width.', 'The box now spans exactly the black rows and columns, inclusive.', 'bottom - top + 1 rows times right - left + 1 columns.', 'Forgetting the + 1 would undercount both sides by one.', 'Turning inclusive bounds into an area.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(1)', reason: 'Each of the m × n pixels is read once; only four bounds are kept.' },
  },
  optimal: {
    name: 'Binary search the four edges',
    idea: 'Because the black shape is connected, the columns that hold black pixels form one unbroken run that contains column y, and the black rows form one run that contains row x. So the left edge is the first black column in [0, y], the right edge the first all-white column after y, and the same for rows. Each edge is a binary search; testing a column costs m reads, testing a row n reads.',
    watch: ['m', 'n', 'lo', 'hi', 'mid', 'r', 'black', 'wantBlack', 'left', 'right', 'top', 'bottom'],
    listing: `function solve({ image, x, y }) {
  const m = image.length;
  const n = image[0].length;
  const left = searchCols(0, y, true);
  const right = searchCols(y + 1, n, false);
  const top = searchRows(0, x, true);
  const bottom = searchRows(x + 1, m, false);
  return (right - left) * (bottom - top);
  function searchCols(lo, hi, wantBlack) {
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      let black = false;
      for (let r = 0; r < m; r++) {
        if (image[r][mid] === '1') {
          black = true;
          break;
        }
      }
      if (black === wantBlack) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    return lo;
  }
  function searchRows(lo, hi, wantBlack) {
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (image[mid].includes('1') === wantBlack) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    return lo;
  }
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, m.', 'A column test reads one pixel from every row, and the bottom search ends at row m.', 'image.length counts the row strings.', 'Reading image.length each time works but repeats itself.', 'Naming a grid\'s height once.'),
      N(3, 'Stores the number of columns, n.', 'The right-edge search runs up to column n.', 'Every row has the same length, so row 0 gives it.', 'Checking every row\'s length is done once in parse, not here.', 'Naming a grid\'s width once.'),
      N(4, 'Finds left: the first column in [0, y) that holds a black pixel (y itself if none does).', 'Columns left of the shape are all white and the rest up to y are black, so the answer is where white turns black.', 'searchCols(0, y, true) looks for the first column whose "has black" equals true.', 'Walking left from y one column at a time is the linear alternative.', 'Finding a boundary in a run that switches only once.'),
      N(5, 'Finds right: the first all-white column after y (n if the shape reaches the last column).', 'Past the shape\'s right side every column is white; before it every column is black.', 'searchCols(y + 1, n, false) looks for the first column whose "has black" is false.', 'Including column y in the range is pointless: it is known to be black.', 'Finding the end of a run with a binary search.'),
      N(6, 'Finds top: the first row in [0, x) that holds a black pixel (x if none does).', 'Rows work like columns: white above the shape, black from its top down to x.', 'searchRows(0, x, true) looks for the first row that contains a 1.', 'A DFS from (x, y) would also find the top, at the cost of visiting every black pixel.', 'The same boundary search turned sideways.'),
      N(7, 'Finds bottom: the first all-white row after x (m if the shape reaches the last row).', 'Below the shape every row is white.', 'searchRows(x + 1, m, false) looks for the first row with no 1.', 'Scanning down from x row by row is the linear alternative.', 'Finding the end of a run with a binary search.'),
      N(8, 'Returns width times height.', 'right and bottom are one past the shape, so right - left and bottom - top are the exact sizes.', 'Half-open bounds need no + 1.', 'Inclusive bounds would need (right - left + 1) instead.', 'Turning half-open bounds into an area.'),
      N(9, 'Defines searchCols(lo, hi, wantBlack): the first column in [lo, hi) whose "has a black pixel" equals wantBlack, or hi.', 'Both column edges are the same kind of search with a different target.', 'lo and hi are a half-open range; wantBlack says which side is being looked for.', 'Two separate functions for left and right would repeat the same loop.', 'A reusable "first position where the test flips" search.'),
      N(10, 'Keeps halving while the range [lo, hi) is not empty.', 'When lo meets hi, lo is the first column that passes.', 'Each pass throws away about half the range.', 'lo <= hi with hi = mid - 1 is another style; half-open keeps hi = mid simple.', 'The loop of a lower-bound binary search.'),
      N(11, 'Picks the middle column, mid.', 'Testing the middle splits the remaining range in two.', 'Math.floor rounds down, so mid is always below hi.', 'lo + ((hi - lo) >> 1) avoids overflow in languages with fixed-size integers.', 'The midpoint of a binary search.'),
      N(12, 'Starts black as false for column mid.', 'The column counts as white until a 1 is found in it.', 'A plain flag reset for each tested column.', 'image.some(...) could do the scan in one call, but hides the m reads.', 'Resetting a found-flag before a scan.'),
      N(13, 'Goes down column mid, row by row.', 'A column holds black if any of its m pixels is 1.', 'r runs from 0 to m - 1.', 'Only the rows of the shape matter, but those are not known yet.', 'Scanning one column of a grid.'),
      N(14, 'Checks whether pixel (r, mid) is black.', 'One black pixel is enough to call the column black.', 'Compares the character with \'1\'.', 'Comparing with the number 1 would never match a character.', 'Testing one grid cell.'),
      N(15, 'Marks column mid as black.', 'The result of the column test is now known.', 'black becomes true.', 'Counting the 1s would also work but is more than needed.', 'Recording that a search found something.'),
      N(16, 'Stops scanning the column.', 'One black pixel settles the question; the other rows cannot change it.', 'break leaves the row loop.', 'Scanning to the end would give the same answer, more slowly.', 'Leaving a scan early once the answer is known.'),
      N(19, 'Checks whether column mid already has the wanted kind.', 'If it does, the first such column is mid or further left; if not, it is further right.', 'black is compared with wantBlack (true for the left edge, false for the right edge).', 'Writing separate tests for the two edges would duplicate the loop.', 'The decision step of a lower-bound search.'),
      N(20, 'Moves hi down to mid.', 'mid passes, so the answer is mid or left of it; mid stays in the range.', 'hi = mid keeps the half-open range [lo, mid).', 'hi = mid - 1 would lose mid when it is the answer.', 'Shrinking a binary search from the right.'),
      N(22, 'Moves lo past mid.', 'mid fails, and everything left of it fails too, so the answer is right of mid.', 'lo becomes mid + 1, one past the failed column or row.', 'lo = mid could loop forever when hi = lo + 1.', 'Shrinking a binary search from the left.'),
      N(25, 'Returns lo, the first column that passes (or hi if none did).', 'The range is empty, so lo is the boundary.', 'lo equals hi at this point.', 'Returning -1 for "none" would need extra checks at the call site.', 'The result of a lower-bound search.'),
      N(27, 'Defines searchRows(lo, hi, wantBlack): the first row in [lo, hi) whose "has a black pixel" equals wantBlack, or hi.', 'The row edges are the same search turned sideways.', 'Same half-open range and target flag as searchCols.', 'A single function with a "direction" flag would mix the two scans.', 'A reusable boundary search over rows.'),
      N(28, 'Keeps halving while rows remain in [lo, hi).', 'When the range is empty, lo is the boundary row.', 'Each pass halves the range.', 'A linear walk would cost up to m row tests.', 'The loop of a lower-bound binary search.'),
      N(29, 'Picks the middle row, mid.', 'Testing it splits the remaining rows in two.', 'Math.floor keeps mid below hi.', 'Any row in the range would be correct, but the middle halves the work.', 'The midpoint of a binary search.'),
      N(30, 'Checks whether row mid\'s "has a 1" matches what is wanted.', 'A row is one string, so includes(\'1\') tests all n pixels at once.', 'The comparison with wantBlack picks the side to keep.', 'Looping over the row\'s characters does the same n reads by hand.', 'The decision step of a lower-bound search.'),
      N(31, 'Moves hi down to mid.', 'mid passes, so the boundary is mid or above it.', 'hi = mid keeps mid in range.', 'hi = mid - 1 would lose mid when it is the answer.', 'Shrinking a binary search from the right.'),
      N(33, 'Moves lo past mid.', 'mid fails, so the boundary is below it.', 'lo becomes mid + 1, one past the failed column or row.', 'lo = mid could loop forever.', 'Shrinking a binary search from the left.'),
      N(36, 'Returns lo, the boundary row.', 'The range is empty, so lo is the first row that passes (or hi).', 'lo equals hi here.', 'Returning mid would be wrong: mid is only the last row tested.', 'The result of a lower-bound search.'),
    ],
    complexity: { time: 'O(m log n + n log m)', space: 'O(1)', reason: 'Two column searches take O(log n) tests of m pixels each; two row searches take O(log m) tests of n pixels each. Only a few indices are kept.' },
  },
  teaching: {
    statement: 'A picture is a grid of pixels, each 0 (white) or 1 (black). All the black pixels form one connected shape, joined through up, down, left and right neighbours. You are told the position (x, y) of one black pixel. Return the area of the smallest rectangle, with sides along the grid lines, that contains every black pixel.',
    inputFormat: 'image: rows of 0s and 1s, one row per line, all the same width. x: a row index and y: a column index, counted from 0, of a black pixel.',
    outputFormat: 'One whole number: the area (rows × columns) of the smallest rectangle covering every black pixel.',
    intuition: 'The rectangle is fixed by four numbers: the first and last black row and the first and last black column. Because the shape is connected, a column holds black exactly when it lies between the left and right edges, and that run contains column y. "Does this column hold black?" therefore switches once on each side of y, which is what binary search needs.',
    bruteForce: 'Scan all m × n pixels and keep the smallest and largest row and column of a black pixel: O(m · n) time, O(1) memory.',
    optimal: 'Four binary searches: left edge in [0, y], right edge in (y, n], top edge in [0, x], bottom edge in (x, m]. Testing a column reads m pixels and a row n pixels, so O(m log n + n log m) time and O(1) memory.',
    edgeCases: ['A single black pixel → the area is 1.', 'The shape touches the first column (y = 0 or left edge 0) → the left search range may be empty.', 'The shape reaches the last row or column → the bottom or right search returns m or n.', 'A 1 × 1 image holding a single 1.'],
    mistakes: ['Using binary search when the shape may be disconnected: a gap of white columns breaks the "switches once" property.', 'Mixing inclusive and half-open bounds, which makes the area one row or column off.', 'Testing a column with only the pixel in row x instead of every row.'],
    hints: ['Look at the columns left of y. If a column holds a black pixel, does every column between it and y hold one too? Why?', 'Can you decide "does column j hold black?" without knowing anything else, and how much does it cost?'],
    interview: 'Ask whether the black pixels are guaranteed connected; that is what makes the binary search valid. Start with the O(mn) scan, mention the DFS from (x, y) that visits only black pixels, then show the four binary searches and compare O(m log n + n log m) with the size of the shape.',
  },
  examples: [
    { name: 'A slanted shape', raw: { image: '00000\n00110\n01100\n00100', x: '1', y: '2' }, why: 'The black rows are 1–3 and the black columns 1–3, so the box is 3 × 3 = 9; every search moves both ways.' },
    { name: 'One pixel', raw: { image: '1', x: '0', y: '0' }, why: 'The smallest image: all four search ranges are empty and the area is 1.' },
    { name: 'A full-width bar', raw: { image: '000\n111\n000', x: '1', y: '0' }, why: 'y = 0 makes the left search empty, and the right search finds no white column, so it returns n = 3. The area is 3.' },
    { name: 'Shape in the bottom-right corner', raw: { image: '0000\n0010\n0111', x: '2', y: '3' }, why: 'The bottom and right searches run off the grid and return m and n; the area is 2 × 3 = 6.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_R);
    const n = randInt(rand, 1, MAX_C);
    const g = Array.from({ length: m }, () => Array.from({ length: n }, () => '0'));
    const cells: Array<[number, number]> = [[randInt(rand, 0, m - 1), randInt(rand, 0, n - 1)]];
    const seed: [number, number] = cells[0] ?? [0, 0];
    const [r0, c0] = seed;
    const row0 = g[r0];
    if (row0 !== undefined) row0[c0] = '1';
    const grow = randInt(rand, 0, Math.floor((m * n) / 2));
    for (let k = 0; k < grow; k++) {
      const from: [number, number] = cells[randInt(rand, 0, cells.length - 1)] ?? seed;
      const [dr, dc] = [[1, 0], [-1, 0], [0, 1], [0, -1]][randInt(rand, 0, 3)] ?? [0, 0];
      const rr = from[0] + (dr ?? 0);
      const cc = from[1] + (dc ?? 0);
      const row = g[rr];
      if (row === undefined || cc < 0 || cc >= n || row[cc] === '1') continue;
      row[cc] = '1';
      cells.push([rr, cc]);
    }
    const [x, y]: [number, number] = cells[randInt(rand, 0, cells.length - 1)] ?? seed;
    return { image: g.map((row) => row.join('')).join('\n'), x: S(x), y: S(y) };
  },
});
