import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gfg, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX = 5;
const HI = 30;

const header = solveNote(
  'returns the median of all the numbers in a grid whose rows are each sorted',
  'grid',
  'A plain function is enough: the grid is only read and one number comes back.',
  'Rank statistics over data that arrives as sorted batches: merged logs, sorted shards of a table.',
);

function parseGrid(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('grid', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('grid', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  if (lines.length % 2 === 0) return err('grid', `The grid has ${S(lines.length)} rows; the number of rows must be odd (1, 3 or 5).`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) < 1 || Number(p) > HI);
    if (bad !== undefined) return err('grid', `Row ${S(i + 1)}: "${bad}" is not a whole number from 1 to ${S(HI)}.`);
    if (parts.length > MAX) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (parts.length % 2 === 0) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the row length must be odd (1, 3 or 5).`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    const row = parts.map(Number);
    if (row.some((x, k) => k > 0 && x < (row[k - 1] ?? x))) return err('grid', `Row ${S(i + 1)} is not sorted from smallest to largest.`);
    rows.push(row);
  }
  return { ok: true, input: rows };
}

function gridPic(grid: number[][], mid: number | null): Viz {
  return gridViz(
    grid.map((row) => row.map((x) => S(x))),
    {
      tones: grid.map((row) => row.map((x) => (mid === null ? ('plain' as const) : x <= mid ? ('done' as const) : ('muted' as const)))),
      depsLabel: 'cells at most mid',
    },
  );
}

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const medianOfARowWiseSortedMatrix = problem<In, number>({
  id: 'median-of-a-row-wise-sorted-matrix',
  title: 'Median of a Row Wise Sorted Matrix',
  source: restCredit(570, 'Median of a Row Wise Sorted Matrix', [
    tufPage('median-of-a-row-wise-sorted-matrix', 'Median of a Row Wise Sorted Matrix'),
    doocs(2387, 'Median of a Row Wise Sorted Matrix'),
    gfg('median-in-a-row-wise-sorted-matrix1527', 'Median in a row-wise sorted Matrix', 'related'),
    leetcode('median-of-a-row-wise-sorted-matrix', 2387, 'Median of a Row Wise Sorted Matrix'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0570'],
  fields: [{ name: 'grid', label: 'Grid', hint: '1, 3 or 5 rows, one per line (or separated by ;). Each row has the same odd number (1, 3 or 5) of whole numbers from 1 to 30, sorted from smallest to largest.' }],
  limits: 'An odd number of rows and of columns, each 1–5; values 1–30; every row sorted. (The original allows 500 × 500 with values up to 10⁶; five by five keeps every count visible.)',
  parse(raw): Parsed<In> {
    const g = parseGrid(raw['grid']);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const cells = grid.flat();
    const half = (cells.length - 1) / 2;
    for (const v of new Set(cells)) {
      const below = cells.filter((x) => x < v).length;
      const upTo = cells.filter((x) => x <= v).length;
      if (below <= half && half < upTo) return v;
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    return gridPic(input.grid, at(v['mid']));
  },
  brute: {
    name: 'Copy every cell, sort, take the middle',
    idea: 'Ignore the sorted rows: copy all m·n numbers into one list, sort it, and return the entry in the middle. Correct and short, but it sorts the whole grid and keeps a full copy of it.',
    watch: ['row', 'v', 'all'],
    pic(v, input, line) {
      const all = Array.isArray(v['all']) ? (v['all'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
      if (line >= 8 && all.length > 0) {
        const m = Math.floor(all.length / 2);
        return arrayViz(all, { marks: { median: m }, highlight: [m] });
      }
      const cols = input.grid[0]?.length ?? 0;
      return gridViz(
        input.grid.map((row) => row.map((x) => S(x))),
        { tones: input.grid.map((row, i) => row.map((_, j) => (i * cols + j < all.length ? ('done' as const) : ('plain' as const)))), depsLabel: 'cells already copied' },
      );
    },
    listing: `function solve({ grid }) {
  const all = [];
  for (const row of grid) {
    for (const v of row) {
      all.push(v);
    }
  }
  all.sort((a, b) => a - b);
  return all[Math.floor(all.length / 2)];
}`,
    notes: [
      header,
      N(2, 'Starts an empty list, all, for every cell.', 'Sorting needs every number in one place.', 'Cells are pushed row by row.', 'grid.flat() builds the same list in one call.', 'Gathering data before sorting it.'),
      N(3, 'Takes the next row of the grid.', 'Every row contributes its numbers.', 'for...of hands over each row array in order.', 'An index loop over grid.length is the same walk.', 'Visiting every row of a table.'),
      N(4, 'Takes the next number, v, in the row.', 'Every cell must end up in the list.', 'for...of walks the row left to right.', 'Spreading the row into all with push(...row) skips the inner loop.', 'Visiting every cell of a row.'),
      N(5, 'Appends the number to all.', 'all grows into a copy of the whole grid.', 'push adds v at the end.', 'Merging the sorted rows here would avoid the later sort, at more code.', 'Collecting values into one list.'),
      N(8, 'Sorts all from smallest to largest.', 'In sorted order the median sits exactly in the middle.', 'The comparator a - b orders numbers by value.', 'The default sort compares as text, putting 10 before 9.', 'Sorting to answer a rank question.'),
      N(9, 'Returns the middle entry of the sorted list.', 'With an odd count, the middle entry has as many numbers on each side.', 'Index floor(length / 2): 4 for nine numbers.', 'Quickselect finds it in O(mn) on average without a full sort.', 'Reading a median off sorted data.'),
    ],
    complexity: { time: 'O(mn log(mn))', space: 'O(mn)', reason: 'Copying the m·n cells is linear, sorting them costs O(mn log(mn)), and the copy takes O(mn) memory.' },
  },
  optimal: {
    name: 'Binary search on the value, count with binary search per row',
    idea: 'The median is the smallest value v such that more than half of the cells are at most v. That test is false for small v and true for large v, so binary search on v between the smallest and largest cell. To count cells at most v, binary search each sorted row for its first cell larger than v.',
    watch: ['half', 'lo', 'hi', 'row', 'mid', 'count', 'a', 'b', 'm'],
    listing: `function solve({ grid }) {
  const half = Math.floor((grid.length * grid[0].length) / 2);
  let lo = grid[0][0];
  let hi = grid[0][grid[0].length - 1];
  for (const row of grid) {
    lo = Math.min(lo, row[0]);
    hi = Math.max(hi, row[row.length - 1]);
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const row of grid) {
      let a = 0;
      let b = row.length;
      while (a < b) {
        const m = Math.floor((a + b) / 2);
        if (row[m] <= mid) {
          a = m + 1;
        } else {
          b = m;
        }
      }
      count += a;
    }
    if (count <= half) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Works out half, how many cells must lie below the median.', 'With an odd count of cells, the median has exactly half of the others on each side.', 'floor(m·n / 2): 4 for a 3 × 3 grid.', 'Writing (m·n - 1) / 2 gives the same number for an odd count.', 'Rank questions: median, k-th smallest, percentile.'),
      N(3, 'Starts lo at the first row\'s smallest value.', 'The median cannot be below the smallest cell of the grid.', 'Each row is sorted, so its smallest value is its first.', 'Starting at 1, the smallest allowed value, also works with a few more rounds.', 'Setting the low end of a binary search on the answer.'),
      N(4, 'Starts hi at the first row\'s largest value.', 'The median cannot be above the largest cell of the grid.', 'Each row is sorted, so its largest value is its last.', 'Starting at 30 (or 10⁶) also works with more rounds.', 'Setting the high end of a binary search on the answer.'),
      N(5, 'Walks every row to widen the value range.', 'The smallest and largest cells can be in any row.', 'for...of visits each row once.', 'Scanning every cell would also find them, at O(mn).', 'Finding the bounds of a search from sorted pieces.'),
      N(6, 'Lowers lo to this row\'s first value if it is smaller.', 'lo must be the smallest value in the whole grid.', 'Math.min of lo and row[0].', 'Taking only grid[0][0] could miss a smaller first cell in a later row.', 'Running minimum over row heads.'),
      N(7, 'Raises hi to this row\'s last value if it is larger.', 'hi must be the largest value in the whole grid.', 'Math.max of hi and the row\'s last cell.', 'Taking only the first row\'s last cell could miss a bigger one.', 'Running maximum over row tails.'),
      N(9, 'Keeps halving the value range while lo and hi differ.', 'When they meet, that value is the median.', 'lo < hi is tested before each round.', 'Looping a fixed number of times works but wastes rounds.', 'The main loop of a binary search on the answer.'),
      N(10, 'Picks the middle value, mid, to test.', 'Counting cells at most mid tells which half of the range holds the median.', 'Rounded down, so mid < hi and the range always shrinks.', 'Testing only values that occur in the grid is possible but harder to organise.', 'The midpoint of a binary search on values.'),
      N(11, 'Starts the count of cells at most mid at 0.', 'Each round counts afresh for its own mid.', 'Each row adds its share below.', 'Keeping counts from earlier rounds would mix different mids.', 'Resetting an accumulator per test.'),
      N(12, 'Takes the next row to count in.', 'Every row holds some cells at most mid.', 'for...of visits each row once per round.', 'Walking a staircase from the bottom-left corner only works if columns are sorted too.', 'Visiting each sorted piece once.'),
      N(13, 'Opens the row search at a = 0.', 'Between 0 and the whole row of cells can be at most mid.', 'a is the smallest count still possible.', 'Starting at -1 suits a different loop shape.', 'Opening an upper-bound search in one row.'),
      N(14, 'Closes the row search at b = the row length.', 'Every cell of the row might be at most mid.', 'b is one past the last index (half-open).', 'Using length - 1 would make "the whole row" unreachable.', 'A half-open range [a, b).'),
      N(15, 'Keeps halving the row range while it is not empty.', 'When a meets b, it is the first cell larger than mid.', 'a < b is tested before each pass.', 'A linear scan of the row also counts, at O(n) per row.', 'The loop of an upper-bound search.'),
      N(16, 'Picks the middle cell index, m.', 'Checking the middle rules out half of the row.', 'Rounded down, always a valid index below b.', 'a + ((b - a) >> 1) avoids overflow in fixed-width languages.', 'The midpoint of a binary search.'),
      N(17, 'Checks whether the middle cell is at most mid.', 'The row is sorted, so if it is, every cell before it is too.', 'A single <= comparison.', 'Using < would count cells below mid, a different rank.', 'The monotone test of an upper-bound search.'),
      N(18, 'Moves a just past m.', 'At least m + 1 cells of this row are at most mid.', 'a becomes m + 1.', 'a = m could loop forever when b = a + 1.', 'Discarding the left half of the row.'),
      N(20, 'Moves b down to m.', 'The cell at m is larger than mid, so the count is at most m.', 'b becomes m, the new end.', 'b = m - 1 would skip a possible boundary in a half-open range.', 'Discarding the right half of the row.'),
      N(23, 'Adds this row\'s count, a, to the total.', 'a cells of the row are at most mid.', 'The search ended with a at the first cell larger than mid.', 'Recounting with a loop would undo the saving.', 'Summing per-piece counts into a rank.'),
      N(25, 'Checks whether at most half of the cells are at most mid.', 'If so, mid is too small to be the median, which needs more than half at or below it.', 'Compares the count with half.', 'Using < here would stop one value too early.', 'Deciding a binary search on the answer by a count.'),
      N(26, 'Moves lo above mid.', 'mid is too small, so the median is mid + 1 or more.', 'lo becomes mid + 1.', 'lo = mid could loop forever.', 'Discarding the low half of the values.'),
      N(28, 'Moves hi down to mid.', 'More than half of the cells are at most mid, so the median is mid or smaller.', 'hi becomes mid, keeping mid as a candidate.', 'hi = mid - 1 could skip the median itself.', 'Discarding the high half of the values.'),
      N(31, 'Returns lo, the smallest value with more than half the cells at or below it.', 'That value is the median, and it always occurs in the grid.', 'The loop ends with lo equal to hi.', 'Returning hi gives the same number.', 'Reading the answer at the end of a binary search on values.'),
    ],
    complexity: { time: 'O(m log n log V)', space: 'O(1)', reason: 'The value range V is halved about log₂ V times; each round binary searches all m rows of length n. Only a few counters are kept.' },
  },
  teaching: {
    statement: 'You are given a grid with an odd number of rows and an odd number of columns. Each row is sorted from smallest to largest, but the columns need not be. Return the median of all the numbers in the grid: the value that would sit in the middle if every cell were listed in sorted order.',
    inputFormat: 'grid: m rows of n whole numbers, m and n both odd, every row sorted in non-decreasing order.',
    outputFormat: 'One whole number: the median of the m·n cells.',
    intuition: 'You do not need the sorted list, only its middle. For any value v you can count how many cells are at most v quickly, because each row is sorted. The median is the first value whose count passes half, so search on the value instead of on positions.',
    bruteForce: 'Copy every cell into a list, sort it and take the middle: O(mn log(mn)) time, O(mn) memory.',
    optimal: 'Binary search on the value between the smallest and largest cell; count cells at most mid with an upper-bound binary search in each row: O(m log n log V) time, O(1) memory.',
    edgeCases: ['A 1 × 1 grid → the single cell is the median.', 'All cells equal → the range starts with lo = hi and the loop never runs.', 'A single row → it is already sorted; the middle cell is the answer.', 'Rows are sorted but columns are not → only per-row searches are valid.'],
    mistakes: ['Assuming the columns are sorted and walking a staircase from a corner.', 'Using count < half instead of count <= half, which stops one value early.', 'Returning mid from the last round instead of lo, which may not be a value in the grid.'],
    hints: ['Given a value v, how fast can you count the cells of one sorted row that are at most v?', 'Is "more than half the cells are at most v" true for every v above the median and false below it?'],
    interview: 'Start with flatten-and-sort, then point out that only one rank is needed. Explain the monotone count and the binary search on values, and why the answer lo is always a real cell. Mention that the same idea finds any k-th smallest.',
  },
  examples: [
    { name: '3 × 3, columns unsorted', raw: { grid: '2 9 14; 3 3 20; 1 7 8' }, why: 'Sorted, the nine cells are 1 2 3 3 7 8 9 14 20, so the median is 7; the value search tests mids until five cells are at most it.' },
    { name: 'A single cell', raw: { grid: '17' }, why: 'Smallest input: lo and hi start equal and the answer is 17 with no rounds.' },
    { name: '5 × 3 with repeats', raw: { grid: '1 5 30; 2 2 2; 6 6 9; 10 11 12; 3 4 25' }, why: 'Fifteen cells; the 8th smallest is 6, which appears twice and lies in the middle row.' },
    { name: 'One row', raw: { grid: '3 3 8 21 30' }, why: 'A single sorted row: the middle cell, 8, is the median.' },
  ],
  generate(rand) {
    const rows = [1, 3, 5][randInt(rand, 0, 2)] ?? 1;
    const cols = [1, 3, 5][randInt(rand, 0, 2)] ?? 1;
    const top = rand() < 0.4 ? 6 : HI;
    const lines: string[] = [];
    for (let r = 0; r < rows; r++) {
      const row = Array.from({ length: cols }, () => randInt(rand, 1, top)).sort((x, y) => x - y);
      lines.push(row.join(' '));
    }
    return { grid: lines.join('; ') };
  },
});
