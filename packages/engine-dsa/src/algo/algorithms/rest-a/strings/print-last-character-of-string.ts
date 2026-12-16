import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 30;

const header = solveNote(
  'returns the final character of s',
  's, a word of lowercase letters',
  'A plain function: the answer is one character, found from the text alone.',
  'Reading the end of a value: a file extension, a check digit, the last move in a log.',
);

export const printLastCharacterOfString = problem<In, string>({
  id: 'print-last-character-of-string',
  title: 'Print last character of string',
  source: restCredit(1030, 'Print last character of string', [tufPage('print-last-character-of-string', 'Print last character of string')]),
  family: 'string',
  catalogueIds: ['t1030'],
  fields: [{ name: 's', label: 'Word s', hint: `1 to ${String(MAX)} lowercase letters a–z.` }],
  limits: `1–${String(MAX)} lowercase letters. (The original allows up to 100; ${String(MAX)} keeps every cell readable.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    return s.slice(-1);
  },
  format: (o) => o,
  pic(v, input) {
    const at = typeof v['i'] === 'number' ? v['i'] : typeof v['at'] === 'number' ? v['at'] : null;
    const done = typeof v['i'] === 'number' ? Array.from({ length: Math.min(v['i'], input.s.length) }, (_, k) => k) : [];
    return textViz([
      { label: 's', text: input.s, hot: at === null || at >= input.s.length ? [] : [at], done },
      { label: 'last', text: typeof v['last'] === 'string' ? v['last'] : '' },
    ]);
  },
  brute: {
    name: 'Walk to the end, remembering each character',
    idea: 'Read the word from left to right and keep overwriting a single remembered character. When the walk ends, the remembered one is the last. It reads every letter, so the work grows with the length.',
    watch: ['i', 'last'],
    listing: `function solve({ s }) {
  let last = '';
  for (let i = 0; i < s.length; i++) {
    last = s[i];
  }
  return last;
}`,
    notes: [
      header,
      N(2, 'Starts with nothing remembered.', 'No character has been read yet; the loop fills this in.', 'An empty text as the starting value.', 'Starting with s[0] would also work, as s is never empty.', 'A "latest value seen" variable before a scan.'),
      N(3, 'Visits every position of the word in order.', 'This version does not use the length to jump; it walks to the end.', 'i runs from 0 up to s.length - 1.', 'Jumping straight to s.length - 1 skips the whole walk; that is the optimal version.', 'A full left-to-right scan, as on a linked list with no direct access.'),
      N(4, 'Remembers the character at position i.', 'Whatever is remembered when the walk ends is the last character.', 'Overwrites last with s[i].', 'Keeping a list of all characters would waste memory.', 'Tracking the most recent item of a stream.'),
      N(6, 'Returns the remembered character.', 'The loop has passed every position, so the final one read is the last.', 'last holds s[s.length - 1] now.', 'Returning inside the loop at the final index does the same with an extra test.', 'The end of a scan for the latest item.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every one of the n letters is visited once; only one character and the index are stored.' },
  },
  optimal: {
    name: 'Jump straight to the last index',
    idea: 'A string knows its length and allows direct access by index, so the last character sits at index length - 1. One subtraction and one lookup give the answer at once.',
    watch: ['at'],
    listing: `function solve({ s }) {
  const at = s.length - 1;
  return s[at];
}`,
    notes: [
      header,
      N(2, 'Works out the index of the last character.', 'Positions count from 0, so a word of length n ends at index n - 1.', 'Subtracts 1 from the length.', 'Using s.length itself would point one past the end and give undefined.', 'Any time the end of an indexed sequence is needed.'),
      N(3, 'Returns the character at that index.', 'Strings allow direct access, so no walk is needed.', 's[at] reads one character in constant time.', 's.at(-1) or s.charAt(at) give the same character.', 'Random access into a string or array.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One subtraction and one indexed read, whatever the length of the word.' },
  },
  teaching: {
    statement: 'Given a word made of lowercase letters, return its final character.',
    inputFormat: 's: one word of 1 or more lowercase letters.',
    outputFormat: 'One character: the last letter of s.',
    intuition: 'Characters are numbered from 0, so in a word of length n the last one has number n - 1. Strings let you read any number directly.',
    bruteForce: 'Walk the whole word and remember the latest character: O(n).',
    optimal: 'Read index length - 1 directly: O(1).',
    edgeCases: ['A one-letter word: its only letter is also its last.', 'Repeated letters at the end (such as "aa"): the answer is still one character.', 'The longest allowed word: the direct read costs the same as for a short one.'],
    mistakes: ['Reading s[s.length], which is one past the end.', 'Returning the first character by mixing up 0 and length - 1.', 'Returning a text of several characters instead of one.'],
    hints: ['If the first character is at index 0, where is the last one?', 'Does the answer need you to look at any other letter?'],
    interview: 'A warm-up about zero-based indexing. Mention the off-by-one risk and that direct access is O(1) for strings and arrays but O(n) for a linked list.',
  },
  examples: [
    { name: 'An ordinary word', raw: { s: 'keyboard' }, why: 'Eight letters; the last, at index 7, is d.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest case: index 0 is both first and last.' },
    { name: 'Repeated ending', raw: { s: 'coffee' }, why: 'The answer is a single e, even though the word ends in two.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, MAX);
    return { s: randWord(rand, n, 'abcdefghijklmnopqrstuvwxyz') };
  },
});
