import type { Parsed } from '../../../types.js';
import { lower, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s: string;
  readonly p: string;
}

const MAXS = 12;
const MAXP = 6;

const header = solveNote(
  'returns every start index in s where a rearrangement of p begins',
  's and p',
  'A plain function is enough: both strings are only read and a list of indices comes back.',
  'Finding shuffled patterns: scrambled codes in a stream, matching bags of items in a log.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const span = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, k): number => from + k));

export const findAllAnagramsInAString = problem<In, number[]>({
  id: 'find-all-anagrams-in-a-string',
  title: 'Find All Anagrams in a String',
  source: xCredit('x018', 'Find All Anagrams in a String', [
    page('TakeUForward article: "Find All Anagrams in a String"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/find-all-anagrams-in-a-string'),
    doocs(438, 'Find All Anagrams in a String'),
    leetcode('find-all-anagrams-in-a-string', 438, 'Find All Anagrams in a String'),
  ]),
  family: 'string',
  catalogueIds: ['x018'],
  fields: [
    { name: 's', label: 'Text s', hint: `1 to ${S(MAXS)} lowercase letters a–z.` },
    { name: 'p', label: 'Pattern p', hint: `1 to ${S(MAXP)} lowercase letters a–z. It may be longer than s (then there is no match).` },
  ],
  limits: `s has 1–${S(MAXS)} and p has 1–${S(MAXP)} lowercase letters. (The original allows both up to 30,000 letters; short strings keep every window visible.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAXS);
    if (!s.ok) return s;
    const p = lower(raw['p'], 'p', MAXP);
    if (!p.ok) return p;
    return { ok: true, input: { s: s.input, p: p.input } };
  },
  oracle({ s, p }) {
    const out: number[] = [];
    const countIn = (t: string, c: string): number => [...t].filter((x) => x === c).length;
    for (let start = 0; start + p.length <= s.length; start++) {
      const win = s.slice(start, start + p.length);
      if ([...new Set(p + win)].every((c) => countIn(win, c) === countIn(p, c))) out.push(start);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const i = at(v['i']);
    const m = input.p.length;
    const res = Array.isArray(v['res']) ? (v['res'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const hot = i === null || i >= input.s.length ? [] : span(Math.max(0, i - m + 1), i);
    const done = res.flatMap((r) => span(r, r + m - 1)).filter((x) => !hot.includes(x));
    return textViz([
      { label: 's (window highlighted)', text: input.s, hot, done },
      { label: 'p', text: input.p },
    ], 'current window (on) and found anagrams (done)');
  },
  brute: {
    name: 'Sort every window and compare',
    idea: 'Two strings are anagrams exactly when their sorted letters are the same. Sort p once; then for every window of length |p| in s, sort its letters and compare. Each window costs a sort of m letters.',
    watch: ['target', 'res', 'i', 'win'],
    pic(v, input) {
      const i = at(v['i']);
      const m = input.p.length;
      const hot = i === null || i + m > input.s.length ? [] : span(i, i + m - 1);
      const rawWin = v['win'];
      const rawTarget = v['target'];
      const win = typeof rawWin === 'string' ? rawWin : '';
      const target = typeof rawTarget === 'string' ? rawTarget : '';
      return textViz([
        { label: 's (window highlighted)', text: input.s, hot },
        { label: 'sorted window', text: win },
        { label: 'sorted p', text: target },
      ], 'the window and the two sorted forms');
    },
    listing: `function solve({ s, p }) {
  const target = p.split('').sort().join('');
  const res = [];
  for (let i = 0; i + p.length <= s.length; i++) {
    const win = s.slice(i, i + p.length).split('').sort().join('');
    if (win === target) {
      res.push(i);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Sorts the letters of p into target.', 'Every anagram of p sorts to this same string.', 'split, sort and join make a canonical form.', 'A 26-letter count is another canonical form, without sorting.', 'Comparing collections that ignore order.'),
      N(3, 'Starts an empty list res for the answers.', 'Each matching start index is added in increasing order.', 'An array of indices.', 'Counting matches would lose their positions.', 'Collecting all matches of a scan.'),
      N(4, 'Visits each start i that leaves room for |p| letters.', 'An anagram of p has exactly |p| letters, so only windows of that length count.', 'i + p.length <= s.length keeps the window inside s; no pass runs if p is longer than s.', 'i < s.length would make short windows at the end.', 'Enumerating fixed-length windows.'),
      N(5, 'Sorts the letters of the window starting at i.', 'The window is an anagram of p exactly when its sorted form equals target.', 'slice takes the window; split, sort and join make its canonical form.', 'Counting letters per window avoids the sort, at O(26) per window.', 'Canonicalising a candidate before comparing.'),
      N(6, 'Compares the sorted window with sorted p.', 'Equal sorted forms mean the same letters, same counts.', 'Plain string equality.', 'Comparing unsorted strings would only find exact copies of p.', 'Testing a candidate against a canonical form.'),
      N(7, 'Records start index i as an answer.', 'The window starting here is an anagram of p.', 'push keeps the indices in increasing order.', 'Recording the window text would not give the asked-for positions.', 'Collecting a match.'),
      N(10, 'Returns every start index found.', 'All windows have been checked.', 'res is empty when there is no anagram (or p is longer than s).', 'Returning only the first index answers a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O((n - m + 1) · m log m)', space: 'O(m)', reason: 'Each of the n - m + 1 windows is copied and sorted, m log m work apiece; the window copy and sorted p take O(m) memory (the answer list aside).' },
  },
  optimal: {
    name: 'Slide a window with a letter-count balance',
    idea: 'Keep one count per letter: +1 for each letter of p, -1 for each letter in the current window of s. The window is an anagram exactly when all 26 counts are zero. Sliding the window one step changes just two counts.',
    watch: ['res', 'm', 'cnt', 'i'],
    listing: `function solve({ s, p }) {
  const res = [];
  const m = p.length;
  const cnt = new Array(26).fill(0);
  for (let i = 0; i < m; i++) {
    cnt[p.charCodeAt(i) - 97]++;
  }
  for (let i = 0; i < s.length; i++) {
    cnt[s.charCodeAt(i) - 97]--;
    if (i >= m) {
      cnt[s.charCodeAt(i - m) - 97]++;
    }
    if (i >= m - 1 && cnt.every((c) => c === 0)) {
      res.push(i - m + 1);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list res for the answers.', 'Start indices are added as their windows match.', 'An array of indices, filled in increasing order.', 'A Set is unnecessary: each start is found once.', 'Collecting all matches of a scan.'),
      N(3, 'Stores the pattern length m.', 'Every window has exactly m letters.', 'p.length, read once.', 'Writing p.length everywhere is the same but longer.', 'Fixing the window size of a sliding window.'),
      N(4, 'Makes 26 letter counters, all zero.', 'cnt[c] will be (count in p) minus (count in the window).', 'One slot per lowercase letter, index = code - 97.', 'Two separate count arrays compared each step work too.', 'Frequency balance over a small alphabet.'),
      N(5, 'Visits each letter of p.', 'p\'s letters set what the window must contain.', 'i runs from 0 to m - 1.', 'for...of over p is equally fine.', 'Building a frequency table.'),
      N(6, 'Adds one to the counter of p\'s letter.', 'The window must supply one of this letter for each one in p.', 'charCodeAt(i) - 97 turns a..z into 0..25.', 'A Map from letter to count is slower and needs deletions.', 'Building a frequency table.'),
      N(8, 'Moves the right edge of the window to index i.', 'Each step lets letter s[i] enter the window.', 'i runs over all of s.', 'Two nested loops would recount each window from scratch.', 'The loop of a fixed-size sliding window.'),
      N(9, 'Subtracts one for the letter entering, s[i].', 'The window now holds one more of this letter.', 'Counter of s[i] goes down by one.', 'Keeping a separate window count would need comparing two arrays.', 'Updating a frequency balance as a window grows.'),
      N(10, 'Checks whether the window has grown past m letters.', 'Then the letter m places back must leave.', 'i >= m means index i - m is now outside the window.', 'Checking i > m would keep one letter too many.', 'Keeping a window at a fixed size.'),
      N(11, 'Adds one back for the letter leaving, s[i - m].', 'That letter is no longer in the window.', 'Counter of s[i - m] goes up by one.', 'Rebuilding the counts for the new window costs O(m).', 'Shrinking a sliding window from the left.'),
      N(13, 'Checks for a full window with every counter at zero.', 'All zeros means the window holds exactly p\'s letters.', 'i >= m - 1 ensures the window has m letters; every checks the 26 counters.', 'A running count of non-zero counters makes this O(1) instead of O(26).', 'Testing a frequency balance.'),
      N(14, 'Records the window\'s start, i - m + 1.', 'The window ending at i starts m - 1 places earlier.', 'push keeps the starts in increasing order.', 'Pushing i would give end positions, not starts.', 'Collecting a match.'),
      N(17, 'Returns every start index found.', 'Every window of s has been checked once.', 'res is empty when there is no anagram or p is longer than s.', 'Returning a count would lose the positions.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each letter of s enters and leaves the window once, and the zero check reads a fixed 26 counters; the counter array has 26 slots whatever the input (the answer list aside).' },
  },
  teaching: {
    statement: 'Given a text s and a short pattern p, both lowercase, find every place in s where a block of |p| consecutive letters uses exactly the letters of p, each the same number of times, in any order. Return the starting positions in increasing order.',
    inputFormat: 's: lowercase letters (the text). p: lowercase letters (the pattern).',
    outputFormat: 'A list of start indices (0-based), smallest first; [] if there are none.',
    intuition: 'Only windows of length |p| can match. Neighbouring windows differ by one letter in and one letter out, so a table of letter counts can be updated in O(1) per slide instead of being rebuilt.',
    bruteForce: 'Sort p; for each window of s sort its letters and compare: O((n - m + 1) · m log m). Counting letters per window instead of sorting gives O((n - m + 1) · m).',
    optimal: 'Keep a 26-slot balance (p\'s counts minus the window\'s); slide the window, adjusting two slots per step, and record a start whenever all slots are zero: O(n) time (O(26·n) with a full zero check), O(1) memory.',
    edgeCases: ['p longer than s: no window fits, the answer is [].', 'One-letter s and p: a match only if the letters are equal.', 'Overlapping matches (s = "aaaa", p = "aa") are all reported.', 'p made of one repeated letter: counts, not just letter sets, must match.'],
    mistakes: ['Comparing letter sets instead of counts, so "aab" matches "abb".', 'Recording the window end i instead of its start i - m + 1.', 'Checking the window before it has m letters.', 'Rebuilding the counts for each window, which is the slow version.'],
    hints: ['What do all anagrams of p have in common?', 'How does the content of the window change when it moves one place right?'],
    interview: 'Clarify that only lowercase letters appear and the output order. Give the sort-each-window baseline, then the 26-counter sliding window; mention a "number of matching counters" variable to make each step O(1). The same skeleton solves "Permutation in String".',
  },
  examples: [
    { name: 'Three scattered matches', raw: { s: 'tabbatcabt', p: 'tab' }, why: 'Anagrams of "tab" start at 0 ("tab"), 3 ("bat") and 7 ("abt"); the windows in between share letters with p but miss one.' },
    { name: 'Counts matter, matches overlap', raw: { s: 'aabba', p: 'abb' }, why: '"aab" has the right letters but the wrong counts; starts 1 ("abb") and 2 ("bba") both match and overlap.' },
    { name: 'Pattern longer than text', raw: { s: 'ab', p: 'abc' }, why: 'No window of length 3 fits in "ab", so the answer is [].' },
    { name: 'One letter each', raw: { s: 'z', p: 'z' }, why: 'The smallest input: one one-letter window, which matches.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const word = (len: number): string => {
      let t = '';
      for (let c = 0; c < len; c++) t += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
      return t;
    };
    const s = word(randInt(rand, 1, rand() < 0.3 ? 4 : MAXS));
    const p = word(randInt(rand, 1, rand() < 0.7 ? 3 : MAXP));
    return { s, p };
  },
});
