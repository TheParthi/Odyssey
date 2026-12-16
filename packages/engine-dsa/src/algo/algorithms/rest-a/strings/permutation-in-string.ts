import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, doocs, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s1: string;
  readonly s2: string;
}

const header = solveNote(
  'reports whether some block of consecutive letters of s2 is a rearrangement of s1',
  's1 and s2',
  'A plain function is enough; the two words are the whole input.',
  'Spotting an anagram hidden inside a longer text, such as a scrambled code word in a stream of letters.',
);

/** Independent check: list every distinct rearrangement of s1 and look for each one in s2. */
function byRearrangements(s1: string, s2: string): boolean {
  const seen = new Set<string>();
  const build = (rest: string, sofar: string): void => {
    if (rest === '') {
      seen.add(sofar);
      return;
    }
    for (let k = 0; k < rest.length; k++) build(rest.slice(0, k) + rest.slice(k + 1), sofar + (rest[k] ?? ''));
  };
  build(s1, '');
  return [...seen].some((p) => s2.includes(p));
}

const LOWER = { alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' };

export const permutationInString = problem<In, boolean>({
  id: 'permutation-in-string',
  title: 'Permutation in String',
  source: xCredit('x029', 'Permutation in String', [
    page('TakeUForward article: "Permutation in String"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/permutation-in-string'),
    doocs(567, 'Permutation in String'),
    leetcode('permutation-in-string', 567, 'Permutation in String'),
  ]),
  family: 'string',
  catalogueIds: ['x029'],
  fields: [
    { name: 's1', label: 'Short word s1', hint: '1 to 5 lowercase letters.' },
    { name: 's2', label: 'Text s2', hint: '1 to 10 lowercase letters.' },
  ],
  limits: 's1: 1–5 lowercase letters; s2: 1–10 lowercase letters. (The original allows up to 10,000 letters in each; these sizes keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = word(raw['s1'], 's1', { min: 1, max: 5, ...LOWER });
    if (!a.ok) return a;
    const b = word(raw['s2'], 's2', { min: 1, max: 10, ...LOWER });
    if (!b.ok) return b;
    return { ok: true, input: { s1: a.input, s2: b.input } };
  },
  oracle({ s1, s2 }) {
    return byRearrangements(s1, s2);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const m = input.s1.length;
    const i = v['i'];
    const r = v['r'];
    let hot: number[] = [];
    if (typeof i === 'number') hot = Array.from({ length: m }, (_, k): number => i + k).filter((k) => k < input.s2.length);
    else if (typeof r === 'number') hot = Array.from({ length: m }, (_, k): number => r - k).filter((k) => k >= 0 && k < input.s2.length);
    const j = v['j'];
    const done = typeof j === 'number' && typeof i === 'number' ? hot.filter((k) => k < j) : [];
    return textViz([
      { label: 's1', text: input.s1 },
      { label: 's2', text: input.s2, hot, done },
    ], 'the current window of s2 is highlighted');
  },
  brute: {
    name: 'Sort every window and compare',
    idea: 'Two words are rearrangements of each other exactly when their letters, sorted, are the same. Sort s1 once, then sort every block of s2 with the same length and compare.',
    watch: ['m', 'key', 'i', 'sorted'],
    listing: `function solve({ s1, s2 }) {
  const m = s1.length;
  const key = s1.split('').sort().join('');
  let sorted = '';
  for (let i = 0; i + m <= s2.length; i++) {
    sorted = s2.slice(i, i + m).split('').sort().join('');
    if (sorted === key) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores m, the length of s1.', 'Only blocks of s2 with exactly m letters can be rearrangements of s1.', 's1.length read once.', 'Reading s1.length each time works the same way.', 'Fixing a window size.'),
      N(3, 'Sorts the letters of s1 into key.', 'Every rearrangement of s1 sorts to this same text.', 'split into letters, sort alphabetically, join back.', 'Counting letters instead is faster; sorting is the simplest test to trust.', 'A canonical form for anagrams.'),
      N(4, 'Declares sorted, the sorted letters of the current window.', 'Declaring it outside the loop keeps it visible in every step.', 'Starts as an empty string.', 'A const inside the loop would vanish between steps.', 'Holding a per-window value.'),
      N(5, 'Picks the window start i.', 'Every block of m letters in s2 is a candidate.', 'i runs while a full window still fits: i + m <= s2.length.', 'Letting i run to the end would make short, partial windows.', 'Enumerating fixed-size windows.'),
      N(6, 'Sorts the letters of the window into sorted.', 'It can then be compared with key in one step.', 'slice the m letters, then split, sort and join.', 'Re-sorting each window costs m log m; counts avoid that.', 'Putting a candidate into canonical form.'),
      N(7, 'Checks whether the window sorts to the same text as s1.', 'Same sorted letters means same letters with the same counts.', 'A string comparison.', 'Comparing the unsorted texts would only find s1 itself.', 'Testing two words for being anagrams.'),
      N(8, 'Reports that a rearrangement of s1 was found.', 'One window is enough to answer yes.', 'Returns true at once.', 'Counting all such windows would answer a different question.', 'Early exit from a search.'),
      N(11, 'Reports that no window matches.', 'Every full window has been checked, or none fits because s2 is shorter.', 'Returns false after the loop.', 'Nothing cheaper proves absence for the brute force.', 'Exhaustive search with no hit.'),
    ],
    complexity: { time: 'O(n × m log m)', space: 'O(m)', reason: 'About n windows of s2, each sorted in m log m; each sorted copy holds m letters.' },
  },
  better: {
    name: 'Count letters for every window',
    idea: 'Count the letters of s1 once. For each window of s2, copy those counts and use one up for every letter of the window; if a count drops below zero the window has a letter s1 cannot supply, so it fails at once. A window that uses up its m letters without going negative matches s1 exactly.',
    watch: ['m', 'need', 'c', 'i', 'rest', 'ok', 'j'],
    listing: `function solve({ s1, s2 }) {
  const m = s1.length;
  const need = {};
  for (const c of s1) {
    need[c] = (need[c] || 0) + 1;
  }
  let rest = {};
  let ok = false;
  for (let i = 0; i + m <= s2.length; i++) {
    rest = { ...need };
    ok = true;
    for (let j = i; j < i + m && ok; j++) {
      rest[s2[j]] = (rest[s2[j]] || 0) - 1;
      ok = rest[s2[j]] >= 0;
    }
    if (ok) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores m, the length of s1.', 'Windows of s2 must have exactly m letters.', 's1.length read once.', 'Reading s1.length each time works the same way.', 'Fixing a window size.'),
      N(3, 'Creates need, a letter-to-count table for s1.', 'A rearrangement must use exactly these counts.', 'An empty object; letters become its keys.', 'An array of 26 counts works too but shows many zeros.', 'Building a frequency table.'),
      N(4, 'Takes each letter c of s1.', 'Every letter of s1 must be counted.', 'A for…of loop over the string.', 'An index loop works the same; the index is not needed.', 'Visiting each character once.'),
      N(5, 'Adds one to the count of c.', 'need ends holding how many of each letter s1 has.', 'need[c] || 0 treats a new letter as 0, then adds 1.', 'Checking "c in need" first is longer and does the same.', 'Counting with a table.'),
      N(7, 'Declares rest, the counts still unused in the current window.', 'Declaring it outside the loop keeps it visible in every step.', 'Starts as an empty object and is replaced per window.', 'Changing need itself would spoil it for the next window.', 'A scratch copy per candidate.'),
      N(8, 'Declares ok, whether the current window still fits.', 'It ends the inner loop early on the first bad letter.', 'A boolean, set true at the start of each window.', 'A labelled break would also work but reads worse.', 'A flag for early exit.'),
      N(9, 'Picks the window start i.', 'Every block of m letters is a candidate.', 'i runs while a full window still fits.', 'Letting i run to the end would make short windows.', 'Enumerating fixed-size windows.'),
      N(10, 'Copies need into rest for this window.', 'Each window must start from s1\'s full counts.', 'The spread { ...need } makes a fresh object.', 'Reusing rest without a copy would carry over the last window\'s use.', 'Restarting scratch state per candidate.'),
      N(11, 'Sets ok to true before reading the window.', 'No letter has failed yet.', 'A plain assignment.', 'Leaving the old value would skip windows after a failed one.', 'Resetting a flag per candidate.'),
      N(12, 'Reads letter j of the window while it still fits.', 'Each window letter must be supplied by s1.', 'j runs from i to i + m - 1 and stops early when ok is false.', 'Reading all m letters even after a failure is correct but wasted work.', 'Scanning a window with early exit.'),
      N(13, 'Uses up one of letter s2[j].', 'The window spends one copy of that letter from s1\'s supply.', 'Subtracts 1 from rest for that letter, treating a missing letter as 0.', 'Not handling missing letters would give NaN and pass silently.', 'Spending from a frequency table.'),
      N(14, 'Sets ok to whether that count is still 0 or more.', 'A negative count means the window has more of this letter than s1.', 'Compares the updated count with 0.', 'Checking only at the end also works but finds failures later.', 'Detecting an overdraw immediately.'),
      N(16, 'Checks whether the whole window fitted.', 'm letters were spent with no overdraw, so the counts match exactly.', 'Reads the ok flag.', 'Comparing every count would be a second loop.', 'Deciding a candidate after its scan.'),
      N(17, 'Reports that a rearrangement of s1 was found.', 'One matching window is enough.', 'Returns true at once.', 'Counting all matches would answer a different question.', 'Early exit from a search.'),
      N(20, 'Reports that no window matches.', 'Every full window was checked, or s2 is too short for one.', 'Returns false after the loop.', 'Nothing cheaper proves absence for this method.', 'Exhaustive search with no hit.'),
    ],
    complexity: { time: 'O(n × m)', space: 'O(1)', reason: 'About n windows, each reading up to m letters plus a copy of at most 26 counts; the tables have at most 26 keys.' },
  },
  optimal: {
    name: 'Slide one window with a "missing" counter',
    idea: 'Keep need = counts of s1 minus counts of the current window, and missing = how many letters of s1 the window still lacks. Slide a window of m letters over s2: the letter coming in may cover a need, the letter leaving may reopen one. When missing reaches 0 the window has exactly s1\'s letters.',
    watch: ['m', 'need', 'c', 'missing', 'ch', 'gone', 'r'],
    listing: `function solve({ s1, s2 }) {
  const m = s1.length;
  const need = {};
  for (const c of s1) {
    need[c] = (need[c] || 0) + 1;
  }
  let missing = m;
  let ch = '';
  let gone = '';
  for (let r = 0; r < s2.length; r++) {
    ch = s2[r];
    if (need[ch] > 0) {
      missing--;
    }
    need[ch] = (need[ch] || 0) - 1;
    if (r >= m) {
      gone = s2[r - m];
      need[gone]++;
      if (need[gone] > 0) {
        missing++;
      }
    }
    if (missing === 0) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores m, the length of s1 and of the window.', 'The window must hold exactly m letters.', 's1.length read once.', 'Reading s1.length each time works the same way.', 'Fixing a window size.'),
      N(3, 'Creates need, the letters still needed per letter.', 'It starts as s1\'s counts and goes down as the window takes letters.', 'An empty object; letters become its keys.', 'An array of 26 counts works too but shows many zeros.', 'Building a frequency table.'),
      N(4, 'Takes each letter c of s1.', 'Every letter of s1 must be counted.', 'A for…of loop over the string.', 'An index loop works the same; the index is not needed.', 'Visiting each character once.'),
      N(5, 'Adds one to the count of c.', 'need starts as the letter counts of s1.', 'need[c] || 0 treats a new letter as 0, then adds 1.', 'Checking "c in need" first is longer and does the same.', 'Counting with a table.'),
      N(7, 'Sets missing = m, the letters of s1 not yet covered.', 'The empty window covers none of them.', 'A plain counter that falls as needs are met.', 'Comparing all counts after every move would cost up to 26 checks each time.', 'Summarising a table in one number.'),
      N(8, 'Declares ch, the letter entering the window.', 'Declaring it outside the loop keeps it visible in every step.', 'Starts as an empty string.', 'A const inside the loop would vanish between steps.', 'Holding the incoming element.'),
      N(9, 'Declares gone, the letter leaving the window.', 'Declaring it outside the loop keeps it visible in every step.', 'Starts as an empty string.', 'A const inside the if would vanish between steps.', 'Holding the outgoing element.'),
      N(10, 'Moves the window\'s right end to r.', 'Every position of s2 enters the window once.', 'r runs over every index of s2.', 'Restarting at each window start would be the slower method.', 'The leading pointer of a fixed-size sliding window.'),
      N(11, 'Reads the entering letter into ch.', 'Its count in need is about to change.', 'Indexing the string at r.', 'Reading s2[r] twice works but is harder to follow.', 'Taking the next element into a window.'),
      N(12, 'Checks whether s1 still needed this letter.', 'Only then does the window get closer to a match.', 'need[ch] > 0; a letter not in s1 reads as undefined, which is not > 0.', 'Decrementing missing for every letter would count extras as progress.', 'Deciding whether an element is useful.'),
      N(13, 'Lowers missing by one.', 'One more letter of s1 is now covered by the window.', 'missing-- subtracts one.', 'Recounting the whole table each time is slower.', 'Updating a summary counter.'),
      N(15, 'Takes one of letter ch from need.', 'need tracks s1\'s counts minus the window\'s counts; extras go negative.', 'Subtracts 1, treating a letter not seen before as 0.', 'Not allowing negatives would forget extra copies that later leave.', 'Updating a difference table.'),
      N(16, 'Checks whether the window now has more than m letters.', 'Once r reaches m, the letter at r - m must leave to keep the size m.', 'Compares r with m.', 'Waiting for a mismatch before shrinking makes the window size vary.', 'Keeping a fixed window size.'),
      N(17, 'Reads the leaving letter into gone.', 'It was the leftmost letter of the window.', 'Indexing s2 at r - m.', 'Keeping a separate left pointer works the same.', 'Taking the oldest element out of a window.'),
      N(18, 'Gives letter gone back to need.', 'The window no longer holds that copy.', 'need[gone]++; gone entered earlier, so its key exists.', 'Forgetting this makes need drift as the window slides.', 'Undoing an element\'s effect on a table.'),
      N(19, 'Checks whether that letter is needed again.', 'A positive count means the window lost a letter s1 needs.', 'need[gone] > 0 after the increment.', 'Raising missing whenever any letter leaves would count extras.', 'Deciding whether a removal hurts.'),
      N(20, 'Raises missing by one.', 'One letter of s1 is no longer covered.', 'missing++ adds one back.', 'Recounting the table would be slower.', 'Updating a summary counter.'),
      N(23, 'Checks whether nothing of s1 is missing.', 'The window has m letters and covers all m of s1, so the counts are equal.', 'Compares missing with 0.', 'Checking all 26 counts would give the same answer more slowly.', 'Detecting a full match.'),
      N(24, 'Reports that a rearrangement of s1 was found.', 'The current window is one.', 'Returns true at once.', 'Counting matches would answer a different question.', 'Early exit from a search.'),
      N(27, 'Reports that no window matches.', 'Every window of size m has been seen, or s2 was too short to hold one.', 'Returns false after the loop.', 'An extra length check up front is not needed; missing can never reach 0.', 'Exhaustive scan with no hit.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Counting s1 takes m steps and each letter of s2 enters and leaves the window once with O(1) work; the table has at most 26 keys.' },
  },
  teaching: {
    statement: 'Given two words s1 and s2 of lowercase letters, decide whether s2 contains a block of consecutive letters that is a rearrangement of s1 (the same letters, each used the same number of times, in any order).',
    inputFormat: 's1: a lowercase word. s2: a lowercase word.',
    outputFormat: 'true if some block of s2 is a rearrangement of s1, otherwise false.',
    intuition: 'A rearrangement must have the same length and the same letter counts. So slide a window of length m over s2 and keep its letter counts up to date as one letter enters and one leaves, instead of recounting.',
    bruteForce: 'Sort s1, then sort every length-m block of s2 and compare: O(n × m log m) time. Counting letters per window instead gives O(n × m).',
    optimal: 'One sliding window with a table of counts still needed and a single "missing" counter: O(n + m) time, O(1) space for the 26 letters.',
    edgeCases: ['s1 longer than s2: no window fits, so the answer is false.', 'Single letters: true exactly when s2 contains that letter.', 'Repeated letters in s1: the window needs the same number of each.', 'Up to 10,000 letters each in the original: sorting every window is slow there.'],
    mistakes: ['Checking only that the window uses the same set of letters, ignoring how many of each.', 'Letting the window grow past m letters, so extra letters hide inside it.', 'Searching for s1 as written instead of any rearrangement of it.'],
    hints: ['What do two words that are rearrangements of each other have in common?', 'When the window slides one place, which two letter counts change?'],
    interview: 'State the anagram test (equal letter counts), then the fixed-size sliding window. Mention the 26-count comparison and the cheaper "missing" or "matches" counter that makes each step O(1).',
  },
  examples: [
    { name: 'Hidden in the middle', raw: { s1: 'eat', s2: 'bteaz' }, why: 'The block "tea" (positions 1–3) uses the same three letters as "eat".' },
    { name: 's1 longer than s2', raw: { s1: 'ab', s2: 'a' }, why: 'No window of two letters fits in one letter, so the answer is false at once.' },
    { name: 'Right letters, wrong counts', raw: { s1: 'abb', s2: 'aabaa' }, why: 'Every window has a and b, but none has two b\'s, so the answer is false.' },
    { name: 'Near misses before a match', raw: { s1: 'abc', s2: 'abxcab' }, why: 'The windows "abx", "bxc" and "xca" each lack a letter: missing drops as a, b or c arrive and rises again when a needed a or b leaves, until "cab" at positions 3–5 covers all three.' },
    { name: 'Single letters', raw: { s1: 'z', s2: 'z' }, why: 'The smallest input: the only window is "z" itself.' },
  ],
  generate(rand) {
    const letters = rand() < 0.6 ? 'abc' : 'abcde';
    const pick = (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    const m = randInt(rand, 1, 5);
    const s1 = Array.from({ length: m }, pick).join('');
    const n = randInt(rand, 1, 10);
    let s2 = Array.from({ length: n }, pick).join('');
    if (rand() < 0.35 && n >= m) {
      const shuffled = s1.split('').sort(() => rand() - 0.5).join('');
      const at = randInt(rand, 0, n - m);
      s2 = s2.slice(0, at) + shuffled + s2.slice(at + m);
    }
    return { s1, s2 };
  },
});
