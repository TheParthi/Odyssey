import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly version1: string;
  readonly version2: string;
}

const MAX_LEN = 16;
const VERSION = /^\d+(\.\d+)*$/;

const header = solveNote(
  'returns -1 if version1 is older than version2, 1 if it is newer, and 0 if they are the same version',
  'version1 and version2, two strings of numbers joined by dots',
  'A plain function fits: two strings go in and one of -1, 0, 1 comes out.',
  'Deciding whether an app, a package or a firmware needs an update.',
);

function parseVersion(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s === '') return err(field, 'Enter a version such as 1.0.3.');
  if (s.length > MAX_LEN) return err(field, `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!VERSION.test(s)) return err(field, `"${s}" is not a version: use digits separated by single dots, with no dot at either end.`);
  if (s.split('.').some((part) => part.length > 9)) return err(field, 'Each revision may have at most 9 digits.');
  return { ok: true, input: s };
}

/** The brute force's number lists, one revision per column. */
function revisionsViz(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const a = Array.isArray(v['a']) ? (v['a'] as unknown[]).map(S) : input.version1.split('.');
  const b = Array.isArray(v['b']) ? (v['b'] as unknown[]).map(S) : input.version2.split('.');
  const width = Math.max(a.length, b.length);
  const k = typeof v['k'] === 'number' && v['k'] < width ? v['k'] : null;
  const row = (r: string[]): string[] => Array.from({ length: width }, (_, c) => r[c] ?? '(0)');
  const tones = [0, 1].map(() => Array.from({ length: width }, (_, c) => (c === k ? ('on' as const) : k !== null && c < k ? ('done' as const) : ('plain' as const))));
  return gridViz([row(a), row(b)], { tones, rowLabels: ['version1', 'version2'], colLabels: Array.from({ length: width }, (_, c) => `rev ${S(c)}`), depsLabel: 'a missing revision counts as 0' });
}

/** The two strings with the two read positions lit. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.version1.length ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < input.version2.length ? v['j'] : null;
  return textViz(
    [
      { label: 'version1', text: input.version1, hot: i === null ? [] : [i] },
      { label: 'version2', text: input.version2, hot: j === null ? [] : [j] },
    ],
    'the characters being read are lit',
  );
}

export const compareVersionNumbers = problem<In, number>({
  id: 'compare-version-numbers',
  title: 'Compare Version Numbers',
  source: restCredit(236, 'Compare version numbers', [
    tufPage('compare-version-numbers', 'Compare version numbers'),
    doocs(165, 'Compare Version Numbers'),
    leetcode('compare-version-numbers', 165, 'Compare Version Numbers'),
  ]),
  family: 'string',
  catalogueIds: ['t0236'],
  fields: [
    { name: 'version1', label: 'Version 1', hint: `Digits separated by dots, e.g. 2.04.1. Up to ${S(MAX_LEN)} characters.` },
    { name: 'version2', label: 'Version 2', hint: `Digits separated by dots, e.g. 2.4. Up to ${S(MAX_LEN)} characters.` },
  ],
  limits: `Each version 1–${S(MAX_LEN)} characters: digits separated by single dots, no dot at either end, each revision at most 9 digits. (The original allows 500 characters; every revision fits in 32 bits.)`,
  parse(raw): Parsed<In> {
    const a = parseVersion(raw['version1'], 'version1');
    if (!a.ok) return a;
    const b = parseVersion(raw['version2'], 'version2');
    if (!b.ok) return b;
    return { ok: true, input: { version1: a.input, version2: b.input } };
  },
  oracle({ version1, version2 }) {
    const strip = (s: string): string[] => {
      const parts = s.split('.').map((p) => p.replace(/^0+(?=\d)/, ''));
      while (parts.length > 0 && parts[parts.length - 1] === '0') parts.pop();
      return parts;
    };
    const a = strip(version1);
    const b = strip(version2);
    for (let k = 0; k < Math.min(a.length, b.length); k++) {
      const x = a[k] ?? '0';
      const y = b[k] ?? '0';
      if (x.length !== y.length) return x.length < y.length ? -1 : 1;
      if (x !== y) return x < y ? -1 : 1;
    }
    return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Split into numbers, then compare column by column',
    idea: 'Split each version at the dots and turn every piece into a number, so leading zeros vanish. Walk the columns up to the longer list, treating a missing revision as 0, and return at the first column that differs. Simple, but it builds two arrays of size M and N.',
    watch: ['a', 'b', 'len', 'k', 'x', 'y'],
    pic: revisionsViz,
    listing: `function solve({ version1, version2 }) {
  const a = version1.split('.').map(Number);
  const b = version2.split('.').map(Number);
  const len = Math.max(a.length, b.length);
  for (let k = 0; k < len; k++) {
    const x = k < a.length ? a[k] : 0;
    const y = k < b.length ? b[k] : 0;
    if (x < y) {
      return -1;
    }
    if (x > y) {
      return 1;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Splits version1 at the dots and turns each piece into a number.', 'As numbers, "01" and "1" are equal, which is exactly the rule for revisions.', 'split(".") gives the pieces; map(Number) parses each one, dropping leading zeros.', 'Comparing the pieces as strings would put "10" before "9".', 'Tokenising a structured string.'),
      N(3, 'Does the same for version2.', 'Both versions must be in the same form to compare them.', 'split(".") then map(Number).', 'parseInt with base 10 works the same.', 'Tokenising a structured string.'),
      N(4, 'Takes the longer of the two revision counts.', 'Revisions missing from the shorter version still have to be compared, as 0.', 'Math.max of the two lengths.', 'Padding the shorter array with zeros first does the same with extra memory.', 'Comparing sequences of different lengths.'),
      N(5, 'Walks the revisions from left to right.', 'The leftmost revision that differs decides the order, like digits in a number.', 'k runs from 0 to len - 1.', 'Comparing from the right would give the wrong answer.', 'Lexicographic comparison.'),
      N(6, 'Reads revision k of version1, or 0 if it has none.', 'A version with fewer revisions behaves as if padded with zeros: 1.2 equals 1.2.0.', 'A conditional expression picks a[k] or 0.', 'a[k] ?? 0 does the same in fewer characters.', 'Defaulting a missing value.'),
      N(7, 'Reads revision k of version2, or 0 if it has none.', 'Same padding rule for the other version.', 'A conditional expression picks b[k] or 0.', 'b[k] ?? 0 is the same.', 'Defaulting a missing value.'),
      N(8, 'Checks whether version1 is behind at this revision.', 'The first difference decides the whole comparison.', 'A numeric comparison of x and y.', 'Subtracting and checking the sign does the same.', 'One step of a lexicographic compare.'),
      N(9, 'Returns -1: version1 is the older one.', 'Every earlier revision was equal and this one is smaller.', 'Stops the loop at once.', 'Continuing would waste work; later revisions cannot change the answer.', 'Early exit on the first difference.'),
      N(11, 'Checks whether version1 is ahead at this revision.', 'Same rule, other direction.', 'A numeric comparison of x and y.', 'An else-if would read the same.', 'One step of a lexicographic compare.'),
      N(12, 'Returns 1: version1 is the newer one.', 'Every earlier revision was equal and this one is larger.', 'Stops the loop at once.', 'Same reasoning as returning -1.', 'Early exit on the first difference.'),
      N(15, 'Returns 0: the versions are the same.', 'Every revision, including the padded zeros, was equal.', 'Reached only when the loop finished without returning.', 'Nothing else can be returned here.', 'The "all equal" end of a comparison.'),
    ],
    complexity: { time: 'O(M + N)', space: 'O(M + N)', reason: 'Splitting reads both strings once and builds arrays with up to M and N entries; the loop then visits each revision once.' },
  },
  optimal: {
    name: 'Two pointers, reading one revision at a time',
    idea: 'Keep a read position in each string. Each round, read the digits up to the next dot in both strings and build the two revision numbers on the fly (a finished string gives 0). Compare them and stop at the first difference. No arrays are built, so the extra memory is O(1).',
    watch: ['i', 'j', 'x', 'y'],
    listing: `function solve({ version1, version2 }) {
  let i = 0;
  let j = 0;
  while (i < version1.length || j < version2.length) {
    let x = 0;
    while (i < version1.length && version1[i] !== '.') {
      x = x * 10 + Number(version1[i]);
      i++;
    }
    let y = 0;
    while (j < version2.length && version2[j] !== '.') {
      y = y * 10 + Number(version2[j]);
      j++;
    }
    if (x !== y) {
      return x < y ? -1 : 1;
    }
    i++;
    j++;
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Puts the read position i at the start of version1.', 'Revisions are read left to right, the order that decides the comparison.', 'i is an index into version1.', 'Splitting the string first costs O(M) extra memory.', 'A cursor over a string.'),
      N(3, 'Puts the read position j at the start of version2.', 'The two versions are read in step, one revision each round.', 'j is an index into version2.', 'One shared index would not work: revisions have different widths.', 'Two independent cursors.'),
      N(4, 'Keeps going while either version still has characters.', 'A version that has run out still takes part, as revisions of 0.', 'Stops only when both cursors are past their ends.', 'Using && would stop early and treat 1.0.1 like 1.0.', 'Merging two sequences of different lengths.'),
      N(5, 'Starts this round\'s revision of version1 at 0.', 'If version1 has run out, the revision stays 0, which is the padding rule.', 'A fresh number each round.', 'Reading the revision into a string and converting it is the same with more copying.', 'Parsing a number digit by digit.'),
      N(6, 'Reads digits of version1 until a dot or the end.', 'A revision is the run of digits between two dots.', 'Both conditions must hold; the end check comes first so the index is never out of range.', 'indexOf(".", i) would find the end of the run in one call.', 'Reading a token up to a delimiter.'),
      N(7, 'Appends this digit to the number x.', 'Shifting by 10 and adding builds the value, and leading zeros add nothing, so "007" is 7.', 'x becomes x * 10 + digit.', 'Collecting the digits and calling Number once also works.', 'Parsing an integer digit by digit.'),
      N(8, 'Moves i to the next character of version1.', 'Each digit is used once.', 'i grows by one each pass.', 'Nothing simpler: the cursor must move.', 'Advancing a scan pointer.'),
      N(10, 'Starts this round\'s revision of version2 at 0.', 'Same padding rule for version2.', 'A fresh number each round.', 'Same choice as for x.', 'Parsing a number digit by digit.'),
      N(11, 'Reads digits of version2 until a dot or the end.', 'The matching revision of the other version.', 'Same two checks, end first.', 'indexOf(".", j) would find the end of the run.', 'Reading a token up to a delimiter.'),
      N(12, 'Appends this digit to the number y.', 'Builds the revision value of version2.', 'y becomes y * 10 + digit.', 'Same choice as for x.', 'Parsing an integer digit by digit.'),
      N(13, 'Moves j to the next character of version2.', 'Each digit is used once.', 'j grows by one each pass.', 'Nothing simpler: the cursor must move.', 'Advancing a scan pointer.'),
      N(15, 'Checks whether the two revisions differ.', 'The first differing revision decides the answer.', 'A numeric comparison of x and y.', 'Comparing the digit strings would wrongly separate "1" and "01".', 'One step of a lexicographic compare.'),
      N(16, 'Returns -1 if version1 is smaller here, otherwise 1.', 'Earlier revisions were all equal, so this one settles it.', 'A conditional expression picks the sign.', 'Math.sign(x - y) gives the same value.', 'Early exit on the first difference.'),
      N(18, 'Steps i past the dot after this revision.', 'The next round starts at the next revision\'s first digit.', 'i grows by one; past the end it simply stays out of range.', 'Checking for the dot first is not needed: it is a dot or the end.', 'Skipping a delimiter.'),
      N(19, 'Steps j past the dot after this revision.', 'Same for version2.', 'j grows by one, past the dot.', 'Same reasoning as for i.', 'Skipping a delimiter.'),
      N(21, 'Returns 0: every revision matched.', 'Both versions ran out without a difference, missing ones counting as 0.', 'Reached only after the loop ends.', 'Nothing else can be returned here.', 'The "all equal" end of a comparison.'),
    ],
    complexity: { time: 'O(M + N)', space: 'O(1)', reason: 'Each character of both strings is read once; only four numbers are kept, so no arrays are built (the split version needs O(M + N)).' },
  },
  teaching: {
    statement: 'A version is a list of revision numbers joined by dots, such as 3.07.1. Compare two versions revision by revision from the left, reading each revision as a whole number (so 07 equals 7) and treating a missing revision as 0 (so 2.1 equals 2.1.0). Return -1 if the first version is lower, 1 if it is higher, and 0 if they are equal.',
    inputFormat: 'version1 and version2: strings of digits separated by single dots, with no dot at the start or end.',
    outputFormat: 'One number: -1 (version1 is older), 1 (version1 is newer) or 0 (the same version).',
    intuition: 'This is like comparing two words letter by letter, except the "letters" are whole numbers and a shorter version is padded with zeros. Read one revision from each side, compare, and stop at the first difference.',
    bruteForce: 'Split both strings at the dots, turn the pieces into numbers, and compare column by column up to the longer list, padding with 0: O(M + N) time and O(M + N) memory.',
    optimal: 'Walk both strings with two indices, building each revision\'s value digit by digit and comparing as you go: O(M + N) time and O(1) extra memory.',
    edgeCases: [
      'Leading zeros: 1.01 equals 1.001.',
      'Trailing zero revisions: 1.0 equals 1.0.0.0, but 1.0.1 is newer than 1.0.',
      'Single-character versions such as 7 and 7.',
      'A larger revision with fewer digits: 1.10 is newer than 1.9.',
    ],
    mistakes: [
      'Comparing revisions as strings, so 10 sorts before 9 and 01 differs from 1.',
      'Stopping when the shorter version ends instead of treating its missing revisions as 0.',
      'Comparing the whole strings directly.',
    ],
    hints: [
      'How should 1.2 compare with 1.2.0.0? What does that say about missing revisions?',
      'Can you read one revision at a time without splitting the whole string?',
    ],
    interview: 'Confirm the two rules first: revisions are integers (leading zeros ignored) and missing revisions are 0. The split-and-compare solution is fine to start with; then show the two-pointer version that parses on the fly with O(1) extra memory.',
  },
  examples: [
    { name: 'Leading zeros do not matter', raw: { version1: '2.05.3', version2: '2.5.3' }, why: '05 and 5 are the same revision, so the versions are equal: 0.' },
    { name: 'Ten is more than nine', raw: { version1: '4.9', version2: '4.10' }, why: 'Revision 1 is 9 against 10, so version1 is older: -1 (string comparison would get this wrong).' },
    { name: 'Extra revision that is not zero', raw: { version1: '3.2.0.1', version2: '3.2' }, why: 'version2 is padded to 3.2.0.0, and the last revision 1 > 0, so version1 is newer: 1.' },
    { name: 'Extra zero revisions', raw: { version1: '6', version2: '6.0.00' }, why: 'Missing revisions count as 0, so 6 equals 6.0.00: 0.' },
    { name: 'Single digits, first one higher', raw: { version1: '8', version2: '3' }, why: 'The smallest inputs: one revision each, 8 > 3, so 1.' },
  ],
  generate(rand) {
    const make = (): string => {
      const parts = randInt(rand, 1, 3);
      const out: string[] = [];
      for (let k = 0; k < parts; k++) {
        const value = rand() < 0.4 ? randInt(rand, 0, 2) : randInt(rand, 0, 120);
        out.push(rand() < 0.15 ? `0${S(value)}` : S(value));
      }
      return out.join('.');
    };
    const version1 = make();
    const version2 = rand() < 0.3 ? `${version1}${rand() < 0.5 ? '.0' : '.1'}` : make();
    return rand() < 0.5 ? { version1, version2 } : { version1: version2, version2: version1 };
  },
});
