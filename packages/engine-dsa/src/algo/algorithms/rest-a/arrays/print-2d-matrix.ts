import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly matrix: number[][];
}

const MAX = 5;
const LIMIT = 100000;

const header = solveNote(
  'returns the grid as text: one line per row, values separated by single spaces',
  'matrix',
  'A plain function is enough: the grid is only read and one piece of text comes back.',
  'Printing any table: a seating plan, a game board, a spreadsheet export.',
);

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter the grid: one row per line (or rows separated by ;), whole numbers separated by spaces or commas.');
  if (lines.length > MAX) return err('matrix', `The grid has ${S(lines.length)} rows; the limit is ${S(MAX)}.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^-?\d+$/.test(p) || Math.abs(Number(p)) > LIMIT);
    if (bad !== undefined) return err('matrix', `Row ${S(i + 1)}: "${bad}" is not a whole number from -${S(LIMIT)} to ${S(LIMIT)}.`);
    if (parts.length > MAX) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; the limit is ${S(MAX)}.`);
    if (i > 0 && parts.length !== rows[0]?.length) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} numbers; row 1 has ${S(rows[0]?.length ?? 0)}. Every row must be the same width.`);
    rows.push(parts.map((p): number => (Number(p) === 0 ? 0 : Number(p))));
  }
  return { ok: true, input: rows };
}

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The grid with the cell being written lit and the cells already written marked done. */
function writtenViz(matrix: number[][], r: number | null, c: number | null, all: boolean): Viz {
  const cols = matrix[0]?.length ?? 0;
  const ok = r !== null && c !== null && r < matrix.length && c < cols;
  const pos = ok ? r * cols + c : r !== null && r < matrix.length ? r * cols : -1;
  return gridViz(
    matrix.map((row) => row.map((x) => S(x))),
    {
      tones: matrix.map((row, i) => row.map((_, j) => (ok && i * cols + j === pos ? ('on' as const) : all || i * cols + j < pos ? ('done' as const) : ('plain' as const)))),
      current: ok ? [r, c] : null,
      depsLabel: 'cells already written',
    },
  );
}

export const print2dMatrix = problem<In, string>({
  id: 'print-2d-matrix',
  title: 'Print 2D Matrix',
  source: restCredit(1405, 'Print 2D Matrix', [
    page('TakeUForward practice page: "Print 2D Matrix"', 'https://takeuforward.org/practice/dsa/print-2d-matrix'),
  ]),
  family: 'array',
  catalogueIds: ['t1405'],
  fields: [{ name: 'matrix', label: 'Grid', hint: '1 to 5 rows, one per line (or separated by ;). Each row has the same 1 to 5 whole numbers from -100000 to 100000.' }],
  limits: '1–5 rows and 1–5 columns, each value -100000 to 100000. (The original allows 100 × 100; five by five keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  oracle({ matrix }) {
    const cols = matrix[0]?.length ?? 0;
    let text = '';
    for (let k = 0; k < matrix.length * cols; k++) {
      const value = matrix[Math.floor(k / cols)]?.[k % cols] ?? 0;
      text += `${S(value)}${k % cols === cols - 1 ? '\n' : ' '}`;
    }
    return text.slice(0, -1);
  },
  format: (o) => o,
  pic(v, input, line) {
    const r = at(v['r']);
    return writtenViz(input.matrix, r, at(v['c']), r === null && line > 3);
  },
  brute: {
    name: 'Collect each row as a list of words, then join',
    idea: 'Turn every cell into its own piece of text, gather one row\'s pieces in a list, join them with spaces, and finally join the rows with line breaks. Correct and easy to read, but it keeps a second copy of every value as a separate string before joining. Time is the same O(N·M) as the direct version; only the extra memory differs.',
    watch: ['lines', 'parts', 'r', 'c'],
    listing: `function solve({ matrix }) {
  const lines = [];
  let parts = [];
  for (let r = 0; r < matrix.length; r++) {
    parts = [];
    for (let c = 0; c < matrix[r].length; c++) {
      parts.push(String(matrix[r][c]));
    }
    lines.push(parts.join(' '));
  }
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts an empty list lines, one entry per finished row.', 'Rows are built separately and only glued together at the end.', 'It grows to N entries, one string per row.', 'Writing straight into one string avoids this list entirely.', 'Building output piece by piece before joining.'),
      N(3, 'Declares parts, the pieces of the row being built.', 'Each row\'s values are gathered before they are joined with spaces.', 'Declared once here so it can be shown; it is refilled for every row.', 'Declaring it inside the loop works the same for the program.', 'A scratch list reused per row.'),
      N(4, 'Visits each row r, top to bottom.', 'The output has one line per row, in the grid\'s order.', 'r runs from 0 to the last row index.', 'Walking columns first would print the grid turned on its side.', 'The outer loop of a row-major walk.'),
      N(5, 'Empties parts for the new row.', 'The previous row\'s values must not appear on this line.', 'A fresh empty array replaces the old one.', 'parts.length = 0 also clears it, but a new array is clearer.', 'Resetting per-row state.'),
      N(6, 'Visits each column c of row r, left to right.', 'Each line lists its row\'s values in their left-to-right order.', 'c runs from 0 to the row\'s last index.', 'Using matrix.length here would break on grids that are not square.', 'The inner loop of a row-major walk.'),
      N(7, 'Adds the cell\'s value, as text, to parts.', 'join needs the row\'s values gathered in order.', 'String turns a number such as -7 into the text "-7".', 'join would convert numbers itself; String makes the step visible.', 'Collecting tokens for a line.'),
      N(9, 'Joins the row\'s pieces with single spaces and stores the line.', 'Values on a line are separated by exactly one space, with none at the ends.', 'join puts the separator only between pieces.', 'Adding a space after every value leaves a trailing space.', 'Turning a list of tokens into one line.'),
      N(11, 'Joins all lines with line breaks and returns the text.', 'Each row must appear on its own line, top to bottom.', 'join puts a line break between rows but none after the last.', 'Printing each line as it is made is the same in a console program.', 'Assembling multi-line output.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(N·M)', reason: 'Every cell is turned into text once; the row lists and line strings hold another copy of all N·M values.' },
  },
  optimal: {
    name: 'Write each value straight into the output',
    idea: 'Walk the grid row by row and append each value to the output text directly, putting a space before every value except the first of its row and a line break between rows. No lists are built; time is O(N·M), since every value must be written, and the only memory is the output itself.',
    watch: ['out', 'r', 'c'],
    listing: `function solve({ matrix }) {
  let out = '';
  for (let r = 0; r < matrix.length; r++) {
    if (r > 0) {
      out += '\\n';
    }
    for (let c = 0; c < matrix[r].length; c++) {
      if (c > 0) {
        out += ' ';
      }
      out += matrix[r][c];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the output text empty.', 'Everything printed is appended to this one string.', 'A let, because the string is extended many times.', 'An array of pieces joined at the end is the other common choice.', 'Building text output incrementally.'),
      N(3, 'Visits each row r, top to bottom.', 'Rows are printed in the order they appear in the grid.', 'r runs from 0 to the last row index.', 'A for...of over the rows works too, without the index.', 'The outer loop of a row-major walk.'),
      N(4, 'Checks whether this is a row after the first.', 'A line break goes between rows, never before the first one.', 'r > 0 is false only for the top row.', 'Adding the break after each row needs a check for the last row instead.', 'Putting separators between items, not around them.'),
      N(5, 'Starts a new line by adding a line break.', 'The previous row is finished, so this row goes on the next line.', 'The two characters \\n in the listing mean one line-break character.', 'Collecting rows and joining them hides this check inside join.', 'Line separators in printed output.'),
      N(7, 'Visits each column c of row r, left to right.', 'Each value of the row is printed in its own place.', 'c runs from 0 to the row\'s last index.', 'Using matrix.length here would break on grids that are not square.', 'The inner loop of a row-major walk.'),
      N(8, 'Checks whether this value is not the first in its row.', 'A space goes between values, never before the first one.', 'c > 0 is false only in the leftmost column.', 'Printing "value + space" and trimming later is clumsier.', 'Putting separators between items, not around them.'),
      N(9, 'Adds a single space before the value.', 'Neighbouring values must be separated by exactly one space.', 'One space character appended to out.', 'A tab or comma would give a different output format.', 'Separators in printed output.'),
      N(11, 'Appends the cell\'s value to the output.', 'Every cell must appear once, in reading order.', 'Adding a number to a string writes its decimal text, minus sign included.', 'String(matrix[r][c]) makes the conversion explicit; the result is the same.', 'Writing values into text output.'),
      N(14, 'Returns the finished text.', 'All rows and all values have been written.', 'The text has N lines and no trailing space or line break.', 'console.log inside the loops would print instead of return.', 'The end of a full grid walk.'),
    ],
    complexity: { time: 'O(N·M)', space: 'O(1)', reason: 'Every cell is written once; apart from the output text itself, only two counters are stored.' },
  },
  teaching: {
    statement: 'You are given a rectangular grid of whole numbers with N rows and M columns; some may be negative. Print the grid: every row on its own line, top row first, with the values of a row in left-to-right order and separated by single spaces.',
    inputFormat: 'matrix: N rows of M whole numbers each, one row per line.',
    outputFormat: 'N lines of text; line i holds the M values of row i separated by single spaces, with no extra spaces at the ends.',
    intuition: 'Printing a grid is a row-major walk: the outer loop picks a row, the inner loop goes along it. The only care needed is the separators: a space between values and a line break between rows, never one at the end.',
    bruteForce: 'Turn each row into a list of value strings, join each list with spaces, then join the rows with line breaks: O(N·M) time and O(N·M) extra memory for the pieces.',
    optimal: 'Append straight into the output, adding a space before every value except the first of its row and a line break before every row except the first: O(N·M) time, no extra memory beyond the output.',
    edgeCases: ['A 1 × 1 grid → the output is just that one value.', 'Negative values keep their minus sign in the text.', 'A single row → one line, no line break at all.', 'A single column → N lines with one value each and no spaces.'],
    mistakes: ['Printing a space after every value, leaving a trailing space at the end of each line.', 'Using matrix.length as the inner loop bound, which breaks when the grid is not square.', 'Swapping the loops, which prints the columns as lines (the grid turned on its side).'],
    hints: ['How would you print one list with spaces between its values?', 'Do that for each row, and think about where the line breaks go.'],
    interview: 'A warm-up on nested loops: be explicit about separators (between items, not after them), and check a single row, a single column and negative values.',
  },
  examples: [
    { name: 'Two by three', raw: { matrix: '4 -1 9\n0 12 -30' }, why: 'A plain non-square grid with negatives: two lines of three values.' },
    { name: 'One cell', raw: { matrix: '-8' }, why: 'The smallest grid: no spaces and no line breaks at all.' },
    { name: 'One column', raw: { matrix: '5; 6; 7' }, why: 'Each row has one value, so every line has no space.' },
    { name: 'One row', raw: { matrix: '3 1 4 1 5' }, why: 'A single line: spaces between values, no line break.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const cols = randInt(rand, 1, rand() < 0.6 ? 3 : MAX);
    const hi = rand() < 0.7 ? 20 : LIMIT;
    const lines = Array.from({ length: rows }, () => Array.from({ length: cols }, (): number => randInt(rand, -hi, hi)).join(' '));
    return { matrix: lines.join('\n') };
  },
});
