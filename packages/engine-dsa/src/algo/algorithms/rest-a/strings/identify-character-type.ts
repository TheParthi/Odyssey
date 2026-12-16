import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly ch: string;
}

const TITLE = 'Identify Character Type';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

const header = solveNote(
  'returns "Uppercase", "Lowercase", "Digit" or "Special Character" for the one character ch',
  'ch, a single character',
  'A plain function: the answer depends on one character and nothing else.',
  'Password strength checks, tokenisers and input validation that sort characters into kinds.',
);

function parseChar(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  if (s.length === 0) return err(field, 'Enter one character.');
  if (s.length > 1) return err(field, `Enter exactly one character, not ${String(s.length)}.`);
  if (!/^[\x21-\x7E]$/.test(s)) return err(field, 'Only a visible ASCII character (a letter, a digit or a symbol) is accepted.');
  return { ok: true, input: s };
}

export const identifyCharacterType = problem<In, string>({
  id: 'identify-character-type',
  title: TITLE,
  source: restCredit(1440, TITLE, [tufPage('identify-character-type', TITLE)]),
  family: 'string',
  catalogueIds: ['t1440'],
  fields: [{ name: 'ch', label: 'Character ch', hint: 'One visible character: a letter, a digit or a symbol such as @ or ~.' }],
  limits: 'Exactly one visible ASCII character (codes 33 to 126). The original allows codes 32 to 126; the space is left out only because the input box trims it (it would be a Special Character).',
  parse(raw): Parsed<In> {
    const c = parseChar(raw['ch'], 'ch');
    if (!c.ok) return c;
    return { ok: true, input: { ch: c.input } };
  },
  oracle({ ch }) {
    if (/[A-Z]/.test(ch)) return 'Uppercase';
    if (/[a-z]/.test(ch)) return 'Lowercase';
    if (/[0-9]/.test(ch)) return 'Digit';
    return 'Special Character';
  },
  format: (o) => o,
  pic(v, input) {
    const name = typeof v['name'] === 'string' ? v['name'] : null;
    const letters = typeof v['letters'] === 'string' ? v['letters'] : '';
    const code = typeof v['code'] === 'number' ? String(v['code']) : '';
    const at = letters.indexOf(input.ch);
    return textViz([
      { label: 'ch', text: input.ch, hot: [0] },
      { label: name ?? 'group', text: letters, hot: at < 0 ? [] : [at] },
      { label: 'code', text: code },
    ]);
  },
  brute: {
    name: 'Search each group of characters in turn',
    idea: 'Write out the three named groups as plain text: the 26 capitals, the 26 small letters and the 10 digits. Search each group for ch, in that order; the first group that contains it names the type. A character found in none of them is a special character.',
    watch: ['groups', 'name', 'letters'],
    listing: `function solve({ ch }) {
  const groups = [['Uppercase', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], ['Lowercase', 'abcdefghijklmnopqrstuvwxyz'], ['Digit', '0123456789']];
  for (const [name, letters] of groups) {
    if (letters.includes(ch)) {
      return name;
    }
  }
  return 'Special Character';
}`,
    notes: [
      header,
      N(2, 'Lists the three named groups, each as a name and its characters.', 'Every type except the last is a fixed set of characters that can be written out.', 'An array of [name, characters] pairs, searched in order.', 'Three separate if statements would do the same without the table.', 'Classification driven by a small lookup table.'),
      N(3, 'Takes the groups one at a time, splitting each into name and letters.', 'ch must be looked for in every group before it can be called special.', 'for...of with array destructuring gives both parts of each pair.', 'An index loop over groups works the same but reads less clearly.', 'Walking a table of labelled rules.'),
      N(4, 'Checks whether this group contains ch.', 'Being in the group is exactly what the type means.', 'includes scans the group text, up to 26 characters, for ch.', 'A Set per group answers in one step but needs building first.', 'Membership tests against a written-out set.'),
      N(5, 'Returns the name of the first group that contains ch.', 'The groups do not overlap, so the first match is the only one.', 'Leaves the function with the group name as the answer.', 'Collecting every matching group would be pointless here.', 'Stopping a search on the first hit.'),
      N(8, 'Returns "Special Character" when no group held ch.', 'Every printable character that is not a letter or digit falls in this last type.', 'The loop finished all three groups without returning.', 'Listing every symbol as a fourth group would be long and easy to get wrong.', 'The default answer after all named cases fail.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most 62 characters in three fixed groups are scanned, whatever ch is.' },
  },
  optimal: {
    name: 'Test the code against three ranges',
    idea: 'In ASCII each named group is one unbroken block of codes: capitals 65 to 90, small letters 97 to 122, digits 48 to 57. Read the code of ch once and test the three ranges; anything outside all three is a special character.',
    watch: ['code'],
    listing: `function solve({ ch }) {
  const code = ch.charCodeAt(0);
  if (code >= 65 && code <= 90) {
    return 'Uppercase';
  }
  if (code >= 97 && code <= 122) {
    return 'Lowercase';
  }
  if (code >= 48 && code <= 57) {
    return 'Digit';
  }
  return 'Special Character';
}`,
    notes: [
      header,
      N(2, 'Reads the ASCII code of ch into code.', 'Each group is a block of neighbouring codes, so numbers decide the type quickly.', 'charCodeAt(0) gives the code of the first and only character.', 'In C++ a char already is a small number, so no call is needed there.', 'Classifying characters by their place in the code table.'),
      N(3, 'Checks the capital-letter range 65 to 90.', "65 is 'A' and 90 is 'Z'; every capital lies between them.", 'Two comparisons joined with && test both ends of the block.', "ch >= 'A' && ch <= 'Z' is the same test written with characters.", 'Range tests over a contiguous block of codes.'),
      N(4, 'Returns "Uppercase" for a capital letter.', 'The code is inside the capital block.', 'Leaves the function with the first type name.', 'isupper from <cctype> gives the same answer in C++.', 'Reporting a classification as a word.'),
      N(6, 'Checks the small-letter range 97 to 122.', "97 is 'a' and 122 is 'z'.", 'The same two-sided range test on the small-letter block.', 'The order of the three tests does not matter because the blocks never overlap.', 'The next case of a multi-way classification.'),
      N(7, 'Returns "Lowercase" for a small letter.', 'The code is inside the small-letter block.', 'Leaves the function with the second type name.', 'islower from <cctype> gives the same answer in C++.', 'Reporting a classification as a word.'),
      N(9, 'Checks the digit range 48 to 57.', "48 is '0' and 57 is '9'; a digit character is tested as a character, not as its value.", 'The same two-sided range test on the digit block.', 'Comparing with the numbers 0 and 9 would be a bug: those are control codes.', 'The last named case of the classification.'),
      N(10, 'Returns "Digit" for 0 to 9.', 'The code is inside the digit block.', 'Leaves the function with the third type name.', 'isdigit from <cctype> gives the same answer in C++.', 'Reporting a classification as a word.'),
      N(12, 'Returns "Special Character" for everything else.', 'Symbols such as @, [ or ~ sit in the gaps between and around the three blocks.', 'No range test passed, so control falls through to here.', 'Testing each symbol range explicitly would need four more ranges for nothing.', 'The default branch of a classification.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One code lookup and at most six comparisons, with a single number stored.' },
  },
  teaching: {
    statement: 'You are given one printable character ch. Say what kind of character it is: "Uppercase" for a capital English letter, "Lowercase" for a small English letter, "Digit" for one of the characters 0 to 9, and "Special Character" for anything else, such as punctuation or a symbol.',
    inputFormat: 'ch: exactly one visible ASCII character.',
    outputFormat: 'One of the four texts Uppercase, Lowercase, Digit or Special Character.',
    intuition: 'The three named kinds are each one solid block in the ASCII table, so a character belongs to a kind exactly when its code falls inside that block. Whatever is in none of the blocks is special.',
    bruteForce: 'Write out the capitals, the small letters and the digits as three texts and search each for ch; the first that contains it names the type, otherwise answer Special Character.',
    optimal: 'Read the code once and test 65–90, 97–122 and 48–57 in turn. O(1) with a handful of comparisons.',
    edgeCases: ["Symbols that sit right between blocks, such as '[' (91) and '`' (96) between the letter blocks, are special characters.", "The digit '0' is a Digit, not a special character and not the number zero.", "The block ends 'A', 'Z', 'a', 'z', '0' and '9' must each land in their own group."],
    mistakes: ["Comparing a digit character with the numbers 0 and 9 instead of the characters '0' and '9'.", "Assuming the two letter blocks touch: the codes 91 to 96 between 'Z' and 'a' are symbols.", 'Misspelling an answer such as "Special character" with a small c, which a checker comparing text exactly will reject.'],
    hints: ['Where do capitals, small letters and digits sit in the ASCII table?', 'Is everything between Z and a a letter?'],
    interview: 'A warm-up on character encoding. Mention the <cctype> helpers isupper, islower and isdigit, and that the ranges trick is what they do inside for ASCII.',
  },
  examples: [
    { name: 'A capital', raw: { ch: 'Q' }, why: 'Found in the first group, and code 81 is in the capital range.' },
    { name: 'A small letter', raw: { ch: 'b' }, why: 'The capital group fails first, then the small-letter group matches.' },
    { name: 'A digit', raw: { ch: '7' }, why: 'Both letter groups fail before the digit group matches; a digit character, not a number.' },
    { name: 'A symbol between the letter blocks', raw: { ch: '[' }, why: 'Code 91, just after Z: no group holds it, so it is a special character.' },
  ],
  generate(rand) {
    const roll = rand();
    if (roll < 0.25) return { ch: UPPER[randInt(rand, 0, 25)] ?? 'A' };
    if (roll < 0.5) return { ch: LOWER[randInt(rand, 0, 25)] ?? 'a' };
    if (roll < 0.7) return { ch: DIGITS[randInt(rand, 0, 9)] ?? '0' };
    return { ch: String.fromCharCode(randInt(rand, 33, 126)) };
  },
});
