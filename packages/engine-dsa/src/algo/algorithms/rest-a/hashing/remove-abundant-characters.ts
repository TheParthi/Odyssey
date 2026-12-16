import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const header = solveNote(
  'returns s with every letter that occurs k or more times removed, the other letters kept in order',
  's and k',
  'A plain function is enough: the work is counting letters and then filtering them.',
  'Cleaning text by dropping anything too frequent, such as filler symbols or noisy tokens.',
);

/** Indices of s whose letter occurs fewer than k times in the whole string. */
function keptIndices(s: string, k: number): number[] {
  const out: number[] = [];
  for (let p = 0; p < s.length; p++) if (s.split(s[p] ?? '').length - 1 < k) out.push(p);
  return out;
}

function lettersPic(s: string, k: number, i: unknown, j: unknown, out: unknown, judged: number): Viz {
  const kept = keptIndices(s, k).filter((p) => p < judged);
  const dropped = Array.from({ length: Math.min(judged, s.length) }, (_, p) => p).filter((p) => !kept.includes(p));
  const hot = [i, j].filter((p): p is number => typeof p === 'number' && p < s.length);
  return textViz([
    { label: 's', text: s, hot, done: kept, off: dropped },
    { label: 'out', text: typeof out === 'string' ? out : '' },
  ]);
}

