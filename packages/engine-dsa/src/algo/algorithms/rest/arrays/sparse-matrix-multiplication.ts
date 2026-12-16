import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly mat1: number[][];
  readonly mat2: number[][];
}

const header = solveNote(
  'returns the matrix product mat1 × mat2, where most entries of both matrices are 0',
  'mat1 and mat2',
  'A plain function; both matrices are only read, and a new result matrix is returned.',
  'Multiplying sparse data: feature matrices, graph adjacency matrices, recommendation tables.',
);

const MAX = 5;

function parseMatrix(raw: string | undefined, field: string, what: string): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, `Enter ${what}: one row per line, whole numbers separated by spaces.`);
  if (lines.length > MAX) return err(field, `${what} has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > 100);
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: "${bad}" is not a whole number from -100 to 100.`);
    if (parts.length > MAX) return err(field, `Row ${S(i + 1)} has ${S(parts.length)} entries; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err(field, `Row ${S(i + 1)} has ${S(parts.length)} entries; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p) => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

/** mat1 | mat2 | result side by side, with the cells being multiplied and the cell being summed marked. */
function productViz(input: In, ans: unknown, i: number | null, p: number | null, j: number | null): Viz {
  const { mat1, mat2 } = input;
  const m = mat1.length;
  const k = mat2.length;
  const n = mat2[0]?.length ?? 0;
  const res = Array.isArray(ans) ? (ans as number[][]) : null;
  const offB = k + 1;
  const offC = k + 1 + n + 1;
  const height = Math.max(m, k);
  const cells: string[][] = [];
  const tones: Array<Array<'plain' | 'off' | 'on' | 'done' | 'muted'>> = [];
  for (let r = 0; r < height; r++) {
    const row: string[] = [];
    const tone: Array<'plain' | 'off' | 'on' | 'done' | 'muted'> = [];
    const put = (text: string, t: 'plain' | 'off' | 'on' | 'done' | 'muted'): void => {
      row.push(text);
      tone.push(t);
    };
    for (let c = 0; c < k; c++) {
      const x = mat1[r]?.[c];
      if (x === undefined) put('', 'muted');
      else put(S(x), x === 0 ? 'muted' : 'plain');
    }
    put('', 'muted');
    for (let c = 0; c < n; c++) {
      const x = mat2[r]?.[c];
      if (x === undefined) put('', 'muted');
      else put(S(x), x === 0 ? 'muted' : 'plain');
    }
    put('', 'muted');
    for (let c = 0; c < n; c++) {
      const x = r < m ? res?.[r]?.[c] : undefined;
      put(x === undefined ? '' : S(x), x === undefined ? 'muted' : 'done');
    }
    cells.push(row);
    tones.push(tone);
  }
  const colLabels = [...Array.from({ length: k }, (_, c) => `A${S(c)}`), '', ...Array.from({ length: n }, (_, c) => `B${S(c)}`), '', ...Array.from({ length: n }, (_, c) => `C${S(c)}`)];
  const deps: Array<[number, number]> = [];
  if (i !== null && p !== null && i < m && p < k) deps.push([i, p]);
  if (p !== null && j !== null && p < k && j < n) deps.push([p, offB + j]);
  const current: [number, number] | null = i !== null && j !== null && i < m && j < n ? [i, offC + j] : null;
  return gridViz(cells, { tones, colLabels, current, deps, depsLabel: 'A = mat1, B = mat2, C = result; marked: the two entries being multiplied into the current result cell' });
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const sparseMatrixMultiplication = problem<In, number[][]>({
  id: 'sparse-matrix-multiplication',
  title: 'Sparse Matrix Multiplication',
  source: restCredit(322, 'Sparse Matrix Multiplication', [
    page('TakeUForward practice page: "Sparse Matrix Multiplication"', 'https://takeuforward.org/practice/dsa/sparse-matrix-multiplication'),
    doocs(311, 'Sparse Matrix Multiplication'),
    leetcode('sparse-matrix-multiplication', 311, 'Sparse Matrix Multiplication'),
  ]),
  family: 'array',
  catalogueIds: ['t0322'],
  fields: [
    { name: 'mat1', label: 'Matrix 1 (m × k)', hint: 'One row per line, whole numbers from -100 to 100 separated by spaces. 1 to 5 rows of 1 to 5 entries.', multiline: true },
    { name: 'mat2', label: 'Matrix 2 (k × n)', hint: 'As many rows as matrix 1 has columns; 1 to 5 entries per row.', multiline: true },
  ],
  limits: 'm, k, n from 1 to 5; entries -100 to 100; matrix 2 has as many rows as matrix 1 has columns. (The original allows sizes up to 100; five keeps every entry visible.)',
  parse(raw): Parsed<In> {
    const a = parseMatrix(raw['mat1'], 'mat1', 'matrix 1');
    if (!a.ok) return a;
    const b = parseMatrix(raw['mat2'], 'mat2', 'matrix 2');
    if (!b.ok) return b;
    const k = a.input[0]?.length ?? 0;
    if (b.input.length !== k) return err('mat2', `Matrix 2 has ${S(b.input.length)} rows but matrix 1 has ${S(k)} columns; they must match to multiply.`);
    return { ok: true, input: { mat1: a.input, mat2: b.input } };
  },
  oracle({ mat1, mat2 }) {
    const n = mat2[0]?.length ?? 0;
    const columns = Array.from({ length: n }, (_, j) => mat2.map((row) => row[j] ?? 0));
    return mat1.map((row) => columns.map((col) => row.reduce((s, x, p) => s + x * (col[p] ?? 0), 0)));
  },
  format: (o) => o.map((row) => row.map((x) => S(x === 0 ? 0 : x)).join(' ')).join('\n'),
  pic(v, input) {
    return productViz(input, v['ans'], num(v['i']), num(v['p']), num(v['j']));
  },
  brute: {
    name: 'Textbook triple loop',
    idea: 'Each result cell (i, j) is row i of mat1 times column j of mat2: add mat1[i][p] × mat2[p][j] over every p. Three nested loops, m × n × k multiplications, most of them 0 × something when the matrices are sparse.',
    watch: ['i', 'j', 'p', 'ans'],
    listing: `function solve({ mat1, mat2 }) {
  const m = mat1.length;
  const k = mat2.length;
  const n = mat2[0].length;
  const ans = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      for (let p = 0; p < k; p++) {
        ans[i][j] += mat1[i][p] * mat2[p][j];
      }
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads m, the number of rows of mat1.', 'The result has one row per row of mat1.', 'Reads mat1.length, the row count.', 'Reading it inside each loop repeats the lookup.', 'Naming matrix dimensions once.'),
      N(3, 'Reads k, the shared inner size.', 'mat1 has k columns and mat2 has k rows; each result cell sums k products.', 'mat2.length, which the input check makes equal to mat1\'s width.', 'mat1[0].length is the same number.', 'Naming matrix dimensions once.'),
      N(4, 'Reads n, the number of columns of mat2.', 'The result has one column per column of mat2.', 'The width of mat2\'s first row.', 'Every row has the same width, so any row would do.', 'Naming matrix dimensions once.'),
      N(5, 'Creates the m × n result filled with 0.', 'Products are added into these cells.', 'Array.from builds m separate rows of n zeros.', 'fill with one shared row would make every row the same object.', 'Allocating an output grid.'),
      N(6, 'Picks the result row i.', 'Every row of mat1 produces a row of the result.', 'i runs from 0 to m - 1.', 'The loop order can change (see the better approach).', 'The outer loop of matrix multiplication.'),
      N(7, 'Picks the result column j.', 'Every column of mat2 produces a column of the result.', 'j runs from 0 to n - 1.', 'Putting p before j lets zeros of mat1 be skipped.', 'The middle loop of matrix multiplication.'),
      N(8, 'Walks p along row i of mat1 and down column j of mat2.', 'Cell (i, j) is the sum over p of matching entries.', 'p runs from 0 to k - 1.', 'Nothing here skips zeros, so sparse inputs gain nothing.', 'The inner loop of a dot product.'),
      N(9, 'Adds one product into cell (i, j).', 'That is the definition of a matrix product.', 'Multiplies mat1[i][p] by mat2[p][j] and adds it.', 'Summing into a local variable then storing once is a small speed-up.', 'Accumulating a dot product.'),
      N(13, 'Returns the result matrix.', 'Every cell has received all k of its products.', 'ans is the m × n product grid.', 'Nothing else is needed.', 'The end of a multiplication.'),
    ],
    complexity: { time: 'O(m·n·k)', space: 'O(m·n)', reason: 'Three nested loops perform m × n × k multiplications whatever the zeros; only the result matrix is stored.' },
  },
  better: {
    name: 'Reorder the loops and skip zeros of mat1',
    idea: 'Swap the inner loops so that p comes before j. Then each entry mat1[i][p] is used for a whole row of the result at once, and if it is 0 the entire inner loop can be skipped. Sparse mat1 means most rows of work vanish.',
    watch: ['i', 'p', 'j', 'ans'],
    listing: `function solve({ mat1, mat2 }) {
  const m = mat1.length;
  const k = mat2.length;
  const n = mat2[0].length;
  const ans = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      if (mat1[i][p] === 0) continue;
      for (let j = 0; j < n; j++) {
        ans[i][j] += mat1[i][p] * mat2[p][j];
      }
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads m, the number of rows of mat1.', 'The result has one row per row of mat1.', 'Reads mat1.length, the row count.', 'Reading it inside each loop repeats the lookup.', 'Naming matrix dimensions once.'),
      N(3, 'Reads k, the shared inner size.', 'mat1 has k columns and mat2 has k rows.', 'mat2.length, equal to mat1\'s width.', 'mat1[0].length is the same number.', 'Naming matrix dimensions once.'),
      N(4, 'Reads n, the number of columns of mat2.', 'The result has one column per column of mat2.', 'The width of mat2\'s first row.', 'Every row has the same width, so any row would do.', 'Naming matrix dimensions once.'),
      N(5, 'Creates the m × n result filled with 0.', 'Products are added into these cells.', 'Array.from builds m separate rows of n zeros.', 'fill with one shared row would make every row the same object.', 'Allocating an output grid.'),
      N(6, 'Picks the result row i.', 'Row i of the result depends only on row i of mat1.', 'i runs from 0 to m - 1.', 'Same outer loop as the brute force.', 'The outer loop of matrix multiplication.'),
      N(7, 'Picks entry p of row i in mat1.', 'With p outside j, one entry of mat1 feeds a whole result row.', 'p runs from 0 to k - 1.', 'The i-j-p order of the brute force cannot skip anything.', 'Loop reordering to expose a skip.'),
      N(8, 'Skips the entry if it is 0.', 'A zero contributes nothing to any cell of result row i.', 'continue jumps straight to the next p, saving n multiplications.', 'Checking mat2[p][j] too needs the compressed lists of the optimal approach.', 'Pruning work by the sparsity of one input.'),
      N(9, 'Walks j across row p of mat2.', 'mat1[i][p] multiplies every entry of row p of mat2.', 'j runs from 0 to n - 1.', 'Zeros of mat2 are still visited here.', 'Scaling one row and adding it to another.'),
      N(10, 'Adds mat1[i][p] × mat2[p][j] into cell (i, j).', 'Over all p this builds the same sums as the brute force.', 'The same product, just accumulated in a different order.', 'Addition order does not matter for whole numbers.', 'Accumulating a row-times-matrix product.'),
      N(14, 'Returns the result matrix.', 'Every non-zero entry of mat1 has been used.', 'ans is the m × n product grid.', 'Nothing else is needed.', 'The end of a multiplication.'),
    ],
    complexity: { time: 'O(m·k + L1·n)', space: 'O(m·n)', reason: 'Every entry of mat1 is checked once (m·k), and only its L1 non-zero entries run the n-step inner loop. Only the result matrix is stored.' },
  },
  optimal: {
    name: 'Compress both matrices to non-zero lists',
    idea: 'Turn each row of both matrices into a list of its non-zero [column, value] pairs. Then for each non-zero mat1[i][p], walk only the non-zero entries of row p of mat2. The work is the number of non-zero pairs that actually meet.',
    watch: ['i', 'p', 'a', 'j', 'b', 'ans', 'c', 'list'],
    listing: `function solve({ mat1, mat2 }) {
  const m = mat1.length;
  const n = mat2[0].length;
  const rows1 = compress(mat1);
  const rows2 = compress(mat2);
  const ans = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (const [p, a] of rows1[i]) {
      for (const [j, b] of rows2[p]) {
        ans[i][j] += a * b;
      }
    }
  }
  return ans;
}
function compress(mat) {
  const out = [];
  for (const row of mat) {
    const list = [];
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== 0) {
        list.push([c, row[c]]);
      }
    }
    out.push(list);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Reads m, the number of rows of mat1.', 'The result has one row per row of mat1.', 'Reads mat1.length, the row count.', 'Reading it inside each loop repeats the lookup.', 'Naming matrix dimensions once.'),
      N(3, 'Reads n, the number of columns of mat2.', 'The result has one column per column of mat2.', 'The width of mat2\'s first row.', 'k is not needed: the compressed lists say where to stop.', 'Naming matrix dimensions once.'),
      N(4, 'Compresses mat1 into rows1.', 'rows1[i] lists only the non-zero entries of row i, as [column, value].', 'Calls compress, defined below.', 'Skipping zeros on the fly (the better approach) still visits them.', 'Preprocessing sparse input once.'),
      N(5, 'Compresses mat2 into rows2.', 'rows2[p] lists the non-zero entries of row p, so zeros of mat2 are skipped too.', 'The same compress function.', 'Compressing mat2 by columns would suit an i-j-p loop order instead.', 'Preprocessing sparse input once.'),
      N(6, 'Creates the m × n result filled with 0.', 'Products are added into these cells.', 'Array.from builds m separate rows of n zeros.', 'A map of non-zero results would save memory for very sparse outputs.', 'Allocating an output grid.'),
      N(7, 'Picks the result row i.', 'Row i of the result depends only on row i of mat1.', 'i runs from 0 to m - 1.', 'Same outer loop as before.', 'The outer loop of matrix multiplication.'),
      N(8, 'Takes each non-zero entry a = mat1[i][p].', 'Only non-zero entries of mat1 can contribute.', 'Destructures [p, a] from rows1[i].', 'Looping p over all k columns would visit zeros again.', 'Iterating a compressed row.'),
      N(9, 'Takes each non-zero entry b = mat2[p][j].', 'a meets only the non-zero entries of row p of mat2.', 'Destructures [j, b] from rows2[p].', 'Looping j over all n columns would visit zeros of mat2.', 'Iterating a compressed row.'),
      N(10, 'Adds a × b into cell (i, j).', 'Each pair of non-zeros that meet contributes one product.', 'The same sum as the textbook formula, minus every zero term.', 'Nothing simpler adds the product.', 'Accumulating only non-zero products.'),
      N(14, 'Returns the result matrix.', 'Every meeting pair of non-zeros has been added.', 'ans is the m × n product grid.', 'Nothing else is needed.', 'The end of a multiplication.'),
      N(16, 'Declares compress, which lists each row\'s non-zero entries.', 'Both matrices need the same transformation.', 'Takes a matrix and returns one list per row.', 'Writing the loop twice inline would repeat code.', 'A small helper for preprocessing.'),
      N(17, 'Creates the list of compressed rows, out.', 'One entry per row of the matrix.', 'An empty array that grows with push.', 'map over the rows would do the same in one expression.', 'Building a parallel structure.'),
      N(18, 'Takes each row of the matrix.', 'Every row is compressed separately.', 'for...of gives the rows in order, so out[r] matches row r.', 'An index loop works the same way.', 'Visiting every row.'),
      N(19, 'Creates the pair list for this row.', 'It will hold [column, value] for each non-zero entry.', 'Starts as an empty array.', 'Two parallel arrays (columns, values) are an equivalent layout (CSR format).', 'Compressed sparse row storage.'),
      N(20, 'Walks c across the row.', 'Each entry is checked once.', 'c runs from 0 to the row\'s width - 1.', 'There is no way to find non-zeros without reading each entry once.', 'A one-time scan.'),
      N(21, 'Checks whether the entry is non-zero.', 'Only non-zero entries can add anything to a product.', 'Compares row[c] with 0.', 'Keeping zeros would undo the compression.', 'Filtering while compressing.'),
      N(22, 'Appends the pair [c, value].', 'The multiplication needs both the column and the value.', 'push keeps pairs in column order.', 'Storing only columns would force a lookup into the matrix later.', 'Building a sparse row.'),
      N(25, 'Adds the finished row list to out.', 'Row r of the matrix becomes out[r], possibly empty.', 'push appends it.', 'Skipping empty rows would break the row numbering.', 'Building a parallel structure.'),
      N(27, 'Returns the compressed matrix.', 'solve uses it to visit only non-zeros.', 'out has one list per row.', 'Nothing else is needed.', 'The end of a preprocessing helper.'),
    ],
    complexity: { time: 'O(m·n·k)', space: 'O(m·n)', reason: 'In the worst case (no zeros) every pair still meets, so m·n·k products; with sparse input the work is the compression (m·k + k·n) plus one product per meeting pair of non-zeros. The result takes m·n memory, the lists at most m·k + k·n.' },
  },
  teaching: {
    statement: 'Multiply two matrices: mat1 with m rows and k columns, and mat2 with k rows and n columns. Most entries of both are 0. Return the m × n product, where the entry in row i and column j is the sum over p of mat1[i][p] × mat2[p][j].',
    inputFormat: 'mat1 and mat2: rows of whole numbers, one row per line. mat2 has as many rows as mat1 has columns. Entries may be negative.',
    outputFormat: 'The product matrix, one row per line.',
    intuition: 'A product term is 0 whenever either factor is 0, so the only terms worth computing are pairs where mat1[i][p] and mat2[p][j] are both non-zero. Changing the loop order to i, p, j puts one mat1 entry in charge of a whole result row; listing each row\'s non-zeros lets both sides skip their zeros.',
    bruteForce: 'Three nested loops i, j, p with all m·n·k multiplications: O(m·n·k) time even for nearly empty matrices.',
    optimal: 'Compress each row of both matrices into its non-zero (column, value) pairs, then for each non-zero mat1[i][p] add into row i using only the non-zeros of row p of mat2. Still O(m·n·k) in the worst case, but proportional to the non-zeros that meet for sparse input.',
    edgeCases: ['Negative entries: products and sums can be negative, and two non-zero terms can cancel to 0.', '1 × 1 matrices: the product is a single number.', 'A row of mat1 that is all zeros gives an all-zero row in the result.', 'Non-square shapes, such as 1 × 3 times 3 × 2.'],
    mistakes: ['Skipping a result cell because its sum came out 0, when the cell must still be printed as 0.', 'Compressing mat2 by rows but looping in i-j-p order, which needs it by columns.', 'Mixing up k (mat1\'s columns, mat2\'s rows) with n.'],
    hints: ['When does a single term mat1[i][p] × mat2[p][j] matter?', 'If p is the middle loop, what does one entry of mat1 multiply?', 'How could you skip the zeros of mat2 as well?'],
    interview: 'Clarify the shapes and how sparse the inputs are. Show the triple loop, then the i-p-j reordering with the zero skip, then the compressed rows (essentially CSR format). Discuss that the worst case is unchanged and when the preprocessing pays for itself (many multiplications with the same matrix).',
  },
  examples: [
    { name: 'Sparse 2 × 3 times 3 × 3', raw: { mat1: '2 0 0\n0 0 -3', mat2: '0 4 0\n0 0 0\n5 0 -1' }, why: 'Each row of mat1 has one non-zero, so only one row of mat2 is used per result row; one negative factor flips signs.' },
    { name: 'Single zero', raw: { mat1: '0', mat2: '5' }, why: '1 × 1 matrices, and the only entry of mat1 is 0, so every approach skips all work but the brute force.' },
    { name: 'Dense with negatives', raw: { mat1: '1 -2\n3 4', mat2: '-1 0\n2 5' }, why: 'Negative entries everywhere; sums mix signs, and one zero in mat2 is skipped by the compressed version only.' },
    { name: 'Row vector times 3 × 2', raw: { mat1: '0 3 0', mat2: '1 2\n4 0\n9 9' }, why: 'A non-square shape: 1 × 3 times 3 × 2 gives a 1 × 2 result.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX);
    const k = randInt(rand, 1, MAX);
    const n = randInt(rand, 1, MAX);
    const density = rand() < 0.3 ? 0.7 : 0.3;
    const big = rand() < 0.2;
    const entry = (): number => (rand() < density ? (rand() < 0.5 ? -1 : 1) * randInt(rand, 1, big ? 100 : 9) : 0);
    const make = (r: number, c: number): string => Array.from({ length: r }, () => Array.from({ length: c }, entry).join(' ')).join('\n');
    return { mat1: make(m, k), mat2: make(k, n) };
  },
});
