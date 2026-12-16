import { makePattern, type Note, type OptLine, type PatternSpec } from './factory.js';
import { pushJoined, repeatRun, rowsN, tokenRule, widthBox } from './notes.js';

/**
 * The 22 printing patterns of the A2Z sheet (positions 13–34), in sheet order. Shapes were read
 * from the example pictures on each TakeUForward practice page; statements, rules, notes and
 * oracles are Odyssey's own.
 */

type E = Record<string, unknown> & { n: number; r: number };
const num = (e: E, k: string): number => e[k] as number;
const str = (e: E, k: string): string => e[k] as string;
const list = (e: E, k: string): ReadonlyArray<number | string> => e[k] as ReadonlyArray<number | string>;
const letter = (i: number): string => String.fromCharCode(65 + i);
const S = (v: unknown): string => (typeof v === 'string' ? `"${v}"` : JSON.stringify(v));

function L(code: string, name: string, value: (e: E) => unknown, say: (e: E) => string, note: Note): OptLine {
  return { code, name, value: value as OptLine['value'], say: say as OptLine['say'], note };
}
function N(what: string, why: string, how: string, choice: string, when: string): Note {
  return { what, why, how, choice, when };
}

type Body = Omit<PatternSpec, 'num' | 'id' | 'catalogueId' | 'tufRow' | 'sheetPos' | 'title' | 'bruteName' | 'optName' | 'bruteReason' | 'optReason' | 'push'> & {
  readonly push: (e: E) => string;
  readonly box: string;
  readonly size: string;
};

/** [TUF problem-list row, A2Z sheet position] for Pattern 1 … 22. */
const WHERE: ReadonlyArray<readonly [number, number]> = [
  [896, 13], [953, 14], [975, 15], [984, 16], [986, 17], [995, 18], [997, 19], [1006, 20], [1008, 21], [898, 22], [907, 23],
  [909, 24], [918, 25], [920, 26], [929, 27], [931, 28], [940, 29], [942, 30], [951, 31], [962, 32], [964, 33], [973, 34],
];

function pattern(num: number, title: string, b: Body): PatternSpec {
  const where = WHERE[num - 1];
  if (where === undefined) throw new Error(`no source row for pattern ${String(num)}`);
  const { box, size, push, ...rest } = b;
  return {
    ...rest,
    push: push as PatternSpec['push'],
    num,
    id: `pattern-${String(num)}`,
    catalogueId: `t${String(where[0]).padStart(4, '0')}`,
    tufRow: where[0],
    sheetPos: where[1],
    title: `Pattern ${String(num)}: ${title}`,
    bruteName: 'Check every cell of the bounding box',
    optName: 'Build each row from its runs',
    bruteReason: `Every cell of the ${box} bounding box is tested once, and the rows kept hold about as many characters, so time and space both grow with n².`,
    optReason: `Each row is made directly from its run lengths, so the work per row equals that row's length; in total that is the size of the picture, ${size}.`,
  };
}

// Note text shared by several patterns.
const blankOutside = 'Outside the shape the cell is a blank, which keeps the visible part in its right columns.';
const starsRun = (count: string, why: string): Note =>
  repeatRun(`Makes this row's run of stars: ${count} of them in one string.`, why, `'*'.repeat(${count}) returns a string of that many stars.`);
const spacesRun = (count: string, why: string): Note =>
  repeatRun(`Makes the blanks that push this row's shape right: ${count} spaces.`, why, `' '.repeat(${count}) returns that many spaces; with a count of 0 it returns ''.`);
const countingList = (count: string, first: string): Note =>
  N(
    `Lists the numbers this row shows: ${count} values counting up from ${first}.`,
    'The row is a run of consecutive numbers, so only its length and its first value need working out.',
    'Array.from with a length makes the list; the arrow turns each position i into its value.',
    'A loop that pushes each value works the same; Array.from says "a list of this length" in one line.',
    'Making a numbered sequence of known length: page numbers, labels, test data.',
  );
const lettersList = (count: string, first: string): Note =>
  N(
    `Lists the letters this row shows: ${count} letters counting up from ${first}.`,
    'Letters follow each other like numbers do, so the row is a run of consecutive letter codes.',
    'String.fromCharCode(65 + i) turns 0 into A, 1 into B and so on; Array.from makes one per position.',
    'Indexing into a string such as "ABCDEFGHI" also works and is easy to read, but ties the code to that string.',
    'Turning numbers into letters: column names in spreadsheets, option labels A, B, C.',
  );
const joinedPush = (what: string): Note =>
  pushJoined(what, 'Every token of the row is already in the list, in order, so joining them gives the finished row.');

const square = (n: number, cell: (r: number, c: number) => string): string[] => {
  const out: string[] = [];
  for (let r = 0; r < n; r++) {
    let line = '';
    for (let c = 0; c < n; c++) line += cell(r, c);
    out.push(line.replace(/ +$/, ''));
  }
  return out;
};

const P1 = pattern(1, 'square of stars', {
  shape: 'an n × n square of stars',
  statement: 'Given a whole number n, build a square of stars: n rows, each one made of n stars printed side by side.',
  intuition: 'Every row is the same. The row number changes nothing, so the only fact to get right is "each row has n stars".',
  edgeCases: ['n = 1: one row holding a single star.', 'All rows are equally long, so no row has blanks to trim.'],
  mistakes: ['Ending the inner loop at r instead of n, which draws a triangle instead of a square.', 'Using <= n with a loop that starts at 0, which draws n + 1 rows or columns.'],
  hints: ['How many rows are there, and how many stars sit in each row?', 'Does the number of stars depend on which row you are in?'],
  interview: 'A warm-up for nested loops: state the row count and the per-row count before writing code, then build each row in one step.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'A square has as many rows as it has columns: n.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'Each row of the square is n cells wide.'),
  sep: '', tokenExpr: "'*'", token: () => '*',
  tokenNote: tokenRule('Pushes a star for this cell.', 'A full square has no blank cells, so no test is needed: every cell is a star.', "The token is the fixed string '*', pushed once per cell."),
  bruteIdea: 'Walk all n × n cells row by row and push a star into each; join every row into a string.',
  opt: [L("const stars = '*'.repeat(n);", 'stars', (e) => '*'.repeat(e.n), (e) => `Row ${e.r}: a square row is always n = ${e.n} stars: ${S('*'.repeat(e.n))}.`, starsRun('n', 'Every row of a square has exactly n stars, whichever row it is.'))],
  pushExpr: 'stars', push: (e) => str(e, 'stars'), pushNote: pushJoined('Stores the row of stars as it is.', 'The run of stars is the whole row: nothing comes before or after it.'),
  box: 'n × n', size: 'n² stars',
  oracle: (n) => square(n, () => '*'),
});

const P2 = pattern(2, 'right triangle of stars', {
  shape: 'a right triangle of stars growing by one per row',
  statement: 'Given n, build a right triangle of stars with n rows. The first row has one star and every row has one more star than the row above.',
  intuition: 'Row r (counting from 0) has r + 1 stars. Once that rule is spotted, each row is a single run.',
  edgeCases: ['n = 1: a single star.', 'The last row has n stars, so the triangle is n wide at the bottom.'],
  mistakes: ['Giving row r exactly r stars, which leaves the first row empty.', 'Printing spaces after the stars to fill a box; the expected rows have no trailing blanks.'],
  hints: ['Write down how many stars rows 0, 1, 2 have. What is the rule?', 'Can a row be made in one step once you know its length?'],
  interview: 'Say the per-row rule ("row r has r + 1 stars") first; it shows you think in formulas rather than trial and error.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The widest row, the last one, has n stars, so the box is n wide.'),
  sep: '', tokenExpr: "c <= r ? '*' : ' '", token: (_n, r, c) => (c <= r ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if this column is at most r, else a blank.', `Row r covers columns 0 to r. ${blankOutside}`, 'The test c <= r is true for the first r + 1 columns of row r.'),
  bruteIdea: 'Walk every cell of an n × n box; a cell gets a star when its column is not past its row, otherwise a blank.',
  opt: [L("const stars = '*'.repeat(r + 1);", 'stars', (e) => '*'.repeat(e.r + 1), (e) => `Row ${e.r} has r + 1 = ${e.r + 1} stars: ${S('*'.repeat(e.r + 1))}.`, starsRun('r + 1', 'Row r of the triangle is exactly r + 1 stars long.'))],
  pushExpr: 'stars', push: (e) => str(e, 'stars'), pushNote: pushJoined('Stores the run of stars as the row.', 'The triangle is left-aligned, so the run starts at the left edge.'),
  box: 'n × n', size: 'n(n + 1)/2 stars',
  oracle: (n) => Array.from({ length: n }, (_, i) => '*'.padEnd(i + 1, '*')),
});

