import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, err, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly keys: string[];
}

const MAX = 12;

const header = solveNote(
  'returns how many substrings of s use only letters whose keys still work',
  's and keys (the letters that can still be typed)',
  'A plain function is enough; the answer is one count.',
  'Counting stretches of a sequence where every element passes a test.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const yetAnotherBrokenKeyboard = problem<In, number>({
  id: 'yet-another-broken-keyboard',
  title: 'Yet Another Broken Keyboard',
  source: restCredit(1188, 'Yet Another Broken Keyboard', [
    tufPage('yet-another-broken-keyboard', 'Yet Another Broken Keyboard'),
    page('Codeforces 1272C "Yet Another Broken Keyboard" (similar problem)', 'https://codeforces.com/problemset/problem/1272/C', 'related'),
  ]),
  family: 'string',
  catalogueIds: ['t1188'],
  fields: [
    { name: 's', label: 'Text s', hint: `1 to ${String(MAX)} lowercase letters.` },
    { name: 'keys', label: 'Working keys', hint: 'Different lowercase letters separated by commas, for example a, b, n.' },
  ],
  limits: `s has 1–${String(MAX)} lowercase letters; 1–26 different working keys. (The original allows s up to 200,000 letters and a 64-bit answer; a short text keeps every substring visible.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!s.ok) return s;
    const parts = (raw['keys'] ?? '').split(/[\s,]+/).filter((x) => x !== '');
    if (parts.length === 0) return err('keys', 'Enter at least one working key, such as a, b.');
    if (parts.length > 26) return err('keys', `${String(parts.length)} keys is over the limit of 26.`);
    for (const p of parts) if (!/^[a-z]$/.test(p)) return err('keys', `"${p}" is not a single lowercase letter.`);
    if (new Set(parts).size !== parts.length) return err('keys', 'Each key may be listed only once.');
    return { ok: true, input: { s: s.input, keys: parts } };
  },
  oracle({ s, keys }) {
    const bad = new RegExp(`[^${keys.join('')}]+`);
    return s.split(bad).reduce((sum, block) => sum + (block.length * (block.length + 1)) / 2, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = at(v['i']);
    const run = at(v['run']) ?? 0;
    const hot: number[] = i === null || i >= input.s.length ? [] : [i];
    const done: number[] = [];
    if (i !== null) for (let x = i - run + 1; x < i; x++) if (x >= 0) done.push(x);
    return textViz([{ label: 's', text: input.s, hot, done }], 'letters of s; the current letter is lit, the typeable run behind it is marked');
  },
  brute: {
    name: 'Check every substring letter by letter',
    idea: 'List every substring s[i..j] and look at each of its letters; count it if all of them are working keys. Clearly correct, but there are about n²/2 substrings and each can take n checks.',
    watch: ['i', 'j', 'p', 'typeable', 'count'],
    pic: (v, input) => {
      const i = at(v['i']);
      const j = at(v['j']);
      const p = at(v['p']);
      const hot: number[] = [];
      if (i !== null) for (let x = i; x <= (j ?? i); x++) if (x < input.s.length) hot.push(x);
      return textViz([{ label: 's', text: input.s, hot, off: p === null ? [] : [p] }], 'letters of s; the substring being checked is lit');
    },
    listing: `function solve({ s, keys }) {
  const ok = new Set(keys);
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      let typeable = true;
      for (let p = i; p <= j; p++) {
        if (!ok.has(s[p])) typeable = false;
      }
      if (typeable) count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Puts the working keys into a Set called ok.', 'Every letter check asks "is this key working?", which a Set answers in constant time.', 'new Set(keys) holds each working letter once.', 'Searching the keys array each time costs up to 26 steps per letter.', 'Fast membership tests against a fixed group.'),
      N(3, 'Starts the count of typeable substrings at zero.', 'Each typeable substring found adds one.', 'A plain number; it can grow to about n²/2.', 'The original needs a 64-bit integer for that reason.', 'Counting items that pass a test.'),
      N(4, 'Picks the start i of the substring.', 'Every position can start a substring.', 'i runs from 0 to the last index.', 'Enumerating by length first gives the same set of substrings.', 'Enumerating substrings by start.'),
      N(5, 'Picks the end j of the substring, at or after i.', 'Each start pairs with every end from itself to the last letter.', 'j runs from i to the last index.', 'Starting j at 0 would produce empty or reversed ranges.', 'Enumerating substrings by end.'),
      N(6, 'Assumes this substring can be typed until a broken key shows up.', 'One bad letter is enough to rule it out.', 'typeable starts true and may be switched to false.', 'Counting bad letters and testing for zero works too.', 'Checking that every element passes a test.'),
      N(7, 'Walks over each letter position p of s[i..j].', 'Every letter of the substring must be on a working key.', 'p runs from i up to and including j.', 'Slicing the substring first would copy it for nothing.', 'Scanning a range by index.'),
      N(8, 'Marks the substring untypeable if s[p] is a broken key.', 'A single letter outside ok means the substring cannot be typed.', 'ok.has tests membership; ! flips it.', 'Breaking out of the loop early is faster but needs a label or a flag check.', 'Spotting one failure inside an "all must pass" check.'),
      N(10, 'Counts the substring if every letter passed.', 'That substring can be typed with the working keys.', 'count grows by one when typeable is still true.', 'Pushing the substring into a list would show them but use more memory.', 'Tallying successes.'),
      N(13, 'Returns the number of typeable substrings.', 'Every substring has been checked.', 'count holds the total.', 'Returning the list itself answers a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(1)', reason: 'About n²/2 substrings, each checked letter by letter in up to n steps; only a few counters and the small key set are stored.' },
  },
  optimal: {
    name: 'Count runs of working letters in one pass',
    idea: 'A substring is typeable exactly when it sits inside a run of working letters. Walk left to right keeping run, the length of the current run ending here; every typeable substring that ends at this letter starts somewhere in that run, so add run to the answer.',
    watch: ['i', 'run', 'count'],
    listing: `function solve({ s, keys }) {
  const ok = new Set(keys);
  let run = 0;
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    if (ok.has(s[i])) {
      run++;
    } else {
      run = 0;
    }
    count += run;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Puts the working keys into a Set called ok.', 'Each letter is tested once, and a Set answers in constant time.', 'new Set(keys) holds each working letter once.', 'A boolean array of 26 entries indexed by letter is just as fast.', 'Fast membership tests against a fixed group.'),
      N(3, 'Starts run, the length of the working stretch ending here, at zero.', 'No letters have been read yet, so there is no stretch.', 'run grows on a working letter and resets on a broken one.', 'Storing the start index of the stretch gives the same length.', 'Tracking the length of the current streak.'),
      N(4, 'Starts the answer count at zero.', 'Each letter adds the number of typeable substrings ending there.', 'A plain number; the original needs 64 bits for it.', 'Summing run lengths with L(L + 1)/2 at each break gives the same total.', 'Accumulating a total in one pass.'),
      N(5, 'Visits each letter of s by index i.', 'Each position is the end of some substrings.', 'i runs from 0 to the last index.', 'for...of over the string works too; the index is shown in the picture.', 'A single left-to-right scan.'),
      N(6, 'Checks whether the letter s[i] has a working key.', 'Only then can the current stretch be extended.', 'ok.has tests membership.', 'A regular expression per letter would be slower and harder to read.', 'Branching on a membership test.'),
      N(7, 'Extends the working stretch by one letter.', 'The stretch ending here is one longer than the one ending at i - 1.', 'run grows by one.', 'Recomputing the stretch by scanning back would cost O(n) per letter.', 'Growing a streak.'),
      N(9, 'Resets the stretch to zero at a broken key.', 'No typeable substring can include this letter.', 'run is set back to 0 here.', 'Remembering the last broken index and subtracting gives the same length.', 'Breaking a streak.'),
      N(11, 'Adds run to the count.', 'Exactly run typeable substrings end at position i: one for each start inside the stretch.', 'count grows by run (by 0 after a broken key).', 'Adding L(L + 1)/2 once per stretch is the same sum in a different order.', 'Counting subarrays by their right end.'),
      N(13, 'Returns the total number of typeable substrings.', 'Every end position has added its share.', 'count holds the answer.', 'A 64-bit integer type is needed in languages with fixed-size ints.', 'The end of a one-pass count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over s with constant work per letter; the key set holds at most 26 letters.' },
  },
  teaching: {
    statement: 'Your keyboard is broken: only some letter keys still work, given as a list of different lowercase letters. For a text s, count how many of its substrings (unbroken pieces of neighbouring letters) you could type using only the working keys. Equal substrings at different places count separately.',
    inputFormat: 's: a string of lowercase letters. keys: a list of different lowercase letters, the working keys.',
    outputFormat: 'One number: how many substrings of s use only working keys.',
    intuition: 'A broken letter splits s into pieces. Any typeable substring lies wholly inside one piece made of working letters, and a piece of length L contains L(L + 1)/2 substrings. Counting while scanning, a letter that extends the piece to length run adds run new substrings that end at it.',
    bruteForce: 'Check each of the n(n + 1)/2 substrings letter by letter: O(n³) time.',
    optimal: 'Scan once, keeping the length of the current working stretch and adding it to the answer at each letter: O(n) time, O(1) extra space.',
    edgeCases: ['No letter of s has a working key: the answer is 0.', 'Every letter works: the answer is n(n + 1)/2.', 'A single letter that works gives 1.', 'Long working stretches can make the answer exceed 32 bits in the original limits.'],
    mistakes: ['Counting distinct substrings instead of every position.', 'Forgetting to reset the stretch length at a broken key.', 'Using a 32-bit integer for the answer in languages with fixed-size ints.'],
    hints: ['If s[i] works, how many typeable substrings end exactly at i?', 'What does one broken letter do to every substring that crosses it?'],
    interview: 'Clarify that equal substrings at different positions count separately. Give the O(n²) or O(n³) check first, then the run-length scan, and mention the 64-bit answer.',
  },
  examples: [
    { name: 'One long stretch', raw: { s: 'banana', keys: 'a, n' }, why: 'Only the first letter is broken; the stretch "anana" of length 5 gives 15 substrings.' },
    { name: 'Nothing typeable', raw: { s: 'hello', keys: 'z' }, why: 'No letter of s works, so the answer is 0.' },
    { name: 'Single letter', raw: { s: 'q', keys: 'q' }, why: 'The smallest case: one typeable substring.' },
    { name: 'Several stretches', raw: { s: 'mississippi', keys: 's, i' }, why: 'Broken letters split the text into stretches of 7 and 1 letters: 28 + 1 = 29.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const s = randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdef');
    const pool = 'abcdefz'.split('').filter(() => rand() < 0.5);
    const keys = pool.length === 0 ? ['a'] : pool;
    return { s, keys: keys.join(', ') };
  },
});
