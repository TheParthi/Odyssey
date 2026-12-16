import type { Parsed, Viz } from '../../../types.js';
import { hashViz, lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns the letters that occur exactly once in s, in the order they first appear, joined by commas',
  's',
  'A plain function fits: one string goes in and one string comes out.',
  'Finding one-off symbols: a letter typed only once, a tag used by a single record.',
);

/** Brute force: the letter being judged (i) and the letter it is compared with (j). */
function scanPic(v: Vars, input: In): Viz {
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
  if (typeof v['j'] === 'number' && v['j'] < input.s.length) hot.push(v['j']);
  const out = Array.isArray(v['out']) ? (v['out'] as string[]).join('') : '';
  return textViz(
    [
      { label: 's', text: input.s, hot },
      { label: 'out', text: out },
    ],
    'the letter being judged (i) and the letter compared with it (j) are lit',
  );
}

/** Optimal: each position shows how often its letter has been counted so far; the table is the count map. */
function countPic(v: Vars, input: In): Viz {
  const freq = v['freq'] instanceof Map ? (v['freq'] as Map<string, number>) : new Map<string, number>();
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
  const values = input.s.split('').map((c) => freq.get(c) ?? 0);
  const hot = i === null ? null : (input.s[i] ?? null);
  const base = hashViz(values, freq, i, hot, hot === null ? null : freq.has(hot));
  if (base.kind !== 'hash') return base;
  const out = Array.isArray(v['out']) ? (v['out'] as string[]).join(',') : '';
  return { ...base, table: [...base.table, { key: 'answer so far', value: out === '' ? '(none)' : out }] };
}

