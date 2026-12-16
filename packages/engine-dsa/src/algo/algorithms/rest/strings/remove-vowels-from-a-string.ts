import type { Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 16;

const header = solveNote(
  'returns s with every vowel a, e, i, o and u taken out',
  's, the lowercase text',
  'A plain function fits: one string in, one string out, nothing to remember between calls.',
  'Text clean-up and simple "consonant skeleton" keys, such as rough name matching.',
);

function draw(v: Vars, input: In): Viz {
  if (typeof v['t'] === 'string') {
    const hot = typeof v['i'] === 'number' && v['i'] < v['t'].length ? [v['i']] : [];
    return textViz([{ label: 't', text: v['t'], hot }], 'the text as vowels are cut out; the lit letter is being checked');
  }
  const out = Array.isArray(v['out']) ? v['out'].filter((x): x is string => typeof x === 'string').join('') : '';
  return textViz(
    [
      { label: 's', text: input.s, hot: [] },
      { label: 'out', text: out, hot: out.length > 0 ? [out.length - 1] : [] },
    ],
    'the letters kept so far; the newest one is lit',
  );
}

export const removeVowelsFromAString = problem<In, string>({
  id: 'remove-vowels-from-a-string',
  title: 'Remove Vowels from a String',
  source: restCredit(613, 'Remove Vowels from a String', [
    tufPage('remove-vowels-from-a-string', 'Remove Vowels from a String'),
    doocs(1119, 'Remove Vowels from a String'),
    leetcode('remove-vowels-from-a-string', 1119, 'Remove Vowels from a String'),
  ]),
  family: 'string',
  catalogueIds: ['t0613'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 1000; sixteen keeps every check visible.)`,
  parse: (raw) => {
    const s = lower(raw['s'], 's', MAX_LEN);
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  oracle({ s }) {
    return s.replace(/[aeiou]/g, '');
  },
  format: (o) => (o === '' ? '(empty string)' : o),
  pic: draw,
  brute: {
    name: 'Cut each vowel out where it stands',
    idea: 'Walk along the text; whenever the letter under the cursor is a vowel, rebuild the text without it and look at the same position again. Each cut copies the rest of the text, so many vowels make it quadratic.',
    watch: ['t', 'i'],
    listing: `function solve({ s }) {
  let t = s;
  let i = 0;
  while (i < t.length) {
    if ('aeiou'.includes(t[i])) {
      t = t.slice(0, i) + t.slice(i + 1);
    } else {
      i++;
    }
  }
  return t;
}`,
    notes: [
      header,
      N(2, 'Copies s into t, the text that will shrink.', 'Vowels are removed from t one at a time; s itself is left alone.', 'Strings are immutable, so each cut makes a new t.', 'An array with splice would allow cutting in place.', 'Editing a working copy of the input.'),
      N(3, 'Starts the cursor i at the first letter.', 'Letters are checked from left to right.', 'i only moves when the letter it points at is kept.', 'Walking from the right end would let i move every time, but reads less naturally.', 'Scanning while the text changes length.'),
      N(4, 'Keeps going while i is inside the text.', 'The text gets shorter after every cut, so its current length is checked each time.', 'A while loop, because i does not always advance.', 'A for loop with i++ would skip the letter that slides into a cut vowel\'s place.', 'Loops whose bound changes as they run.'),
      N(5, 'Checks whether the letter at i is a vowel.', 'Only vowels are removed.', 'includes looks for the one letter inside "aeiou".', 'A Set of vowels answers the same question by hashing.', 'Testing membership in a small fixed group.'),
      N(6, 'Cuts the vowel out of t.', 'The text without that letter is the part before i joined to the part after it.', 'Two slices and a join copy almost the whole text, which is the slow part.', 'Building the answer from kept letters avoids all these copies.', 'Deleting one character from a string.'),
      N(8, 'Moves i to the next letter.', 'The letter at i is a consonant and stays, so the scan goes on.', 'i grows by one; after a cut it stays put instead.', 'Advancing after a cut too would skip a letter.', 'Advancing a cursor past a kept item.'),
      N(11, 'Returns what is left of t.', 'Every vowel has been cut out; the consonants keep their order.', 't may be empty if s held only vowels.', 'Nothing else to do: the text was edited directly.', 'The end of an edit-in-place scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of up to n cuts copies up to n letters into a new string; only the working copy t is stored.' },
  },
  optimal: {
    name: 'Keep the consonants in one pass',
    idea: 'Instead of deleting, collect: read each letter once and push it onto a list only if it is not a vowel. Joining the list at the end gives the answer, and no letter is ever copied twice.',
    watch: ['vowels', 'ch', 'out'],
    listing: `function solve({ s }) {
  const vowels = new Set(['a', 'e', 'i', 'o', 'u']);
  const out = [];
  for (const ch of s) {
    if (!vowels.has(ch)) {
      out.push(ch);
    }
  }
  return out.join('');
}`,
    notes: [
      header,
      N(2, 'Puts the five vowels in a Set.', 'Each letter will be tested against the vowels, and a Set answers in one lookup.', 'new Set takes the array of five letters.', 'The string "aeiou" with includes also works, as only five letters are searched.', 'A fixed membership test used many times.'),
      N(3, 'Starts out, the list of letters to keep.', 'The answer is built from the kept letters, in order.', 'An empty array that grows with push.', 'Appending to a string works too, but may copy as it grows.', 'Collecting results in one pass.'),
      N(4, 'Reads every letter ch of s once.', 'Each letter must be judged keep or drop.', 'for…of over a string gives its characters in order.', 'An index loop with s[i] is the same.', 'A single left-to-right filtering pass.'),
      N(5, 'Checks that ch is not a vowel.', 'Only non-vowels belong in the answer.', 'has looks the letter up in the Set; ! flips the result.', 'Testing for a vowel and using continue reads the other way round.', 'Filtering items by a rule.'),
      N(6, 'Keeps the letter by pushing it onto out.', 'It is a consonant, so it stays, in its original order.', 'push adds to the end in O(1).', 'String concatenation does the same with possible copying.', 'Collecting the items that pass a filter.'),
      N(9, 'Joins the kept letters into the answer.', 'out holds every consonant in order; the answer is that text.', 'join with an empty separator glues the letters together.', 'An empty list gives the empty string, which is right when s had only vowels.', 'Turning collected characters back into a string.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1) besides the output', reason: 'Every letter is read once and tested in O(1); the only memory besides the five-letter set is the answer itself.' },
  },
  teaching: {
    statement: 'Given a word of lowercase letters, return the same word with all its vowels deleted. The vowels are a, e, i, o and u; every other letter stays, in the same order. If nothing is left, the answer is the empty string.',
    inputFormat: 's: lowercase letters a–z, at least one.',
    outputFormat: 'The letters of s that are not vowels, in their original order (shown as "(empty string)" when none are left).',
    intuition: 'Deleting from the middle of a string means copying everything after it. Building the answer from the letters you keep avoids that: each letter is looked at once and copied at most once.',
    bruteForce: 'Scan the text and cut out each vowel with two slices, staying in place after a cut: O(n²) time in the worst case.',
    optimal: 'One pass that pushes every non-vowel onto a list, then a join: O(n) time and no extra memory beyond the answer.',
    edgeCases: ['A one-letter s that is a vowel gives the empty string.', 'Only vowels, such as "aeiou", also gives the empty string.', 'No vowels at all, such as "rhythm", gives s back unchanged.', 'Vowels next to each other must all go: after a cut, the next letter slides into the same place.'],
    mistakes: ['Advancing the index after a cut, which skips the letter that moved into place.', 'Forgetting a vowel in the list (y is not a vowel here).', 'Returning null or nothing when every letter was a vowel, instead of the empty string.'],
    hints: ['Is it easier to delete the vowels or to copy the letters that are not vowels?', 'What happens to the letters after position i when you delete the letter at i?'],
    interview: 'Ask whether capitals or y count. Start with the filter pass straight away; mention that deleting in place is quadratic because every delete shifts the rest. A one-line regular-expression replace is also fine to mention.',
  },
  examples: [
    { name: 'Vowels side by side', raw: { s: 'sequoia' }, why: 'Five vowels, four of them in a row, must all go: the answer is "sq".' },
    { name: 'No vowels at all', raw: { s: 'rhythm' }, why: 'Nothing is removed, so "rhythm" comes back unchanged.' },
    { name: 'A single vowel', raw: { s: 'e' }, why: 'The smallest s, and it disappears entirely: the empty string.' },
    { name: 'Mixed word', raw: { s: 'blueprint' }, why: 'Vowels in the middle are dropped and the consonants keep their order: "blprnt".' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'aeioubcdt' : 'abcdefghijklmnopqrstuvwxyz';
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
