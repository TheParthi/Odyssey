import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly matrix: number[][];
  readonly k: number;
}

const MAXN = 4;
const LIM = 50;

const header = solveNote(
  'returns the k-th smallest value of a square matrix whose rows and columns are both sorted',
  'matrix and k',
  'A plain function is enough: the matrix is only read and one number comes back.',
  'Rank questions over data sorted in two directions: sorted tables, pairwise-sum grids, merged sorted feeds.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the matrix: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAXN) return err('matrix', `The matrix has ${S(lines.length)} rows; the limit is ${S(MAXN)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Number(p) < -LIM || Number(p) > LIM);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(LIM)} to ${S(LIM)}.`);
    if (parts.length !== lines.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the matrix must be square, so every row needs ${S(lines.length)}.`);
    const row = parts.map(Number);
    if (row.some((x, c) => c > 0 && x < (row[c - 1] ?? x))) return err('matrix', `Row ${S(i + 1)} is not sorted from smallest to largest.`);
    const above = rows[i - 1];
    if (above !== undefined && row.some((x, c) => x < (above[c] ?? x))) return err('matrix', `Row ${S(i + 1)} breaks a column: every column must be sorted from top to bottom too.`);
    rows.push(row);
  }
  return { ok: true, input: rows };
}

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function matrixPic(matrix: number[][], mid: number | null, r: number | null, col: number | null): Viz {
  const n = matrix.length;
  const cur: readonly [number, number] | null = r !== null && col !== null && r >= 0 && r < n && col >= 0 && col < n ? [r, col] : null;
  return gridViz(
    matrix.map((row) => row.map((x) => S(x))),
    {
      tones: matrix.map((row) => row.map((x): 'plain' | 'done' | 'muted' => (mid === null ? 'plain' : x <= mid ? 'done' : 'muted'))),
      current: cur,
      depsLabel: mid === null ? 'the matrix' : `cells at most mid = ${S(mid)} (green)`,
    },
  );
}

export const kthSmallestElementInASortedMatrix = problem<In, number>({
  id: 'kth-smallest-element-in-a-sorted-matrix',
  title: 'Kth Smallest Element in a Sorted Matrix',
  source: xCredit('x015', 'Kth Smallest Element in a Sorted Matrix', [
    page('TakeUForward article: "Kth Smallest Element in a Sorted Matrix"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/kth-smallest-element-in-a-sorted-matrix'),
    doocs(378, 'Kth Smallest Element in a Sorted Matrix'),
    leetcode('kth-smallest-element-in-a-sorted-matrix', 378, 'Kth Smallest Element in a Sorted Matrix'),
  ]),
  family: 'search-sort',
  catalogueIds: ['x015'],
  fields: [
    { name: 'matrix', label: 'Matrix', hint: `A square of 1 to ${S(MAXN)} rows, one row per line (or separated by ;). Whole numbers from -${S(LIM)} to ${S(LIM)}; every row and every column sorted from smallest to largest.` },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to n × n: which smallest value to return (1 = the minimum).' },
  ],
  limits: `An n × n matrix with 1 ≤ n ≤ ${S(MAXN)}, values -${S(LIM)} to ${S(LIM)}, rows and columns sorted; 1 ≤ k ≤ n². (The original allows n up to 300 and values down to -10⁹ and up to 10⁹; four by four keeps every count visible.)`,
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    const n = m.input.length;
    const k = intValue(raw['k'], 'k', 1, n * n);
    if (!k.ok) return k;
    return { ok: true, input: { matrix: m.input, k: k.input } };
  },
  oracle({ matrix, k }) {
    const cells: number[] = matrix.flat();
    let answer = Infinity;
    for (const v of cells) {
      const upTo = cells.filter((x) => x <= v).length;
      if (upTo >= k && v < answer) answer = v;
    }
    return answer;
  },
  format: (o) => S(o),
  pic(v, input) {
    return matrixPic(input.matrix, at(v['mid']), at(v['r']), at(v['col']));
  },
  brute: {
    name: 'Copy every value out and sort',
    idea: 'Ignore the sorted structure: copy all n² values into one list, sort it, and read position k - 1. Simple and always right, but it spends O(n² log n) time and O(n²) memory.',
    watch: ['row', 'x', 'all'],
    pic(v, input) {
      return matrixPic(input.matrix, null, null, null);
    },
    listing: `function solve({ matrix, k }) {
  const all = [];
  for (const row of matrix) {
    for (const x of row) {
      all.push(x);
    }
  }
  all.sort((a, b) => a - b);
  return all[k - 1];
}`,
    notes: [
      header,
      N(2, 'Starts an empty list, all, for every value.', 'Sorting needs the values in one flat list.', 'An array literal; it will hold n² numbers.', 'matrix.flat() builds the same list in one call.', 'Flattening a 2D structure before a 1D algorithm.'),
      N(3, 'Visits the rows of the matrix one by one.', 'Every value of every row must be collected.', 'for...of hands over each row array in turn.', 'An index loop over r works the same.', 'The outer loop of a full grid scan.'),
      N(4, 'Visits each value x of the current row.', 'Each value belongs in the flat list.', 'for...of over the row array.', 'row.forEach would need a callback, which the listing avoids.', 'The inner loop of a full grid scan.'),
      N(5, 'Appends x to the flat list.', 'The list grows to all n² values, duplicates included.', 'push adds at the end in O(1).', 'Keeping duplicates matters: k counts every copy.', 'Collecting values before sorting them.'),
      N(8, 'Sorts the flat list from smallest to largest.', 'In sorted order the k-th smallest sits at index k - 1.', 'The comparator a - b sorts numbers by value, not as text.', 'The default sort would put -10 after -2 and 10 before 9.', 'Ranking any unordered collection.'),
      N(9, 'Returns the value at index k - 1.', 'k counts from 1 but array indices start at 0.', 'A direct index read into the sorted list.', 'A heap would give the answer without the full sort.', 'Reading an order statistic from a sorted list.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n²)', reason: 'All n² values are copied (O(n²) memory) and sorted, which costs O(n² log n²) = O(n² log n) comparisons.' },
  },
  optimal: {
    name: 'Binary search on the value, counting with a staircase',
    idea: 'The answer is the smallest value v with at least k cells ≤ v. Search v between the matrix\'s minimum and maximum; for each guess count the cells ≤ v by walking a staircase from the top-right corner, which takes O(n) because rows and columns are sorted.',
    watch: ['n', 'lo', 'hi', 'mid', 'count', 'col', 'r'],
    listing: `function solve({ matrix, k }) {
  const n = matrix.length;
  let lo = matrix[0][0];
  let hi = matrix[n - 1][n - 1];
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    let col = n - 1;
    for (let r = 0; r < n; r++) {
      while (col >= 0 && matrix[r][col] > mid) {
        col--;
      }
      count += col + 1;
    }
    if (count >= k) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Reads the side length n of the square.', 'Loops and the corner cells are given in terms of n.', 'matrix.length is the number of rows, equal to the columns.', 'Reading matrix[0].length gives the same n.', 'Any square-grid algorithm.'),
      N(3, 'Sets lo to the top-left cell, the smallest value.', 'The answer can be no smaller than the matrix minimum.', 'Sorted rows and columns put the minimum at [0][0].', 'A fixed -10⁹ also works but costs extra search rounds.', 'Opening a binary search on the answer.'),
      N(4, 'Sets hi to the bottom-right cell, the largest value.', 'The answer can be no larger than the matrix maximum.', 'Sorted rows and columns put the maximum at [n-1][n-1].', 'A fixed 10⁹ also works but costs extra rounds.', 'Opening a binary search on the answer.'),
      N(5, 'Keeps halving while the range holds more than one value.', 'When lo meets hi the smallest value with enough cells is found.', 'Each round either lowers hi to mid or raises lo past mid.', 'lo <= hi with a stored answer is the other common template.', 'The loop of a lower-bound binary search.'),
      N(6, 'Picks the middle value mid of the range.', 'Testing the middle halves the range whatever the result.', 'Math.floor rounds down, also for negative sums.', 'lo + (hi - lo) / 2 avoids 32-bit overflow in other languages.', 'Choosing a guess in a binary search on values.'),
      N(7, 'Starts count at 0 for this guess.', 'count will hold how many cells are at most mid.', 'A fresh counter every round.', 'Reusing the last round\'s count would mix two guesses.', 'Counting under a threshold.'),
      N(8, 'Starts col at the last column.', 'The staircase begins in the top-right corner.', 'Index n - 1; it only ever moves left.', 'Starting bottom-left and moving up works the same way.', 'A staircase walk over a doubly sorted grid.'),
      N(9, 'Moves down the rows one at a time.', 'Each row adds its own count of cells at most mid.', 'r runs from 0 to n - 1.', 'A binary search per row costs O(n log n) per round instead of O(n).', 'The row loop of a staircase count.'),
      N(10, 'Steps left while the cell at (r, col) is bigger than mid.', 'Columns are sorted down, so a column too big here stays too big in lower rows.', 'col only decreases, so this inner loop moves at most n times per round in total.', 'Restarting col at n - 1 for each row would cost O(n²).', 'Shrinking a boundary that only moves one way.'),
      N(11, 'Moves col one column to the left.', 'The cell at col was bigger than mid, so it is not counted.', 'col decreases by one.', 'Jumping by binary search is possible but not needed.', 'A monotone pointer walk.'),
      N(13, 'Adds the col + 1 cells of row r that are at most mid.', 'Columns 0 to col of this row are all at most mid because the row is sorted.', 'col + 1 is 0 when the whole row is too big.', 'Counting each cell one by one would be O(n²).', 'Turning a boundary position into a count.'),
      N(15, 'Checks whether at least k cells are at most mid.', 'If so, mid is big enough and the answer is mid or smaller.', 'Compares the staircase count with k.', 'count > k would skip answers that repeat.', 'The test of a lower-bound binary search.'),
      N(16, 'Moves hi down to mid.', 'mid itself may be the answer, so it stays in range.', 'hi = mid, not mid - 1.', 'hi = mid - 1 could throw away the answer.', 'Keeping a feasible guess in a lower-bound search.'),
      N(18, 'Moves lo up past mid.', 'Fewer than k cells are at most mid, so the answer is bigger.', 'lo = mid + 1 drops mid and everything below it.', 'lo = mid could loop forever when hi = lo + 1.', 'Dropping an infeasible guess.'),
      N(21, 'Returns lo, the smallest value with at least k cells at most it.', 'That value is the k-th smallest, and it is always a value in the matrix.', 'lo and hi have met.', 'Returning mid would be wrong after the last round.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log(max - min))', space: 'O(1)', reason: 'The value range halves each round, so there are log(max - min) rounds; each counts with a staircase walk of at most 2n moves. Only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You get a square grid of numbers where every row reads from smallest to largest left to right and every column reads from smallest to largest top to bottom. Given k, return the value that would be in position k if all the numbers were laid out in one sorted line (repeated values each take their own position).',
    inputFormat: 'matrix: n rows of n whole numbers, each row and column sorted. k: a whole number from 1 to n².',
    outputFormat: 'One number: the k-th smallest value of the matrix.',
    intuition: 'Asking "how many cells are at most v?" is cheap: start at the top-right corner, step left while the cell is too big, step down otherwise. That count only grows as v grows, so the smallest v whose count reaches k can be found by binary search over values.',
    bruteForce: 'Copy all n² values into a list and sort it; the answer is at index k - 1. O(n² log n) time and O(n²) memory.',
    optimal: 'Binary search the answer between the top-left and bottom-right values; each guess is counted with an O(n) staircase walk. O(n log(max - min)) time, O(1) memory.',
    edgeCases: ['n = 1: the only value is the answer.', 'Negative values: the middle guess must round down correctly (Math.floor, not truncation).', 'Repeated values: the count uses "at most", so duplicates are counted.', 'k = n² returns the bottom-right value; k = 1 returns the top-left value.', 'Values near ±10⁹ in the original: lo + hi overflows a 32-bit int, so use lo + (hi - lo) / 2 there.'],
    mistakes: ['Using count > k, which misses the answer when it is repeated.', 'Setting hi = mid - 1 when count >= k, which can skip the answer.', 'Rounding the middle toward zero with negative values, which can stall the loop.', 'Assuming the k-th smallest is in row k / n — rows overlap in value.'],
    hints: ['Where are the smallest and largest values in such a matrix?', 'For a guess v, can you count the cells at most v without looking at every cell?', 'If at least k cells are at most v, what does that tell you about the answer?'],
    interview: 'Start with the sort baseline, then mention a min-heap merge of the rows (O(k log n)). The binary search on values with a staircase count is the strongest answer; explain why the returned lo is always a real matrix value.',
  },
  examples: [
    { name: 'Overlapping rows', raw: { matrix: '2 4 9\n3 6 11\n7 8 14', k: '5' }, why: 'Rows overlap in value, so the 5th smallest (7) sits in the last row; the search narrows from 2..14.' },
    { name: 'Single cell', raw: { matrix: '-6', k: '1' }, why: 'n = 1 and a negative value: lo already equals hi, so the loop never runs.' },
    { name: 'Repeats and negatives', raw: { matrix: '-5 -1 -1 3; -4 -1 0 3; -2 0 2 5; 1 4 6 9', k: '6' }, why: 'Negative middles round down and the answer -1 is repeated, so counting "at most" matters.' },
    { name: 'Largest k', raw: { matrix: '1 5; 2 5', k: '4' }, why: 'k = n² gives the bottom-right value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const step = rand() < 0.3 ? 1 : 4;
    const base = randInt(rand, -20, 20);
    const m: number[][] = [];
    for (let r = 0; r < n; r++) {
      const row: number[] = [];
      for (let c = 0; c < n; c++) {
        const up = r > 0 ? (m[r - 1]?.[c] ?? base) : base;
        const left = c > 0 ? (row[c - 1] ?? base) : base;
        row.push(Math.max(up, left) + (r === 0 && c === 0 ? 0 : randInt(rand, 0, step)));
      }
      m.push(row);
    }
    const k = randInt(rand, 1, n * n);
    return { matrix: m.map((row) => row.join(' ')).join('\n'), k: S(k) };
  },
});