export const findNonRepeatingCharactersInAString = problem<In, string>({
  id: 'find-non-repeating-characters-in-a-string',
  title: 'Find Non-Repeating Characters in a String',
  source: restCredit(935, 'Find Non-Repeating Characters in a String', [
    tufPage('find-non-repeating-characters-in-a-string', 'Find Non-Repeating Characters in a String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0935'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 100,000 letters; twelve keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['s'], 's', MAX_LEN);
    if (!a.ok) return a;
    return { ok: true, input: { s: a.input } };
  },
  oracle({ s }) {
    return s
      .split('')
      .filter((c) => s.indexOf(c) === s.lastIndexOf(c))
      .join(',');
  },
  format: (o) => JSON.stringify(o),
  pic: countPic,
  brute: {
    name: 'Count each letter by rescanning',
    idea: 'For every position, walk the whole string again and count how many letters equal it. A count of exactly one means the letter never repeats, so it joins the answer. Simple, but every letter costs a full pass.',
    watch: ['i', 'j', 'count', 'out'],
    pic: scanPic,
    listing: `function solve({ s }) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let count = 0;
    for (let j = 0; j < s.length; j++) {
      if (s[j] === s[i]) {
        count++;
      }
    }
    if (count === 1) {
      out.push(s[i]);
    }
  }
  return out.join(',');
}`,
    notes: [
      header,
      N(2, 'Starts the list of single letters out empty.', 'Letters are added one at a time as each proves to occur only once.', 'An empty array literal, filled with push and joined at the end.', 'Building the comma string directly would need care about the first comma.', 'Collecting results from a scan.'),
      N(3, 'Picks the letter at position i to judge.', 'Any position may hold a letter that appears only once, so each is checked.', 'i runs over every index from 0 to the last.', 'Judging each distinct letter once would need a record of the ones already judged.', 'The outer loop of a compare-with-everyone search.'),
      N(4, 'Resets the counter for the letter at i.', 'Each judged letter needs its own fresh count of copies.', 'count starts at 0 and the inner loop raises it.', 'Stopping as soon as a second copy turns up would be faster; the full count is clearer.', 'Counting matches inside a nested loop.'),
      N(5, 'Walks over the whole string with j.', 'A copy may sit before or after i, so every position has to be looked at.', 'j runs from 0 to the last index, including i itself.', 'Starting j at i + 1 would miss copies that came earlier.', 'The inner loop of an all-pairs comparison.'),
      N(6, 'Checks whether the letter at j is the same letter as at i.', 'Only equal letters add to the count.', 'A strict equality test between two one-letter strings.', 'Comparing char codes works too but reads worse.', 'Testing a candidate match.'),
      N(7, 'Adds one to the count of this letter.', 'Another copy (or the letter itself) was found.', 'The ++ operator raises count by one.', 'A full table of counts would remember them across positions.', 'Tallying matches.'),
      N(10, 'Checks whether the letter occurred exactly once.', 'The count includes the letter itself, so 1 means there is no other copy.', 'A single comparison with 1.', 'count < 2 says the same thing in another way.', 'Deciding membership from a tally.'),
      N(11, 'Adds the single letter to the answer list.', 'It has no copy anywhere in the string.', 'push appends it, so the answer keeps the order of s.', 'Pushing the index would answer a different question.', 'Recording a confirmed result.'),
      N(14, 'Returns the single letters joined by commas.', 'Every position has been judged, and the expected answer is one comma-separated string.', 'join(\',\') puts a comma between letters and gives "" when the list is empty.', 'Returning the array would need the caller to format it.', 'Turning a list of results into the required text form.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(R)', reason: 'Each of the n positions triggers a full pass of n steps; besides a counter only the R answer letters are kept.' },
  },
  optimal: {
    name: 'Count once, then read the counts in order',
    idea: 'First pass: count every letter in a map. Second pass: walk the string again in order and keep each letter whose count is exactly one. Two straight passes replace the n passes of the brute force.',
    watch: ['i', 'freq', 'out'],
    listing: `function solve({ s }) {
  const freq = new Map();
  for (let i = 0; i < s.length; i++) {
    freq.set(s[i], (freq.get(s[i]) ?? 0) + 1);
  }
  const out = [];
  for (let i = 0; i < s.length; i++) {
    if (freq.get(s[i]) === 1) {
      out.push(s[i]);
    }
  }
  return out.join(',');
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from letter to how many times it occurs.', 'One lookup in the map replaces a whole rescan of the string.', 'new Map() starts empty; keys are added the first time a letter is seen.', 'An array of 26 counts indexed by char code works just as well for a–z.', 'Building a frequency table before answering questions about it.'),
      N(3, 'Walks over every position of s for the counting pass.', 'Every letter has to be counted before any letter can be judged.', 'i runs from 0 to the last index.', 'for (const ch of s) reads the same letters; the index keeps the picture pointing at the cell.', 'The first pass of a count-then-use solution.'),
      N(4, 'Adds one to the count of the letter at i.', 'After this pass the map holds the full count of every letter.', 'get returns undefined for a new letter, ?? turns that into 0, then 1 is added and set stores it.', 'An if (!freq.has(...)) branch says the same in three lines.', 'Updating a frequency table.'),
      N(6, 'Starts the list of single letters out empty.', 'The second pass will fill it in string order.', 'An empty array literal, joined at the end.', 'Collecting the letters into a string directly would need comma handling.', 'Collecting results from a scan.'),
      N(7, 'Walks over s again from the start.', 'The answer must follow the order in which letters first appear, which is string order.', 'i runs from 0 to the last index a second time.', 'Walking the map instead gives insertion order too, but only because Map keeps it; the string order is the plain rule.', 'The second pass of a count-then-use solution.'),
      N(8, 'Checks whether the letter at i has a total count of one.', 'Only letters that never repeat belong in the answer.', 'One map lookup and one comparison, both constant time.', 'Testing count < 2 is equivalent here.', 'Answering a question with a prebuilt table.'),
      N(9, 'Adds the single letter to the answer list.', 'Its total count is one, so it appears nowhere else.', 'push appends it, keeping first-appearance order.', 'A letter with count one appears once, so it cannot be pushed twice.', 'Recording a confirmed result.'),
      N(12, 'Returns the single letters joined by commas.', 'Both passes are done, and the expected answer is one comma-separated string.', 'join(\',\') gives "" when no letter is single.', 'Returning the array would leave the formatting to the caller.', 'Turning a list of results into the required text form.'),
    ],
    complexity: { time: 'O(N)', space: 'O(D + R)', reason: 'Two passes of N steps with constant-time map work; the map holds D distinct letters (at most 26) and the answer R letters.' },
  },
  teaching: {
    statement: 'You are given a word made of lowercase letters. List every letter that appears in it exactly once, in the order those letters show up, separated by commas. If every letter repeats, return an empty string.',
    inputFormat: 's: a string of lowercase letters a–z, at least one letter long.',
    outputFormat: 'One string: the letters that occur once, joined by commas with no spaces; empty when there are none.',
    intuition: 'Whether a letter repeats depends on the whole string, not just what came before it. So count everything first, then walk the string a second time and keep the letters whose total is one; walking the string keeps the required order for free.',
    bruteForce: 'For each position, rescan the whole string to count its letter: O(n²) time, almost no extra memory.',
    optimal: 'Count all letters in a map in one pass, then make a second pass in string order keeping letters with count one: O(N) time, O(D + R) memory.',
    edgeCases: ['A single letter → it occurs once, so the answer is that letter.', 'Every letter repeats → the answer is the empty string.', 'A letter seen three times is still "repeating" and must be left out.', 'Very long strings (up to 100,000 letters) make the O(n²) rescan too slow.'],
    mistakes: ['Deciding on the fly in one pass: a letter that looks single at position i may repeat later.', 'Printing the letters in alphabetical order instead of the order they first appear.', 'Adding a trailing comma, or spaces after the commas.'],
    hints: ['Can you tell whether the first letter repeats without looking at the rest of the string?', 'What if you knew the total count of every letter before you started deciding?'],
    interview: 'Ask about the order of the output and what to return when nothing qualifies. Give the O(n²) rescan, then the two-pass count; mention that a 26-slot array is enough for lowercase letters.',
  },
  examples: [
    { name: 'Mixed singles and repeats', raw: { s: 'parrotfeed' }, why: 'r and e repeat; the other six letters are single and must come out in string order: p,a,o,t,f,d.' },
    { name: 'A letter seen three times', raw: { s: 'bookkeeper' }, why: 'e appears three times, o and k twice; only b, p and r are single.' },
    { name: 'Everything repeats', raw: { s: 'abab' }, why: 'No single letter exists, so the answer is the empty string.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: the only letter occurs once.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const letters = rand() < 0.5 ? 'abcd' : 'abcdefghij';
    return { s: randWord(rand, n, letters) };
  },
});
