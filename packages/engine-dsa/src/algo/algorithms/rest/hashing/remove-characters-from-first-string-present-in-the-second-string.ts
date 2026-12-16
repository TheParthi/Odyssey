import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly str1: string;
  readonly str2: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns str1 with every letter that also occurs anywhere in str2 taken out, the rest kept in order',
  'str1 (the text to clean) and str2 (the letters to remove)',
  'A plain function fits: two strings go in and one string comes out.',
  'Stripping unwanted characters from text: banned symbols, vowels, letters already used.',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.str1.length ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < input.str2.length ? v['j'] : null;
  const banned = v['banned'] instanceof Set ? (v['banned'] as Set<string>) : null;
  const off: number[] = [];
  const done: number[] = [];
  if (banned !== null) {
    for (let k = 0; k < input.str1.length; k++) if (banned.has(input.str1[k] ?? '')) off.push(k);
    for (let k = 0; k < input.str2.length; k++) if (banned.has(input.str2[k] ?? '')) done.push(k);
  }
  const result = typeof v['result'] === 'string' ? v['result'] : '';
  return textViz(
    [
      { label: 'str1', text: input.str1, hot: i === null ? [] : [i], off },
      { label: 'str2', text: input.str2, hot: j === null ? [] : [j], done },
      { label: 'result', text: result },
    ],
    banned !== null ? 'letters of str1 that are in the banned set are greyed out' : 'the letter of str1 being judged and the letter of str2 it is compared with are lit',
  );
}

