import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly ns: number[];
}

const header = solveNote(
  'returns every printed table: one line per test case holding the first ten multiples of that case\'s number',
  'ns, the numbers of the test cases in the order they are read',
  'A plain function with one loop per test case; there is nothing to remember between cases.',
  'Batch problems where each test case is answered on its own line, one after another.',
);

/** The printed tables so far: one grid row per test case, one column per multiple. */
function picture(v: Vars, input: In): Viz {
  const lines = Array.isArray(v['lines']) ? (v['lines'] as unknown[]).map(S) : [];
  const row = Array.isArray(v['row']) ? (v['row'] as unknown[]).map(S) : [];
  const cells = input.ns.map((_, t): string[] => {
    const done = t < lines.length ? (lines[t] ?? '').split(' ') : t === lines.length ? row : [];
    return Array.from({ length: 10 }, (_x, j): string => done[j] ?? '');
  });
  const tones = input.ns.map((_, t) => Array.from({ length: 10 }, (_x, j) => (t < lines.length ? ('done' as const) : t === lines.length && j === row.length - 1 ? ('on' as const) : ('plain' as const))));
  const cur = lines.length < input.ns.length && row.length > 0 ? ([lines.length, row.length - 1] as const) : null;
  return gridViz(cells, {
    tones,
    rowLabels: input.ns.map((n) => `N = ${S(n)}`),
    colLabels: Array.from({ length: 10 }, (_, j) => `×${S(j + 1)}`),
    current: cur,
  });
}