export const removeAbundantCharacters = problem<In, string>({
  id: 'remove-abundant-characters',
  title: 'Remove Abundant Characters',
  source: restCredit(1078, 'Remove Abundant Characters', [tufPage('remove-abundant-characters', 'Remove Abundant Characters')]),
  family: 'hashing',
  catalogueIds: ['t1078'],
  fields: [
    { name: 's', label: 'Text s', hint: 'Lowercase letters a–z only, 1 to 12 of them.' },
    { name: 'k', label: 'Threshold k', hint: 'A whole number from 1 to 100. Letters seen k or more times are removed.' },
  ],
  limits: '1–12 lowercase letters; k from 1 to 100. (The original allows up to 100 letters; twelve keeps every count of the brute force visible.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, 100);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    const counts: Record<string, number> = {};
    for (const c of s) counts[c] = (counts[c] ?? 0) + 1;
    return s
      .split('')
      .filter((c) => (counts[c] ?? 0) < k)
      .join('');
  },
  format: (o) => (o === '' ? '(empty string)' : o),
  pic(v, input) {
    const i = v['i'];
    const judged = typeof v['out'] !== 'string' ? 0 : typeof i === 'number' ? i : input.s.length;
    return lettersPic(input.s, input.k, i, null, v['out'], judged);
  },
  brute: {
    name: 'Count each letter by scanning the whole string',
    idea: 'For every position, walk over the entire string and count how often that letter occurs. If the count is below k the letter stays, otherwise it is dropped. Easy to follow, but every letter costs a full scan, so the work grows with the square of the length.',
    watch: ['i', 'j', 'count', 'out'],
    pic(v, input) {
      const i = v['i'];
      return lettersPic(input.s, input.k, i, v['j'], v['out'], typeof i === 'number' ? i : input.s.length);
    },
    listing: `function solve({ s, k }) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    let count = 0;
    for (let j = 0; j < s.length; j++) {
      if (s[j] === s[i]) {
        count++;
      }
    }
    if (count < k) {
      out += s[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty string, out.', 'Surviving letters are appended to it in their original order.', 'let, because out grows each time a letter is kept.', 'Collecting letters in an array and joining them at the end avoids string copies.', 'Building a filtered string left to right.'),
      N(3, 'Visits each position i of s from left to right.', 'Every letter has to be judged: keep it or drop it.', 'i runs from 0 up to the last index of s.', 'Iterating over distinct letters only would lose the original order of positions.', 'The outer loop of a count-by-rescan solution.'),
      N(4, 'Resets the counter for the letter at position i.', 'Each position starts a brand new count of its own letter.', 'count is set to 0 before the inner scan.', 'Remembering counts between positions is exactly what the hash map version does.', 'Starting a fresh tally inside a nested loop.'),
      N(5, 'Walks over the whole string with j.', 'A letter can repeat both before and after i, so all positions are checked.', 'j runs from 0 to the last index, including i itself.', 'Starting j at i + 1 would miss copies that appear earlier.', 'Counting occurrences by a full linear scan.'),
      N(6, 'Checks whether position j holds the same letter as position i.', 'Only matching letters add to the count.', 'A strict comparison of two one-letter strings.', 'Comparing character codes would work the same, just less readably.', 'Matching items during a counting scan.'),
      N(7, 'Adds one to the count of this letter.', 'Another copy of the letter at i has been found.', 'The ++ operator raises count by one.', 'count += 1 is the same thing spelled out.', 'Tallying matches.'),
      N(10, 'Checks whether the letter occurs fewer than k times.', 'Letters with k or more copies are abundant and must vanish.', 'A strict less-than comparison with k.', 'Using <= k would also keep letters that occur exactly k times, which is wrong.', 'Applying a frequency threshold.'),
      N(11, 'Appends the letter to the answer.', 'It is rare enough to survive, and appending keeps the original order.', 'String concatenation with +=.', 'out.push on an array plus a final join would be faster for long strings.', 'Emitting a kept element of a filter.'),
      N(14, 'Returns the filtered string, which may be empty.', 'Every position has been judged by now.', 'out holds the kept letters in order.', 'Returning an array of letters would need the caller to join them.', 'The end of a filtering pass.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n positions scans all n letters again; only the answer string grows with n.' },
  },
  optimal: {
    name: 'Count once in a hash map, then filter',
    idea: 'One pass fills a map from letter to how many times it occurs. A second pass keeps a letter only when its stored count is below k. Each letter is touched twice, so the work is linear.',
    watch: ['i', 'freq', 'out'],
    listing: `function solve({ s, k }) {
  const freq = new Map();
  for (let i = 0; i < s.length; i++) {
    freq.set(s[i], (freq.get(s[i]) ?? 0) + 1);
  }
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (freq.get(s[i]) < k) {
      out += s[i];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map freq from letter to count.', 'The counts must be known before any letter can be judged.', 'new Map() starts with no entries.', 'An array of 26 counters indexed by letter code works equally well here.', 'Frequency counting with a hash map.'),
      N(3, 'Visits each position of s once to count it.', 'The whole string must be counted before filtering starts.', 'i runs from 0 to the last index.', 'A for...of loop over the letters reads the same but hides the index.', 'The counting pass of a two-pass solution.'),
      N(4, 'Adds one to the count stored for this letter.', 'freq must end up holding the total count of every letter.', 'get returns undefined for a new letter, and ?? 0 turns that into zero before adding one.', 'Checking freq.has first and setting 1 is longer but equivalent.', 'Incrementing a counter that may not exist yet.'),
      N(6, 'Starts the answer as an empty string, out.', 'Kept letters will be appended in their original order.', 'let, because out grows during the second pass.', 'An array joined at the end is the usual choice for long inputs.', 'Building a filtered string.'),
      N(7, 'Visits each position of s a second time.', 'Now every letter can be judged against its full count.', 'i runs from 0 to the last index again.', 'Looping over the map instead would lose the positions and their order.', 'The filtering pass of a two-pass solution.'),
      N(8, 'Checks whether this letter occurs fewer than k times in total.', 'Only letters below the threshold are allowed to stay.', 'A map lookup gives the count in constant time, compared with k.', 'Using <= would wrongly keep letters seen exactly k times.', 'Applying a frequency threshold.'),
      N(9, 'Appends the letter to the answer.', 'It survives the threshold, and appending preserves order.', 'String concatenation with +=.', 'Collecting into an array and joining is the faster habit for long text.', 'Emitting a kept element of a filter.'),
      N(12, 'Returns the filtered string, which may be empty.', 'Both passes are finished, so out is complete.', 'out holds the survivors in their original order.', 'Returning the removed letters instead would be a different question.', 'The end of a count-then-filter solution.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the n letters with constant-time map work; the map holds at most 26 letters (the answer itself takes O(n)).' },
  },
  teaching: {
    statement: 'You are given a string s of lowercase letters and a whole number k. A letter is "abundant" when it appears k or more times anywhere in s. Remove every copy of every abundant letter and return what is left, with the remaining letters in their original order. The result may be the empty string.',
    inputFormat: 's: a string of lowercase letters a–z. k: a positive whole number (the threshold).',
    outputFormat: 'One string: s with all abundant letters removed (possibly empty).',
    intuition: 'Whether a letter stays depends only on its total count in the whole string, not on where it sits. So count every letter first, then walk the string once more and keep the letters whose count is below k.',
    bruteForce: 'For each position, rescan the whole string to count its letter, then keep or drop it: O(n²) time.',
    optimal: 'Count all letters once into a hash map (or a 26-slot array), then filter in a second pass: O(n) time, O(1) extra memory for the counts.',
    edgeCases: ['A single letter with k = 1 → that letter occurs once, which is k or more, so the answer is empty.', 'k larger than the length → nothing can be abundant, so s comes back unchanged.', 'Every letter abundant → the empty string.', 'A letter occurring exactly k times is removed (k or more).'],
    mistakes: ['Removing letters that occur more than k times but keeping those that occur exactly k times.', 'Judging a letter by how many times it has been seen so far instead of its total count.', 'Removing only the extra copies instead of every copy of an abundant letter.'],
    hints: ['Does the decision for a letter depend on its position, or only on how often it appears overall?', 'What data structure tells you a letter\'s count in constant time?'],
    interview: 'Confirm "k or more" versus "more than k", and that all copies go. Mention the quadratic rescan, then the two-pass count-and-filter; note the count table is at most 26 entries.',
  },
  examples: [
    { name: 'One letter is abundant', raw: { s: 'cocoon', k: '3' }, why: 'o appears 3 times, which reaches k, so every o goes; c and n stay: "ccn".' },
    { name: 'Nothing reaches k', raw: { s: 'dream', k: '2' }, why: 'Every letter appears once, so the string comes back unchanged.' },
    { name: 'Smallest input, k = 1', raw: { s: 'q', k: '1' }, why: 'With k = 1 every letter is abundant; the answer is the empty string.' },
    { name: 'Two abundant letters', raw: { s: 'abbacdab', k: '2' }, why: 'a (3 times) and b (3 times) are removed, c and d (once each) stay: "cd".' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const s = randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdefg');
    const k = rand() < 0.8 ? randInt(rand, 1, 5) : randInt(rand, 1, 100);
    return { s, k: S(k) };
  },
});
