import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 20;

const header = solveNote(
  'returns how many vowels, consonants and spaces s holds, in that order',
  's, the text to count',
  'A plain function fits: one string in, three counts out, nothing to remember between calls.',
  'Text statistics: readability scores, word-game scoring, checking typed input.',
);

const shown = (s: string): string => s.replace(/ /g, '␣');

function draw(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
  const done = i === null ? [] : Array.from({ length: i }, (_, k) => k);
  return textViz([{ label: 's', text: shown(input.s), hot: i === null ? [] : [i], done }], 'the lit character is being sorted into a group; ␣ is a space');
}

function parseText(raw: string | undefined): Parsed<In> {
  const s = raw ?? '';
  if (s.length === 0) return err('s', 'Enter some text: at least one character.');
  if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[\x20-\x7e]+$/.test(s)) return err('s', 'Only plain keyboard characters (letters, spaces, digits, punctuation) are accepted.');
  return { ok: true, input: { s } };
}

export const countVowelsConsonantsAndSpacesInAString = problem<In, number[]>({
  id: 'count-vowels-consonants-and-spaces-in-a-string',
  title: 'Count Vowels, Consonants, and Spaces in a String',
  source: restCredit(882, 'Count Vowels, Consonants, and Spaces in a String', [
    tufPage('count-vowels-consonants-and-spaces-in-a-string', 'Count Vowels, Consonants, and Spaces in a String'),
  ]),
  family: 'string',
  catalogueIds: ['t0882'],
  fields: [{ name: 's', label: 'Text s', hint: `1 to ${S(MAX_LEN)} keyboard characters. Letters and spaces count; digits and punctuation are ignored.` }],
  limits: `1–${S(MAX_LEN)} printable characters. (The original allows up to 10,000; twenty keeps every character visible.)`,
  parse: (raw) => parseText(raw['s']),
  oracle({ s }) {
    const vowels = (s.match(/[aeiou]/gi) ?? []).length;
    const letters = (s.match(/[a-z]/gi) ?? []).length;
    const spaces = (s.match(/ /g) ?? []).length;
    return [vowels, letters - vowels, spaces];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: draw,
  brute: {
    name: 'Three passes, one group each',
    idea: 'Walk the text three times: once counting vowels, once counting consonants (letters that are not vowels), once counting spaces. Each pass is simple on its own. It is still O(n), only three times the reading; the gain from the optimal one-pass version is small, which is honest for a basic problem.',
    watch: ['vowels', 'consonants', 'spaces', 'i', 'ch'],
    listing: `function solve({ s }) {
  let vowels = 0;
  for (let i = 0; i < s.length; i++) {
    if ('aeiouAEIOU'.includes(s[i])) {
      vowels++;
    }
  }
  let consonants = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[a-zA-Z]/.test(ch) && !'aeiouAEIOU'.includes(ch)) {
      consonants++;
    }
  }
  let spaces = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') {
      spaces++;
    }
  }
  return [vowels, consonants, spaces];
}`,
    notes: [
      header,
      N(2, 'Starts the vowel count at 0.', 'The first pass only counts vowels, so it needs its own counter.', 'A plain number that the first loop increases.', 'One object holding all three counts would work just as well.', 'Opening a counting pass.'),
      N(3, 'Walks over every character for the vowel pass.', 'Any position may hold a vowel.', 'i runs from 0 to the last index.', 'A for...of loop over s reads the same characters.', 'A full scan of a string.'),
      N(4, 'Checks whether this character is a vowel, in either case.', 'Upper and lower case vowels both count.', 'includes looks for the character inside the ten-letter string of vowels.', 'Lowering the character first would shorten the list to five.', 'Testing membership in a small fixed group.'),
      N(5, 'Adds one to the vowel count.', 'The character was found in the vowel list.', 'vowels grows by one.', 'Collecting the vowels in an array and taking its length costs memory.', 'Counting matches during a scan.'),
      N(8, 'Starts the consonant count at 0.', 'The second pass only counts consonants.', 'A plain number that the second loop increases.', 'Deriving it as letters minus vowels would need a letter count instead.', 'Opening a counting pass.'),
      N(9, 'Walks over every character again, for consonants.', 'This version keeps each group in its own pass, so the text is read again.', 'i runs from 0 to the last index once more.', 'Merging the passes gives the one-pass optimal version.', 'A repeated full scan.'),
      N(10, 'Takes the character at i into ch.', 'It is tested twice on the next line, so naming it reads better.', 'A plain index read.', 'Writing s[i] twice works the same.', 'Naming a value used more than once.'),
      N(11, 'Checks that ch is a letter and not a vowel.', 'A consonant is any letter that is not a vowel; digits and symbols are neither.', 'A regular expression tests for a letter; includes rules out vowels.', 'Comparing ch with the ranges a–z and A–Z avoids the regex.', 'Defining a group by "in one set, not in another".'),
      N(12, 'Adds one to the consonant count.', 'ch passed both tests, so it is a consonant.', 'consonants grows by one.', 'There is no simpler way to count it.', 'Counting matches during a scan.'),
      N(15, 'Starts the space count at 0.', 'The third pass only counts spaces.', 'A plain number that the third loop increases.', 's.split(" ").length - 1 gives the same count in one call.', 'Opening a counting pass.'),
      N(16, 'Walks over every character a third time, for spaces.', 'Spaces may be anywhere, including at the ends.', 'i runs from 0 to the last index again.', 'Merging the passes gives the one-pass optimal version.', 'A repeated full scan.'),
      N(17, 'Checks whether this character is a space.', 'Only the space character counts in the third group.', 'A strict comparison with a one-space string.', 'A regex \\s would also count tabs, which this input never has.', 'Matching one exact character.'),
      N(18, 'Adds one to the space count.', 'The character was a space.', 'spaces grows by one.', 'There is no simpler way to count it.', 'Counting matches during a scan.'),
      N(21, 'Returns the three counts, vowels first.', 'The expected answer is an array in the order vowels, consonants, spaces.', 'An array literal of the three counters.', 'Returning an object with names would be clearer but is not the asked shape.', 'Packing several results into one value.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Three passes over n characters are 3n reads, still linear; only three counters are kept.' },
  },
  optimal: {
    name: 'One pass, lower-case each character once',
    idea: 'Read the text once. Lower-case the character, look it up in a small set of vowels; if it is not a vowel but lies between a and z it is a consonant; if it is a space, count a space; anything else is ignored. Same O(n) as the brute force, with one pass instead of three.',
    watch: ['vowels', 'consonants', 'spaces', 'i', 'ch', 'low'],
    listing: `function solve({ s }) {
  const vowelSet = new Set(['a', 'e', 'i', 'o', 'u']);
  let vowels = 0;
  let consonants = 0;
  let spaces = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const low = ch.toLowerCase();
    if (vowelSet.has(low)) {
      vowels++;
    } else if (low >= 'a' && low <= 'z') {
      consonants++;
    } else if (ch === ' ') {
      spaces++;
    }
  }
  return [vowels, consonants, spaces];
}`,
    notes: [
      header,
      N(2, 'Builds a set of the five lower-case vowels.', 'Each character is looked up once; a set answers in constant time.', 'new Set over a five-letter array.', 'The string "aeiou" with includes is just as fast for five letters.', 'A fixed lookup table for a small group.'),
      N(3, 'Starts the vowel count at 0.', 'All three counts are kept side by side in the single pass.', 'A plain number that starts at zero.', 'An array of three counters indexed by group also works.', 'Several counters filled in one scan.'),
      N(4, 'Starts the consonant count at 0.', 'Consonants are counted in the same pass as vowels.', 'A plain number that starts at zero.', 'Counting all letters and subtracting vowels at the end works too.', 'Several counters filled in one scan.'),
      N(5, 'Starts the space count at 0.', 'Spaces are counted in the same pass as letters.', 'A plain number that starts at zero.', 'Counting with split afterwards would read the text again.', 'Several counters filled in one scan.'),
      N(6, 'Walks over every character once.', 'Each character belongs to at most one group, so one look is enough.', 'i runs from 0 to the last index.', 'for...of over s reads the same characters without an index.', 'A single classifying scan.'),
      N(7, 'Takes the character at i into ch.', 'The space test needs the original character.', 'A plain index read.', 'Using s[i] in each test works the same.', 'Naming the current item of a scan.'),
      N(8, 'Lower-cases the character into low.', 'Then one set of five vowels and one range a–z cover both cases.', 'toLowerCase leaves digits, symbols and spaces unchanged.', 'Listing upper-case letters too doubles every test.', 'Normalising case before comparing.'),
      N(9, 'Checks whether low is a vowel.', 'Vowels are tested first, because they are letters too.', 'Set.has is a constant-time lookup.', 'Testing the letter range first would need an extra vowel test inside.', 'Classifying into exclusive groups, most specific first.'),
      N(10, 'Adds one to the vowel count.', 'The character is a vowel, in either case.', 'vowels grows by one.', 'There is no simpler way to count it.', 'Counting a classified item.'),
      N(11, 'Otherwise checks whether low is a letter from a to z.', 'A letter that is not a vowel is a consonant.', 'String comparison orders characters by code; only a–z lie between "a" and "z".', 'A regular expression /[a-z]/ does the same test.', 'Range checks on character codes.'),
      N(12, 'Adds one to the consonant count.', 'The character is a letter but not a vowel.', 'consonants grows by one.', 'There is no simpler way to count it.', 'Counting a classified item.'),
      N(13, 'Otherwise checks whether ch is a space.', 'Spaces are the third group; digits and symbols fall through and are ignored.', 'A strict comparison with a one-space string.', 'Checking low instead gives the same result for a space.', 'The last branch of an exclusive classification.'),
      N(14, 'Adds one to the space count.', 'The character is a space.', 'spaces grows by one.', 'There is no simpler way to count it.', 'Counting a classified item.'),
      N(17, 'Returns the three counts, vowels first.', 'The expected answer is an array in the order vowels, consonants, spaces.', 'An array literal of the three counters.', 'Returning an object with names would be clearer but is not the asked shape.', 'Packing several results into one value.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n characters with constant work per character; the vowel set has five entries and three counters are kept.' },
  },
  teaching: {
    statement: 'Given a line of text, count how many of its characters are vowels (a, e, i, o, u in either case), how many are consonants (any other letter, either case), and how many are spaces. Digits and punctuation, if any appear, belong to no group and are skipped.',
    inputFormat: 's: a line of text of plain keyboard characters, at least one character long.',
    outputFormat: 'An array of three whole numbers: the vowel count, then the consonant count, then the space count.',
    intuition: 'Every character falls into at most one of the three groups, so each character needs to be looked at once and dropped into the right counter. Testing vowels before consonants matters, because vowels are letters too.',
    bruteForce: 'Read the text three times, once per group: still O(n) time and O(1) memory, just three times the reading.',
    optimal: 'One pass: lower-case the character, then test vowel, letter, space in that order: O(n) time, O(1) memory.',
    edgeCases: ['A single character → exactly one of the counts is 1 (or none, if it is a digit or symbol).', 'Upper-case vowels such as E or O still count as vowels.', 'Text with digits or punctuation → those characters are in no group, so the three counts add up to less than the length.', 'Only spaces → vowels and consonants are both 0.'],
    mistakes: ['Counting every non-vowel as a consonant, which also counts digits, punctuation and spaces.', 'Forgetting upper-case vowels, so "A" is counted as a consonant.', 'Testing for a letter before testing for a vowel and counting vowels as consonants.'],
    hints: ['Which groups can one character belong to at the same time?', 'How can upper and lower case be handled with a single list of vowels?'],
    interview: 'A warm-up: confirm whether y is a vowel (here it is not) and what happens to digits and punctuation. Say up front that the answer is one O(n) pass, and keep the code tidy rather than clever.',
  },
  examples: [
    { name: 'Mixed text with a digit and a full stop', raw: { s: 'Owls hunt at 9 PM.' }, why: 'Upper- and lower-case letters, four spaces, and a digit and a full stop that count in no group: [3, 9, 4].' },
    { name: 'One upper-case vowel', raw: { s: 'E' }, why: 'The smallest text: one character, an upper-case vowel, giving [1, 0, 0].' },
    { name: 'No vowels at all', raw: { s: 'Rhythm by Sky' }, why: 'y is not a vowel here, so every letter is a consonant: [0, 11, 2].' },
  ],
  generate(rand) {
    const pool = 'aeiouAEIOUbcdfgkmprstyBCDKTZ    19!?.,';
    const n = randInt(rand, 1, MAX_LEN);
    let s = '';
    for (let k = 0; k < n; k++) s += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { s };
  },
});