export const removeCharactersFromFirstStringPresentInSecond = problem<In, string>({
  id: 'remove-characters-from-first-string-present-in-the-second-string',
  title: 'Remove Characters from First String Present in the Second String',
  source: restCredit(794, 'Remove Characters from First String Present in the Second String', [
    tufPage('remove-characters-from-first-string-present-in-the-second-string', 'Remove Characters from First String Present in the Second String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0794'],
  fields: [
    { name: 'str1', label: 'Text str1', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'str2', label: 'Letters to remove, str2', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them. Repeats and order do not matter.` },
  ],
  limits: `Each string 1–${S(MAX_LEN)} lowercase letters. (The original allows 100,000 letters in each; twelve keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['str1'], 'str1', MAX_LEN);
    if (!a.ok) return a;
    const b = lower(raw['str2'], 'str2', MAX_LEN);
    if (!b.ok) return b;
    return { ok: true, input: { str1: a.input, str2: b.input } };
  },
  oracle({ str1, str2 }) {
    return str1.replace(new RegExp(`[${str2}]`, 'g'), '');
  },
  format: (o) => JSON.stringify(o),
  pic,
  brute: {
    name: 'Search str2 for every letter of str1',
    idea: 'Walk str1 one letter at a time and scan the whole of str2 looking for that letter. Keep the letter only when the scan finds nothing. Each of the n letters may cost a full scan of m letters, so the work is about n · m.',
    watch: ['i', 'j', 'found', 'result'],
    listing: `function solve({ str1, str2 }) {
  let result = '';
  for (let i = 0; i < str1.length; i++) {
    let found = false;
    for (let j = 0; j < str2.length; j++) {
      if (str1[i] === str2[j]) {
        found = true;
        break;
      }
    }
    if (!found) {
      result += str1[i];
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string.', 'Kept letters are appended here in the order they appear in str1.', 'An empty string literal; += adds one letter at a time.', 'Collecting letters in an array and joining at the end is the same idea.', 'Building a filtered copy of a string.'),
      N(3, 'Picks the next letter of str1 by its index i.', 'Every letter of str1 must be judged: kept or removed.', 'i runs from 0 to the last index of str1.', 'A for...of loop would hide the index the picture uses.', 'The outer loop of a filter written by hand.'),
      N(4, 'Assumes this letter is not in str2 until a match turns up.', 'The scan below can only prove presence; absence is what is left when it ends.', 'A boolean flag, reset to false for every letter of str1.', 'str2.includes(str1[i]) hides this same scan in a library call.', 'Searching a list for one value with a flag.'),
      N(5, 'Walks str2 letter by letter with index j.', 'Any position of str2 could hold the same letter.', 'j runs from 0 to the last index of str2, unless a break stops it.', 'Sorting str2 first would allow a binary search, but costs a sort.', 'The inner loop of a linear search.'),
      N(6, 'Compares the str1 letter with the str2 letter under j.', 'A single equal letter is enough to remove the str1 letter.', 'Strict equality of two one-letter strings.', 'Comparing char codes gives the same answer with more noise.', 'The test inside any linear search.'),
      N(7, 'Records that the letter does occur in str2.', 'The letter must be left out of the answer.', 'Sets the flag to true.', 'Removing the letter here directly is awkward because result is built forward.', 'Marking a search as successful.'),
      N(8, 'Stops scanning str2 for this letter.', 'One match settles it; the rest of str2 cannot change the verdict.', 'break leaves only the inner loop; the outer loop carries on.', 'Without break the answer is the same, only slower.', 'Ending a search at the first hit.'),
      N(11, 'Checks whether the scan found no match.', 'Only letters absent from str2 survive.', 'Reads the flag after the inner loop has finished or stopped.', 'Testing j === str2.length would also mean "not found" but reads less clearly.', 'Acting on the result of a search.'),
      N(12, 'Appends the surviving letter to the answer.', 'It is not in str2, so it stays, in its original order.', 'String concatenation with +=.', 'Pushing to an array and joining once is faster for long strings.', 'Keeping an item that passed a filter.'),
      N(15, 'Returns the cleaned string, possibly empty.', 'Every letter of str1 has been judged.', 'result holds the kept letters in str1 order.', 'Returning the removed letters instead answers a different question.', 'The end of a filter over a string.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'Each of the n letters of str1 may scan all m letters of str2; the answer can hold up to n letters.' },
  },
  optimal: {
    name: 'Put str2 in a set, then filter str1',
    idea: 'One pass over str2 drops each of its letters into a set. A second pass over str1 keeps a letter only when the set does not hold it. A set lookup takes constant time, so the whole job is one walk over each string.',
    watch: ['banned', 'ch', 'result'],
    listing: `function solve({ str1, str2 }) {
  const banned = new Set();
  for (const ch of str2) {
    banned.add(ch);
  }
  let result = '';
  for (const ch of str1) {
    if (!banned.has(ch)) {
      result += ch;
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set for the letters to remove.', 'A set answers "is this letter banned?" in constant time.', 'new Set() with no entries yet.', 'A 26-slot boolean array indexed by letter works just as well for a–z.', 'Turning a list you will search often into a lookup table.'),
      N(3, 'Takes each letter of str2 in turn.', 'Every letter of str2 is a letter to remove.', 'for...of walks the string one character at a time.', 'new Set(str2) builds the same set in one call.', 'Loading a lookup table from a list.'),
      N(4, 'Adds the letter to the banned set.', 'Later lookups in str1 will find it.', 'add ignores a letter that is already present, so repeats cost nothing.', 'A Map with counts would be overkill: only presence matters here.', 'Filling a set from data.'),
      N(6, 'Starts the answer as an empty string.', 'Surviving letters are appended in str1 order.', 'An empty string literal.', 'An array plus join is the same idea for long inputs.', 'Building a filtered copy of a string.'),
      N(7, 'Takes each letter of str1 in turn.', 'Each one must be kept or dropped.', 'for...of over the characters of str1.', 'str1.split(\'\').filter(...) does the same in one expression.', 'The single pass of a set-based filter.'),
      N(8, 'Checks that the letter is not in the banned set.', 'Only letters absent from str2 are kept.', 'has is a constant-time lookup in the set.', 'Calling str2.includes here would bring back the n · m scan.', 'Filtering with a precomputed lookup.'),
      N(9, 'Appends the letter to the answer.', 'It passed the test, so it stays in place.', 'String concatenation with +=.', 'Pushing to an array and joining once avoids repeated copies.', 'Keeping an item that passed a filter.'),
      N(12, 'Returns the cleaned string, possibly empty.', 'All of str1 has been filtered.', 'result keeps str1\'s order with banned letters gone.', 'Returning an array of letters would need a join by the caller.', 'The end of a set-based filter.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'One pass over str2 builds the set and one pass over str1 filters it; the set holds at most 26 letters and the answer up to n.' },
  },
  teaching: {
    statement: 'You are given two lowercase strings, str1 and str2. Delete from str1 every letter that appears anywhere in str2, however many times, and return what is left with the remaining letters in their original order. If nothing is left, return the empty string.',
    inputFormat: 'str1: the text to clean, lowercase letters. str2: the letters to remove, lowercase letters in any order, repeats allowed.',
    outputFormat: 'A string: str1 without the letters of str2, shown in quotes ("" when nothing remains).',
    intuition: 'The question for each letter of str1 is only "does str2 contain this letter?". Asking it by scanning str2 every time is slow; asking a set built once from str2 is instant.',
    bruteForce: 'For each letter of str1, scan str2 for it and keep it if the scan fails: O(n · m) time.',
    optimal: 'Build a set of str2\'s letters, then keep the letters of str1 the set does not contain: O(n + m) time, O(n) for the answer.',
    edgeCases: ['Both strings a single letter: either the letter survives or the answer is "".', 'Every letter of str1 is in str2 → the empty string.', 'No letter of str1 is in str2 → str1 unchanged.', 'Repeated letters in str2 change nothing: presence is all that counts.'],
    mistakes: ['Removing only the first occurrence of each str2 letter instead of every occurrence.', 'Deleting from a string while looping over its indices, which skips the letter after each removal.', 'Using str2.includes inside the loop and believing it is constant time.'],
    hints: ['For a single letter of str1, what exactly do you need to know about str2?', 'Can you answer that question without scanning str2 again for every letter?'],
    interview: 'Ask whether the alphabet is fixed (a–z lets a 26-slot array replace the set) and whether order must be kept. State the n · m scan first, then the set, and mention that building the answer in an array avoids repeated string copies.',
  },
  examples: [
    { name: 'Some letters removed', raw: { str1: 'mountain', str2: 'tin' }, why: 't, i and n are removed wherever they occur, including both n\'s, leaving "moua".' },
    { name: 'Everything removed', raw: { str1: 'abba', str2: 'ba' }, why: 'Every letter of str1 is in str2, so the answer is the empty string.' },
    { name: 'Nothing removed', raw: { str1: 'cloud', str2: 'xyz' }, why: 'No letter is shared, so str1 comes back unchanged and every inner scan runs to the end.' },
    { name: 'Single letters', raw: { str1: 'q', str2: 'q' }, why: 'The smallest input: one letter, and it is removed.' },
    { name: 'Repeats in str2', raw: { str1: 'shelves', str2: 'eesse' }, why: 'str2 repeats e and s, which changes nothing: "hlv" is left.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'abcde' : 'abcdefghij';
    return { str1: randWord(rand, randInt(rand, 1, MAX_LEN), letters), str2: randWord(rand, randInt(rand, 1, 8), letters) };
  },
});
