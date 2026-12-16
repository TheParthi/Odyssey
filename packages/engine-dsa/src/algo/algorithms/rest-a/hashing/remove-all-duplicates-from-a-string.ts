import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns s with every letter kept only where it first appears, later repeats dropped, order unchanged',
  's',
  'A plain function is enough: one pass over the letters builds the answer.',
  'Cleaning a sequence of tags, IDs or keystrokes so each appears once, in first-seen order.',
);

/** Indices of s before `upTo` that are the first appearance of their letter. */
function firstSeen(s: string, upTo: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < Math.min(upTo, s.length); k++) if (s.indexOf(s[k] ?? '') === k) out.push(k);
  return out;
}

function lettersPic(s: string, i: unknown, j: unknown, out: unknown): Viz {
  const at = typeof i === 'number' ? i : s.length;
  const kept = firstSeen(s, at);
  const dropped = Array.from({ length: Math.min(at, s.length) }, (_, k) => k).filter((k) => !kept.includes(k));
  const hot = [at, ...(typeof j === 'number' ? [j] : [])].filter((k) => k < s.length);
  return textViz([
    { label: 's', text: s, hot, done: kept, off: dropped },
    { label: 'out', text: typeof out === 'string' ? out : '' },
  ]);
}

export const removeAllDuplicatesFromAString = problem<In, string>({
  id: 'remove-all-duplicates-from-a-string',
  title: 'Remove All Duplicates from a String',
  source: restCredit(1023, 'Remove All Duplicates from a String', [tufPage('remove-all-duplicates-from-a-string', 'Remove All Duplicates from a String')]),
  family: 'hashing',
  catalogueIds: ['t1023'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z only, 1 to 12 of them.' }],
  limits: '1–12 lowercase letters. (The original allows up to 100,000; twelve keeps every comparison of the brute force visible.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    return [...new Set(s.split(''))].join('');
  },
  format: (o) => o,
  pic(v, input) {
    return lettersPic(input.s, v['i'], null, v['out']);
  },
  brute: {
    name: 'Look back for an earlier copy',
    idea: 'For each letter, scan every letter before it. If the same letter appeared earlier, this one is a repeat and is skipped; otherwise it is the first appearance and goes into the answer. Simple, but each letter may look back over all the earlier ones: quadratic work.',
    watch: ['i', 'j', 'dup', 'out'],
    pic(v, input) {
      return lettersPic(input.s, v['i'], v['j'], v['out']);
    },
    listing: `function solve({ s }) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    let dup = false;
    for (let j = 0; j < i; j++) {
      if (s[j] === s[i]) {
        dup = true;
        break;
      }
    }
    if (!dup) {
      out += s[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string, out.', 'Kept letters are appended to it in the order they are met.', 'let, because out grows as letters are added.', 'Collecting letters in an array and joining at the end avoids repeated string copies.', 'Building a result string left to right.'),
      N(3, 'Visits each position i of s from left to right.', 'Each letter must be judged once: first appearance or repeat.', 'i runs from 0 to the last index.', 'Going right to left would keep last appearances instead of first ones.', 'The outer loop of a look-back scan.'),
      N(4, 'Assumes the letter at i is not a repeat yet.', 'The inner scan below sets dup only if it finds an earlier copy.', 'A boolean flag reset for every i.', 'Using indexOf(s[i]) < i answers the same question in one call.', 'A "found" flag around a search loop.'),
      N(5, 'Scans every position j before i.', 'An earlier copy can only be to the left of i.', 'j runs from 0 up to i - 1, so the letter is never compared with itself.', 'Scanning only the answer so far (out) would be shorter, but still linear per letter.', 'The inner loop of an all-earlier-pairs check.'),
      N(6, 'Checks whether the letter at j equals the letter at i.', 'A match means s[i] already appeared, so it is a repeat.', 'Compares two one-letter strings with ===.', 'Comparing character codes gives the same result.', 'A linear search for a value.'),
      N(7, 'Marks the letter at i as a repeat.', 'One earlier copy is enough to drop it.', 'dup becomes true.', 'Counting copies is unnecessary; existence is all that matters.', 'Setting a found flag.'),
      N(8, 'Stops the inner scan.', 'Once a copy is found, the remaining earlier letters cannot change the verdict.', 'break leaves only the inner loop.', 'Letting the scan finish gives the same answer with more work.', 'Ending a search early on the first hit.'),
      N(11, 'Checks whether the letter at i is a first appearance.', 'Only first appearances belong in the answer.', '!dup is true when the inner scan found no earlier copy.', 'An else branch on the search result would read the same way.', 'Acting on the result of a search.'),
      N(12, 'Appends the letter to out.', 'It is the first time this letter appears, so it is kept in its place.', '+= adds one character to the end of out.', 'Pushing to an array and joining at the end is faster for long strings.', 'Building a result string left to right.'),
      N(15, 'Returns the letters that were kept.', 'Every position has been judged, so out is the answer.', 'out holds each distinct letter once, in first-seen order.', 'Returning the count of kept letters would be a different question.', 'Handing back the built string.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each letter may scan all the letters before it, about n²/2 comparisons; besides the answer only two indices and a flag are kept.' },
  },
  optimal: {
    name: 'Remember the letters already kept',
    idea: 'Keep a set of letters already seen. Walk the string once: a letter not in the set is a first appearance, so add it to the set and to the answer; a letter already in the set is a repeat and is skipped. Each letter costs one set lookup.',
    watch: ['i', 'ch', 'seen', 'out'],
    listing: `function solve({ s }) {
  const seen = new Set();
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!seen.has(ch)) {
      seen.add(ch);
      out += ch;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates seen, an empty set of letters met so far.', 'Asking "was this letter already kept?" must be instant, not a scan.', 'A Set answers has() in constant time on average.', 'A 26-slot boolean array indexed by letter does the same with a fixed size.', 'Remembering what has been seen during a single pass.'),
      N(3, 'Starts the answer as an empty string, out.', 'Kept letters are appended in the order they are met.', 'let, because out grows as letters are added.', 'Collecting letters in an array and joining at the end is the alternative.', 'Building a result string left to right.'),
      N(4, 'Visits each position i of s from left to right.', 'Left to right means the first appearance of each letter is the one met first.', 'i runs from 0 to the last index.', 'for (const ch of s) visits the same letters without an index.', 'The single pass of a hashing solution.'),
      N(5, 'Reads the letter at i into ch.', 'The same letter is looked up, stored and appended, so naming it once is clearer.', 'ch = s[i], a one-letter string.', 'Writing s[i] three times works too.', 'Naming the current element of a scan.'),
      N(6, 'Checks whether ch has not been seen before.', 'Only a first appearance is kept.', '!seen.has(ch) is true for a new letter.', 'Comparing the set\'s size before and after add() is an indirect way to ask the same thing.', 'A membership test in a hash set.'),
      N(7, 'Adds ch to seen.', 'Any later copy of ch must now be recognised as a repeat.', 'Set.add stores the letter.', 'Marking a boolean array slot is the fixed-size alternative.', 'Recording an item as seen.'),
      N(8, 'Appends ch to out.', 'This is the letter\'s first appearance, so it is kept in its place.', '+= adds one character to the end of out.', 'An array of kept letters joined at the end is faster for very long strings.', 'Building a result string left to right.'),
      N(11, 'Returns the letters that were kept.', 'Every letter has been checked once, so out is the answer.', 'out holds each distinct letter once, in first-seen order.', 'Joining the set would also work, since a Set keeps insertion order.', 'Handing back the built string.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with a constant-time set lookup per letter; the set never holds more than 26 letters, so its size does not grow with n.' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters, remove every repeated letter so that each letter appears only once. Keep each letter at the place where it first appears, and keep the surviving letters in their original order.',
    inputFormat: 's: a string of 1 or more lowercase letters a–z.',
    outputFormat: 'The string made of the first appearance of each letter, in order.',
    intuition: 'Walking left to right, the first time you meet a letter is exactly the copy to keep. So the only question per letter is "have I met this one before?", and a set answers that instantly.',
    bruteForce: 'For each letter, scan all earlier letters for a copy; keep it only if none is found. O(n²) time, O(1) extra memory.',
    optimal: 'One pass with a set (or 26 booleans) of letters already kept. O(n) time; the set holds at most 26 letters.',
    edgeCases: ['A single letter → it is returned unchanged.', 'All letters the same, such as "aaaa" → just "a".', 'No repeats at all → the string comes back unchanged.', 'Repeats far apart, such as "abca" → the last a is dropped even though it is not next to the first.'],
    mistakes: ['Removing only adjacent repeats; this problem removes every later copy wherever it is.', 'Keeping the last appearance instead of the first (scanning right to left).', 'Sorting the letters, which loses the original order.'],
    hints: ['Which copy of a repeated letter survives: the first or the last?', 'What do you need to remember about the letters already passed to judge the next one instantly?'],
    interview: 'Confirm that all repeats go (not only neighbours) and that first appearances are kept in order. Give the O(n²) look-back, then the set version, and note the set is bounded by the 26-letter alphabet, so the extra memory is constant.',
  },
  examples: [
    { name: 'Repeats far apart', raw: { s: 'banana' }, why: 'Only b, a and n survive, at their first places: "ban".' },
    { name: 'No repeats', raw: { s: 'world' }, why: 'Every letter is a first appearance, so the string comes back unchanged.' },
    { name: 'A single letter', raw: { s: 'q' }, why: 'The smallest input: nothing to compare, the letter is kept.' },
    { name: 'All the same letter', raw: { s: 'zzzz' }, why: 'Every copy after the first is dropped: "z".' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 12);
    const letters = rand() < 0.5 ? 'abc' : 'abcdefghij';
    return { s: randWord(rand, len, letters) };
  },
});