const P3 = pattern(3, 'counting triangle', {
  shape: 'a triangle whose rows count 1, 12, 123 …',
  statement: 'Given n, build a triangle of n rows where row k (counting from 1) shows the numbers 1, 2, …, k side by side.',
  intuition: 'Every row starts again at 1, and row r (from 0) stops at r + 1. The value in a cell is its column number plus one.',
  edgeCases: ['n = 1: a single row "1".', 'n = 9: the last row is "123456789"; n stays below 10 so every value is one digit.'],
  mistakes: ['Printing the row number in every cell (that is pattern 4).', 'Starting each row at 0 instead of 1.'],
  hints: ['What is the first and the last number on row r?', 'Does the value in a cell depend on its row, its column, or both?'],
  interview: 'Point out that the cell value depends only on the column; that is what tells this apart from the next pattern.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle has one row for each count from 1 to n.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row shows n numbers, so the box is n wide.'),
  sep: '', tokenExpr: "c <= r ? String(c + 1) : ' '", token: (_n, r, c) => (c <= r ? String(c + 1) : ' '),
  tokenNote: tokenRule('Pushes the number c + 1 if the column is inside row r, else a blank.', `Cells in the row count up from 1 by column. ${blankOutside}`, 'c <= r keeps the first r + 1 columns; String(c + 1) is the value shown there.'),
  bruteIdea: 'Walk an n × n box; a cell inside the triangle shows its column number plus one, and a cell outside is blank.',
  opt: [L('const digits = Array.from({ length: r + 1 }, (_, i) => i + 1);', 'digits', (e) => Array.from({ length: e.r + 1 }, (_, i) => i + 1), (e) => `Row ${e.r} counts 1 to ${e.r + 1}: ${S(list(e, 'digits'))}.`, countingList('r + 1', '1'))],
  pushExpr: "digits.join('')", push: (e) => list(e, 'digits').join(''), pushNote: joinedPush('Joins the numbers with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 digits',
  oracle: (n) => Array.from({ length: n }, (_, i) => '123456789'.slice(0, i + 1)),
});

const P4 = pattern(4, 'repeated-number triangle', {
  shape: 'a triangle where row k repeats the number k, k times',
  statement: 'Given n, build a triangle of n rows. Row k (counting from 1) is the number k written k times side by side.',
  intuition: 'The value depends only on the row: row r (from 0) is the digit r + 1, and it appears r + 1 times.',
  edgeCases: ['n = 1: the single row "1".', 'n = 9: the last row is nine 9s.'],
  mistakes: ['Showing the column number instead of the row number (that is pattern 3).', 'Repeating the number r times instead of r + 1.'],
  hints: ['Which number appears on row r, and how many times?', 'Can you build the row by repeating one character?'],
  interview: 'Contrast it with pattern 3 in one sentence: value from the row versus value from the column.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There is one row for each number from 1 to n.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row repeats n n times, so the box is n wide.'),
  sep: '', tokenExpr: "c <= r ? String(r + 1) : ' '", token: (_n, r, c) => (c <= r ? String(r + 1) : ' '),
  tokenNote: tokenRule('Pushes the row\'s number r + 1 if the column is inside the row, else a blank.', `Every cell of row r shows the same number. ${blankOutside}`, 'c <= r keeps the first r + 1 columns; String(r + 1) is the row\'s number.'),
  bruteIdea: 'Walk an n × n box; a cell inside the triangle shows its row number plus one, and a cell outside is blank.',
  opt: [
    L('const digit = String(r + 1);', 'digit', (e) => String(e.r + 1), (e) => `Row ${e.r} shows the number ${e.r + 1}.`, N('Works out which number this row repeats: r + 1, as text.', 'Every cell of row r holds the same value, so it is computed once per row.', 'String turns the number into text so it can be repeated.', 'Repeating a number directly is not possible; text is what gets printed anyway.', 'Any time one value fills a whole row or column.')),
    L('const run = digit.repeat(r + 1);', 'run', (e) => str(e, 'digit').repeat(e.r + 1), (e) => `Repeat it r + 1 = ${e.r + 1} times: ${S(str(e, 'run'))}.`, repeatRun('Repeats the row\'s number r + 1 times.', 'Row r is exactly r + 1 cells long, all holding the same number.', 'digit.repeat(r + 1) returns the text joined to itself that many times.')),
  ],
  pushExpr: 'run', push: (e) => str(e, 'run'), pushNote: pushJoined('Stores the repeated number as the row.', 'The run is the whole row, starting at the left edge.'),
  box: 'n × n', size: 'n(n + 1)/2 digits',
  oracle: (n) => Array.from({ length: n }, (_, i) => Array<string>(i + 1).fill(String(i + 1)).join('')),
});

const P5 = pattern(5, 'inverted triangle of stars', {
  shape: 'a triangle of stars that shrinks by one per row',
  statement: 'Given n, build an upside-down right triangle of stars: the first row has n stars and each row has one star fewer than the row above.',
  intuition: 'Row r (from 0) has n − r stars. It is pattern 2 read from the bottom up.',
  edgeCases: ['n = 1: a single star.', 'The last row always has exactly one star.'],
  mistakes: ['Using n − r − 1, which loses a star on every row and leaves the last row empty.', 'Looping r from n down to 1 and then using r in a 0-based formula.'],
  hints: ['How many stars does row 0 have? Row 1?', 'Write the count as n minus something.'],
  interview: 'Mention that reversing the loop direction would also work, but a formula in terms of r keeps every pattern written the same way.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The first row has n stars, so the box is n wide.'),
  sep: '', tokenExpr: "c < n - r ? '*' : ' '", token: (n, r, c) => (c < n - r ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the column is before n − r, else a blank.', `Row r covers the first n − r columns. ${blankOutside}`, 'The test c < n - r is true for exactly n − r columns.'),
  bruteIdea: 'Walk an n × n box; a cell gets a star when its column is before n − r, otherwise a blank.',
  opt: [L("const stars = '*'.repeat(n - r);", 'stars', (e) => '*'.repeat(e.n - e.r), (e) => `Row ${e.r} has n − r = ${e.n - e.r} stars.`, starsRun('n - r', 'Row r has lost r stars from the n it started with.'))],
  pushExpr: 'stars', push: (e) => str(e, 'stars'), pushNote: pushJoined('Stores the run of stars as the row.', 'The triangle is left-aligned, so the run starts at the left edge.'),
  box: 'n × n', size: 'n(n + 1)/2 stars',
  oracle: (n) => Array.from({ length: n }, (_, i) => '*'.repeat(n - i)),
});

