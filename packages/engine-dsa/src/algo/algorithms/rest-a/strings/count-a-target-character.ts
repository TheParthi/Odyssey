import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly target: string;
}

const TITLE = 'Count a Target Character';
const MAX = 14;
const POOL = 'aAb b?1A a';

const header = solveNote(
  'returns how many times the character target appears in s',
  's, the text to search, and target, exactly one character',
  'A plain function: the text is only read, and the answer is a single number.',
  'Counting commas in a CSV line, spaces in a sentence or a letter in a word game.',
);

const show = (t: string): string => t.replace(/ /g, '␣');

export const countATargetCharacter = problem<In, number>({
  id: 'count-a-target-character',
  title: TITLE,
  source: restCredit(1457, TITLE, [tufPage('count-a-target-character', TITLE)]),
  family: 'string',
  catalogueIds: ['t1457'],
  fields: [
    { name: 's', label: 'Text s', hint: `0 to ${S(MAX)} printable characters; spaces count as characters.` },
    { name: 'target', label: 'Target character', hint: 'Exactly one printable character, such as A, ? or a space.' },
  ],
  limits: `s: 0–${S(MAX)} printable ASCII characters (codes 32–126), spaces included (the original allows up to 100,000; ${S(MAX)} keeps every step readable). target: exactly one printable ASCII character, a space allowed, as in the original. Upper and lower case are different characters.`,
  parse(raw): Parsed<In> {
    const s = raw['s'] ?? '';
    if (s.length > MAX) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX)}.`);
    if (!/^[\x20-\x7E]*$/.test(s)) return err('s', 'Only printable ASCII characters (letters, digits, symbols and spaces) are accepted.');
    const target = raw['target'] ?? '';
    if (target.length !== 1) return err('target', `Enter exactly one character, not ${S(target.length)}.`);
    if (!/^[\x20-\x7E]$/.test(target)) return err('target', 'The target must be a printable ASCII character.');
    return { ok: true, input: { s, target } };
  },
  oracle({ s, target }) {
    return s.split(target).length - 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const upto = i < 0 ? input.s.length : i;
    const done = [...input.s].flatMap((c, k): number[] => (k < upto && c === input.target ? [k] : []));
    const freq = v['freq'] !== null && typeof v['freq'] === 'object' ? (v['freq'] as Record<string, unknown>) : null;
    const tally = freq === null ? '' : Object.entries(freq).map(([c, n]) => `${show(c)}${S(n)}`).join(' ');
    const count = typeof v['count'] === 'number' ? S(v['count']) : '';
    return textViz([
      { label: 's', text: show(input.s), hot: i >= 0 && i < input.s.length ? [i] : [], done },
      { label: 'target', text: show(input.target) },
      { label: freq === null ? 'count' : 'tally (char count)', text: freq === null ? count : tally },
    ], 'characters of s (␣ is a space); matches already counted are marked done');
  },
  brute: {
    name: 'Tally every character, then read the target',
    idea: 'Count how often each distinct character occurs, using an object as a frequency table. When the text is done, look up the target in the table; a character that never appeared has no entry, which means 0. It stores far more than the one number asked for.',
    watch: ['freq', 'i', 'c'],
    listing: `function solve({ s, target }) {
  const freq = {};
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    freq[c] = (freq[c] ?? 0) + 1;
  }
  return freq[target] ?? 0;
}`,
    notes: [
      header,
      N(2, 'Creates an empty frequency table.', 'Every character of s will get a running count here.', 'A plain object whose keys are characters and values are counts.', 'A Map, or an array of 128 counts for ASCII, would work just as well.', 'Building a histogram of characters.'),
      N(3, 'Visits every position of s once.', 'Every character has to be counted, not just the target.', 'i runs from 0 up to s.length - 1; an empty s skips the loop.', 'A for...of loop over the characters reads the same.', 'A single left-to-right scan of a string.'),
      N(4, 'Reads the character at position i.', 'It is the key whose count goes up.', 'Indexes s with i to get one character.', 'Using s.charCodeAt(i) gives a number key for an array table instead.', 'Reading the current item in a scan.'),
      N(5, 'Adds one to the count of this character.', 'A character seen for the first time starts from 0.', 'freq[c] ?? 0 gives 0 for a missing key, then 1 is added.', 'Checking only for the target here would make the table unnecessary.', 'Incrementing a counter in a frequency table.'),
      N(7, 'Returns the count stored for the target, or 0.', 'A target that never appeared has no key in the table.', 'Looks up freq[target] and falls back to 0 with ??.', 'Without the fallback the answer would be undefined, not 0.', 'Reading one entry from a histogram with a default.'),
    ],
    complexity: { time: 'O(n)', space: 'O(k)', reason: 'One pass over the n characters; the table holds one entry per distinct character, k at most 95.' },
  },
  optimal: {
    name: 'One counter, compared character by character',
    idea: 'Only the target matters, so keep a single counter. Walk the text once and add one whenever the character there is exactly the target. The comparison is case-sensitive and treats a space like any other character.',
    watch: ['count', 'i'],
    listing: `function solve({ s, target }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === target) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matches at zero.', 'Nothing has been compared yet, and an empty text must give 0.', 'A plain number that only ever goes up.', 'Counting down from the length would need a second subtraction.', 'A running count before a filter loop.'),
      N(3, 'Visits every position of s once.', 'The target can appear anywhere, so no position may be skipped.', 'i runs from 0 up to s.length - 1.', 'Stopping at the first match would only tell whether it occurs, not how often.', 'Counting occurrences in a sequence.'),
      N(4, 'Checks whether the character at i is exactly the target.', 'Only exact matches count: A and a are different characters.', 'Compares two one-character strings with strict equality.', 'Lower-casing both sides would wrongly merge cases.', 'Case-sensitive character comparison.'),
      N(5, 'Adds one to the count for this match.', 'Each occurrence counts separately, even next to another one.', 'count++ raises the count by one.', 'Collecting the positions in a list would use memory for nothing.', 'Counting items that pass a test.'),
      N(8, 'Returns the number of matches.', 'Every position has been checked, so the count is final.', 'Hands back count, which is 0 when the target never appeared.', 'Returning inside the loop would undercount.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One comparison for each of the n characters and a single counter.' },
  },
  teaching: {
    statement: 'Given a text s and one character target, return how many times target occurs in s. Matching is exact: capital and small letters differ, and digits, symbols and spaces count like any other character. If target does not occur, the answer is 0.',
    inputFormat: 's: 0 or more printable characters; target: exactly one printable character.',
    outputFormat: 'One whole number: the number of positions where s has the character target.',
    intuition: 'Look at every character once and ask "is this the target?". The answer is how many times the reply was yes.',
    bruteForce: 'Build a frequency table of all characters, then read the target entry: O(n) time, O(k) space.',
    optimal: 'Keep one counter and compare each character with target: O(n) time, O(1) space.',
    edgeCases: ['Empty s: the answer is 0.', 'The target is a space: spaces are counted like letters.', 'The target differs only in case from letters in s: those letters do not count.', 'The target never appears: the answer is 0.'],
    mistakes: ['Ignoring case, so that A and a are counted together.', 'Skipping spaces while scanning when the target is a space.', 'Returning undefined instead of 0 when a frequency table has no entry.'],
    hints: ['What single number do you need to remember while scanning?', 'Is "A" equal to "a" for this problem?'],
    interview: 'A warm-up on string scanning. Mention case sensitivity, that a full frequency table is only worth it when many characters are queried, and that the scan is O(n) with O(1) space.',
  },
  examples: [
    { name: 'Case matters', raw: { s: 'BaNaNa bAnd', target: 'a' }, why: 'Only the small a count (3); the capital A does not.' },
    { name: 'Counting spaces', raw: { s: ' a b  c ', target: ' ' }, why: 'The target is a space, and five spaces sit in the text.' },
    { name: 'Not present', raw: { s: 'xyz?', target: 'q' }, why: 'The target never occurs, so the answer is 0.' },
    { name: 'Empty text', raw: { s: '', target: 'z' }, why: 'Nothing to scan: the loop never runs and the answer is 0.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 0 : randInt(rand, 1, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    const target = rand() < 0.1 ? 'z' : (POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a');
    return { s, target };
  },
});
