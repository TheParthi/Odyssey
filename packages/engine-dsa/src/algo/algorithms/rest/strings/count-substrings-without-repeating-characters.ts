import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns how many substrings of s have no letter repeated',
  's',
  'A plain function fits: one word goes in, one count comes out.',
  'Counting stretches of a sequence with no repeats, such as sessions in which no page was opened twice.',
);

const range = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, k) => from + k));

function picture(v: Vars, input: In): Viz {
  const n = input.s.length;
  const j = typeof v['j'] === 'number' && v['j'] < n ? v['j'] : null;
  const start = typeof v['left'] === 'number' ? v['left'] : typeof v['i'] === 'number' ? v['i'] : null;
  const hot = j !== null && start !== null ? range(start, j) : [];
  return textViz([{ label: 's', text: input.s, hot }], 'the substring (or window) being judged is lit');
}

export const countSubstringsWithoutRepeatingCharacters = problem<In, number>({
  id: 'count-substrings-without-repeating-characters',
  title: 'Count Substrings Without Repeating Characters',
  source: restCredit(736, 'Count Substrings Without Repeating Characters', [
    tufPage('count-substrings-without-repeating-characters', 'Count Substrings Without Repeating Characters'),
  ]),
  family: 'string',
  catalogueIds: ['t0736'],
  fields: [{ name: 's', label: 'Word s', hint: '1 to 12 lowercase letters a-z.' }],
  limits: 's has 1–12 lowercase letters. (The original allows up to 100,000 letters, so only a linear method is fast enough there.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) for (let b = a + 1; b <= s.length; b++) if (!/(.).*\1/.test(s.substring(a, b))) total++;
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Test every substring with a set',
    idea: 'Cut out every substring and put its letters into a set; when the set is as big as the substring, no letter repeats, so count it. Easy to trust, but there are about n²/2 substrings and each test copies and scans it again.',
    watch: ['i', 'j', 'sub', 'answer'],
    listing: `function solve({ s }) {
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const sub = s.slice(i, j + 1);
      if (new Set(sub).size === sub.length) {
        answer++;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the count of repeat-free substrings, answer, at 0.', 'Nothing has been checked yet.', 'It grows by one per repeat-free substring.', 'Collecting them in a list would let you print them, at extra memory.', 'A running count.'),
      N(3, 'Picks the start index i.', 'Every position can begin a repeat-free substring.', 'i runs over every index of s.', 'Fixing the end first is equally valid.', 'The outer loop of an all-substrings search.'),
      N(4, 'Picks the end index j, at or after i.', 'With i fixed, each end gives one substring s[i..j].', 'j runs from i to the last index; the end is inclusive.', 'Stopping at the first repeat is the better version\'s idea.', 'Enumerating every substring by its two ends.'),
      N(5, 'Cuts out the substring s[i..j], sub.', 'Its letters are tested for repeats as one piece.', 'slice copies from i up to j + 1, exclusive.', 'Testing straight from s with indices avoids the copy.', 'Materialising a candidate before judging it.'),
      N(6, 'Checks that no letter repeats in sub.', 'A set keeps each letter once, so it is smaller than sub exactly when some letter repeats.', 'new Set(sub) splits the string into letters and drops repeats.', 'A nested loop comparing every pair of letters does the same, slower.', 'Detecting duplicates by comparing a set\'s size with the list\'s.'),
      N(7, 'Counts this substring.', 'All its letters are different.', 'answer grows by one.', 'Adding j - i + 1 at once is the trick the optimal version uses.', 'Counting a hit in a search.'),
      N(11, 'Returns the number of repeat-free substrings.', 'Every substring has been tested.', 'answer is the total.', 'Returning the list of substrings is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'About n²/2 substrings, each copied and turned into a set in O(n); one substring and its set are held at a time.' },
  },
  better: {
    name: 'Grow from each start, stop at the first repeat',
    idea: 'Fix a start i and extend the end one letter at a time, keeping the letters seen in a set. The first repeated letter ends every longer substring from i too, so stop there. Each start costs at most 27 steps, because no repeat-free substring can be longer than the 26 letters.',
    watch: ['i', 'j', 'seen', 'answer'],
    listing: `function solve({ s }) {
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      if (seen.has(s[j])) {
        break;
      }
      seen.add(s[j]);
      answer++;
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the count of repeat-free substrings, answer, at 0.', 'Nothing has been counted yet.', 'It grows by one per repeat-free substring.', 'Summing a per-start count at the end gives the same total.', 'A running count.'),
      N(3, 'Picks the start index i.', 'All repeat-free substrings that begin at i are counted in this pass.', 'i runs over every index of s.', 'Fixing the end and growing leftwards works the same.', 'The outer loop of a grow-from-each-start scan.'),
      N(4, 'Starts an empty set of letters for this start, seen.', 'It holds the letters of s[i..j-1], to spot a repeat in O(1).', 'A new set per start, so starts do not mix.', 'A 26-slot boolean array works the same for lowercase letters.', 'Membership testing with a set.'),
      N(5, 'Extends the substring to end at j.', 'Each new end adds one letter to the substring.', 'j runs from i towards the end of s.', 'Recutting the substring each time is the brute force.', 'Growing a substring one character at a time.'),
      N(6, 'Checks whether the new letter is already in the substring.', 'A repeat makes this substring, and every longer one from i, bad.', 'Set.has is an O(1) lookup.', 'Searching the substring text would cost O(length).', 'Detecting the first duplicate while scanning.'),
      N(7, 'Stops growing from this start.', 'Any longer substring from i contains the same repeat.', 'break leaves the inner loop only.', 'continue would wrongly keep counting longer bad substrings.', 'Pruning a search once nothing further can succeed.'),
      N(9, 'Adds the new letter to seen.', 'The next letters must be checked against it too.', 'Set.add stores it.', 'There is nothing simpler.', 'Recording what a window contains.'),
      N(10, 'Counts the substring s[i..j].', 'Its letters are all different.', 'answer grows by one.', 'Adding the whole run length after the loop gives the same total.', 'Counting a hit in a scan.'),
      N(13, 'Returns the number of repeat-free substrings.', 'Every start was grown until its first repeat.', 'answer is the total.', 'Returning per-start counts would show the shape of the answer.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n · 26)', space: 'O(26)', reason: 'Each start grows at most 27 letters before a repeat must appear; the set never holds more than 26 letters.' },
  },
  optimal: {
    name: 'Sliding window: add the window length at each end',
    idea: 'Move the right end j across s and keep left, the smallest start such that s[left..j] has no repeat. Every start from left to j then gives a repeat-free substring ending at j, so add j - left + 1. When the new letter was last seen inside the window, move left just past that earlier copy.',
    watch: ['j', 'c', 'left', 'last', 'answer'],
    listing: `function solve({ s }) {
  const last = new Array(26).fill(-1);
  let left = 0;
  let answer = 0;
  for (let j = 0; j < s.length; j++) {
    const c = s.charCodeAt(j) - 97;
    if (last[c] >= left) {
      left = last[c] + 1;
    }
    last[c] = j;
    answer += j - left + 1;
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Makes last, the latest index of each letter, all -1.', 'To fix a repeat we need to know where the earlier copy of a letter is.', 'Slot 0 is a, slot 25 is z; -1 means not seen yet.', 'A Map from letter to index works the same.', 'Remembering the last position of each value.'),
      N(3, 'Starts the window\'s left end at 0.', 'left is the smallest start whose substring up to j has no repeat.', 'It only ever moves to the right.', 'Rechecking every start for each j is the brute force.', 'The left pointer of a sliding window.'),
      N(4, 'Starts the count, answer, at 0.', 'Each right end adds its own count of good substrings.', 'It grows by the window length at each step.', 'Counting one substring at a time would take O(n²).', 'A running count.'),
      N(5, 'Moves the right end of the window to j.', 'Every substring ends somewhere; each j counts those that end there.', 'j runs over every index of s.', 'A while loop with a manual j++ is the same.', 'The main loop of a sliding window.'),
      N(6, 'Turns the new letter into an index c from 0 to 25.', 'last is indexed by letter number.', 'charCodeAt minus 97, the code of a.', 'A Map keyed by the letter avoids the arithmetic.', 'Mapping a letter to an array slot.'),
      N(7, 'Checks whether this letter already appears inside the window.', 'Only a copy at or after left is a repeat; an older copy is outside the window.', 'last[c] is -1 or an index; compare with left.', 'Testing last[c] >= 0 alone would wrongly react to copies left behind.', 'Telling an in-window duplicate from an old one.'),
      N(8, 'Moves left just past the earlier copy.', 'Every start at or before that copy would include the letter twice.', 'left becomes last[c] + 1.', 'Moving left one step at a time until the copy is gone also works, in O(n) total.', 'Shrinking a window by jumping its left end.'),
      N(10, 'Records j as the latest position of this letter.', 'The next copy of the letter must be compared with this one.', 'A plain assignment into last.', 'Storing all positions is not needed; only the latest matters.', 'Updating a last-seen table.'),
      N(11, 'Adds the number of good substrings ending at j.', 'Every start from left to j gives a substring with no repeat, and no start before left does.', 'There are j - left + 1 such starts.', 'Adding 1 per substring would mean looping over the starts.', 'Counting all subarrays ending at a point in one addition.'),
      N(13, 'Returns the number of repeat-free substrings.', 'Each substring was counted once, at its right end.', 'answer is the total.', 'Returning the longest window instead is the classic longest-substring problem.', 'The end of a sliding-window count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(26)', reason: 'One pass over s with O(1) work per letter; left only moves forward. The table has one slot per letter.' },
  },
  teaching: {
    statement: 'Given a lowercase word s, count how many of its substrings contain no letter twice. Substrings at different positions count separately, even when they spell the same text.',
    inputFormat: 's: a non-empty word of lowercase letters a-z.',
    outputFormat: 'One whole number: the count of substrings (by position) with all letters different.',
    intuition: 'Count substrings by where they end. For a fixed end j, the good starts form one block: from some left up to j. Track that left as j moves; it only ever moves right, jumping past the last copy of the new letter.',
    bruteForce: 'Test all n(n + 1)/2 substrings with a set: O(n³) time.',
    optimal: 'Slide a window, remembering the last index of each letter, and add j - left + 1 at each end: O(n) time, O(26) memory.',
    edgeCases: ['One letter (s of length 1) → one substring, answer 1.', 'All letters equal, like "aaaa" → only the single letters count: n.', 'All letters different → every substring counts: n(n + 1)/2.', 'With up to 100,000 letters the O(n²) and O(n³) methods are too slow.'],
    mistakes: ['Moving left back when a letter\'s earlier copy is already outside the window (use the larger of left and last + 1).', 'Adding 1 per step instead of the window length, which counts only one substring per end.', 'Using a 32-bit int for the answer: n(n + 1)/2 can pass 2³¹ for n = 100,000 in other languages.'],
    hints: ['For a fixed end j, if s[k..j] has no repeat, does s[k+1..j] have one?', 'How many repeat-free substrings end at j, if the shortest bad start is just before left?'],
    interview: 'This is the counting twin of "longest substring without repeating characters": the same window, but add the window length each step instead of taking the max. Mention the 64-bit total for large n.',
  },
  examples: [
    { name: 'A repeat forces a jump', raw: { s: 'abcbad' }, why: 'At the second b, left jumps past the first b; at the second a, the old a is already outside the window, so left stays.' },
    { name: 'A single letter', raw: { s: 'm' }, why: 'The smallest input: one substring, answer 1.' },
    { name: 'All the same letter', raw: { s: 'zzzz' }, why: 'Only the four single letters have no repeat: answer 4.' },
    { name: 'All different', raw: { s: 'qwert' }, why: 'Every one of the 15 substrings has distinct letters.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const letters = rand() < 0.3 ? 'ab' : rand() < 0.5 ? 'abcde' : 'abcdefghijkl';
    return { s: randWord(rand, len, letters) };
  },
});