const P6 = pattern(6, 'inverted counting triangle', {
  shape: 'rows that count 1 … n, then one fewer each time',
  statement: 'Given n, build n rows. The first row counts 1 to n; each later row counts from 1 to one less than the row above.',
  intuition: 'Row r (from 0) counts 1 to n − r. Each cell still shows its column number plus one.',
  edgeCases: ['n = 1: the single row "1".', 'The last row is always just "1".'],
  mistakes: ['Counting down (n, n − 1 …) instead of always starting at 1.', 'Stopping row r at n − r − 1.'],
  hints: ['What is the last number on row 0? On row 1?', 'The cell value rule is the same as pattern 3; only the row length changed.'],
  interview: 'Reuse: say it is pattern 3\'s cell rule with pattern 5\'s row length.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There are n rows, from the longest down to "1".'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The first row counts to n, so the box is n wide.'),
  sep: '', tokenExpr: "c < n - r ? String(c + 1) : ' '", token: (n, r, c) => (c < n - r ? String(c + 1) : ' '),
  tokenNote: tokenRule('Pushes c + 1 if the column is before n − r, else a blank.', `Row r shows the numbers 1 to n − r. ${blankOutside}`, 'c < n - r keeps n − r columns; String(c + 1) is the value shown there.'),
  bruteIdea: 'Walk an n × n box; a cell before column n − r shows its column number plus one, any other cell is blank.',
  opt: [L('const digits = Array.from({ length: n - r }, (_, i) => i + 1);', 'digits', (e) => Array.from({ length: e.n - e.r }, (_, i) => i + 1), (e) => `Row ${e.r} counts 1 to ${e.n - e.r}: ${S(list(e, 'digits'))}.`, countingList('n − r', '1'))],
  pushExpr: "digits.join('')", push: (e) => list(e, 'digits').join(''), pushNote: joinedPush('Joins the numbers with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 digits',
  oracle: (n) => {
    const out: string[] = [];
    for (let len = n; len >= 1; len--) out.push('123456789'.slice(0, len));
    return out;
  },
});

const P7 = pattern(7, 'star pyramid', {
  shape: 'a centred pyramid of stars',
  statement: 'Given n, build a pyramid of stars n rows tall, centred: the top row has one star, each row has two more, and the bottom row has 2n − 1 stars. Blanks on the left centre each row; nothing is printed after the last star.',
  intuition: 'Row r (from 0) has 2r + 1 stars and needs n − r − 1 blanks in front to sit centred over the base.',
  edgeCases: ['n = 1: a single star with no blanks.', 'The bottom row starts at the left edge: n − (n − 1) − 1 = 0 blanks.'],
  mistakes: ['Printing r + 1 stars per row, which gives a lopsided triangle.', 'Adding blanks after the stars too; only the left side needs them.'],
  hints: ['Count the stars and the leading blanks for rows 0, 1, 2 when n = 4.', 'Both counts are simple formulas in n and r.'],
  interview: 'Write the two counts (blanks, stars) as a little table first; interviewers look for this before code.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The pyramid is n rows tall.'),
  widthExpr: '2 * n - 1', width: (n) => 2 * n - 1, widthNote: widthBox('2n − 1', 'The base row has 2n − 1 stars, so the box is that wide.'),
  sep: '', tokenExpr: "c >= n - 1 - r && c <= n - 1 + r ? '*' : ' '", token: (n, r, c) => (c >= n - 1 - r && c <= n - 1 + r ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the column is within r of the centre column n − 1, else a blank.', `Row r spreads r cells either side of the middle. ${blankOutside}`, 'The two comparisons check that c lies between n − 1 − r and n − 1 + r.'),
  bruteIdea: 'Walk an n × (2n − 1) box; a cell gets a star when it is at most r columns from the centre column, otherwise a blank.',
  opt: [
    L("const spaces = ' '.repeat(n - r - 1);", 'spaces', (e) => ' '.repeat(e.n - e.r - 1), (e) => `Row ${e.r}: n − r − 1 = ${e.n - e.r - 1} leading blanks.`, spacesRun('n - r - 1', 'Each row up from the base is one cell narrower on each side, so it starts one cell further in.')),
    L("const stars = '*'.repeat(2 * r + 1);", 'stars', (e) => '*'.repeat(2 * e.r + 1), (e) => `Row ${e.r}: 2r + 1 = ${2 * e.r + 1} stars.`, starsRun('2 * r + 1', 'The pyramid gains one star on each side per row, so row r has 2r + 1.')),
  ],
  pushExpr: 'spaces + stars', push: (e) => str(e, 'spaces') + str(e, 'stars'), pushNote: pushJoined('Puts the blanks in front of the stars and stores the row.', 'Blanks then stars is exactly the row; the right side needs nothing.'),
  box: 'n × (2n − 1)', size: 'about n² characters',
  oracle: (n) => Array.from({ length: n }, (_, r) => `${' '.repeat(n - 1 - r)}${'*'.repeat(r)}*${'*'.repeat(r)}`),
});

const P8 = pattern(8, 'upside-down star pyramid', {
  shape: 'a centred pyramid of stars standing on its point',
  statement: 'Given n, build an upside-down centred pyramid: the top row has 2n − 1 stars, each row has two fewer, and the last row has one. Leading blanks keep each row centred; nothing follows the last star.',
  intuition: 'Row r (from 0) starts after r blanks and has 2(n − r) − 1 stars.',
  edgeCases: ['n = 1: a single star.', 'The first row has no leading blanks.'],
  mistakes: ['Using 2r + 1 stars (the upright pyramid) with reversed blanks.', 'Getting the star count off by two: 2(n − r) instead of 2(n − r) − 1.'],
  hints: ['How many blanks does row r need? How many stars?', 'Compare with pattern 7 read bottom to top.'],
  interview: 'Explain that you can derive it from pattern 7 by replacing r with n − 1 − r.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The upside-down pyramid is n rows tall.'),
  widthExpr: '2 * n - 1', width: (n) => 2 * n - 1, widthNote: widthBox('2n − 1', 'The top row has 2n − 1 stars, so the box is that wide.'),
  sep: '', tokenExpr: "c >= r && c <= 2 * n - 2 - r ? '*' : ' '", token: (n, r, c) => (c >= r && c <= 2 * n - 2 - r ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the column lies between r and 2n − 2 − r, else a blank.', `Row r loses r cells from each side of the full top row. ${blankOutside}`, 'c >= r cuts the left side; c <= 2 * n - 2 - r cuts the right side.'),
  bruteIdea: 'Walk an n × (2n − 1) box; a cell gets a star when it is at least r from both edges, otherwise a blank.',
  opt: [
    L("const spaces = ' '.repeat(r);", 'spaces', (e) => ' '.repeat(e.r), (e) => `Row ${e.r}: ${e.r} leading blanks.`, spacesRun('r', 'Each row down starts one cell further in than the row above.')),
    L("const stars = '*'.repeat(2 * (n - r) - 1);", 'stars', (e) => '*'.repeat(2 * (e.n - e.r) - 1), (e) => `Row ${e.r}: 2(n − r) − 1 = ${2 * (e.n - e.r) - 1} stars.`, starsRun('2 * (n - r) - 1', 'The row loses one star from each side per step down.')),
  ],
  pushExpr: 'spaces + stars', push: (e) => str(e, 'spaces') + str(e, 'stars'), pushNote: pushJoined('Puts the blanks in front of the stars and stores the row.', 'Blanks then stars is the whole row; nothing is printed after the last star.'),
  box: 'n × (2n − 1)', size: 'about n² characters',
  oracle: (n) => {
    const out: string[] = [];
    for (let w = 2 * n - 1, pad = 0; w >= 1; w -= 2, pad++) out.push(' '.repeat(pad) + '*'.repeat(w));
    return out;
  },
});

const P9 = pattern(9, 'diamond of stars', {
  shape: 'a pyramid sitting on an upside-down pyramid',
  statement: 'Given n, build a diamond 2n rows tall: an upright centred pyramid of n rows (1 to 2n − 1 stars) followed by the same pyramid upside down (2n − 1 back to 1). The widest row appears twice, once in each half.',
  intuition: 'Both halves use the same row shape: k blanks-from-centre gives n − k − 1 blanks and 2k + 1 stars. Only k changes: it goes up 0 … n − 1, then back down n − 1 … 0.',
  edgeCases: ['n = 1: two rows, each a single star.', 'The middle two rows are both the full 2n − 1 stars.'],
  mistakes: ['Printing the widest row only once, which gives 2n − 1 rows instead of 2n.', 'Using different formulas for each half and getting one of them off by one.'],
  hints: ['Treat it as two patterns you already know, one after the other.', 'Can one number k describe any row of either half?'],
  interview: 'Mapping both halves to one "level" k shows you can reuse a formula instead of writing two loops.',
  rowsExpr: '2 * n', rows: (n) => 2 * n, rowsNote: rowsN('2n', 'The diamond is two n-row halves stacked.'),
  widthExpr: '2 * n - 1', width: (n) => 2 * n - 1, widthNote: widthBox('2n − 1', 'The widest rows have 2n − 1 stars.'),
  sep: '', tokenExpr: "Math.abs(c - (n - 1)) <= (r < n ? r : 2 * n - 1 - r) ? '*' : ' '", token: (n, r, c) => (Math.abs(c - (n - 1)) <= (r < n ? r : 2 * n - 1 - r) ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the cell is within this row\'s level of the centre column, else a blank.', `The level is r in the top half and 2n − 1 − r in the bottom half. ${blankOutside}`, 'Math.abs(c - (n - 1)) is the distance from the centre column; the ternary picks the level.'),
  bruteIdea: 'Walk a 2n × (2n − 1) box; a cell is a star when its distance from the centre column is at most the row\'s level.',
  opt: [
    L('const k = r < n ? r : 2 * n - 1 - r;', 'k', (e) => (e.r < e.n ? e.r : 2 * e.n - 1 - e.r), (e) => `Row ${e.r} is level ${num(e, 'k')} (${e.r < e.n ? 'top half: k = r' : 'bottom half: k = 2n − 1 − r'}).`, N('Works out the row\'s level k: how far it is from the narrow tip.', 'Both halves are the same pyramid; k makes the bottom half count back down.', 'In the top half k = r; in the bottom half k = 2n − 1 − r, which goes n − 1, n − 2, … 0.', 'Two separate loops (one per half) also work; one level keeps a single row formula.', 'Symmetric shapes and mirrored sequences: counting up then down.')),
    L("const spaces = ' '.repeat(n - k - 1);", 'spaces', (e) => ' '.repeat(e.n - num(e, 'k') - 1), (e) => `Level ${num(e, 'k')}: n − k − 1 = ${e.n - num(e, 'k') - 1} leading blanks.`, spacesRun('n - k - 1', 'A level-k row is centred by the same number of blanks in both halves.')),
    L("const stars = '*'.repeat(2 * k + 1);", 'stars', (e) => '*'.repeat(2 * num(e, 'k') + 1), (e) => `Level ${num(e, 'k')}: 2k + 1 = ${2 * num(e, 'k') + 1} stars.`, starsRun('2 * k + 1', 'A level-k row is 2k + 1 stars wide.')),
  ],
  pushExpr: 'spaces + stars', push: (e) => str(e, 'spaces') + str(e, 'stars'), pushNote: pushJoined('Puts the blanks in front of the stars and stores the row.', 'The row is blanks then stars; nothing goes after the last star.'),
  box: '2n × (2n − 1)', size: 'about 2n² characters',
  oracle: (n) => {
    const top: string[] = [];
    for (let i = 1; i <= n; i++) top.push(' '.repeat(n - i) + '*'.repeat(2 * i - 1));
    return [...top, ...[...top].reverse()];
  },
});

const P10 = pattern(10, 'half diamond of stars', {
  shape: 'stars growing to n, then shrinking back',
  statement: 'Given n, build 2n − 1 left-aligned rows of stars: 1, 2, …, n stars, then n − 1 back down to 1.',
  intuition: 'Row r has r + 1 stars while r < n and 2n − 1 − r stars after that. The widest row appears once.',
  edgeCases: ['n = 1: one row with one star.', 'Only the middle row has n stars; it is not repeated.'],
  mistakes: ['Repeating the middle row (2n rows instead of 2n − 1).', 'Using 2n − r for the bottom half, which is one star too many.'],
  hints: ['How many rows are there in total?', 'Write the star count for the top half and for the bottom half separately, then merge.'],
  interview: 'State the row count 2n − 1 first: it is the detail most often wrong.',
  rowsExpr: '2 * n - 1', rows: (n) => 2 * n - 1, rowsNote: rowsN('2n − 1', 'n rows going up and n − 1 coming down.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The widest row has n stars.'),
  sep: '', tokenExpr: "c < (r < n ? r + 1 : 2 * n - 1 - r) ? '*' : ' '", token: (n, r, c) => (c < (r < n ? r + 1 : 2 * n - 1 - r) ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the column is before this row\'s star count, else a blank.', `The count is r + 1 going up and 2n − 1 − r coming down. ${blankOutside}`, 'The ternary picks the count; c < count is true for exactly that many columns.'),
  bruteIdea: 'Walk a (2n − 1) × n box; a cell is a star when its column is before the row\'s star count.',
  opt: [
    L('const count = r < n ? r + 1 : 2 * n - 1 - r;', 'count', (e) => (e.r < e.n ? e.r + 1 : 2 * e.n - 1 - e.r), (e) => `Row ${e.r} has ${num(e, 'count')} stars (${e.r < e.n ? 'growing: r + 1' : 'shrinking: 2n − 1 − r'}).`, N('Works out how many stars this row has.', 'The count rises by one per row up to n and then falls by one.', 'If r is still in the first n rows the count is r + 1, otherwise 2n − 1 − r.', 'Math.min(r + 1, 2 * n - 1 - r) gives the same number in one expression.', 'Any up-then-down sequence: a tent, a triangle wave.')),
    L("const stars = '*'.repeat(count);", 'stars', (e) => '*'.repeat(num(e, 'count')), (e) => `So the row is ${S(str(e, 'stars'))}.`, starsRun('count', 'The row is exactly that many stars, starting at the left edge.')),
  ],
  pushExpr: 'stars', push: (e) => str(e, 'stars'), pushNote: pushJoined('Stores the run of stars as the row.', 'The shape is left-aligned, so the run is the whole row.'),
  box: '(2n − 1) × n', size: 'n² stars',
  oracle: (n) => {
    const out: string[] = [];
    for (let i = 1; i <= n; i++) out.push('*'.repeat(i));
    for (let i = n - 1; i >= 1; i--) out.push('*'.repeat(i));
    return out;
  },
});

const P11 = pattern(11, 'binary triangle', {
  shape: 'a triangle of alternating 1s and 0s',
  statement: 'Given n, build a triangle of n rows of 1s and 0s. Row k (counting from 1) has k digits that alternate; odd-numbered rows start with 1 and even-numbered rows start with 0.',
  intuition: 'The digit at row r, column c (both from 0) is 1 exactly when r + c is even. Equivalently: (r + c + 1) mod 2.',
  edgeCases: ['n = 1: the single row "1".', 'n = 2: rows "1" and "01" — the second row starts with 0.'],
  mistakes: ['Starting every row with 1.', 'Flipping one global bit after every digit, which breaks the start of each row.'],
  hints: ['Write the first digit of rows 0 … 3. What decides it?', 'Try the sum r + c for the cells that hold 1.'],
  interview: 'Spotting the parity rule (r + c even) turns a fiddly flag into one formula.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row has n digits.'),
  sep: '', tokenExpr: "c <= r ? String((r + c + 1) % 2) : ' '", token: (_n, r, c) => (c <= r ? String((r + c + 1) % 2) : ' '),
  tokenNote: tokenRule('Pushes 1 or 0 by the parity of r + c if the cell is in the row, else a blank.', `A cell holds 1 when r + c is even. ${blankOutside}`, '(r + c + 1) % 2 is 1 when r + c is even and 0 when it is odd.'),
  bruteIdea: 'Walk an n × n box; a cell in the triangle gets (r + c + 1) mod 2, any other cell is blank.',
  opt: [
    L('const first = (r + 1) % 2;', 'first', (e) => (e.r + 1) % 2, (e) => `Row ${e.r} starts with ${num(e, 'first')}.`, N('Works out the row\'s first digit: 1 for even r, 0 for odd r.', 'The rows take turns starting with 1 and 0, so the start depends on r only.', '(r + 1) % 2 is 1 when r is even and 0 when r is odd.', 'An if/else on r % 2 works the same; the expression keeps it on one line.', 'Alternating starts: chessboard rows, striped tables.')),
    L('const bits = Array.from({ length: r + 1 }, (_, i) => (first + i) % 2);', 'bits', (e) => Array.from({ length: e.r + 1 }, (_, i) => (num(e, 'first') + i) % 2), (e) => `Alternate from there for ${e.r + 1} digits: ${S(list(e, 'bits'))}.`, N('Lists the row\'s r + 1 digits, alternating from the first one.', 'After the first digit, each next digit flips, so position i is first + i mod 2.', 'Array.from makes r + 1 entries; (first + i) % 2 flips on each step.', 'Toggling a variable in a loop works too; the formula cannot drift out of step.', 'Any alternating sequence whose start is known.')),
  ],
  pushExpr: "bits.join('')", push: (e) => list(e, 'bits').join(''), pushNote: joinedPush('Joins the digits with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 digits',
  oracle: (n) => {
    const out: string[] = [];
    let start = '1';
    for (let r = 0; r < n; r++) {
      let row = '';
      let d = start;
      for (let c = 0; c <= r; c++) {
        row += d;
        d = d === '1' ? '0' : '1';
      }
      out.push(row);
      start = start === '1' ? '0' : '1';
    }
    return out;
  },
});

const P12 = pattern(12, 'number crown', {
  shape: 'numbers counting up on the left and down on the right, with a shrinking gap',
  statement: 'Given n, build n rows. Row k (from 1) shows 1 to k, then a gap of 2(n − k) blanks, then k down to 1. The last row has no gap.',
  intuition: 'Each row has three runs: counting up, blanks, counting down. The left and right runs mirror each other, and the gap shrinks by two each row.',
  edgeCases: ['n = 1: the single row "11".', 'The last row has a gap of 0, so the two runs touch: "12344321" for n = 4.'],
  mistakes: ['Making the gap 2(n − k) − 1 or forgetting it shrinks by two.', 'Counting the right side up instead of down.'],
  hints: ['Split one row into three parts and count each part for n = 4.', 'How does the right part relate to the left part?'],
  interview: 'Decompose into runs out loud: up, gap, down. Then each part is one formula.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There are n rows, one per value of k.'),
  widthExpr: '2 * n', width: (n) => 2 * n, widthNote: widthBox('2n', 'Each row spans n columns on each side.'),
  sep: '', tokenExpr: "c <= r ? String(c + 1) : c >= 2 * n - 1 - r ? String(2 * n - c) : ' '", token: (n, r, c) => (c <= r ? String(c + 1) : c >= 2 * n - 1 - r ? String(2 * n - c) : ' '),
  tokenNote: tokenRule('Pushes the left count, the right count, or a blank, by column.', 'The first r + 1 columns count up, the last r + 1 count down, and the middle is the gap.', 'c <= r gives c + 1; c >= 2n − 1 − r gives 2n − c, which counts down to 1 at the right edge.'),
  bruteIdea: 'Walk an n × 2n box; cells near the left edge show their column + 1, cells near the right edge count down, the rest are blank.',
  opt: [
    L("const up = Array.from({ length: r + 1 }, (_, i) => i + 1).join('');", 'up', (e) => Array.from({ length: e.r + 1 }, (_, i) => i + 1).join(''), (e) => `Left run of row ${e.r}: ${S(str(e, 'up'))}.`, countingList('r + 1', '1')),
    L("const gap = ' '.repeat(2 * (n - r - 1));", 'gap', (e) => ' '.repeat(2 * (e.n - e.r - 1)), (e) => `Gap of 2(n − r − 1) = ${2 * (e.n - e.r - 1)} blanks.`, spacesRun('2 * (n - r - 1)', 'Both runs grow by one per row, so the gap between them shrinks by two.')),
    L("const down = [...up].reverse().join('');", 'down', (e) => [...str(e, 'up')].reverse().join(''), (e) => `Right run is the left run reversed: ${S(str(e, 'down'))}.`, N('Makes the right run by reversing the left run.', 'The right side counts the same numbers in the opposite order.', 'Spreading the string gives its characters; reverse flips them and join glues them back.', 'Building the right side with its own countdown works too, but the mirror cannot disagree with the left.', 'Palindromes and mirrored layouts.')),
  ],
  pushExpr: 'up + gap + down', push: (e) => str(e, 'up') + str(e, 'gap') + str(e, 'down'), pushNote: pushJoined('Glues the three runs together and stores the row.', 'Left run, gap, right run in that order is exactly the row.'),
  box: 'n × 2n', size: 'n × 2n characters',
  oracle: (n) =>
    Array.from({ length: n }, (_, r) => {
      const left = '123456789'.slice(0, r + 1);
      return left + ' '.repeat(2 * (n - 1 - r)) + left.split('').reverse().join('');
    }),
});