export const printMultiplicationTableI = problem<In, string>({
  id: 'print-multiplication-table-i',
  title: 'Print Multiplication Table - I',
  source: restCredit(1211, 'Print Multiplication Table - I', [tufPage('print-multiplication-table-i', 'Print Multiplication Table - I')]),
  family: 'math',
  catalogueIds: ['t1211'],
  fields: [{ name: 'ns', label: 'Test cases', hint: '1 to 6 whole numbers from 2 to 100, separated by spaces or commas: one N per test case.' }],
  limits: '1–6 test cases, each N from 2 to 100. (The original allows up to 100 test cases with the same range of N; a few rows keep every multiple readable.)',
  parse(raw): Parsed<In> {
    const ns = intList(raw['ns'], 'ns', { min: 1, max: 6, lo: 2, hi: 100 });
    if (!ns.ok) return ns;
    return { ok: true, input: { ns: ns.input } };
  },
  oracle({ ns }) {
    const out: string[] = [];
    for (const n of ns) {
      const parts: string[] = [];
      for (let i = 1; i <= 10; i++) parts.push(S(n * i));
      out.push(parts.join(' '));
    }
    return out.join('\n');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Rebuild each multiple by repeated addition',
    idea: 'For each test case and each k from 1 to 10, start from zero and add N to it k times. That is the school definition of N times k, spelled out, and it redoes all the earlier additions for every new multiple.',
    watch: ['t', 'k', 'value', 'row', 'lines'],
    listing: `function solve({ ns }) {
  const lines = [];
  for (let t = 0; t < ns.length; t++) {
    const row = [];
    for (let k = 1; k <= 10; k++) {
      let value = 0;
      for (let r = 0; r < k; r++) {
        value += ns[t];
      }
      row.push(value);
    }
    lines.push(row.join(' '));
  }
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts with no printed lines yet.', 'Each test case adds exactly one line, in input order.', 'An array of finished lines, joined with line breaks at the end.', 'Printing each line straight away is what a console program does.', 'Collecting the answers of several test cases.'),
      N(3, 'Takes the test cases one at a time.', 'Every case is answered independently of the others.', 't runs over the indices of ns, from first to last.', 'for...of over ns reads the same values without an index.', 'The outer loop of any multi-test-case program.'),
      N(4, 'Starts an empty row for this test case.', 'The ten multiples of this N are gathered here first.', 'A fresh array per case, so rows never mix.', 'A string with a first-item check would also work.', 'Building one output line from several values.'),
      N(5, 'Goes through the multipliers 1 to 10.', 'The table asks for N times 1 up to N times 10.', 'k counts from 1, so k is also the multiplier itself.', 'Counting 0 to 9 and using k + 1 gives the same multipliers.', 'A loop that runs a fixed, known number of times.'),
      N(6, 'Resets the running value to zero for this multiple.', 'This approach rebuilds every multiple from nothing.', 'value is a fresh counter for each k.', 'Carrying the previous multiple over is the optimal idea.', 'Computing a product as a sum when only addition is trusted.'),
      N(7, 'Repeats the addition k times.', 'Adding N to itself k times is what N times k means.', 'r counts the additions done so far, from 0 to k - 1.', 'One multiplication replaces this whole loop.', 'Spelling out multiplication as repeated addition.'),
      N(8, 'Adds N once more to the running value.', 'After k additions value equals N times k.', 'ns[t] is this test case\'s number.', 'value = ns[t] * k would do it in one step.', 'Accumulating a total in a loop.'),
      N(10, 'Appends the finished multiple to the row.', 'Multiples must appear in order, smallest first.', 'push puts it after the multiples already found.', 'Writing it into slot k - 1 of a ten-slot array also works.', 'Recording a result as soon as it is ready.'),
      N(12, 'Turns the row into one line with single spaces.', 'The output wants the multiples separated by exactly one space.', 'join puts a space only between neighbours, never at the ends.', 'A manual loop with a first-item check gives the same text.', 'Formatting a list of values as one output line.'),
      N(14, 'Returns all lines, one per test case.', 'This is everything the program prints, in order.', 'join with a line break puts each table on its own line.', 'A console program would print each line as it is made.', 'Finishing a batch of test-case answers.'),
    ],
    complexity: { time: 'O(55·T)', space: 'O(T)', reason: 'For each of the T cases the inner additions total 1 + 2 + … + 10 = 55; the output holds T lines of ten numbers.' },
  },
  optimal: {
    name: 'Keep a running multiple',
    idea: 'Each multiple is the previous one plus N: N, 2N, 3N, … So keep one running total, add N to it ten times, and write it down after every addition. Every multiple costs a single addition.',
    watch: ['n', 'k', 'multiple', 'row', 'lines'],
    listing: `function solve({ ns }) {
  const lines = [];
  for (const n of ns) {
    let multiple = 0;
    const row = [];
    for (let k = 1; k <= 10; k++) {
      multiple += n;
      row.push(multiple);
    }
    lines.push(row.join(' '));
  }
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts with no printed lines yet.', 'Each test case adds exactly one line, in input order.', 'An array of finished lines, joined with line breaks at the end.', 'Printing each line straight away is what a console program does.', 'Collecting the answers of several test cases.'),
      N(3, 'Takes the numbers of the test cases one at a time.', 'Each case gets its own table, independently.', 'for...of hands over each N in input order.', 'An index loop works too; the index is never needed here.', 'Walking through a batch of test cases.'),
      N(4, 'Starts the running multiple at zero.', 'Zero times N is zero, so the first addition gives N itself.', 'One number carries over from multiple to multiple.', 'Starting at N and adding after pushing also works with care.', 'An accumulator that steps by a fixed amount.'),
      N(5, 'Starts an empty row for this test case.', 'The ten multiples of this N are gathered here first.', 'A fresh array per case, so rows never mix.', 'A string with a first-item check would also work.', 'Building one output line from several values.'),
      N(6, 'Goes through the multipliers 1 to 10.', 'The table needs exactly ten multiples.', 'k counts the multiples written so far plus one.', 'Ten copies of the same step could be written out instead.', 'A loop that runs a fixed, known number of times.'),
      N(7, 'Moves to the next multiple by adding N once.', 'k times N is (k - 1) times N plus N.', 'The previous multiple is still in multiple, so one addition is enough.', 'multiple = n * k computes it directly and is just as fast.', 'Stepping through an arithmetic sequence.'),
      N(8, 'Appends this multiple to the row.', 'Multiples must appear in order, smallest first.', 'push puts it after the multiples already found.', 'Writing it into slot k - 1 of a ten-slot array also works.', 'Recording a result as soon as it is ready.'),
      N(10, 'Turns the row into one line with single spaces.', 'The output wants the multiples separated by exactly one space.', 'join puts a space only between neighbours, never at the ends.', 'A manual loop with a first-item check gives the same text.', 'Formatting a list of values as one output line.'),
      N(12, 'Returns all lines, one per test case.', 'This is everything the program prints, in order.', 'join with a line break puts each table on its own line.', 'A console program would print each line as it is made.', 'Finishing a batch of test-case answers.'),
    ],
    complexity: { time: 'O(10·T)', space: 'O(T)', reason: 'Each of the T cases takes ten additions, one per multiple; the output holds T lines of ten numbers.' },
  },
  teaching: {
    statement: 'You are given T test cases, each a whole number N. For every test case print one line with the first ten multiples of N — N × 1, N × 2, up to N × 10 — in increasing order, separated by single spaces. Each test case gets its own line, with nothing else on it.',
    inputFormat: 'ns: the N of each test case, in order (here 1 to 6 of them, each from 2 to 100).',
    outputFormat: 'T lines; line t holds the ten multiples of the t-th N separated by single spaces.',
    intuition: 'A multiplication table is an arithmetic sequence: each entry is the previous one plus N. One loop over the test cases and a ten-step loop inside it is the whole program; the care goes into the spacing and the line breaks.',
    bruteForce: 'Rebuild N × k by adding N to zero k times, for every k: 55 additions per test case.',
    optimal: 'Keep a running multiple and add N once per entry (or multiply N × k directly): 10 operations per test case, O(T) overall.',
    edgeCases: ['The smallest N, 2: the line is 2 4 6 … 20.', 'The largest N, 100: the last multiple is 1000, four digits wide.', 'One test case only: exactly one line and no extra blank line.', 'The same N twice: the same line is printed twice.'],
    mistakes: ['Printing a space after the tenth multiple, leaving a trailing space.', 'Looping k from 0 to 9 and printing N × k, which starts the table at 0 and stops at 9N.', 'Forgetting the line break between test cases, so two tables run together.'],
    hints: ['How does N × 5 relate to N × 4?', 'Where do the spaces go: before each number, after each, or only between them?'],
    interview: 'A warm-up on loops and output format. Say how the test cases are read, write the two nested loops, and mention that each multiple can come from the previous one by a single addition.',
  },
  examples: [
    { name: 'Two test cases', raw: { ns: '3 7' }, why: 'Two lines: the table of 3 and then the table of 7.' },
    { name: 'Smallest N', raw: { ns: '2' }, why: 'One case at the lower limit, so the output is a single line.' },
    { name: 'Largest N and a repeat', raw: { ns: '100 5 5' }, why: 'The widest numbers (up to 1000) and a value asked twice, answered twice.' },
  ],
  generate(rand) {
    const t = rand() < 0.1 ? randInt(rand, 4, 6) : randInt(rand, 1, 3);
    const ns: number[] = [];
    for (let k = 0; k < t; k++) ns.push(rand() < 0.5 ? randInt(rand, 2, 12) : randInt(rand, 2, 100));
    return { ns: ns.join(' ') };
  },
});
