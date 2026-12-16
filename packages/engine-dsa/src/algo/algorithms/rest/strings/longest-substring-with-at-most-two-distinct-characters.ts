import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns the length of the longest stretch of s that uses at most two different characters',
  's',
  'A plain function fits: one string goes in and one length comes out.',
  'Streak questions: the longest run of a log that involves no more than two kinds of event.',
);

/** Brute force: the stretch from i to j is lit. */
function growPic(v: Vars, input: In): Viz {
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && typeof v['j'] === 'number') {
    for (let x = v['i']; x <= v['j'] && x < input.s.length; x++) hot.push(x);
  } else if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
  return textViz([{ label: 's', text: input.s, hot }], 'the stretch from i to j being tested');
}

/** Optimal: the window from left to right is lit; letters already passed are greyed. */
function windowPic(v: Vars, input: In): Viz {
  const hot: number[] = [];
  const done: number[] = [];
  const left = typeof v['left'] === 'number' ? v['left'] : 0;
  const right = typeof v['right'] === 'number' ? Math.min(v['right'], input.s.length - 1) : -1;
  for (let x = 0; x < left && x < input.s.length; x++) done.push(x);
  for (let x = left; x <= right; x++) hot.push(x);
  const count = v['count'] instanceof Map ? (v['count'] as Map<string, number>) : new Map<string, number>();
  const table = [...count].map(([k, c]) => `${k}:${S(c)}`).join(' ');
  return textViz(
    [
      { label: 's', text: input.s, hot, done },
      { label: 'counts', text: table },
    ],
    'the window left..right (lit) and the letters it holds',
  );
}