const P13 = pattern(13, "Floyd's triangle", {
  shape: 'a triangle numbered 1, 2, 3 … reading row by row',
  statement: 'Given n, build a triangle of n rows whose cells are numbered consecutively from 1, reading left to right and top to bottom. Row k (from 1) has k numbers. Numbers in a row are separated by one space.',
  intuition: 'Rows before row r hold 1 + 2 + … + r = r(r + 1)/2 numbers, so row r starts at r(r + 1)/2 + 1.',
  edgeCases: ['n = 1: the single row "1".', 'n = 9: numbers reach 45, so some tokens have two digits — the space separator keeps them apart.'],
  mistakes: ['Restarting the count at 1 on every row.', 'Printing numbers without a separator, which makes 10 and 1 0 indistinguishable.'],
  hints: ['What is the first number on each row for n = 4?', 'How many numbers come before row r?'],
  interview: 'A running counter is fine; the closed form r(r + 1)/2 + 1 shows you can reason about sums.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row has n numbers.'),
  sep: ' ', tokenExpr: "c <= r ? String(r * (r + 1) / 2 + c + 1) : ''", token: (_n, r, c) => (c <= r ? String((r * (r + 1)) / 2 + c + 1) : ''),
  tokenNote: tokenRule('Pushes the cell\'s number r(r + 1)/2 + c + 1 if it is in the row, else an empty token.', 'r(r + 1)/2 numbers come before row r, and c more come before this cell in it.', 'Cells past the row get an empty token; the trailing separators are trimmed off afterwards.'),
  bruteIdea: 'Walk an n × n box; a cell in the triangle shows its number from the formula, any other cell is empty.',
  opt: [
    L('const start = r * (r + 1) / 2 + 1;', 'start', (e) => (e.r * (e.r + 1)) / 2 + 1, (e) => `Row ${e.r} starts at r(r + 1)/2 + 1 = ${num(e, 'start')}.`, N('Works out the first number on this row.', 'Rows above hold 1 + 2 + … + r numbers, and that sum is r(r + 1)/2.', 'The triangular-number formula gives the count directly; one more is this row\'s first number.', 'A counter carried across rows gives the same values; the formula lets any row be built on its own.', 'Indexing into triangular layouts: pairs (i, j) with i < j, lower-triangular matrices.')),
    L('const nums = Array.from({ length: r + 1 }, (_, i) => start + i);', 'nums', (e) => Array.from({ length: e.r + 1 }, (_, i) => num(e, 'start') + i), (e) => `Row ${e.r} has ${e.r + 1} numbers: ${S(list(e, 'nums'))}.`, countingList('r + 1', 'start')),
  ],
  pushExpr: "nums.join(' ')", push: (e) => list(e, 'nums').join(' '), pushNote: joinedPush('Joins the numbers with single spaces and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 numbers',
  oracle: (n) => {
    const out: string[] = [];
    let next = 1;
    for (let r = 1; r <= n; r++) {
      const row: number[] = [];
      while (row.length < r) row.push(next++);
      out.push(row.join(' '));
    }
    return out;
  },
});

