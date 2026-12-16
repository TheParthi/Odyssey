import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const MAX_LEN = 12;
const MAX_K = 15;

const header = solveNote(
  'counts the substrings of length k whose letters are all different',
  's and k',
  'A plain function fits: a string and a number go in and one count comes out.',
  'Scanning a stream for stretches with no repeats, such as unique-symbol windows in codes or logs.',
);

/** The string with the current window settled and the newest letter lit. */
function draw(v: Vars, input: In): Viz {
  const n = input.s.length;
  let lo = -1;
  let hi = -1;
  let hot = -1;
  if (typeof v['left'] === 'number' && typeof v['right'] === 'number') {
    lo = v['left'];
    hi = v['right'];
    hot = v['right'];
  } else if (typeof v['i'] === 'number') {
    lo = v['i'];
    hi = v['i'] + input.k - 1;
    hot = typeof v['j'] === 'number' ? v['j'] : -1;
  }
  const done: number[] = [];
  for (let c = Math.max(0, lo); c <= Math.min(hi, n - 1); c++) if (c !== hot) done.push(c);
  return textViz([{ label: 's', text: input.s, hot: hot >= 0 && hot < n ? [hot] : [], done }], 'the window is settled; the letter being added is lit');
}

export const findKLengthSubstringsWithNoRepeatedCharacters = problem<In, number>({
  id: 'find-k-length-substrings-with-no-repeated-characters',
  title: 'Find K-Length Substrings With No Repeated Characters',
  source: restCredit(579, 'Find K-Length Substrings With No Repeated Characters', [
    tufPage('find-k-length-substrings-with-no-repeated-characters', 'Find K-Length Substrings With No Repeated Characters'),
    doocs(1100, 'Find K-Length Substrings With No Repeated Characters'),
    leetcode('find-k-length-substrings-with-no-repeated-characters', 1100, 'Find K-Length Substrings With No Repeated Characters'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0579'],
  fields: [
    { name: 's', label: 'String s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'k', label: 'Length k', hint: `A whole number from 1 to ${S(MAX_K)}. It may be longer than s (the answer is then 0).` },
  ],
  limits: `s has 1–${S(MAX_LEN)} lowercase letters; k from 1 to ${S(MAX_K)}. (The original allows 10⁴ for both.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    let total = 0;
    for (let start = 0; start + k <= s.length; start++) {
      if (!/(.).*\1/.test(s.slice(start, start + k))) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Check every window with a fresh set',
    idea: 'For every starting index, put the next k letters into an empty set; the window has no repeats exactly when the set ends up with k letters. Simple, but neighbouring windows share k - 1 letters that are re-read every time, so the work is n·k.',
    watch: ['i', 'j', 'seen', 'ans'],
    listing: `function solve({ s, k }) {
  let ans = 0;
  for (let i = 0; i + k <= s.length; i++) {
    const seen = new Set();
    for (let j = i; j < i + k; j++) {
      seen.add(s[j]);
    }
    if (seen.size === k) {
      ans++;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer ans at 0.', 'No window has been counted yet.', 'ans grows by one per window with all-different letters.', 'Collecting the windows in a list would also allow printing them.', 'A running count of qualifying items.'),
      N(3, 'Picks each start index i that leaves room for k letters.', 'Every substring of length k starts at one of these indices.', 'The test i + k <= s.length stops before a window would run off the end; with k longer than s it never runs.', 'Looping to s.length and checking inside would test windows that are too short.', 'Enumerating fixed-length windows.'),
      N(4, 'Starts an empty set seen for this window.', 'Each window is judged on its own letters only.', 'A new Set per window, so nothing carries over.', 'A 26-slot array of flags works too and avoids hashing.', 'Detecting repeats with a set.'),
      N(5, 'Walks the k positions j of the window.', 'Every letter of the window must be put into the set.', 'j runs from i to i + k - 1.', 'Building the set from s.slice(i, i + k) does the same in one call.', 'Reading one window letter by letter.'),
      N(6, 'Adds the letter at j to seen.', 'A repeated letter is not added twice, so repeats show up as a smaller set.', 'Set.add ignores letters already present.', 'Stopping at the first repeat would save time but needs a check here.', 'Collecting distinct values.'),
      N(8, 'Checks whether the window had k different letters.', 'Only then are all its letters distinct.', 'seen.size counts the distinct letters.', 'Counting repeats during the inner loop says the same thing another way.', 'Judging a window after reading it.'),
      N(9, 'Counts this window.', 'It has no repeated letter.', 'ans grows by one.', 'Recording i as well would let the windows be listed.', 'Tallying qualifying items.'),
      N(12, 'Returns how many windows qualified.', 'Every start index has been tried.', 'ans is 0 when k is longer than s or every window repeats a letter.', 'Returning the windows themselves would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'About n - k + 1 windows are read, each letter by letter, and one set holds at most k letters at a time.' },
  },
  optimal: {
    name: 'Sliding window with letter counts',
    idea: 'Grow a window one letter at a time on the right. Whenever the new letter appears twice, or the window grows past k, drop letters from the left until neither is true. The window then always has distinct letters, so each time its length is exactly k it is one more answer. Every letter enters and leaves once.',
    watch: ['left', 'right', 'count', 'ans'],
    listing: `function solve({ s, k }) {
  const count = new Map();
  let left = 0;
  let ans = 0;
  for (let right = 0; right < s.length; right++) {
    count.set(s[right], (count.get(s[right]) ?? 0) + 1);
    while (count.get(s[right]) > 1 || right - left + 1 > k) {
      count.set(s[left], count.get(s[left]) - 1);
      if (count.get(s[left]) === 0) {
        count.delete(s[left]);
      }
      left++;
    }
    if (right - left + 1 === k) {
      ans++;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts count, a map from letter to how often it is in the window.', 'The window must know at once whether a letter is already inside.', 'A Map keyed by letter; missing letters count as 0.', 'A 26-slot array of counts works equally well for lowercase letters.', 'Keeping a sliding window\'s contents in a hash map.'),
      N(3, 'Puts the left edge of the window at 0.', 'The window starts empty at the beginning of s.', 'left only ever moves right.', 'Recomputing the window from scratch for each right end is the brute force.', 'Opening a sliding window.'),
      N(4, 'Starts the answer ans at 0.', 'No window has been counted yet.', 'ans grows by one per qualifying window.', 'Collecting the windows in a list would also allow printing them.', 'A running count of qualifying items.'),
      N(5, 'Moves the right edge over every index of s.', 'Each index is the right end of exactly one candidate window.', 'right runs from 0 to the last index.', 'Stepping the window by k at a time would skip overlapping windows.', 'Growing a sliding window.'),
      N(6, 'Adds the new letter s[right] to the counts.', 'The window now includes it.', 'get with ?? 0 handles a letter not yet in the map, then adds one.', 'A has/set pair does the same in two lines.', 'Adding an item to a window\'s tally.'),
      N(7, 'Keeps shrinking while the new letter is repeated or the window is longer than k.', 'A valid window has all-different letters and at most k of them.', 'Only the new letter can be a repeat, since the window was valid before it came in.', 'Jumping left straight past the last copy of the letter needs a last-position map instead.', 'Restoring a sliding window\'s invariant.'),
      N(8, 'Removes the leftmost letter from the counts.', 'It is leaving the window.', 'Its count drops by one.', 'Not updating the count would leave a ghost letter in the window.', 'Taking an item out of a window\'s tally.'),
      N(9, 'Checks whether that letter has no copies left in the window.', 'An empty entry is not needed and only takes memory.', 'Compares its count with 0.', 'Leaving zeros in the map is harmless but lets it grow to 26 entries.', 'Keeping a tally map small.'),
      N(10, 'Deletes the letter from the map.', 'It no longer occurs in the window.', 'Map.delete removes the entry.', 'Keeping the zero entry would also give correct answers.', 'Cleaning up an emptied key.'),
      N(12, 'Moves the left edge one step right.', 'The leftmost letter has been removed.', 'left grows by one.', 'Forgetting this would loop forever.', 'Shrinking a sliding window from the left.'),
      N(14, 'Checks whether the window is exactly k letters long.', 'The window always has distinct letters here, so length k means a qualifying substring.', 'right - left + 1 is the window length.', 'Checking >= k is the same, since the loop above never allows more than k.', 'Counting windows of a fixed size.'),
      N(15, 'Counts this window.', 'Its k letters are all different.', 'ans grows by one.', 'Recording left too would let the windows be listed.', 'Tallying qualifying windows.'),
      N(18, 'Returns how many windows qualified.', 'Every right end has been tried.', 'ans is 0 when k is longer than s or every window repeats a letter.', 'Returning the windows would answer a different question.', 'The end of a sliding-window count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(min(k, 26))', reason: 'Each letter enters the window once and leaves at most once; the map holds only the window\'s distinct letters, at most k and at most 26.' },
  },
  teaching: {
    statement: 'Given a string s of lowercase letters and a whole number k, count how many substrings of length exactly k have no letter appearing twice. Substrings at different starting positions are counted separately, even if they spell the same thing.',
    inputFormat: 's: lowercase letters. k: the substring length.',
    outputFormat: 'One number: how many length-k substrings have all-different letters.',
    intuition: 'Neighbouring windows share all but one letter, so re-reading each window wastes work. Slide one window instead: add the new letter on the right, and drop letters on the left until the window is repeat-free and no longer than k. Then a window of length k is always an answer.',
    bruteForce: 'For every start index, put the next k letters into a set and check its size: O(n·k) time, O(k) memory.',
    optimal: 'A sliding window with a letter-count map: O(n) time, O(min(k, 26)) memory. If k > 26, the answer is 0 at once, since only 26 different letters exist.',
    edgeCases: ['k longer than s: no window fits, so 0.', 'A one-letter string with k = 1 has one window and it qualifies: 1.', 'With k = 1, every position counts, so the answer is the length of s.', 'A string of one repeated letter gives 0 for any k of 2 or more.'],
    mistakes: ['Counting distinct substrings instead of positions, so equal windows at different places are counted once.', 'Shrinking the window only by one letter when a repeat comes in, instead of until the repeat is gone.', 'Forgetting that k can be larger than s.'],
    hints: ['How does a length-k window change when it moves one step to the right?', 'If the newest letter is already in the window, which letters must leave before the window is valid again?'],
    interview: 'Mention the shortcut "k > 26 gives 0". Start from the set-per-window version, then the sliding window with counts. A last-seen-index map lets the left edge jump instead of step, which is a nice follow-up.',
  },
  examples: [
    { name: 'Repeats inside early windows', raw: { s: 'pqpqrs', k: '3' }, why: 'The first two windows repeat a letter; pqr and qrs qualify, so the answer is 2.' },
    { name: 'One letter, k = 1', raw: { s: 'a', k: '1' }, why: 'The smallest input on both fields: one window, and it qualifies.' },
    { name: 'k longer than s', raw: { s: 'abc', k: '5' }, why: 'No window of length 5 fits in three letters, so the answer is 0.' },
    { name: 'One letter repeated', raw: { s: 'zzzz', k: '2' }, why: 'Every window holds two z\'s; the window keeps shrinking back to one letter, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const s = randWord(rand, n, rand() < 0.5 ? 'abcd' : 'abcdefgh');
    const k = randInt(rand, 1, Math.min(MAX_K, n + 2));
    return { s, k: S(k) };
  },
});
