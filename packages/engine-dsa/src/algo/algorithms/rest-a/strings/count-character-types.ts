import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 16;

const header = solveNote(
  'returns how many vowels, consonants, digits and spaces s holds, in that order',
  's, the text to sort into groups',
  'A plain function fits: one string in, four counts out, and nothing to remember between calls.',
  'Text statistics: password-strength meters, input validation, word-game scoring.',
);

const shown = (s: string): string => s.replace(/ /g, '␣');

function draw(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
  const done = i === null ? [] : Array.from({ length: i }, (_, j): number => j);
  return textViz([{ label: 's', text: shown(input.s), hot: i === null ? [] : [i], done }], 'the lit character is being placed in a group; ␣ is a space');
}

function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[\x20-\x7e]*$/.test(s)) return err('s', 'Only plain keyboard characters (letters, digits, punctuation and spaces) are accepted.');
  return { ok: true, input: { s } };
}

export const countCharacterTypes = problem<In, number[]>({
  id: 'count-character-types',
  title: 'Count Character Types',
  source: restCredit(1445, 'Count Character Types', [tufPage('count-character-types', 'Count Character Types')]),
  family: 'string',
  catalogueIds: ['t1445'],
  fields: [{ name: 's', label: 'Text s', hint: `0 to ${S(MAX_LEN)} keyboard characters; leave it empty to try the empty text.` }],
  limits: `0–${S(MAX_LEN)} printable keyboard characters; the empty text is allowed. (The original allows up to 100,000; sixteen keeps every character visible.)`,
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    const letters = (s.match(/[A-Za-z]/g) ?? []).length;
    const vowels = (s.match(/[aeiouAEIOU]/g) ?? []).length;
    const digits = (s.match(/[0-9]/g) ?? []).length;
    const spaces = s.split(' ').length - 1;
    return [vowels, letters - vowels, digits, spaces];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: draw,
  brute: {
    name: 'Look every character up in four written-out lists',
    idea: 'Write the four groups out in full: the ten vowels, the forty-two consonants, the ten digits and the space. For every character, search each list in turn and add one to the count of the list that holds it. Simple and clearly correct, but each character may be compared with up to 63 others.',
    watch: ['groups', 'counts', 'i', 'g'],
    listing: `function solve({ s }) {
  const groups = ['aeiouAEIOU', 'bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ', '0123456789', ' '];
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < s.length; i++) {
    for (let g = 0; g < groups.length; g++) {
      if (groups[g].includes(s[i])) {
        counts[g]++;
      }
    }
  }
  return counts;
}`,
    notes: [
      header,
      N(2, 'Writes out the four groups as strings: vowels, consonants, digits, space.', 'Spelling every member out makes the rules impossible to misread.', 'Both cases of every letter are listed, so no case conversion is needed.', 'Listing 63 characters is long-winded; the optimal version uses code ranges.', 'Small fixed lookup tables written by hand.'),
      N(3, 'Starts four counters at zero, one per group.', 'The answer is the four counts in the same order as the groups.', 'counts[g] belongs to groups[g], so one index serves both.', 'Four separate variables work too, but an array lets one loop update any of them.', 'Parallel arrays: a table and its tallies.'),
      N(4, 'Walks over every character of the text.', 'Every character must be placed in a group or ignored.', 'i runs from 0 to the last index; for the empty text the body never runs.', 'for...of over s reads the same characters.', 'An outer scan over the input.'),
      N(5, 'Tries each of the four groups in turn.', 'The character could belong to any of them, so each list is searched.', 'g runs from 0 to 3, the positions in groups.', 'Stopping after the first match would save work, since groups never overlap.', 'An inner loop over a fixed set of categories.'),
      N(6, 'Checks whether group g contains the current character.', 'Membership in the written-out list is exactly the rule for that group.', 'includes scans the group string; the check only reads, so it is safe to repeat.', 'A set per group would answer in constant time instead of scanning.', 'Testing membership in a small list.'),
      N(7, 'Adds one to the count of group g.', 'The character was found in that group.', 'counts[g] grows by one; the other counters are untouched.', 'Punctuation such as ! never matches, so it is left out of every count.', 'Tallying the category an item falls into.'),
      N(11, 'Returns the four counts.', 'They are already in the asked order: vowels, consonants, digits, spaces.', 'The counts array is handed back as it is.', 'Returning an object with names would read better but is not the asked shape.', 'Reporting several tallies at once.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n characters is compared with at most 63 listed characters, a constant, so the work is linear; the tables and counters have fixed size.' },
  },
  optimal: {
    name: 'One pass on character codes',
    idea: 'Read each character code once. A space is code 32 and digits are 48 to 57. Setting bit 5 (code | 32) turns an upper-case letter into its lower-case code, so letters are exactly the codes that land in 97 to 122; among those, a, e, i, o and u are vowels and the rest consonants. Anything else is ignored.',
    watch: ['vowels', 'consonants', 'digits', 'spaces', 'i', 'c', 'low', 'isLetter'],
    listing: `function solve({ s }) {
  let vowels = 0;
  let consonants = 0;
  let digits = 0;
  let spaces = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const low = c | 32;
    const isLetter = low >= 97 && low <= 122;
    if (c === 32) {
      spaces++;
    } else if (c >= 48 && c <= 57) {
      digits++;
    } else if (isLetter && 'aeiou'.includes(String.fromCharCode(low))) {
      vowels++;
    } else if (isLetter) {
      consonants++;
    }
  }
  return [vowels, consonants, digits, spaces];
}`,
    notes: [
      header,
      N(2, 'Starts the vowel count at zero.', 'All four counts are filled during the same single pass.', 'A plain number variable increased in the loop.', 'An array of four counters would work equally well.', 'Several tallies kept side by side.'),
      N(3, 'Starts the consonant count at zero.', 'Consonants are counted in the same pass as vowels.', 'A plain number variable increased in the loop.', 'Counting letters and subtracting vowels at the end is another option.', 'Several tallies kept side by side.'),
      N(4, 'Starts the digit count at zero.', 'Digits are the third group in the answer.', 'A plain number variable increased in the loop.', 'A separate digit pass would read the text again for nothing.', 'Several tallies kept side by side.'),
      N(5, 'Starts the space count at zero.', 'Spaces are the fourth group in the answer.', 'A plain number variable increased in the loop.', 'split(" ").length - 1 counts spaces too, but in its own pass.', 'Several tallies kept side by side.'),
      N(6, 'Walks over every character once.', 'The groups never overlap, so one look per character is enough.', 'i runs from 0 to the last index; empty text skips the loop.', 'for...of with codePointAt would also work for this ASCII-only input.', 'A single classifying scan.'),
      N(7, 'Reads the character code of position i into c.', 'Number comparisons on codes are simple and fast.', 'charCodeAt returns 32 to 126 for these keyboard characters.', 'Comparing one-character strings also works but reads less clearly for ranges.', 'Working with ASCII codes directly.'),
      N(8, 'Sets bit 5 of the code to get the lower-case code into low.', 'Upper-case A to Z (65–90) differ from a to z (97–122) only in that bit.', 'The bitwise OR with 32 adds 32 exactly when the bit is off.', 'toLowerCase would do the same but builds a new string each time.', 'Case-folding ASCII letters with one bit operation.'),
      N(9, 'Records whether the character is a letter in isLetter.', 'Only letters can be vowels or consonants, and two branches need this fact.', 'Letters, and only letters, give a low between 97 and 122.', 'Testing the two ranges 65–90 and 97–122 on c gives the same answer.', 'Naming a condition used more than once.'),
      N(10, 'Checks whether the character is a space (code 32).', 'Spaces are tested first; only the plain space counts.', 'A strict comparison of the code with 32.', 'The order of the space and digit tests does not matter, they never overlap.', 'The first branch of an exclusive classification.'),
      N(11, 'Adds one to the space count.', 'The character is the space character.', 'spaces grows by one and the other branches are skipped.', 'No simpler way exists to count a match.', 'Tallying a classified item.'),
      N(12, 'Otherwise checks whether the code is a digit, 48 to 57.', 'The digits 0 to 9 sit next to each other in ASCII.', 'Two comparisons bound the range on both sides.', 'A regex /[0-9]/ would test the same thing on the character.', 'Range checks on character codes.'),
      N(13, 'Adds one to the digit count.', 'The character is one of 0 to 9.', 'digits grows by one and the remaining branches are skipped.', 'No simpler way exists to count a match.', 'Tallying a classified item.'),
      N(14, 'Otherwise checks for a letter that is one of a, e, i, o, u.', 'Vowels must be tested before consonants, as both are letters.', 'The lower-case code is turned back into a letter and looked up in "aeiou".', 'A five-entry set gives the same answer with constant-time lookups.', 'Classifying most specific group first.'),
      N(15, 'Adds one to the vowel count.', 'The character is a vowel in either case.', 'vowels grows by one and the last branch is skipped.', 'No simpler way exists to count a match.', 'Tallying a classified item.'),
      N(16, 'Otherwise checks whether it is still a letter.', 'A letter that is not a vowel is a consonant; anything else is ignored.', 'isLetter was worked out once on line 9 and is reused here.', 'A plain else would wrongly count punctuation as consonants.', 'The last branch of an exclusive classification.'),
      N(17, 'Adds one to the consonant count.', 'The character is a letter but not a vowel.', 'consonants grows by one.', 'No simpler way exists to count a match.', 'Tallying a classified item.'),
      N(20, 'Returns the four counts in the asked order.', 'The answer is vowels, consonants, digits, spaces.', 'An array literal of the four counters.', 'An object with names would be clearer but is not the asked shape.', 'Packing several results into one value.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n characters with a fixed number of comparisons each; only four counters and a few temporaries are kept.' },
  },
  teaching: {
    statement: 'Given a text s, count four kinds of characters: vowels (a, e, i, o, u in either case), consonants (every other English letter, either case), digits (0 to 9) and spaces (only the plain space character). Every other character, such as punctuation, belongs to no group. The text may be empty.',
    inputFormat: 's: zero or more plain keyboard characters (codes 32 to 126).',
    outputFormat: 'Four whole numbers in a list: vowels, consonants, digits, spaces.',
    intuition: 'Each character belongs to at most one group, so a single look per character is enough. The only order that matters is vowels before consonants, because a vowel is a letter too.',
    bruteForce: 'Write every group out as a list of characters and search all four lists for each character. Correct and easy to check, but up to 63 comparisons per character.',
    optimal: 'Classify by character code in one pass: 32 is a space, 48–57 a digit, and after folding case with code | 32, 97–122 a letter, which is a vowel if it is one of a, e, i, o, u. O(n) time, O(1) extra space.',
    edgeCases: ['Empty text: all four counts are 0.', 'Upper-case vowels such as A and O count as vowels.', 'Punctuation and symbols are in no group, so the four counts can add up to less than the length.', 'Text made only of spaces or only of digits fills a single counter.', 'With up to 100,000 characters, anything slower than linear is unnecessary.'],
    mistakes: ['Counting every non-vowel as a consonant, which also counts digits, spaces and punctuation.', 'Forgetting the upper-case vowels, so "E" becomes a consonant.', 'Testing "is a letter" before "is a vowel" and counting every vowel as a consonant.'],
    hints: ['Can one character ever belong to two groups?', 'How can one comparison range cover both upper- and lower-case letters?', 'Which test has to come before the consonant test?'],
    interview: 'A warm-up: ask whether y counts as a vowel (here it does not) and whether tabs count as spaces (they do not). The C++ helpers isalpha, isdigit and tolower do the same work; the code-range version shows you know how ASCII is laid out.',
  },
  examples: [
    { name: 'Words, digits and a symbol', raw: { s: 'Bus 42 at 5pm!' }, why: 'Every group appears, plus a ! that is ignored: 2 vowels, 5 consonants, 3 digits, 3 spaces.' },
    { name: 'Empty text', raw: { s: '' }, why: 'The smallest allowed input: no characters, so all four counts stay 0.' },
    { name: 'Upper-case vowels', raw: { s: 'OUI xyz' }, why: 'Capital vowels still count as vowels, and y is a consonant: [3, 3, 0, 1].' },
    { name: 'Only symbols', raw: { s: '#@?' }, why: 'No character belongs to any group, so every branch is skipped: [0, 0, 0, 0].' },
  ],
  generate(rand) {
    const pool = 'aeiouAEIOUbcdkrtyzBKTZ0123456789  !?.#';
    const n = rand() < 0.1 ? 0 : randInt(rand, 1, rand() < 0.3 ? 4 : 10);
    let s = '';
    for (let k = 0; k < n; k++) s += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { s };
  },
});