const P14 = pattern(14, 'letter triangle', {
  shape: 'rows A, AB, ABC …',
  statement: 'Given n, build a triangle of n rows where row k (from 1) shows the first k capital letters: A, then AB, then ABC, and so on.',
  intuition: 'Pattern 3 with letters: the cell at column c shows the letter whose position in the alphabet is c.',
  edgeCases: ['n = 1: the single row "A".', 'n = 9: the last row is "ABCDEFGHI".'],
  mistakes: ['Adding 64 instead of 65 to the column and starting at "@".', 'Using lowercase letters.'],
  hints: ['How do you get the letter for position 0, 1, 2?', 'Which earlier pattern has the same shape?'],
  interview: 'Mention the character-code trick (65 is A) and that it works for any run of letters.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The triangle is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row has n letters.'),
  sep: '', tokenExpr: "c <= r ? String.fromCharCode(65 + c) : ' '", token: (_n, r, c) => (c <= r ? letter(c) : ' '),
  tokenNote: tokenRule('Pushes the letter for column c if the column is in the row, else a blank.', `Letters follow the column: A at column 0, B at column 1. ${blankOutside}`, 'String.fromCharCode(65 + c) turns c into a capital letter.'),
  bruteIdea: 'Walk an n × n box; a cell in the triangle shows the letter for its column, any other cell is blank.',
  opt: [L('const letters = Array.from({ length: r + 1 }, (_, i) => String.fromCharCode(65 + i));', 'letters', (e) => Array.from({ length: e.r + 1 }, (_, i) => letter(i)), (e) => `Row ${e.r}: the first ${e.r + 1} letters, ${S(list(e, 'letters').join(''))}.`, lettersList('r + 1', 'A'))],
  pushExpr: "letters.join('')", push: (e) => list(e, 'letters').join(''), pushNote: joinedPush('Joins the letters with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 letters',
  oracle: (n) => Array.from({ length: n }, (_, i) => 'ABCDEFGHI'.slice(0, i + 1)),
});

const P15 = pattern(15, 'inverted letter triangle', {
  shape: 'rows from A … (nth letter) shrinking to A',
  statement: 'Given n, build n rows. The first row shows the first n capital letters; each later row shows one letter fewer, always starting at A.',
  intuition: 'Row r has n − r letters, and the cell at column c shows the letter at position c.',
  edgeCases: ['n = 1: the single row "A".', 'The last row is always just "A".'],
  mistakes: ['Dropping letters from the front instead of the end.', 'Counting the row length as n − r − 1.'],
  hints: ['Which letters are on row 0 when n = 4? On row 1?', 'Combine pattern 5\'s row length with pattern 14\'s letters.'],
  interview: 'Reusing known parts — a length rule and a cell rule — is the skill these patterns train.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There are n rows, from n letters down to one.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The first row has n letters.'),
  sep: '', tokenExpr: "c < n - r ? String.fromCharCode(65 + c) : ' '", token: (n, r, c) => (c < n - r ? letter(c) : ' '),
  tokenNote: tokenRule('Pushes the letter for column c if the column is before n − r, else a blank.', `Row r keeps the first n − r letters. ${blankOutside}`, 'c < n - r keeps n − r columns; String.fromCharCode(65 + c) is the letter.'),
  bruteIdea: 'Walk an n × n box; a cell before column n − r shows the letter for its column, other cells are blank.',
  opt: [L('const letters = Array.from({ length: n - r }, (_, i) => String.fromCharCode(65 + i));', 'letters', (e) => Array.from({ length: e.n - e.r }, (_, i) => letter(i)), (e) => `Row ${e.r}: the first ${e.n - e.r} letters, ${S(list(e, 'letters').join(''))}.`, lettersList('n − r', 'A'))],
  pushExpr: "letters.join('')", push: (e) => list(e, 'letters').join(''), pushNote: joinedPush('Joins the letters with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 letters',
  oracle: (n) => {
    const out: string[] = [];
    for (let len = n; len > 0; len--) out.push('ABCDEFGHI'.substring(0, len));
    return out;
  },
});

