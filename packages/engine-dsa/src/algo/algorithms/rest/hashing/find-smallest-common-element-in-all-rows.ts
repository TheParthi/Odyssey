import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly mat: number[][];
}

const MAX_ROWS = 5;
const MAX_COLS = 6;
const HI = 50;

const header = solveNote(
  'returns the smallest number that appears in every row of the matrix, or -1 if no number does',
  'mat, a list of rows, each strictly increasing',
  'A plain function fits: the matrix is only read and one number comes back.',
  'Finding the earliest option every party shares: the first free slot in several sorted calendars.',
);

function parseMat(raw: string | undefined): Parsed<In> {
  const rows = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (rows.length === 0) return err('mat', 'Enter at least one row, one per line (or separated by ;).');
  if (rows.length > MAX_ROWS) return err('mat', `${S(rows.length)} rows is over the limit of ${S(MAX_ROWS)}.`);
  const mat: number[][] = [];
  for (const row of rows) {
    const a = intList(row, 'mat', { min: 1, max: MAX_COLS, lo: 1, hi: HI });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      if ((a.input[k] ?? 0) <= (a.input[k - 1] ?? 0)) return err('mat', `Row "${row}" must be strictly increasing: ${S(a.input[k] ?? 0)} does not come after a smaller number.`);
    }
    if (mat.length > 0 && a.input.length !== (mat[0]?.length ?? 0)) return err('mat', `Row "${row}" has ${S(a.input.length)} numbers; the first row has ${S(mat[0]?.length ?? 0)}. Every row must be the same length.`);
    mat.push(a.input);
  }
  return { ok: true, input: { mat } };
}

/** The matrix as a grid; `hot` cells lit, `done` cells shown as already read. */
function matViz(mat: ReadonlyArray<ReadonlyArray<number>>, hot: ReadonlyArray<readonly [number, number]>, readUpTo: readonly [number, number] | null): Viz {
  const isHot = (r: number, c: number): boolean => hot.some(([a, b]) => a === r && b === c);
  const isRead = (r: number, c: number): boolean => readUpTo !== null && (c < readUpTo[1] || (c === readUpTo[1] && r <= readUpTo[0]));
  return gridViz(
    mat.map((row) => row.map((x) => S(x))),
    {
      tones: mat.map((row, r) => row.map((_, c) => (isHot(r, c) ? ('on' as const) : isRead(r, c) ? ('done' as const) : ('plain' as const)))),
      rowLabels: mat.map((_, r) => `row ${S(r)}`),
      depsLabel: 'cells read so far',
    },
  );
}

