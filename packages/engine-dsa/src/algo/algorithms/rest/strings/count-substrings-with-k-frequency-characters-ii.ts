import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns how many substrings of s contain some letter at least k times',
  's and k',
  'A plain function fits: a word and a number go in, one count comes out.',
  'Counting stretches of a log in which some event happened at least k times.',
);

const range = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, x) => from + x));

function picture(v: Vars, input: In): Viz {
  const n = input.s.length;
  if (typeof v['right'] === 'number' && v['right'] < n) {
    const left = typeof v['left'] === 'number' ? v['left'] : 0;
    return textViz([{ label: 's', text: input.s, hot: range(left, v['right']), off: range(0, left - 1) }], 'window s[left..right]; starts before left already give a good substring');
  }
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : null;
  const hot = i !== null && j !== null ? range(i, j) : i !== null ? [i] : [];
  return textViz([{ label: 's', text: input.s, hot }], 'the substring being judged is lit');
}

export const countSubstringsWithKFrequencyCharactersIi = problem<In, number>({
  id: 'count-substrings-with-k-frequency-characters-ii',
  title: 'Count Substrings With K-Frequency Characters II',
  source: restCredit(732, 'Count Substrings With K-Frequency Characters II', [
    tufPage('count-substrings-with-k-frequency-characters-ii', 'Count Substrings With K-Frequency Characters II'),
    doocs(3329, 'Count Substrings With K-Frequency Characters II'),
    leetcode('count-substrings-with-k-frequency-characters-ii', 3329, 'Count Substrings With K-Frequency Characters II'),
  ]),
  family: 'string',
  catalogueIds: ['t0732'],
  fields: [
    { name: 's', label: 'Word s', hint: '1 to 12 lowercase letters a-z.' },
    { name: 'k', label: 'Threshold k', hint: 'A whole number from 1 up to the length of s.' },
  ],
  limits: 's has 1–12 lowercase letters; 1 ≤ k ≤ length of s. (The original allows up to 300,000 letters, so only a linear method is fast enough there.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, MAX_LEN);
    if (!k.ok) return k;
    if (k.input > s.input.length) return err('k', `k must be at most the length of s (${String(s.input.length)}).`);
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const letters = s.substring(a, b).split('').sort().join('');
        const runs = letters.match(/(.)\1*/g) ?? [];
        if (runs.some((r) => r.length >= k)) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Count the letters of every substring',
    idea: 'Cut out every substring s[i..j], count its letters from scratch in a map, and count the substring when its most frequent letter appears at least k times. Easy to trust, but it recounts the same letters over and over: O(n³).',
    watch: ['i', 'j', 'p', 'count', 'answer'],
    listing: `function solve({ s, k }) {
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const count = new Map();
      for (let p = i; p <= j; p++) {
        count.set(s[p], (count.get(s[p]) ?? 0) + 1);
      }
      if (Math.max(...count.values()) >= k) {
        answer++;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good substrings, answer, at 0.', 'No substring has been judged yet, so none has been counted.', 'It grows by one for each substring that passes the test.', 'Collecting the substrings in a list would let you print them, at extra memory.', 'A running count over an exhaustive search.'),
      N(3, 'Picks the start index i of the substring.', 'Every position can be the first letter of a good substring.', 'i runs over every index of s from 0 to the last.', 'Fixing the end first and growing left is equally valid.', 'The outer loop of an all-substrings search.'),
      N(4, 'Picks the end index j, at or after i.', 'With i fixed, each end j names exactly one substring s[i..j].', 'j runs from i to the last index; the end is inclusive.', 'Stopping at the first good end is the better version\'s shortcut.', 'Enumerating every substring by its two ends.'),
      N(5, 'Makes an empty letter-count map, count, for this substring.', 'The substring is counted from scratch, so the map must start empty.', 'A new Map per substring, keyed by letter.', 'Reusing one map while j grows is exactly what the better version does.', 'Building a frequency table for one candidate.'),
      N(6, 'Walks a pointer p over the letters of s[i..j].', 'Every letter of the substring must be counted once.', 'p runs from i to j inclusive.', 'Slicing the substring and looping over it reads the same letters with a copy.', 'Scanning a range to build a histogram.'),
      N(7, 'Adds one to the count of the letter s[p].', 'The map must end up holding how often each letter appears in the substring.', 'get returns undefined for a new letter, so ?? 0 starts it at zero before adding one.', 'A 26-slot array indexed by letter code works the same and is faster.', 'Incrementing a counter in a frequency map.'),
      N(9, 'Checks whether the most frequent letter appears at least k times.', 'The substring is good when some letter reaches k, which is the same as the largest count reaching k.', 'Math.max over the map\'s values gives the largest count.', 'Checking each count in a loop with an early exit does the same.', 'Testing "some value reaches a threshold" through the maximum.'),
      N(10, 'Counts this substring as good.', 'Some letter appears at least k times in it.', 'answer grows by one.', 'Adding all the longer substrings at once is the better version\'s trick.', 'Counting a hit in an exhaustive search.'),
      N(14, 'Returns the number of good substrings.', 'Every substring has been counted and judged.', 'answer is the total over all starts and ends.', 'Returning the substrings themselves is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(26)', reason: 'About n²/2 substrings, each recounted letter by letter in O(n); the map never holds more than 26 letters.' },
  },
  better: {
    name: 'Grow from each start, stop at the first good end',
    idea: 'Fix a start i and extend the end one letter at a time, keeping one running letter count. The first time the newly added letter reaches k, this substring is good and so is every longer one from i, so add all of them at once (n - j) and stop: O(n²).',
    watch: ['i', 'j', 'ch', 'count', 'answer'],
    listing: `function solve({ s, k }) {
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    const count = new Map();
    for (let j = i; j < s.length; j++) {
      const ch = s[j];
      count.set(ch, (count.get(ch) ?? 0) + 1);
      if (count.get(ch) >= k) {
        answer += s.length - j;
        break;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good substrings, answer, at 0.', 'Nothing has been counted yet; each start adds its share.', 'It grows by a whole block of substrings at a time.', 'Summing a per-start count at the end gives the same total.', 'A running count over all starts.'),
      N(3, 'Picks the start index i.', 'All good substrings that begin at i are counted in this pass.', 'i runs over every index of s.', 'Fixing the end and growing leftwards works the same.', 'The outer loop of a grow-from-each-start scan.'),
      N(4, 'Starts an empty letter-count map, count, for this start.', 'The counts must describe s[i..j] only, so they reset for every new start.', 'A new Map per start, keyed by letter.', 'A 26-slot array filled with zeros works the same.', 'Keeping a histogram for a growing range.'),
      N(5, 'Extends the substring to end at j.', 'Each step adds exactly one letter to the substring s[i..j].', 'j runs from i towards the end of s.', 'Recounting the whole substring each time is the brute force.', 'Growing a range one element at a time.'),
      N(6, 'Takes the newly added letter, ch.', 'Only this letter\'s count changes, so only it can newly reach k.', 'A plain index into s.', 'Using s[j] everywhere works too, but naming it reads better.', 'Naming the element that just entered a range.'),
      N(7, 'Adds one to the count of ch.', 'The map must keep matching the letters of s[i..j].', 'get returns undefined for a new letter, so ?? 0 starts it at zero.', 'An array indexed by charCodeAt(j) - 97 avoids the map.', 'Incrementing a counter in a frequency map.'),
      N(8, 'Checks whether ch now appears at least k times.', 'Before this step no letter had reached k, so only ch can be the first to do so.', 'Compares the fresh count of ch with k.', 'Scanning every count would also work but repeats known answers.', 'Spotting the first moment a threshold is reached.'),
      N(9, 'Counts s[i..j] and every longer substring from i in one go.', 'Adding letters never lowers a count, so all n - j ends from j onwards are good.', 'answer grows by s.length - j.', 'Continuing the loop and adding one per end gives the same total, slower.', 'Counting a whole block once a monotone condition flips to true.'),
      N(10, 'Stops growing from this start.', 'All longer substrings from i were just counted, so nothing is left to learn here.', 'break leaves only the inner loop.', 'continue would count the same longer substrings twice.', 'Pruning once the rest of a range is decided.'),
      N(14, 'Returns the number of good substrings.', 'Every start was grown until it became good, or until s ran out.', 'answer is the total.', 'Returning the shortest good end per start would show the shape of the answer.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(26)', reason: 'Each start grows at most n letters with O(1) work per letter; the map holds at most 26 letters.' },
  },
  optimal: {
    name: 'Sliding window: count the good starts at each end',
    idea: 'Move the right end across s and keep left as the first start whose window s[left..right] has every letter below k. Every start before left gives a good substring ending at right, so add left. When the new letter reaches k, drop letters from the left until it falls below k again: O(n).',
    watch: ['right', 'ch', 'left', 'count', 'answer'],
    listing: `function solve({ s, k }) {
  const count = new Map();
  let left = 0;
  let answer = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    count.set(ch, (count.get(ch) ?? 0) + 1);
    while (count.get(ch) >= k) {
      count.set(s[left], count.get(s[left]) - 1);
      left++;
    }
    answer += left;
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Makes the letter-count map of the window, count.', 'The window must know how often each letter appears in it.', 'An empty Map keyed by letter; it grows on the right and shrinks on the left.', 'A 26-slot array works the same and avoids hashing.', 'The frequency table of a sliding window.'),
      N(3, 'Starts the window\'s left end at 0.', 'left is the first start whose window has every letter below k.', 'It only ever moves to the right.', 'Rechecking every start for each end is the brute force.', 'The left pointer of a sliding window.'),
      N(4, 'Starts the count, answer, at 0.', 'Each right end adds the number of good starts for it.', 'It grows by left at every step.', 'Counting one substring at a time would take O(n²).', 'A running count over right ends.'),
      N(5, 'Moves the right end of the window to right.', 'Every substring ends somewhere; this pass counts those that end at right.', 'right runs over every index of s.', 'A while loop with a manual right++ is the same.', 'The main loop of a sliding window.'),
      N(6, 'Takes the letter entering the window, ch.', 'Only its count changes, so only it can reach k now.', 'A plain index into s.', 'Using s[right] everywhere works too, but naming it reads better.', 'Naming the element that just entered a window.'),
      N(7, 'Adds one to the count of ch in the window.', 'The map must keep matching the letters of s[left..right].', 'get returns undefined for a new letter, so ?? 0 starts it at zero.', 'An array indexed by letter code avoids the map lookups.', 'Growing a sliding window on the right.'),
      N(8, 'Keeps shrinking while ch appears k or more times in the window.', 'Starts at or before this point give good substrings, so left must move past them.', 'The loop ends as soon as the count of ch drops below k.', 'Moving left one step per pass is simple; it can never pass right, because a lone ch has count 1.', 'Shrinking a window until its rule holds again.'),
      N(9, 'Removes the leftmost letter from the window counts.', 'The window is about to lose s[left].', 'Its count goes down by one.', 'Deleting the key at zero keeps the map smaller but is not needed.', 'Shrinking a sliding window on the left.'),
      N(10, 'Moves left one step to the right.', 'The start at old left gives a good substring ending at right, and so will every earlier one.', 'left grows by one.', 'Jumping straight to a stored position needs every position of ch remembered.', 'Advancing the left pointer of a window.'),
      N(12, 'Adds the number of good starts for this right end.', 'Starts 0 to left - 1 each give a substring ending at right in which some letter reaches k; starts from left on do not.', 'There are exactly left such starts.', 'Adding one per substring would mean looping over the starts.', 'Counting all subarrays ending at a point in one addition.'),
      N(14, 'Returns the number of good substrings.', 'Each substring was counted once, at its right end.', 'answer is the total.', 'For huge s this total can exceed 32 bits, hence a 64-bit long in typed languages.', 'The end of a sliding-window count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(26)', reason: 'right and left each move across s once, with O(1) work per move; the map holds at most 26 letters.' },
  },
  teaching: {
    statement: 'Given a lowercase word s and a number k, count the substrings of s in which at least one letter occurs k or more times. Substrings at different positions count separately, even when they spell the same text.',
    inputFormat: 's: a non-empty word of lowercase letters a-z. k: a whole number from 1 to the length of s.',
    outputFormat: 'One whole number: how many substrings (by position) have some letter appearing at least k times.',
    intuition: 'Being good only gets easier as a substring grows: counts never fall. So for a fixed right end the good starts are a prefix 0..left-1. Track the first bad start, left; it only moves right, because the window to its right keeps every letter below k.',
    bruteForce: 'Recount the letters of all n(n + 1)/2 substrings: O(n³). Growing from each start and stopping at the first good end cuts this to O(n²).',
    optimal: 'Slide a window that keeps every letter below k; at each right end add left, the number of starts that make a good substring: O(n) time, O(26) memory.',
    edgeCases: ['k = 1 → every substring is good: n(n + 1)/2.', 'No letter repeats and k ≥ 2 → no substring is good: 0.', 'A single letter with k = 1 → exactly one substring.', 'With 300,000 letters the answer can pass 2³¹, so typed languages need a 64-bit counter.'],
    mistakes: ['Adding right - left + 1 (the bad substrings) instead of left (the good ones).', 'Checking every letter\'s count in the shrink loop instead of only the letter that just entered.', 'Forgetting that once a substring is good, every longer one with the same start is good too.'],
    hints: ['If s[i..j] already has a letter k times, what about s[i..j+1]?', 'For a fixed end, are the good starts scattered, or one block at the front?'],
    interview: 'Point out the monotone property first (growing never hurts), then count the complement-free way: the window keeps all letters below k and left counts the good starts. Mention the 64-bit total for the large limits.',
  },
  examples: [
    { name: 'Mixed letters, k = 2', raw: { s: 'abacbcab', k: '2' }, why: 'Repeats appear at different distances, so left jumps by different amounts and the brute force, the early break and the shrink loop all run.' },
    { name: 'k = 1, one letter', raw: { s: 'q', k: '1' }, why: 'The smallest input: the only substring is good because its letter appears once.' },
    { name: 'No letter repeats', raw: { s: 'xyz', k: '2' }, why: 'No letter appears twice anywhere, so the answer is 0 and left never moves.' },
    { name: 'One letter, k = 3', raw: { s: 'mmmm', k: '3' }, why: 'Only the substrings of length 3 or 4 qualify: two of length 3 and one of length 4, answer 3.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const r = rand();
    const letters = r < 0.3 ? 'ab' : r < 0.7 ? 'abc' : 'abcdefg';
    const k = rand() < 0.7 ? randInt(rand, 1, Math.min(3, len)) : randInt(rand, 1, len);
    return { s: randWord(rand, len, letters), k: S(k) };
  },
});
