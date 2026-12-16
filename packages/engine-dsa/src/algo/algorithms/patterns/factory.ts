import { intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import { gridViz } from '../../viz.js';
import { tufCredit, tufPage } from '../sources.js';

/**
 * The 22 printing patterns of the A2Z sheet's first step share one shape of problem: given n,
 * print some rows. They differ in which character goes where. This factory turns a short spec
 * into a full problem with two approaches the learner can compare:
 *
 * - **brute** — walk every cell of the pattern's bounding box and decide, cell by cell, what goes
 *   there. Easy to get right, but it tests cells that turn out to be blanks.
 * - **optimal** — for each row, work out how long each run of the same character is and build the
 *   row from those runs. Same output, no wasted tests, and the run lengths are the real insight.
 *
 * Both listings are executed by the tests and must agree with an independent oracle, written
 * separately in each spec.
 */

export type Note = Omit<LineNote, 'line'>;
type Env = Record<string, unknown> & { n: number; r: number };

export interface OptLine {
  /** One line of JavaScript inside the row loop, e.g. `const stars = '*'.repeat(2 * r + 1);`. */
  readonly code: string;
  /** The variable the line defines. */
  readonly name: string;
  readonly value: (e: Env) => unknown;
  /** What this line did, with this row's values. */
  readonly say: (e: Env) => string;
  readonly note: Note;
}

export interface PatternSpec {
  readonly num: number;
  readonly id: string;
  readonly catalogueId: string;
  readonly tufRow: number;
  readonly sheetPos: number;
  readonly title: string;
  /** What the picture looks like, in a few words: "a centred pyramid of stars". */
  readonly shape: string;
  readonly statement: string;
  readonly intuition: string;
  readonly edgeCases: ReadonlyArray<string>;
  readonly mistakes: ReadonlyArray<string>;
  readonly hints: ReadonlyArray<string>;
  readonly interview: string;
  readonly rowsExpr: string;
  readonly rows: (n: number) => number;
  readonly rowsNote: Note;
  /** Bounding box width, in tokens. */
  readonly widthExpr: string;
  readonly width: (n: number) => number;
  readonly widthNote: Note;
  /** What goes between tokens when a row is printed. */
  readonly sep: '' | ' ';
  /** Expression for the token at (r, c), using n, r, c. */
  readonly tokenExpr: string;
  readonly token: (n: number, r: number, c: number) => string;
  readonly tokenNote: Note;
  readonly bruteName: string;
  readonly bruteIdea: string;
  readonly bruteReason: string;
  readonly optName: string;
  readonly opt: ReadonlyArray<OptLine>;
  readonly pushExpr: string;
  readonly push: (e: Env) => string;
  readonly pushNote: Note;
  readonly optReason: string;
  /** Independent answer: written differently from both listings. */
  readonly oracle: (n: number) => string[];
}

export interface In {
  readonly n: number;
}
export type Out = string[];

const MAX_N = 9;

function picture(done: ReadonlyArray<string>, partial: string | null, width: number, at: number | null) {
  const all = partial === null ? [...done] : [...done, partial];
  const cells = all.map((row) => Array.from({ length: width }, (_, j) => (j < row.length ? (row[j] === ' ' ? '·' : (row[j] ?? '')) : '')));
  if (cells.length === 0) cells.push(Array.from({ length: width }, () => ''));
  const tones = cells.map((row, i) =>
    row.map((ch) => (ch === '' ? ('plain' as const) : ch === '·' ? ('muted' as const) : i < done.length ? ('done' as const) : ('on' as const))),
  );
  const current: readonly [number, number] | null = partial !== null && at !== null ? [done.length, at] : null;
  return gridViz(cells, {
    tones,
    current,
    rowLabels: cells.map((_, i) => `row ${String(i)}`),
    colLabels: Array.from({ length: width }, (_, j) => String(j)),
    depsLabel: 'blank cells are shown as ·',
  });
}

const shared = {
  fn: {
    what: 'Declares solve, which takes n and returns the pattern as a list of row strings.',
    why: 'Returning the rows instead of printing them lets the tests compare the picture exactly.',
    how: 'The input object is destructured to get n; the function builds and returns an array.',
    choice: 'Printing with console.log would also work, but output that is returned can be checked.',
    when: 'Any task whose result is text laid out in rows: reports, tables, ASCII art.',
  },
  rows: {
    what: 'Creates the empty list that will hold one finished string per row.',
    why: 'Rows are produced top to bottom, so appending to a list keeps them in order.',
    how: 'An empty array literal; each loop pass pushes exactly one row onto it.',
    choice: 'Building one big string with newlines works too, but a list is easier to check row by row.',
    when: 'Whenever output is produced line by line and kept for later.',
  },
  ret: {
    what: 'Returns the finished list of rows, top row first.',
    why: 'Every row has been built and pushed, so the picture is complete.',
    how: 'The array itself is returned; the caller joins it with newlines to display it.',
    choice: 'Joining here would hide the row structure from the caller, who may want to align it.',
    when: 'The end of any builder that collects lines.',
  },
} as const;

function bruteListing(s: PatternSpec): string {
  return `function solve({ n }) {
  const rows = [];
  for (let r = 0; r < ${s.rowsExpr}; r++) {
    const cells = [];
    for (let c = 0; c < ${s.widthExpr}; c++) {
      cells.push(${s.tokenExpr});
    }
    rows.push(cells.join('${s.sep}').trimEnd());
  }
  return rows;
}`;
}

function optListing(s: PatternSpec): string {
  const body = s.opt.map((l) => `    ${l.code}`).join('\n');
  return `function solve({ n }) {
  const rows = [];
  for (let r = 0; r < ${s.rowsExpr}; r++) {
${body}
    rows.push(${s.pushExpr});
  }
  return rows;
}`;
}

export function makePattern(s: PatternSpec): AlgorithmDef<In, Out> {
  const widthChars = (n: number) => Math.max(1, ...s.oracle(n).map((row) => row.length));

  const brute: Approach<In, Out> = {
    key: 'brute',
    name: s.bruteName,
    idea: s.bruteIdea,
    listing: bruteListing(s),
    syntaxLines: [7, 9, 11],
    notes: [
      { line: 1, ...shared.fn },
      { line: 2, ...shared.rows },
      { line: 3, ...s.rowsNote },
      {
        line: 4,
        what: 'Starts an empty list of tokens for this row.',
        why: 'The row is decided one cell at a time, so its pieces are collected before joining.',
        how: 'A fresh array per row; it is joined into a string once the row is complete.',
        choice: 'Appending to a string directly would also work; a list keeps the separator in one place.',
        when: 'Building a line from pieces whose count you only know as you go.',
      },
      { line: 5, ...s.widthNote },
      { line: 6, ...s.tokenNote },
      {
        line: 8,
        what: 'Joins the row\'s tokens and drops the blanks at the right end, then stores the row.',
        why: 'Trailing blanks are invisible and the expected output does not include them.',
        how: `join('${s.sep}') glues the tokens; trimEnd removes spaces after the last visible token.`,
        choice: 'Stopping the inner loop at the last visible token would avoid the trim, but needs another formula.',
        when: 'Any fixed-width layout printed as text, where trailing spaces must not count.',
      },
      { line: 10, ...shared.ret },
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: s.bruteReason },
    run({ n }, t: Tracer) {
      const rows: string[] = [];
      const W = widthChars(n);
      const R = s.rows(n);
      const width = s.width(n);
      t.emit('start', 2, `Start with no rows. The picture for n = ${String(n)} has ${String(R)} rows.`, picture(rows, null, W, null), [['n', n], ['rows', []]]);
      for (let r = 0; r < R; r++) {
        t.emit('row', 3, `Row ${String(r)} of ${String(R)} (r runs from 0 to ${String(R - 1)}).`, picture(rows, '', W, null), [['n', n], ['r', r]]);
        const cells: string[] = [];
        t.emit('cells', 4, `Row ${String(r)}: start with no tokens; ${String(width)} cells will be checked.`, picture(rows, '', W, null), [['r', r], ['cells', []]]);
        for (let c = 0; c < width; c++) {
          t.emit('cell', 5, `Check cell (${String(r)}, ${String(c)}) of the ${String(width)}-wide box.`, picture(rows, cells.join(s.sep), W, null), [['r', r], ['c', c]]);
          const tok = s.token(n, r, c);
          cells.push(tok);
          const text = cells.join(s.sep);
          t.emit('token', 6, tok.trim() === '' ? `Cell (${String(r)}, ${String(c)}) is outside the shape: a blank.` : `Cell (${String(r)}, ${String(c)}) is part of the shape: "${tok}".`, picture(rows, text, W, Math.max(0, text.length - 1)), [['r', r], ['c', c], ['token', tok]]);
        }
        const line = cells.join(s.sep).trimEnd();
        rows.push(line);
        t.emit('push', 8, `Row ${String(r)} is "${line}" after dropping trailing blanks.`, picture(rows, null, W, null), [['r', r], ['row', line]]);
      }
      t.emit('done', 10, `All ${String(R)} rows are built.`, picture(rows, null, W, null), [['rows', rows.length]]);
      return rows;
    },
  };

  const k = s.opt.length;
  const optNotes: LineNote[] = [
    { line: 1, ...shared.fn },
    { line: 2, ...shared.rows },
    { line: 3, ...s.rowsNote },
    ...s.opt.map((l, i) => ({ line: 4 + i, ...l.note })),
    { line: 4 + k, ...s.pushNote },
    { line: 6 + k, ...shared.ret },
  ];

  return {
    id: s.id,
    title: s.title,
    source: tufCredit(s.tufRow, `Pattern ${String(s.num)}`, s.sheetPos, [tufPage(`pattern-${String(s.num)}`, `Pattern ${String(s.num)}`)]),
    family: 'string',
    catalogueIds: [s.catalogueId],
    fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${String(MAX_N)}.` }],
    limits: `1 ≤ n ≤ ${String(MAX_N)}.`,
    parse(raw) {
      const n = intValue(raw['n'], 'n', 1, MAX_N);
      if (!n.ok) return n;
      return { ok: true, input: { n: n.input } };
    },
    optimalName: s.optName,
    approaches: [brute],
    run({ n }, t) {
      const rows: string[] = [];
      const W = widthChars(n);
      const R = s.rows(n);
      t.emit('start', 2, `Start with no rows. The picture for n = ${String(n)} has ${String(R)} rows.`, picture(rows, null, W, null), [['n', n], ['rows', []]]);
      for (let r = 0; r < R; r++) {
        t.emit('row', 3, `Row ${String(r)} of ${String(R)}: work out its runs.`, picture(rows, '', W, null), [['n', n], ['r', r]]);
        const env: Env = { n, r };
        s.opt.forEach((l, i) => {
          env[l.name] = l.value(env);
          t.emit(l.name, 4 + i, l.say(env), picture(rows, '', W, null), [['r', r], [l.name, env[l.name]]]);
        });
        const line = s.push(env);
        rows.push(line);
        t.emit('push', 4 + k, `Row ${String(r)} is "${line}".`, picture(rows, null, W, null), [['r', r], ['row', line]]);
      }
      t.emit('done', 6 + k, `All ${String(R)} rows are built.`, picture(rows, null, W, null), [['rows', rows.length]]);
      return rows;
    },
    oracle: ({ n }) => s.oracle(n),
    format: (rows) => rows.join('\n'),
    listing: optListing(s),
    syntaxLines: [5 + k, 7 + k],
    notes: optNotes,
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: s.optReason },
    teaching: {
      statement: s.statement,
      inputFormat: `One whole number n, from 1 to ${String(MAX_N)}.`,
      outputFormat: `The rows of the picture, top to bottom, one string per row.${s.sep === ' ' ? ' Tokens in a row are separated by one space.' : ' Characters in a row are printed side by side, with no separator.'} Trailing spaces are not printed.`,
      intuition: s.intuition,
      bruteForce: s.bruteIdea,
      optimal: `${s.optName}: ${s.optReason}`,
      edgeCases: s.edgeCases,
      mistakes: s.mistakes,
      hints: s.hints,
      interview: s.interview,
    },
    examples: [
      { name: 'n = 4', raw: { n: '4' }, why: `A typical size: the whole shape (${s.shape}) is visible.` },
      { name: 'Smallest: n = 1', raw: { n: '1' }, why: 'The smallest input: the loops run the fewest times, and off-by-one errors show up here.' },
      { name: 'n = 2', raw: { n: '2' }, why: 'The first size where the shape has more than one row to relate to each other.' },
      { name: `Largest: n = ${String(MAX_N)}`, raw: { n: String(MAX_N) }, why: 'The largest allowed input: every count reaches its maximum.' },
    ],
    generate(rand) {
      return { n: String(randInt(rand, 1, MAX_N)) };
    },
  };
}