export const longestSubstringWithAtMostTwoDistinctCharacters = problem<In, number>({
  id: 'longest-substring-with-at-most-two-distinct-characters',
  title: 'Longest Substring with At Most Two Distinct Characters',
  source: restCredit(418, 'Longest Substring with At Most Two Distinct Characters', [
    tufPage('longest-substring-with-at-most-two-distinct-characters', 'Longest Substring with At Most Two Distinct Characters'),
    doocs(159, 'Longest Substring with At Most Two Distinct Characters'),
    leetcode('longest-substring-with-at-most-two-distinct-characters', 159, 'Longest Substring with At Most Two Distinct Characters'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0418'],
  fields: [{ name: 's', label: 'Text s', hint: `English letters (upper or lower case), 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} English letters. (The original allows 100,000; twelve keeps every window visible.)`,
  parse(raw): Parsed<In> {
    const v = (raw['s'] ?? '').trim();
    if (v.length === 0) return err('s', 'Enter the text s: at least one letter.');
    if (v.length > MAX_LEN) return err('s', `${S(v.length)} letters is over the limit of ${S(MAX_LEN)}.`);
    if (!/^[A-Za-z]+$/.test(v)) return err('s', 's may only hold English letters A–Z and a–z.');
    return { ok: true, input: { s: v } };
  },
  oracle({ s }) {
    let best = 0;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j <= s.length; j++) {
        if (new Set(s.slice(i, j)).size <= 2) best = Math.max(best, j - i);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: windowPic,
  brute: {
    name: 'Grow a stretch from every start',
    idea: 'From each start i, extend the stretch one letter at a time, remembering the letters seen. The moment a third different letter shows up, no longer stretch from i can work, so move on to the next start. Every start may scan to the end, so the work is quadratic.',
    watch: ['i', 'j', 'seen', 'best'],
    pic: growPic,
    listing: `function solve({ s }) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      seen.add(s[j]);
      if (seen.size > 2) {
        break;
      }
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best length at 0.', 'Any real stretch has length at least 1 and will replace it.', 'A plain number holding the running maximum.', 'Starting at 1 also works because s is never empty, but 0 is the safe default.', 'Keeping a running maximum.'),
      N(3, 'Picks the start i of the stretch.', 'The longest stretch may begin anywhere, so every start is tried.', 'i runs from 0 to the last index.', 'Skipping starts inside a known stretch is the optimisation the sliding window makes.', 'The outer loop of a try-every-start search.'),
      N(4, 'Starts an empty set of letters for this start.', 'Each start has its own stretch, so the letters seen must be counted afresh.', 'A Set keeps each distinct letter once; its size is the number of kinds.', 'A string of seen letters with includes checks works but is slower to read.', 'Tracking distinct values in a growing range.'),
      N(5, 'Extends the stretch to end at j.', 'Stretches from i are tried in order of length.', 'j runs from i to the last index.', 'Testing every (i, j) pair from scratch would repeat the set building.', 'Growing a range one element at a time.'),
      N(6, 'Adds the letter at j to the set.', 'The stretch now includes position j.', 'Set.add ignores a letter that is already there.', 'Counting with a Map is needed only when letters must also be removed.', 'Updating the distinct-letter record.'),
      N(7, 'Checks whether the stretch now has three kinds of letter.', 'Three kinds break the rule, and adding more letters can never remove one.', 'seen.size counts the distinct letters.', 'Checking before adding the letter would need a separate has test.', 'Detecting the first violation in a growing range.'),
      N(8, 'Stops growing this stretch.', 'Every longer stretch from i also holds the third letter, so none can count.', 'break leaves the inner loop; the outer loop moves to the next start.', 'Continuing would only find more violations.', 'Cutting a search short once it can no longer succeed.'),
      N(10, 'Keeps the longer of best and this stretch.', 'The stretch from i to j has at most two kinds, so its length is a candidate.', 'Its length is j - i + 1; Math.max keeps the larger.', 'An if (len > best) assignment does the same.', 'Updating a running maximum.'),
      N(13, 'Returns the longest valid stretch length.', 'Every start has been grown as far as it can go.', 'best holds the largest length seen.', 'Returning the stretch itself would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n starts may scan to the end of the string; the set never holds more than three letters.' },
  },
  optimal: {
    name: 'Sliding window with letter counts',
    idea: 'Keep a window left..right and a count for each letter inside it. Move right one step at a time; whenever the window holds three kinds of letter, move left forward, dropping letters until only two kinds remain. Each letter enters and leaves the window once.',
    watch: ['right', 'left', 'count', 'best'],
    listing: `function solve({ s }) {
  const count = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    count.set(s[right], (count.get(s[right]) ?? 0) + 1);
    while (count.size > 2) {
      count.set(s[left], count.get(s[left]) - 1);
      if (count.get(s[left]) === 0) {
        count.delete(s[left]);
      }
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from letter to how many times it is in the window.', 'Letters leave the window too, so a plain set is not enough: a count says when one is fully gone.', 'new Map() with letters as keys and counts as values.', 'Storing each letter\'s last position instead also works and lets left jump in one step.', 'Counting the contents of a sliding window.'),
      N(3, 'Puts the left edge of the window at 0.', 'The window starts at the beginning of the string.', 'left only ever moves forward.', 'Recomputing the window from scratch for each right is the quadratic brute force.', 'Opening a sliding window.'),
      N(4, 'Starts the best length at 0.', 'It is replaced by the first window\'s length.', 'A running maximum.', 'Starting at 1 would also work because s is never empty.', 'Keeping a running maximum.'),
      N(5, 'Moves the right edge over every position.', 'Every position is the end of some window that must be considered.', 'right runs from 0 to the last index.', 'Moving right only when the window is valid makes the window never shrink; it is another known variant.', 'The driving loop of a sliding window.'),
      N(6, 'Adds the letter at right to the window counts.', 'The window now ends at right.', 'get returns undefined for a new letter; ?? turns it into 0 before adding 1.', 'An if (!count.has(...)) branch says the same in more lines.', 'Updating a window\'s frequency table.'),
      N(7, 'Shrinks while the window holds more than two kinds of letter.', 'The window must be valid before its length counts.', 'count.size is the number of distinct letters inside.', 'An if would shrink only one step, which may not be enough.', 'Restoring a window\'s rule by moving its left edge.'),
      N(8, 'Takes one copy of the letter at left out of the window.', 'The left edge is about to move past it.', 'Its count drops by one.', 'Jumping left straight past the last copy of a letter is faster but needs positions stored.', 'Removing an element from a window\'s counts.'),
      N(9, 'Checks whether that letter has no copies left in the window.', 'A letter with count 0 must stop counting as a kind.', 'A strict comparison with 0 on the updated count.', 'Leaving zero entries in the map would make count.size wrong.', 'Keeping a frequency map in step with distinct counts.'),
      N(10, 'Removes the letter from the map.', 'It is no longer in the window, so the number of kinds falls by one.', 'Map.delete drops the key; count.size shrinks with it.', 'Filtering zeros later would mean a slower distinct count.', 'Dropping a value that has left the window.'),
      N(12, 'Moves the left edge one step to the right.', 'The letter that was at left is now outside the window.', 'left grows by one.', 'Nothing simpler shrinks the window.', 'Advancing the left pointer of a sliding window.'),
      N(14, 'Keeps the longer of best and the current window.', 'The window left..right is valid now, and it is the longest valid one ending at right.', 'Its length is right - left + 1; Math.max keeps the larger.', 'An if (len > best) assignment does the same.', 'Updating a running maximum after each valid window.'),
      N(16, 'Returns the longest valid window length.', 'Every end position has had its longest valid window measured.', 'best holds the largest.', 'Returning left and right as well would give the stretch itself.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'right moves n times and left at most n times in total; the map never holds more than three letters.' },
  },
  teaching: {
    statement: 'Given a string of letters, find the longest contiguous piece of it that uses no more than two different letters, and return that piece\'s length. Upper- and lowercase versions of a letter count as different letters.',
    inputFormat: 's: a non-empty string of English letters (A–Z, a–z).',
    outputFormat: 'One whole number: the length of the longest piece with at most two different letters.',
    intuition: 'If a window breaks the rule, so does every bigger window around it; if it obeys, so does every smaller one inside it. That monotone behaviour lets one window slide: grow on the right, and shrink on the left only while it has too many kinds of letter.',
    bruteForce: 'From every start, extend the piece until a third letter appears: O(n²) time.',
    optimal: 'A sliding window with a count per letter: right adds a letter, left removes letters until two kinds remain, and the window length is measured each step: O(n) time, O(1) extra memory.',
    edgeCases: ['A single letter → the answer is 1.', 'A string with only one or two kinds of letter → the answer is its whole length.', 'Upper and lowercase versions of a letter are different (A and a are two kinds).', 'With 100,000 letters the quadratic brute force is too slow.'],
    mistakes: ['Forgetting to delete a letter from the map when its count reaches 0, so the kind count never drops.', 'Measuring the window before it has been shrunk back to two kinds.', 'Shrinking with an if instead of a while, leaving three kinds in the window.'],
    hints: ['If a piece of the string already has three kinds of letter, can a longer piece containing it ever be valid?', 'When a third letter arrives, which end of the window should move?'],
    interview: 'Point out that this is the k = 2 case of "at most k distinct" and that the same window answers any k. Mention the "last position" variant that lets left jump in one step.',
  },
  examples: [
    { name: 'Two letters repeating inside a word', raw: { s: 'mississippi' }, why: 'The window "ississi" (indices 1–7) uses only i and s and is the longest: 7.' },
    { name: 'Three kinds keep forcing a shrink', raw: { s: 'abcabc' }, why: 'Every window of length 3 has three kinds, so the answer is 2.' },
    { name: 'Only one kind of letter', raw: { s: 'aaaa' }, why: 'The whole string is valid: 4.' },
    { name: 'Case matters', raw: { s: 'AaAab' }, why: 'A and a are two kinds; adding b makes three, so the best is "AaAa": 4.' },
    { name: 'A single letter', raw: { s: 'q' }, why: 'The smallest input: the answer is 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const alpha = rand() < 0.5 ? 'abc' : 'abcdE';
    let s = '';
    for (let k = 0; k < n; k++) s += alpha[randInt(rand, 0, alpha.length - 1)] ?? 'a';
    return { s };
  },
});