const P16 = pattern(16, 'repeated-letter triangle', {
  shape: 'rows A, BB, CCC …',
  statement: 'Given n, build a triangle of n rows. Row k (from 1) is the k-th capital letter written k times.',
  intuition: 'Pattern 4 with letters: the row decides the letter, and the row number also decides how many times it appears.',
  edgeCases: ['n = 1: the single row "A".', 'n = 9: the last row is nine Is.'],
  mistakes: ['Using the column to pick the letter (that gives pattern 14).', 'Repeating the letter r times instead of r + 1.'],
  hints: ['Which letter is on row r?', 'How many times does it appear?'],
  interview: 'Quick to code once the row → letter mapping is stated.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There is one row for each of the first n letters.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row has n letters.'),
  sep: '', tokenExpr: "c <= r ? String.fromCharCode(65 + r) : ' '", token: (_n, r, c) => (c <= r ? letter(r) : ' '),
  tokenNote: tokenRule('Pushes the row\'s letter if the column is in the row, else a blank.', `Every cell of row r shows letter number r. ${blankOutside}`, 'c <= r keeps r + 1 columns; String.fromCharCode(65 + r) is the row\'s letter.'),
  bruteIdea: 'Walk an n × n box; a cell in the triangle shows the letter for its row, any other cell is blank.',
  opt: [
    L('const ch = String.fromCharCode(65 + r);', 'ch', (e) => letter(e.r), (e) => `Row ${e.r} uses the letter ${str(e, 'ch')}.`, N('Picks the row\'s letter: the r-th capital letter.', 'All cells of row r show the same letter, so it is computed once per row.', 'String.fromCharCode(65 + r) turns 0 into A, 1 into B and so on.', 'Indexing "ABCDEFGHI"[r] works too; the code formula needs no lookup string.', 'Labelling rows or groups with letters.')),
    L('const run = ch.repeat(r + 1);', 'run', (e) => str(e, 'ch').repeat(e.r + 1), (e) => `Repeat it r + 1 = ${e.r + 1} times: ${S(str(e, 'run'))}.`, repeatRun('Repeats the row\'s letter r + 1 times.', 'Row r is r + 1 cells long, all with the same letter.', 'ch.repeat(r + 1) returns the letter that many times in a row.')),
  ],
  pushExpr: 'run', push: (e) => str(e, 'run'), pushNote: pushJoined('Stores the repeated letter as the row.', 'The run is the whole row, starting at the left edge.'),
  box: 'n × n', size: 'n(n + 1)/2 letters',
  oracle: (n) => Array.from({ length: n }, (_, i) => 'ABCDEFGHI'.charAt(i).repeat(i + 1)),
});

const P17 = pattern(17, 'letter hill', {
  shape: 'a centred pyramid of letters rising to the middle: A, ABA, ABCBA',
  statement: 'Given n, build a centred pyramid of n rows made of letters. Row k (from 1) climbs from A to the k-th letter and back down to A, with leading blanks to centre it. Nothing follows the last letter.',
  intuition: 'The shape is pattern 7; only the content differs. The letter at a cell is how far the cell is from the row\'s edge: r minus its distance from the centre.',
  edgeCases: ['n = 1: the single row "A".', 'The bottom row has no leading blanks and is 2n − 1 letters long.'],
  mistakes: ['Writing the letters left to right without coming back down.', 'Repeating the middle letter twice (ABCCBA).'],
  hints: ['Draw row 2 for n = 4 and write each cell\'s distance from the centre.', 'Build the climbing half, then mirror it without its last letter.'],
  interview: 'Building half and mirroring it is a reusable idea for any palindrome-shaped output.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The hill is n rows tall.'),
  widthExpr: '2 * n - 1', width: (n) => 2 * n - 1, widthNote: widthBox('2n − 1', 'The bottom row has 2n − 1 letters.'),
  sep: '', tokenExpr: "Math.abs(c - (n - 1)) <= r ? String.fromCharCode(65 + r - Math.abs(c - (n - 1))) : ' '", token: (n, r, c) => (Math.abs(c - (n - 1)) <= r ? letter(r - Math.abs(c - (n - 1))) : ' '),
  tokenNote: tokenRule('Pushes a letter if the cell is within r of the centre, else a blank.', 'The middle cell of row r is the highest letter; each step away from it goes one letter lower.', 'd = Math.abs(c - (n - 1)) is the distance from the centre; the letter is number r − d.'),
  bruteIdea: 'Walk an n × (2n − 1) box; a cell within r of the centre shows letter r minus its distance from the centre.',
  opt: [
    L("const spaces = ' '.repeat(n - r - 1);", 'spaces', (e) => ' '.repeat(e.n - e.r - 1), (e) => `Row ${e.r}: ${e.n - e.r - 1} leading blanks.`, spacesRun('n - r - 1', 'The hill has the same outline as the star pyramid.')),
    L("const up = Array.from({ length: r + 1 }, (_, i) => String.fromCharCode(65 + i)).join('');", 'up', (e) => Array.from({ length: e.r + 1 }, (_, i) => letter(i)).join(''), (e) => `Climb: ${S(str(e, 'up'))}.`, lettersList('r + 1', 'A')),
    L("const down = [...up].reverse().slice(1).join('');", 'down', (e) => [...str(e, 'up')].reverse().slice(1).join(''), (e) => `Come back down without repeating the top letter: ${S(str(e, 'down'))}.`, N('Makes the descending half: the climb reversed, minus its first letter.', 'The top letter belongs to the middle once; the right half starts one letter lower.', 'reverse flips the letters; slice(1) drops the repeated top letter; join glues them.', 'A separate countdown loop works too; mirroring guarantees both halves match.', 'Building a palindrome from its first half.')),
  ],
  pushExpr: 'spaces + up + down', push: (e) => str(e, 'spaces') + str(e, 'up') + str(e, 'down'), pushNote: pushJoined('Glues blanks, the climb and the descent, then stores the row.', 'Those three runs in order are exactly the row.'),
  box: 'n × (2n − 1)', size: 'about n² characters',
  oracle: (n) =>
    Array.from({ length: n }, (_, r) => {
      let row = ' '.repeat(n - 1 - r);
      for (let i = -r; i <= r; i++) row += 'ABCDEFGHI'.charAt(r - Math.abs(i));
      return row;
    }),
});

const P18 = pattern(18, 'letters ending at the last', {
  shape: 'rows that all end on the n-th letter: D, CD, BCD, ABCD',
  statement: 'Given n, build n rows. Every row ends with the n-th capital letter; row k (from 1) has k letters, counting up to that last letter.',
  intuition: 'Row r starts at letter n − 1 − r and counts up r + 1 letters, so it always stops at letter n − 1.',
  edgeCases: ['n = 1: the single row "A".', 'The last row starts at A and shows the first n letters.'],
  mistakes: ['Counting down instead of up (DC instead of CD).', 'Starting every row at A.'],
  hints: ['Which letter does every row end with?', 'Which letter does row r start with?'],
  interview: 'Work out the start letter per row; the rest is a counting run.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'There are n rows, each one letter longer.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The last row has n letters.'),
  sep: '', tokenExpr: "c <= r ? String.fromCharCode(65 + n - 1 - r + c) : ' '", token: (n, r, c) => (c <= r ? letter(n - 1 - r + c) : ' '),
  tokenNote: tokenRule('Pushes letter n − 1 − r + c if the column is in the row, else a blank.', `Row r starts at letter n − 1 − r and moves up by one per column. ${blankOutside}`, 'String.fromCharCode(65 + n - 1 - r + c) turns that position into its capital letter.'),
  bruteIdea: 'Walk an n × n box; a cell in the triangle shows letter n − 1 − r + c, any other cell is blank.',
  opt: [
    L('const from = n - 1 - r;', 'from', (e) => e.n - 1 - e.r, (e) => `Row ${e.r} starts at letter number ${num(e, 'from')} (${letter(num(e, 'from'))}).`, N('Works out the first letter\'s position for this row: n − 1 − r.', 'Every row ends at letter n − 1 and has r + 1 letters, so it starts r letters earlier.', 'Subtracting gives the start position; 0 means A.', 'Counting backwards from the end letter and reversing works too, but needs an extra step.', 'Right-aligned ranges: the last k items of a sequence.')),
    L('const letters = Array.from({ length: r + 1 }, (_, i) => String.fromCharCode(65 + from + i));', 'letters', (e) => Array.from({ length: e.r + 1 }, (_, i) => letter(num(e, 'from') + i)), (e) => `Row ${e.r}: ${S(list(e, 'letters').join(''))}.`, lettersList('r + 1', 'letter number from')),
  ],
  pushExpr: "letters.join('')", push: (e) => list(e, 'letters').join(''), pushNote: joinedPush('Joins the letters with nothing between them and stores the row.'),
  box: 'n × n', size: 'n(n + 1)/2 letters',
  oracle: (n) => {
    const tail = 'ABCDEFGHI'.slice(0, n);
    return Array.from({ length: n }, (_, r) => tail.slice(n - 1 - r));
  },
});

