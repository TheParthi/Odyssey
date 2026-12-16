import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly board: number[][];
  readonly pattern: string[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const MAX_BR = 4;
const MAX_BC = 5;
const MAX_P = 3;

const header = solveNote(
  'returns the top-left [row, column] of the first window of board that matches pattern, or [-1, -1]',
  'board, rows of digits, and pattern, rows of digits and letters',
  'A plain function plus a helper fits(): the check for one window is its own small question.',
  'Template matching on a grid where letters stand for "some digit, used consistently".',
);

function rows(raw: string | undefined): string[] {
  return (raw ?? '')
    .split('\n')
    .map((l) => l.replace(/[\s,]+/g, ''))
    .filter((l) => l.length > 0);
}

function parseGrid(raw: string | undefined, field: string, maxR: number, maxC: number, alphabet: RegExp, what: string): Parsed<string[]> {
  const lines = rows(raw);
  if (lines.length === 0) return err(field, `Enter at least one row of ${what}, one row per line.`);
  if (lines.length > maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(maxR)}.`);
  const width = lines[0]?.length ?? 0;
  for (const [i, r] of lines.entries()) {
    if (!alphabet.test(r)) return err(field, `Row ${S(i + 1)} may only contain ${what}.`);
    if (r.length !== width) return err(field, `Row ${S(i + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > maxC) return err(field, `${S(width)} columns is over the limit of ${S(maxC)}.`);
  return { ok: true, input: lines };
}

/** The board with the window under test lit, and the cell being checked as the current one. */
function boardPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const r = input.pattern.length;
  const c = input.pattern[0]?.length ?? 0;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const inWin = (x: number, y: number): boolean => i >= 0 && j >= 0 && x >= i && x < i + r && y >= j && y < j + c;
  const cells = input.board.map((row, x) => row.map((d, y) => (inWin(x, y) ? `${S(d)} (${input.pattern[x - i]?.[y - j] ?? ''})` : S(d))));
  const tones: Tone[][] = input.board.map((row, x) => row.map((_, y) => (inWin(x, y) ? 'on' : 'plain')));
  let current: [number, number] | null = null;
  const deps: Array<[number, number]> = [];
  if (typeof v['x'] === 'number' && typeof v['y'] === 'number') current = [i + v['x'], j + v['y']];
  if (typeof v['a'] === 'number' && c > 0) current = [i + Math.floor(v['a'] / c), j + (v['a'] % c)];
  if (typeof v['b'] === 'number' && c > 0 && v['b'] < r * c) deps.push([i + Math.floor(v['b'] / c), j + (v['b'] % c)]);
  if (current !== null && (current[0] >= input.board.length || current[1] >= (input.board[0]?.length ?? 0))) current = null;
  return gridViz(cells, { tones, current, deps, depsLabel: 'cell compared with the current one' });
}

function driverNotes(how: string): LineNote[] {
  return [
    header,
    N(2, 'Reads the pattern height r.', 'A window must be exactly r rows tall.', 'The number of pattern rows.', 'Passing r around instead of re-reading it saves nothing at this size.', 'Sliding a fixed-size window over a grid.'),
    N(3, 'Reads the pattern width c.', 'A window must be exactly c columns wide.', 'The length of the first pattern row; all rows have this width.', 'Checking every row\'s width here would repeat what parsing already ensured.', 'Sliding a fixed-size window over a grid.'),
    N(4, 'Picks the window\'s top row i, smallest first.', 'The answer with the smallest row must be found first.', 'i + r <= board.length keeps the whole window inside the board.', 'Stopping at board.length instead would read past the bottom edge.', 'Enumerating window positions in row-major order.'),
    N(5, 'Picks the window\'s left column j, smallest first.', 'Among windows in the same row, the smallest column wins.', 'j + c <= the board width keeps the window inside.', 'Collecting all matches and sorting them would work but costs more.', 'Enumerating window positions in row-major order.'),
    N(6, 'Checks the window with top-left (i, j) and keeps the verdict in ok.', `The helper ${how}.`, 'fits returns true or false; the result is stored first so the if below has no side effect.', 'Writing the whole check inline would bury the loops.', 'Splitting "where to look" from "does it match".'),
    N(7, 'Checks whether this window matched.', 'The first match in row-major order is the answer.', 'A plain test of the stored verdict.', 'Continuing after a match would only find later (larger) positions.', 'Stopping a search at the first success.'),
    N(8, 'Returns the window\'s top-left corner.', 'Windows were tried smallest row first, then smallest column, so this is the required one.', 'Builds the pair [i, j].', 'Returning the window\'s contents would answer a different question.', 'Early exit with the first witness.'),
    N(12, 'Returns [-1, -1]: no window matched.', 'Every window was tried and failed, or the pattern is bigger than the board.', 'The agreed "not found" pair.', 'Returning null would not match the required output shape.', 'The not-found end of a search.'),
  ];
}

const DRIVER = `function solve({ board, pattern }) {
  const r = pattern.length;
  const c = pattern[0].length;
  for (let i = 0; i + r <= board.length; i++) {
    for (let j = 0; j + c <= board[0].length; j++) {
      const ok = fits(board, pattern, i, j);
      if (ok) {
        return [i, j];
      }
    }
  }
  return [-1, -1];
}`;

/** Canonical form: each symbol replaced by the index of its first appearance. */
function canon(xs: ReadonlyArray<string>): string {
  const first = new Map<string, number>();
  return xs.map((x) => {
    if (!first.has(x)) first.set(x, first.size);
    return S(first.get(x));
  }).join(',');
}

export const matchAlphanumericalPatternInMatrixI = problem<In, number[]>({
  id: 'match-alphanumerical-pattern-in-matrix-i',
  title: 'Match Alphanumerical Pattern in Matrix I',
  source: restCredit(461, 'Match Alphanumerical Pattern in Matrix I', [
    tufPage('match-alphanumerical-pattern-in-matrix-i', 'Match Alphanumerical Pattern in Matrix I'),
    doocs(3078, 'Match Alphanumerical Pattern in Matrix I'),
    leetcode('match-alphanumerical-pattern-in-matrix-i', 3078, 'Match Alphanumerical Pattern in Matrix I'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0461'],
  fields: [
    { name: 'board', label: 'Board', hint: `One row per line, digits 0–9 only, e.g. "1122". 1 to ${S(MAX_BR)} rows and 1 to ${S(MAX_BC)} columns, all rows the same width.`, multiline: true },
    { name: 'pattern', label: 'Pattern', hint: `One row per line, digits and lowercase letters, e.g. "a1". 1 to ${S(MAX_P)} rows and columns, all rows the same width.`, multiline: true },
  ],
  limits: `Board 1–${S(MAX_BR)} rows × 1–${S(MAX_BC)} columns of digits; pattern 1–${S(MAX_P)} × 1–${S(MAX_P)} of digits and lowercase letters. (The original allows both up to 50 × 50.)`,
  parse(raw): Parsed<In> {
    const b = parseGrid(raw['board'], 'board', MAX_BR, MAX_BC, /^[0-9]+$/, 'the digits 0–9');
    if (!b.ok) return b;
    const p = parseGrid(raw['pattern'], 'pattern', MAX_P, MAX_P, /^[0-9a-z]+$/, 'digits 0–9 and lowercase letters a–z');
    if (!p.ok) return p;
    return { ok: true, input: { board: b.input.map((r) => [...r].map(Number)), pattern: p.input } };
  },
  oracle({ board, pattern }) {
    const pr = pattern.length;
    const pc = pattern[0]?.length ?? 0;
    const flat = pattern.join('').split('');
    for (let i = 0; i + pr <= board.length; i++) {
      for (let j = 0; j + pc <= (board[0]?.length ?? 0); j++) {
        const win = flat.map((_, k) => S(board[i + Math.floor(k / pc)]?.[j + (k % pc)]));
        const digitsAgree = flat.every((ch, k) => !/[0-9]/.test(ch) || ch === win[k]);
        if (digitsAgree && canon(flat) === canon(win)) return [i, j];
      }
    }
    return [-1, -1];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: boardPic,
  brute: {
    name: 'Compare every pair of cells in every window',
    idea: 'For each window, check that literal digits match, then compare every pair of pattern cells: two cells hold the same symbol exactly when their board digits are equal. With k = r·c cells that is about k²/2 comparisons per window.',
    watch: ['r', 'c', 'i', 'j', 'ok', 'cells', 'a', 'p', 'd', 'b', 'q', 'e'],
    listing: `${DRIVER}
function fits(board, pattern, i, j) {
  const c = pattern[0].length;
  const cells = pattern.length * c;
  for (let a = 0; a < cells; a++) {
    const p = pattern[Math.floor(a / c)][a % c];
    const d = board[i + Math.floor(a / c)][j + a % c];
    if (p <= '9' && Number(p) !== d) {
      return false;
    }
    for (let b = a + 1; b < cells; b++) {
      const q = pattern[Math.floor(b / c)][b % c];
      const e = board[i + Math.floor(b / c)][j + b % c];
      if ((p === q) !== (d === e)) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      ...driverNotes('compares every pair of cells in this window'),
      N(14, 'Defines fits(board, pattern, i, j) for one window.', 'Each window is judged on its own, independently of the others.', 'It receives the grids and the window\'s top-left corner and returns a boolean.', 'Copying the window into a new grid first would cost memory for nothing.', 'A predicate checked at every candidate position.'),
      N(15, 'Reads the pattern width c.', 'A flat cell number a is turned into (row, column) with c.', 'The first pattern row\'s length.', 'Passing c in as an argument would also work.', 'Flattening a 2-D window into one index.'),
      N(16, 'Counts the window\'s cells.', 'The pair loops run over cell numbers 0 to cells - 1.', 'Rows times columns of the pattern.', 'Nested row/column loops for both cells of a pair would need four loops.', 'Flattening a 2-D window into one index.'),
      N(17, 'Picks the first cell of a pair, number a.', 'Every cell must agree with every other cell.', 'a runs over the flat cell numbers.', 'Starting a later would skip cells.', 'The outer loop of an all-pairs check.'),
      N(18, 'Reads the pattern symbol p of cell a.', 'It decides what the board digit there must look like.', 'Row a / c (rounded down), column a % c.', 'Reading it inside the inner loop would repeat the work.', 'Converting a flat index back to grid coordinates.'),
      N(19, 'Reads the board digit d under cell a.', 'It is compared with the pattern symbol and with other cells.', 'The window starts at (i, j), so the offsets are added.', 'Forgetting the i and j offsets would check the top-left window every time.', 'Reading a cell of a sliding window.'),
      N(20, 'Checks a literal digit against the board.', 'A digit in the pattern must appear unchanged on the board.', 'Digits sort before letters, so p <= \'9\' means p is a digit; Number turns it into a number.', 'A regular expression test /[0-9]/ would also detect a digit.', 'Checking fixed parts of a template.'),
      N(21, 'Rejects the window: a digit does not match.', 'One wrong cell is enough to fail the window.', 'Returns false at once.', 'Counting mismatches would only waste time.', 'Early exit once a rule is broken.'),
      N(23, 'Picks the second cell of the pair, number b, after a.', 'Each unordered pair is compared once.', 'b runs from a + 1 to the last cell.', 'Starting b at 0 compares each pair twice.', 'Enumerating unordered pairs.'),
      N(24, 'Reads the pattern symbol q of cell b.', 'Its relation to p decides whether the digits must be equal.', 'Same row/column arithmetic as for a.', 'A precomputed flat copy of the pattern would save the arithmetic.', 'Converting a flat index back to grid coordinates.'),
      N(25, 'Reads the board digit e under cell b.', 'It is compared with d.', 'Same window offsets as for a.', 'A precomputed flat copy of the window would save the arithmetic.', 'Reading a cell of a sliding window.'),
      N(26, 'Checks that "same symbol" and "same digit" agree for this pair.', 'Same letters need the same digit; different symbols, letters or digits, need different digits.', 'Compares two booleans with !==: the window fails when exactly one of them is true.', 'Writing the two cases as separate ifs is longer but says the same.', 'Checking a one-to-one correspondence pair by pair.'),
      N(27, 'Rejects the window: the pair breaks the rule.', 'Either one letter covers two digits, or two symbols share a digit.', 'Returns false at once.', 'Continuing would only confirm the failure.', 'Early exit once a rule is broken.'),
      N(31, 'Accepts the window.', 'Every digit matched and every pair agreed.', 'Returns true to the caller.', 'Returning the letter-to-digit mapping would answer more than asked.', 'The success end of an exhaustive check.'),
    ],
    complexity: { time: 'O(m·n·(r·c)²)', space: 'O(1)', reason: 'Each of the up to m·n windows compares all (r·c)² / 2 pairs of its cells; only a few counters are stored.' },
  },
  optimal: {
    name: 'Two maps per window: symbol → digit and digit → symbol',
    idea: 'Walk the window once. A digit symbol must equal the board digit. Every symbol may own only one digit (map symbol → digit) and every digit may belong to only one symbol (map digit → symbol); the first cell that contradicts a map fails the window.',
    watch: ['r', 'c', 'i', 'j', 'ok', 'toDigit', 'toSym', 'x', 'y', 'p', 'd'],
    listing: `${DRIVER}
function fits(board, pattern, i, j) {
  const toDigit = new Map();
  const toSym = new Map();
  for (let x = 0; x < pattern.length; x++) {
    for (let y = 0; y < pattern[0].length; y++) {
      const p = pattern[x][y];
      const d = board[i + x][j + y];
      if (p <= '9' && Number(p) !== d) {
        return false;
      }
      if ((toDigit.get(p) ?? d) !== d) {
        return false;
      }
      if ((toSym.get(d) ?? p) !== p) {
        return false;
      }
      toDigit.set(p, d);
      toSym.set(d, p);
    }
  }
  return true;
}`,
    notes: [
      ...driverNotes('builds the symbol-to-digit pairing for this window in one pass'),
      N(14, 'Defines fits(board, pattern, i, j) for one window.', 'Each window starts with a fresh pairing of symbols and digits.', 'It receives the grids and the window\'s top-left corner and returns a boolean.', 'Reusing maps across windows would need clearing them, which is the same work.', 'A predicate checked at every candidate position.'),
      N(15, 'Starts toDigit, the digit each symbol has been paired with.', 'A letter must stand for the same digit everywhere in the window.', 'A Map from pattern symbol to board digit; at most 36 keys.', 'An array of 26 slots for letters works too but needs a code-point offset.', 'Recording one side of a one-to-one mapping.'),
      N(16, 'Starts toSym, the symbol each digit has been paired with.', 'Two different symbols must never share a digit; this map catches that.', 'A Map from board digit to pattern symbol; at most 10 keys.', 'Checking only toDigit would let "a" and "b" both become 5.', 'Recording the other side of a one-to-one mapping.'),
      N(17, 'Moves to pattern row x.', 'Every cell of the window is checked once.', 'x runs over the pattern\'s rows.', 'A flat index works too; two loops read more plainly.', 'Walking a window row by row.'),
      N(18, 'Moves to pattern column y.', 'Every cell of the window is checked once.', 'y runs over the pattern\'s columns.', 'Visiting cells in another order gives the same verdict.', 'Walking a window row by row.'),
      N(19, 'Reads the pattern symbol p at (x, y).', 'It is checked against the board digit and the two maps.', 'A one-character string: a digit or a letter.', 'Converting letters to numbers first is not needed with a Map.', 'Reading a template cell.'),
      N(20, 'Reads the board digit d under it.', 'This is the value the symbol must agree with.', 'The window starts at (i, j), so the offsets are added.', 'Forgetting the offsets would check the top-left window every time.', 'Reading a cell of a sliding window.'),
      N(21, 'Checks a literal digit against the board.', 'A digit in the pattern must appear unchanged on the board.', 'Digits sort before letters, so p <= \'9\' means p is a digit; Number turns it into a number.', 'A regular expression test would also detect a digit.', 'Checking fixed parts of a template.'),
      N(22, 'Rejects the window: a digit does not match.', 'One wrong cell is enough to fail the window.', 'Returns false at once.', 'Counting mismatches would only waste time.', 'Early exit once a rule is broken.'),
      N(24, 'Checks that p has not been paired with another digit.', 'The same letter must cover the same digit throughout the window.', 'get returns p\'s digit, or undefined, which ?? turns into d so a new symbol passes.', 'has then get costs two lookups for the same answer.', 'Testing consistency with a stored mapping.'),
      N(25, 'Rejects the window: one letter covers two digits.', 'p was already paired with a different digit.', 'Returns false at once.', 'Overwriting the pairing would hide the conflict.', 'Early exit once a rule is broken.'),
      N(27, 'Checks that d has not been claimed by another symbol.', 'Different symbols, letters or literal digits, must sit on different digits.', 'get returns d\'s symbol, or undefined, which ?? turns into p.', 'Skipping literal digits here would let a letter copy a digit that the pattern spells out.', 'Testing the reverse side of a one-to-one mapping.'),
      N(28, 'Rejects the window: two symbols share a digit.', 'd already belongs to a different symbol.', 'Returns false at once.', 'Allowing it would treat two different letters as one.', 'Early exit once a rule is broken.'),
      N(30, 'Pairs symbol p with digit d.', 'Later cells with p must show d.', 'set writes the pair (rewriting the same pair is harmless).', 'Setting it only when new saves a write but adds a test.', 'Recording a mapping after it is checked.'),
      N(31, 'Pairs digit d with symbol p.', 'Later cells showing d must hold p.', 'The reverse pairing, written together with the forward one.', 'Keeping both directions in one map would mix digits and symbols as keys.', 'Keeping a two-way mapping in step.'),
      N(34, 'Accepts the window.', 'Every cell agreed with both maps and every digit matched.', 'Returns true to the caller.', 'Returning the mapping would answer more than asked.', 'The success end of a one-pass check.'),
    ],
    complexity: { time: 'O(m·n·r·c)', space: 'O(|Σ|)', reason: 'Each of the up to m·n windows visits its r·c cells once with O(1) map work per cell; the maps hold at most 36 symbols and 10 digits.' },
  },
  teaching: {
    statement: 'A board of digits and a smaller pattern of digits and lowercase letters are given. A window of the board the same size as the pattern matches when every pattern digit sits on that same digit, every copy of a letter sits on one and the same digit, and two different symbols (two letters, or a letter and a digit) never sit on the same digit. Return [row, column] of the top-left cell of the matching window with the smallest row, then the smallest column, or [-1, -1] if none matches.',
    inputFormat: 'board: rows of digits, one row per line. pattern: rows of digits and lowercase letters, one row per line.',
    outputFormat: 'A pair [row, column] of the chosen window\'s top-left cell, or [-1, -1].',
    intuition: 'Inside one window the letters behave like a code: each letter is one digit and each digit belongs to one symbol. Two small maps, symbol → digit and digit → symbol, catch any broken code in one walk over the window.',
    bruteForce: 'For every window, compare every pair of cells: same symbol must mean same digit and different symbol must mean different digit. O(m·n·(r·c)²).',
    optimal: 'For every window, walk its cells once with a symbol → digit map and a digit → symbol map: O(m·n·r·c) time, O(|Σ|) memory.',
    edgeCases: ['A 1 × 1 board and a 1 × 1 letter pattern always match at [0, 0].', 'A pattern taller or wider than the board has no window: [-1, -1].', 'A letter may not take a digit that a literal digit in the same window already shows ("a1" does not match "11").', 'Several windows match: the smallest row wins, then the smallest column.'],
    mistakes: ['Checking only symbol → digit, so two different letters may share a digit.', 'Forgetting that a letter must also differ from the literal digits in its window.', 'Reusing the maps between windows without clearing them.', 'Looping to board.length instead of board.length - r, reading past the edge.'],
    hints: ['Within one window, what does a letter behave like?', 'What two things can go wrong with a letter-to-digit code, and what does each one need to detect it?'],
    interview: 'Confirm whether letters may share a digit with literal digits and the tie-break order. Present the per-window bijection check; mention that the two maps reset per window and are bounded by the alphabet size.',
  },
  examples: [
    { name: 'Wrong digits and split letters', raw: { board: '1122\n3312\n4412', pattern: 'aa\nb1' }, why: 'Windows fail on a wrong digit or on "aa" covering two digits; none matches, so the answer is [-1, -1].' },
    { name: 'Letters must not copy a literal digit', raw: { board: '115\n715', pattern: 'a1' }, why: 'Over "11" the letter a would equal the literal 1, which is refused; the window at [0, 1] with a = 1, 1 = 5 fails on the digit; [1, 0] reads "71" and matches.' },
    { name: 'Two letters may not share a digit', raw: { board: '33\n45', pattern: 'ab' }, why: 'Row 0 gives a = b = 3, which is refused; row 1 gives a = 4, b = 5 and matches at [1, 0].' },
    { name: 'Smallest board', raw: { board: '7', pattern: 'x' }, why: 'A 1 × 1 letter pattern on a 1 × 1 board matches at once: [0, 0].' },
    { name: 'Pattern bigger than the board', raw: { board: '12', pattern: 'ab\ncd' }, why: 'There is no 2 × 2 window in a 1 × 2 board, so the answer is [-1, -1].' },
  ],
  generate(rand) {
    const br = randInt(rand, 1, MAX_BR);
    const bc = randInt(rand, 1, MAX_BC);
    const digits = rand() < 0.5 ? 3 : 10;
    const board = Array.from({ length: br }, () => Array.from({ length: bc }, () => S(randInt(rand, 0, digits - 1))).join(''));
    const pr = randInt(rand, 1, Math.min(MAX_P, br + (rand() < 0.15 ? 1 : 0)));
    const pc = randInt(rand, 1, Math.min(MAX_P, bc));
    const pattern = Array.from({ length: pr }, () =>
      Array.from({ length: pc }, () => (rand() < 0.25 ? S(randInt(rand, 0, digits - 1)) : 'abc'[randInt(rand, 0, 2)] ?? 'a')).join(''),
    );
    return { board: board.join('\n'), pattern: pattern.join('\n') };
  },
});