export const findSmallestCommonElementInAllRows = problem<In, number>({
  id: 'find-smallest-common-element-in-all-rows',
  title: 'Find Smallest Common Element in All Rows',
  source: restCredit(429, 'Find Smallest Common Element in All Rows', [
    tufPage('find-smallest-common-element-in-all-rows', 'Find Smallest Common Element in All Rows'),
    doocs(1198, 'Find Smallest Common Element in All Rows'),
    leetcode('find-smallest-common-element-in-all-rows', 1198, 'Find Smallest Common Element in All Rows'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0429'],
  fields: [
    {
      name: 'mat',
      label: 'Matrix rows',
      hint: `One row per line (or separated by ;), numbers separated by commas or spaces, each row strictly increasing and all rows the same length. 1 to ${S(MAX_ROWS)} rows of 1 to ${S(MAX_COLS)} numbers from 1 to ${S(HI)}.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_ROWS)} rows of the same length, 1–${S(MAX_COLS)} numbers each, from 1 to ${S(HI)}, each row strictly increasing. (The original allows 500 × 500 numbers up to 10,000; a small grid keeps every cell visible.)`,
  parse: (raw) => parseMat(raw['mat']),
  oracle({ mat }) {
    const shared = (mat[0] ?? []).filter((x) => mat.every((row) => row.indexOf(x) >= 0));
    return shared.length === 0 ? -1 : Math.min(...shared);
  },
  format: (o) => S(o),
  pic(v, input) {
    const r = typeof v['r'] === 'number' && v['r'] < input.mat.length ? v['r'] : null;
    const c = typeof v['c'] === 'number' && v['c'] < (input.mat[0]?.length ?? 0) ? v['c'] : null;
    if (r === null || c === null) return matViz(input.mat, [], null);
    return matViz(input.mat, [[r, c]], [r, c]);
  },
  brute: {
    name: 'Search each first-row number in every other row',
    idea: 'The rows are increasing, so the first row\'s numbers come smallest first. Take them in order and look for each in every other row; the first one found everywhere is the smallest common number. Each search walks a whole row, so the work is about n · m · n.',
    watch: ['x', 'inAll', 'r'],
    listing: `function solve({ mat }) {
  for (const x of mat[0]) {
    let inAll = true;
    for (let r = 1; r < mat.length; r++) {
      if (!mat[r].includes(x)) {
        inAll = false;
        break;
      }
    }
    if (inAll) {
      return x;
    }
  }
  return -1;
}`,
    pic(v, input) {
      const x = typeof v['x'] === 'number' ? v['x'] : null;
      const r = typeof v['r'] === 'number' && v['r'] < input.mat.length ? v['r'] : null;
      const hot: Array<readonly [number, number]> = [];
      if (x !== null) {
        const c0 = (input.mat[0] ?? []).indexOf(x);
        if (c0 >= 0) hot.push([0, c0]);
        if (r !== null) {
          const cr = (input.mat[r] ?? []).indexOf(x);
          if (cr >= 0) hot.push([r, cr]);
        }
      }
      return matViz(input.mat, hot, null);
    },
    notes: [
      header,
      N(2, 'Takes the next number x of the first row, smallest first.', 'A common number must be in the first row, and the row is increasing, so the first common x found is the smallest.', 'for…of walks row 0 from left to right.', 'Collecting all common numbers and taking the minimum would do extra work after the answer is known.', 'Trying candidates in increasing order so the first success is the answer.'),
      N(3, 'Assumes x is in every row until a row lacks it.', 'One row without x is enough to rule it out.', 'A boolean flag that only ever turns false.', 'A helper returning early would avoid the flag.', 'An "in all of them" check with a flag.'),
      N(4, 'Moves to the next other row r.', 'x must be found in each remaining row.', 'r runs from 1, since x came from row 0, to the last row.', 'mat.every(...) says the same in one line but hides the steps.', 'Checking one candidate against every source.'),
      N(5, 'Checks whether row r is missing x.', 'If even one row lacks x, x is not common.', 'includes walks row r until it finds x or reaches the end.', 'A binary search would use the sorted order and take O(log n) per row.', 'A linear membership test.'),
      N(6, 'Marks x as not common.', 'Row r does not contain x.', 'The flag turns false and stays false.', 'Returning from a helper would skip the flag.', 'Recording that an "all" check failed.'),
      N(7, 'Stops checking the remaining rows for x.', 'The answer for x is already no.', 'break leaves only the row loop.', 'continue would keep searching rows for nothing.', 'Early exit from an "all of them" check.'),
      N(10, 'Checks whether x was found in every row.', 'Only a number present everywhere can be the answer.', 'Reads the flag, still true if no row was missing x.', 'Counting the rows that hold x and comparing with mat.length - 1 is the same.', 'Acting on the result of an "all" check.'),
      N(11, 'Returns x, the smallest common number.', 'Candidates are tried smallest first, so the first success is the smallest.', 'return ends the search at once.', 'Continuing to look would only find larger common numbers.', 'Stopping at the first success of an ordered search.'),
      N(14, 'Returns -1: no number is in every row.', 'Every candidate from the first row failed.', 'The problem\'s agreed value for "none".', 'Returning null would need the caller to handle another type.', 'The "not found" ending of a search.'),
    ],
    complexity: { time: 'O(m · n²)', space: 'O(1)', reason: 'Each of the n first-row numbers may be searched for in the other m - 1 rows of n numbers; only a flag and two indices are stored.' },
  },
  optimal: {
    name: 'Count column by column, stop at the first full count',
    idea: 'Read the matrix one column at a time, top to bottom, counting how many rows have shown each number. No row repeats a number, so a count equal to the number of rows means every row has it. Because rows are increasing, a smaller common number sits further left in every row, so it completes its count first: the first number to reach the full count is the answer.',
    watch: ['c', 'r', 'x', 'count'],
    listing: `function solve({ mat }) {
  const count = new Map();
  for (let c = 0; c < mat[0].length; c++) {
    for (let r = 0; r < mat.length; r++) {
      const x = mat[r][c];
      count.set(x, (count.get(x) ?? 0) + 1);
      if (count.get(x) === mat.length) {
        return x;
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Creates the map from a number to how many rows have shown it so far.', 'A number is common once every row has contributed one to its count.', 'A Map keyed by number; a missing key means count 0.', 'Values are at most 10,000 in the original, so an array of counters works just as well.', 'Counting occurrences with a hash map.'),
      N(3, 'Moves to column c.', 'Reading by columns meets small numbers of every row before large ones.', 'c runs from the first column to the last.', 'Reading row by row also counts correctly but must finish before choosing the smallest.', 'Scanning a matrix in column-major order.'),
      N(4, 'Moves to row r within column c.', 'Every row\'s number in this column must be counted.', 'r runs from the top row to the bottom row.', 'The order inside a column does not affect correctness.', 'The inner loop of a column-major scan.'),
      N(5, 'Reads the number x at row r, column c.', 'This is the number being counted now.', 'mat[r][c] picks the cell.', 'Reading it inside the next line twice would repeat the lookup.', 'Reading one cell of a grid.'),
      N(6, 'Adds one to the count of x.', 'One more row has shown x; rows never repeat a number, so this is a new row.', 'get with ?? 0 reads a missing key as 0, then set writes count + 1.', 'If rows could repeat numbers, each row would need its own seen-set.', 'Building a frequency map.'),
      N(7, 'Checks whether every row has now shown x.', 'A full count means x is common to all rows.', 'Compares the stored count with the number of rows.', 'Checking after the whole scan would lose the early stop.', 'Detecting the moment a count reaches its target.'),
      N(8, 'Returns x, the smallest common number.', 'A smaller common number lies further left in every row, so it would have completed earlier.', 'return ends the scan at once.', 'Collecting every common number and taking the minimum costs a full scan.', 'Stopping at the first completed count of an ordered scan.'),
      N(12, 'Returns -1: no number appeared in every row.', 'The whole matrix was counted without any count reaching the number of rows.', 'The problem\'s agreed value for "none".', 'Returning null would need the caller to handle another type.', 'The "not found" ending of a search.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Every cell is read at most once with O(1) average map work; the map may hold every distinct number (an array of 10,001 counters would make this O(10⁴) fixed).' },
  },
  teaching: {
    statement: 'You get a matrix of positive whole numbers in which every row is sorted in strictly increasing order, so no row repeats a number. Find the smallest number that appears in every row. If no number appears in all rows, return -1.',
    inputFormat: 'mat: one or more rows of the same length, each strictly increasing.',
    outputFormat: 'One whole number: the smallest number found in every row, or -1 if there is none.',
    intuition: 'Since no row repeats a number, "in every row" is the same as "counted as many times as there are rows". Reading column by column visits each row\'s small numbers before its large ones, so the smallest common number is the first whose count fills up.',
    bruteForce: 'Take the first row\'s numbers smallest first and search for each in every other row; return the first found everywhere. O(m · n²) with linear searches (O(m · n log n) with binary search).',
    optimal: 'Count numbers in a map while reading column by column, and return the first number whose count equals the number of rows. O(m · n) time.',
    edgeCases: ['A single row: its first (smallest) number is common to all rows.', 'A single column: the answer is that number if every row holds the same value, otherwise -1.', 'No common number at all: return -1.', 'Rows are sorted, which is what makes "first found in left-to-right order" the smallest.'],
    mistakes: ['Counting row by row and returning the first full count, which is not always the smallest.', 'Counting a number twice for one row, if rows could repeat values (not the case here).', 'Returning 0 instead of -1 when nothing is shared.'],
    hints: ['No row repeats a number. If a number is in every row, how many times does it appear in total?', 'If x < y are both common, which one sits further left in every row?'],
    interview: 'Mention the binary-search version (for each first-row number, search the others), then the counting map, and point out why the column-major order lets you stop early with the smallest answer.',
  },
  examples: [
    { name: 'Common numbers in the middle', raw: { mat: '1, 3, 5, 7\n2, 3, 4, 7\n3, 5, 7, 9' }, why: '3 and 7 are in every row; 3 is the smaller and fills its count first (1 is missing from the other rows).' },
    { name: 'Nothing shared', raw: { mat: '1, 2\n3, 4' }, why: 'No number is in both rows, so the answer is -1.' },
    { name: 'One row', raw: { mat: '4, 6, 8' }, why: 'The smallest input shape: with one row, its first number is already in every row.' },
    { name: 'One column', raw: { mat: '5\n5\n5' }, why: 'Each row holds just 5, so 5 is common.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_ROWS);
    const cols = randInt(rand, 1, MAX_COLS);
    const top = rand() < 0.6 ? Math.max(cols, 10) : HI;
    const lines: string[] = [];
    for (let k = 0; k < rows; k++) {
      const picked = new Set<number>();
      while (picked.size < cols) picked.add(randInt(rand, 1, top));
      lines.push([...picked].sort((a, b) => a - b).join(', '));
    }
    return { mat: lines.join('\n') };
  },
});
