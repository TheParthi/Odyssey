import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly str: string;
}

const header = solveNote(
  'returns the letters of str (a–z and A–Z) in their original order, with every other character dropped',
  'str',
  'A plain function is enough; one pass over the text builds the answer.',
  'Cleaning user input: names, search terms, or text before counting letters.',
);

const MAX = 40;

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter at least one character.');
  if (s.length > MAX) return err(field, `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7E]+$/.test(s)) return err(field, 'Only printable ASCII characters (letters, digits, punctuation and spaces) are accepted.');
  return { ok: true, input: s };
}

const isLetter = (ch: string): boolean => (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');

export const removeCharactersExceptAlphabets = problem<In, string>({
  id: 'remove-characters-except-alphabets',
  title: 'Remove Characters Except Alphabets',
  source: restCredit(1005, 'Remove Characters Except Alphabets', [tufPage('remove-characters-except-alphabets', 'Remove Characters Except Alphabets')]),
  family: 'string',
  catalogueIds: ['t1005'],
  fields: [{ name: 'str', label: 'Text', hint: `1 to ${String(MAX)} printable characters: letters, digits, punctuation, spaces.` }],
  limits: `1–${String(MAX)} printable ASCII characters. (The original allows up to 1000; ${String(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const s = parseText(raw['str'], 'str');
    if (!s.ok) return s;
    return { ok: true, input: { str: s.input } };
  },
  oracle({ str }) {
    return str.replace(/[^A-Za-z]/g, '');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const done = i === null ? [] : Array.from({ length: Math.min(i, input.str.length) }, (_, k) => k);
    const kept = Array.isArray(v['kept']) ? (v['kept'] as string[]).join('') : typeof v['out'] === 'string' ? v['out'] : '';
    return textViz([
      { label: 'str', text: input.str, hot: i === null ? [] : [i], done: done.filter((k) => isLetter(input.str[k] ?? '')), off: done.filter((k) => !isLetter(input.str[k] ?? '')) },
      { label: 'kept', text: kept },
    ]);
  },
  brute: {
    name: 'Look each character up in the alphabet',
    idea: 'Write out all 52 letters in one string. For each character of the text, search that alphabet string for it; if it is found, append it to the answer. Simple, but every character costs a search through up to 52 letters.',
    watch: ['i', 'out'],
    listing: `function solve({ str }) {
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < str.length; i++) {
    if (letters.includes(str[i])) {
      out += str[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists every letter that may be kept, in one string.', 'A character is kept exactly when it appears in this list.', 'The 26 lowercase letters followed by the 26 uppercase ones.', 'A Set of letters would make each lookup constant time.', 'Membership against a small fixed alphabet.'),
      N(3, 'Starts the answer out as an empty string.', 'Letters are appended to it in the order they are met.', 'An empty string literal; += will grow it.', 'Collecting into an array and joining once avoids repeated string building.', 'Building an output string left to right.'),
      N(4, 'Visits every position i of the text.', 'Each character must be judged once, in order, to keep the order of the letters.', 'i runs from 0 to str.length - 1.', 'for...of over the string would also work and hides the index.', 'A single left-to-right scan.'),
      N(5, 'Checks whether the character str[i] is a letter.', 'Only letters belong in the answer; digits, spaces and symbols are dropped.', 'includes walks the 52-letter string looking for str[i].', 'Comparing character codes avoids the search; the optimal version does that.', 'Filtering by membership in a known set.'),
      N(6, 'Appends the letter to out.', 'It passed the test, and appending keeps the original order.', 'String += creates the longer string.', 'Pushing to an array and joining at the end is the usual faster choice.', 'Keeping an element that passed a filter.'),
      N(9, 'Returns the letters kept, possibly an empty string.', 'Every character has been judged.', 'out is "" when the text had no letters at all.', 'Returning null for "no letters" would be a different, unasked contract.', 'The end of a filter pass.'),
    ],
    complexity: { time: 'O(52·n)', space: 'O(n)', reason: 'Each of the n characters is searched for in the 52-letter string; the answer can hold up to n letters.' },
  },
  optimal: {
    name: 'Compare character codes',
    idea: 'Letters occupy two unbroken ranges of character codes: 65–90 for A–Z and 97–122 for a–z. Read each character\'s code and keep it when it falls in either range, collecting kept characters in an array joined once at the end.',
    watch: ['i', 'c', 'kept'],
    listing: `function solve({ str }) {
  const kept = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
      kept.push(str[i]);
    }
  }
  return kept.join('');
}`,
    notes: [
      header,
      N(2, 'Starts kept, an empty list of the letters found.', 'An array grows cheaply and is turned into text once at the end.', 'An empty array literal.', 'String += in a loop may copy the text again on every append in some languages.', 'Collecting pieces before joining them.'),
      N(3, 'Visits every position i of the text.', 'Every character is judged exactly once, in order.', 'i runs from 0 up to str.length - 1.', 'A regular expression replace does the same scan, hidden inside the library.', 'A single left-to-right scan.'),
      N(4, 'Reads the character code c of str[i].', 'Letters are recognised by where their code falls.', 'charCodeAt gives the numeric code (A = 65, a = 97).', 'Comparing str[i] >= "a" && str[i] <= "z" works the same way on characters.', 'Classifying ASCII characters by code ranges.'),
      N(5, 'Checks whether c is an uppercase or a lowercase letter code.', 'Codes 65–90 are A–Z and 97–122 are a–z; the six codes between them are symbols.', 'Two range tests joined by ||.', 'A single range 65–122 would wrongly keep [ \\ ] ^ _ and the backtick.', 'Range checks on character codes.'),
      N(6, 'Adds the letter to kept.', 'It is a letter, so it belongs in the answer in this position.', 'push appends to the end, preserving order.', 'Writing into a preallocated array with a separate length counter also works.', 'Keeping an element that passed a filter.'),
      N(9, 'Joins the kept letters into the answer.', 'The problem asks for a string, not a list.', 'join with an empty separator glues the letters together; no letters gives "".', 'Joining with a space would add characters that were not in the text.', 'Turning collected characters back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One constant-time code check per character, and the kept list holds at most n letters.' },
  },
  teaching: {
    statement: 'You are given a line of text made of printable characters. Produce a new string that keeps only its letters, uppercase and lowercase, in the order they appear. Everything else (digits, spaces, punctuation) is removed.',
    inputFormat: 'str: one line of printable ASCII text, at least one character long.',
    outputFormat: 'The letters of str in their original order, shown in quotes; "" if there are none.',
    intuition: 'A letter is just a character whose code lies in A–Z or a–z. Walk the text once and copy over the characters that pass that test; order is kept automatically because you never move anything.',
    bruteForce: 'For each character, search a 52-letter alphabet string for it and append it if found: O(52·n) time.',
    optimal: 'Check each character\'s code against the two letter ranges and collect the passing ones, joining once: O(n) time, O(n) for the answer.',
    edgeCases: ['A single character → either that letter or "".', 'No letters at all, like "123 !?" → the answer is the empty string.', 'Only letters → the answer is the whole text unchanged.', 'The symbols [ \\ ] ^ _ ` sit between Z and a in the code table and must be dropped.'],
    mistakes: ['Testing one range 65–122, which keeps the six symbols between Z and a.', 'Using a non-ASCII-aware "is letter" helper that also keeps accented letters when only a–z and A–Z are meant.', 'Changing the case of letters, which the problem never asks for.'],
    hints: ['Where do the uppercase and lowercase letters sit in the character-code table?', 'Do you need to move anything, or just copy the characters that pass?'],
    interview: 'Ask whether "alphabet" means only a–z and A–Z, and what to return when no letters remain. Then one pass with a code-range test; mention that a regex replace is fine in production but the loop shows the idea.',
  },
  examples: [
    { name: 'Mixed text', raw: { str: 'Ro0m 42-B, level 3!' }, why: 'Letters, digits, spaces and punctuation are interleaved; only "RomBlevel" survives, in order.' },
    { name: 'No letters', raw: { str: '2024 [_] ?!' }, why: 'Nothing is kept, so the answer is the empty string; it includes symbols that lie between Z and a.' },
    { name: 'One character', raw: { str: 'q' }, why: 'The smallest input: one letter, kept as it is.' },
    { name: 'Only letters', raw: { str: 'OdysseyCode' }, why: 'Every character passes, so the text comes back unchanged.' },
  ],
  generate(rand) {
    const pool = 'abcxyzABCXYZ0189 .,!?_[`@-';
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { str: s };
  },
});