const P19 = pattern(19, 'star frame with a diamond gap', {
  shape: 'a 2n × 2n block of stars with a diamond-shaped hole',
  statement: 'Given n, build 2n rows that are each up to 2n wide. Row 0 is 2n stars. In each next row of the top half, the stars on each side shrink by one and a blank gap opens in the middle, two wider per row. The bottom half is the top half mirrored, so the middle two rows are the same.',
  intuition: 'Each row is stars, gap, stars. With level k (r in the top half, 2n − 1 − r in the bottom), each side has n − k stars and the gap is 2k blanks.',
  edgeCases: ['n = 1: two rows "**".', 'The middle two rows are identical: one star, the widest gap, one star.'],
  mistakes: ['Repeating or dropping a middle row when mirroring.', 'Making the gap 2k − 1 or 2k + 1.'],
  hints: ['Count stars on one side and the gap for each row when n = 3.', 'Can the bottom half reuse the top half\'s formula?'],
  interview: 'Same level trick as the diamond: name k once and every count follows.',
  rowsExpr: '2 * n', rows: (n) => 2 * n, rowsNote: rowsN('2n', 'Two halves of n rows each.'),
  widthExpr: '2 * n', width: (n) => 2 * n, widthNote: widthBox('2n', 'The full rows are 2n stars wide.'),
  sep: '', tokenExpr: "Math.min(c, 2 * n - 1 - c) < n - (r < n ? r : 2 * n - 1 - r) ? '*' : ' '", token: (n, r, c) => (Math.min(c, 2 * n - 1 - c) < n - (r < n ? r : 2 * n - 1 - r) ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the cell is close enough to an edge, else a blank.', 'Each side keeps n − k stars, so a cell is a star when its distance to the nearer edge is less than n − k.', 'Math.min(c, 2n − 1 − c) is the distance to the nearer side; the ternary gives the level k.'),
  bruteIdea: 'Walk a 2n × 2n box; a cell is a star when its distance to the nearer side edge is less than n minus the row\'s level.',
  opt: [
    L('const k = r < n ? r : 2 * n - 1 - r;', 'k', (e) => (e.r < e.n ? e.r : 2 * e.n - 1 - e.r), (e) => `Row ${e.r} is level ${num(e, 'k')}.`, N('Works out the row\'s level k: how far it is from the top or bottom edge.', 'The bottom half mirrors the top, so both use the same counts for the same k.', 'k = r in the top half; 2n − 1 − r counts back down in the bottom half.', 'Two loops, one per half, also work; one level keeps one formula.', 'Mirrored layouts and up-then-down sequences.')),
    L("const stars = '*'.repeat(n - k);", 'stars', (e) => '*'.repeat(e.n - num(e, 'k')), (e) => `Each side gets n − k = ${e.n - num(e, 'k')} stars.`, starsRun('n - k', 'Each side loses one star per level away from the edge.')),
    L("const gap = ' '.repeat(2 * k);", 'gap', (e) => ' '.repeat(2 * num(e, 'k')), (e) => `The middle gap is 2k = ${2 * num(e, 'k')} blanks.`, spacesRun('2 * k', 'The two lost stars per level turn into blanks in the middle.')),
  ],
  pushExpr: 'stars + gap + stars', push: (e) => str(e, 'stars') + str(e, 'gap') + str(e, 'stars'), pushNote: pushJoined('Glues stars, gap, stars and stores the row.', 'The left and right sides are the same run, with the gap between.'),
  box: '2n × 2n', size: '4n² characters',
  oracle: (n) => {
    const top: string[] = [];
    for (let k = 0; k < n; k++) {
      const side = '*'.repeat(n - k);
      top.push(`${side}${' '.repeat(2 * k)}${side}`);
    }
    return top.concat(top.slice().reverse());
  },
});

const P20 = pattern(20, 'star butterfly', {
  shape: 'two star triangles that meet in the middle row, like wings',
  statement: 'Given n, build 2n − 1 rows up to 2n wide. Row k (from 1, top half) has k stars on the left, k stars on the right and a gap of 2(n − k) blanks between. After the middle row (no gap) the rows shrink back the same way.',
  intuition: 'Each row is stars, gap, stars. With k = number of stars per side (r + 1 going down to the middle, then 2n − 1 − r), the gap is 2(n − k).',
  edgeCases: ['n = 1: one row "**".', 'The middle row has no gap: 2n stars.'],
  mistakes: ['Repeating the middle row (2n rows instead of 2n − 1).', 'Leaving the right wing unaligned by forgetting the gap.'],
  hints: ['How many rows are there in total?', 'How many stars per side, and how wide is the gap, on each row?'],
  interview: 'It is pattern 19 inside out: say so, then adjust the counts.',
  rowsExpr: '2 * n - 1', rows: (n) => 2 * n - 1, rowsNote: rowsN('2n − 1', 'n rows to the middle and n − 1 back out.'),
  widthExpr: '2 * n', width: (n) => 2 * n, widthNote: widthBox('2n', 'The middle row is 2n stars wide.'),
  sep: '', tokenExpr: "Math.min(c, 2 * n - 1 - c) < (r < n ? r + 1 : 2 * n - 1 - r) ? '*' : ' '", token: (n, r, c) => (Math.min(c, 2 * n - 1 - c) < (r < n ? r + 1 : 2 * n - 1 - r) ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the cell is within the row\'s wing size of an edge, else a blank.', 'Each wing has k stars, so a cell is a star when it is fewer than k cells from the nearer edge.', 'Math.min(c, 2n − 1 − c) is the distance to the nearer edge; the ternary gives k.'),
  bruteIdea: 'Walk a (2n − 1) × 2n box; a cell is a star when its distance to the nearer side is less than the row\'s wing size.',
  opt: [
    L('const k = r < n ? r + 1 : 2 * n - 1 - r;', 'k', (e) => (e.r < e.n ? e.r + 1 : 2 * e.n - 1 - e.r), (e) => `Row ${e.r}: each wing has ${num(e, 'k')} stars.`, N('Works out the wing size k for this row.', 'Wings grow by one star per row to n, then shrink again.', 'k = r + 1 while r < n, otherwise 2n − 1 − r.', 'Math.min(r + 1, 2 * n - 1 - r) gives the same value in one call.', 'Up-then-down sequences.')),
    L("const stars = '*'.repeat(k);", 'stars', (e) => '*'.repeat(num(e, 'k')), (e) => `A wing is ${S(str(e, 'stars'))}.`, starsRun('k', 'Both wings of the row have k stars.')),
    L("const gap = ' '.repeat(2 * (n - k));", 'gap', (e) => ' '.repeat(2 * (e.n - num(e, 'k'))), (e) => `The gap is 2(n − k) = ${2 * (e.n - num(e, 'k'))} blanks.`, spacesRun('2 * (n - k)', 'What the two wings do not fill of the 2n width is the gap.')),
  ],
  pushExpr: 'stars + gap + stars', push: (e) => str(e, 'stars') + str(e, 'gap') + str(e, 'stars'), pushNote: pushJoined('Glues wing, gap, wing and stores the row.', 'The two wings are the same run with the gap between them.'),
  box: '(2n − 1) × 2n', size: 'about 4n² characters',
  oracle: (n) => {
    const out: string[] = [];
    for (let r = 0; r < 2 * n - 1; r++) {
      const k = Math.min(r + 1, 2 * n - 1 - r);
      out.push('*'.repeat(k).padEnd(2 * n - k, ' ') + '*'.repeat(k));
    }
    return out;
  },
});

const P21 = pattern(21, 'hollow square', {
  shape: 'the outline of an n × n square',
  statement: 'Given n, build the border of an n × n square of stars: the first and last rows are full, and every row between has a star at each end with blanks inside.',
  intuition: 'Only two kinds of row exist: edge rows (all stars) and middle rows (star, n − 2 blanks, star).',
  edgeCases: ['n = 1: a single star.', 'n = 2: two rows "**" — there is no inside at all.'],
  mistakes: ['Printing a star and then n − 1 blanks and a star (row too wide).', 'Crashing or printing "**" for n = 1 because the middle has n − 2 = −1 cells.'],
  hints: ['Which rows are completely filled?', 'What does a middle row look like when n = 5?'],
  interview: 'Call out n = 1 and n = 2 before coding; they break the "star, blanks, star" rule.',
  rowsExpr: 'n', rows: (n) => n, rowsNote: rowsN('n', 'The square is n rows tall.'),
  widthExpr: 'n', width: (n) => n, widthNote: widthBox('n', 'The square is n cells wide.'),
  sep: '', tokenExpr: "r === 0 || r === n - 1 || c === 0 || c === n - 1 ? '*' : ' '", token: (n, r, c) => (r === 0 || r === n - 1 || c === 0 || c === n - 1 ? '*' : ' '),
  tokenNote: tokenRule('Pushes a star if the cell is on the border, else a blank.', 'The border is the first or last row, or the first or last column.', 'Four equality tests joined with || check each side of the square.'),
  bruteIdea: 'Walk every cell of the n × n square; border cells get a star, inside cells a blank.',
  opt: [
    L('const edge = r === 0 || r === n - 1;', 'edge', (e) => e.r === 0 || e.r === e.n - 1, (e) => `Row ${e.r} is ${e['edge'] === true ? 'a top or bottom edge: all stars' : 'a middle row: hollow inside'}.`, N('Checks whether this is the top or bottom row.', 'Edge rows are full of stars; every other row is hollow.', 'Two comparisons with r; the result is true or false.', 'Handling the first and last rows outside the loop works too, but repeats code.', 'Drawing frames, borders and table outlines.')),
    L("const middle = (edge ? '*' : ' ').repeat(Math.max(0, n - 2));", 'middle', (e) => (e['edge'] === true ? '*' : ' ').repeat(Math.max(0, e.n - 2)), (e) => `The ${Math.max(0, e.n - 2)} inner cells are ${e['edge'] === true ? 'stars' : 'blanks'}.`, repeatRun('Makes the inside of the row: n − 2 stars on an edge row, n − 2 blanks otherwise.', 'Between the two corner stars, only the kind of filler changes.', 'The ternary picks the character; Math.max(0, n − 2) keeps the count from going negative for n = 1.')),
  ],
  pushExpr: "n === 1 ? '*' : '*' + middle + '*'", push: (e) => (e.n === 1 ? '*' : `*${str(e, 'middle')}*`), pushNote: pushJoined('Puts a star on each end of the inside and stores the row; n = 1 is a single star.', 'Every row starts and ends with a star; for n = 1 those two are the same cell.'),
  box: 'n × n', size: 'n² characters',
  oracle: (n) => square(n, (r, c) => (Math.min(r, c, n - 1 - r, n - 1 - c) === 0 ? '*' : ' ')),
});

const P22 = pattern(22, 'number rings', {
  shape: 'square rings of numbers, n on the outside down to 1 in the centre',
  statement: 'Given n, build a (2n − 1) × (2n − 1) square of digits made of rings. The outer ring is all n, the next ring in is n − 1, and so on down to a single 1 in the centre.',
  intuition: 'A cell\'s ring is its distance to the nearest edge, d = min(r, c, 2n − 2 − r, 2n − 2 − c). The value is n − d.',
  edgeCases: ['n = 1: a single "1".', 'n = 9: a 17 × 17 square whose centre is 1.'],
  mistakes: ['Using only the row or column distance, which gives stripes instead of rings.', 'Making the square 2n wide instead of 2n − 1.'],
  hints: ['For a cell, how far is it from the top, bottom, left and right edges?', 'Which of those four distances decides its ring?'],
  interview: 'The min-of-four-distances formula is the key; mention it works for any concentric layout.',
  rowsExpr: '2 * n - 1', rows: (n) => 2 * n - 1, rowsNote: rowsN('2n − 1', 'The square is 2n − 1 rows tall so it has a single centre cell.'),
  widthExpr: '2 * n - 1', width: (n) => 2 * n - 1, widthNote: widthBox('2n − 1', 'The square is as wide as it is tall.'),
  sep: '', tokenExpr: 'String(n - Math.min(r, c, 2 * n - 2 - r, 2 * n - 2 - c))', token: (n, r, c) => String(n - Math.min(r, c, 2 * n - 2 - r, 2 * n - 2 - c)),
  tokenNote: tokenRule('Pushes n minus the cell\'s distance to the nearest edge.', 'Each ring in from the edge is one lower, so the value is n minus how deep the cell is.', 'Math.min of the four edge distances finds the ring; subtracting from n gives the digit.'),
  bruteIdea: 'Walk every cell of the (2n − 1) × (2n − 1) square and compute n minus its distance to the nearest edge.',
  opt: [
    L('const d = Math.min(r, 2 * n - 2 - r);', 'd', (e) => Math.min(e.r, 2 * e.n - 2 - e.r), (e) => `Row ${e.r} is ${num(e, 'd')} rows from the nearer edge.`, N('Works out how far this row is from the top or bottom edge.', 'A row d deep crosses d rings on each side before reaching its flat middle part.', 'Math.min picks the nearer of the top and bottom edges.', 'Computing all four distances per cell (the brute force) gives the same digits with more work.', 'Concentric layouts: rings, borders, onion peeling.')),
    L("const left = Array.from({ length: d }, (_, i) => n - i).join('');", 'left', (e) => Array.from({ length: num(e, 'd') }, (_, i) => e.n - i).join(''), (e) => `Left part counts down from n for ${num(e, 'd')} cells: ${S(str(e, 'left'))}.`, N('Builds the left part of the row: n, n − 1, … for d cells.', 'Moving right from the edge, each column enters one deeper ring until the row\'s own ring.', 'Array.from makes d values n − i; join glues them into one string.', 'A loop that appends digits works the same; Array.from states the length up front.', 'Descending runs of known length.')),
    L('const middle = String(n - d).repeat(2 * n - 1 - 2 * d);', 'middle', (e) => String(e.n - num(e, 'd')).repeat(2 * e.n - 1 - 2 * num(e, 'd')), (e) => `Middle: ${2 * e.n - 1 - 2 * num(e, 'd')} copies of ${e.n - num(e, 'd')}.`, repeatRun('Fills the flat middle of the row with the row\'s own ring value n − d.', 'Between the left and right parts, every cell is in the ring this row lies on.', 'The width left over after d cells on each side is 2n − 1 − 2d.')),
    L("const right = [...left].reverse().join('');", 'right', (e) => [...str(e, 'left')].reverse().join(''), (e) => `Right part mirrors the left: ${S(str(e, 'right'))}.`, N('Makes the right part by reversing the left part.', 'The square is symmetric left to right, so the right side counts back up to n.', 'Spread the string into characters, reverse them, join them again.', 'Its own counting loop works too; mirroring keeps both sides in agreement.', 'Symmetric rows and palindromes.')),
  ],
  pushExpr: 'left + middle + right', push: (e) => str(e, 'left') + str(e, 'middle') + str(e, 'right'), pushNote: pushJoined('Glues left, middle and right and stores the row.', 'Those three parts in order are the whole row, with no blanks.'),
  box: '(2n − 1) × (2n − 1)', size: '(2n − 1)² digits',
  oracle: (n) => {
    const size = 2 * n - 1;
    const grid = Array.from({ length: size }, () => Array<number>(size).fill(0));
    for (let ring = 0; ring < n; ring++) {
      for (let i = ring; i < size - ring; i++) {
        for (let j = ring; j < size - ring; j++) {
          const row = grid[i];
          if (row) row[j] = n - ring;
        }
      }
    }
    return grid.map((row) => row.join(''));
  },
});

export const PATTERN_SPECS: ReadonlyArray<PatternSpec> = [P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19, P20, P21, P22];
export const PATTERNS = PATTERN_SPECS.map(makePattern);
