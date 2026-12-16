import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns true when one or two single-letter changes can turn s into a palindrome',
  's',
  'A plain function fits: one string goes in and one yes/no answer comes out.',
  'Error-tolerant matching, such as "is this code word within two typos of a symmetric one?".',
);

/** The string with the mirrored pair being compared lit (and the reversed copy for the brute force). */
function draw(v: Vars, input: In): Viz {
  const n = input.s.length;
  if (typeof v['rev'] === 'string') {
    const i = typeof v['i'] === 'number' && v['i'] < n ? [v['i']] : [];
    return textViz(
      [
        { label: 's', text: input.s, hot: i },
        { label: 'reversed', text: v['rev'], hot: i },
      ],
      'the two characters compared at the same index are lit',
    );
  }
  const hot: number[] = [];
  const done: number[] = [];
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : n;
  if (i >= 0 && i < n) hot.push(i);
  if (j >= 0 && j < n && j !== i) hot.push(j);
  for (let k = 0; k < n; k++) if (k < i || k > j) done.push(k);
  return textViz([{ label: 's', text: input.s, hot, done }], 'the mirrored pair being compared is lit; checked pairs are settled');
}

export const validPalindromeIv = problem<In, boolean>({
  id: 'valid-palindrome-iv',
  title: 'Valid Palindrome IV',
  source: restCredit(509, 'Valid Palindrome IV', [
    tufPage('valid-palindrome-iv', 'Valid Palindrome IV'),
    doocs(2330, 'Valid Palindrome IV'),
    leetcode('valid-palindrome-iv', 2330, 'Valid Palindrome IV'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0509'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 100,000; twelve keeps every pair on screen.)`,
  parse: (raw): Parsed<In> => {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const t = s.split('');
    const n = t.length;
    let changes = 0;
    for (let k = 0; k < Math.floor(n / 2); k++) {
      const left = t[k] ?? '';
      if (t[n - 1 - k] !== left) {
        t[n - 1 - k] = left;
        changes++;
      }
    }
    return changes <= 2 && t.join('') === [...t].reverse().join('');
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: draw,
  brute: {
    name: 'Compare with a reversed copy',
    idea: 'Build the reversed string and count the indices where it disagrees with s. Each mismatched mirror pair shows up twice (once from each side), so up to two fixable pairs means up to four disagreements. Correct and linear, but it spends memory on a whole copy.',
    watch: ['rev', 'i', 'diff'],
    listing: `function solve({ s }) {
  const rev = s.split('').reverse().join('');
  let diff = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== rev[i]) {
      diff++;
    }
  }
  return diff <= 4;
}`,
    notes: [
      header,
      N(2, 'Builds rev, the string written backwards.', 'A palindrome equals its own reverse, so the differences show what must change.', 'split makes an array of letters, reverse flips it, join glues it back.', 'Reading s[s.length - 1 - i] directly avoids the copy (the optimal version).', 'Checking symmetry by comparing with a mirror image.'),
      N(3, 'Starts the disagreement count diff at 0.', 'The answer depends only on how many positions disagree.', 'diff grows by one per disagreeing index.', 'Collecting the indices in a list would also work but needs more memory.', 'Counting mismatches between two sequences.'),
      N(4, 'Walks every index i of s.', 'Each index is compared with the same index of the reversed copy.', 'i runs over all n positions, so each mirror pair is visited from both sides.', 'Stopping at the middle would count each pair once, with the limit 2 instead of 4.', 'Comparing two strings position by position.'),
      N(5, 'Checks whether s and rev differ at i.', 'A difference means s[i] and its mirror letter are not equal.', 'rev[i] is the same letter as s[n - 1 - i].', 'Comparing char codes says the same with more noise.', 'Spotting one mismatch between aligned strings.'),
      N(6, 'Counts one more disagreement.', 'Every disagreement belongs to a mirror pair that needs one change.', 'diff grows by one.', 'Stopping as soon as diff passes 4 would save time on long inputs.', 'Tallying mismatches.'),
      N(9, 'Returns whether at most four positions disagree.', 'Four disagreements are two mirror pairs, and one change fixes each pair; zero pairs can still take a harmless change.', 'A plain comparison with 4.', 'Using < 4 would wrongly reject strings with exactly two bad pairs.', 'Turning a mismatch count into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over n letters after building the reversed copy, which takes n extra cells of memory.' },
  },
  optimal: {
    name: 'Two pointers counting bad mirror pairs',
    idea: 'Put i at the start and j at the end and walk them toward each other. Each pair whose letters differ needs exactly one change (set either letter to the other). Stop with false as soon as a third bad pair appears; otherwise the answer is true, because even a palindrome can take one or two changes and stay one.',
    watch: ['i', 'j', 'ops'],
    listing: `function solve({ s }) {
  let i = 0;
  let j = s.length - 1;
  let ops = 0;
  while (i < j) {
    if (s[i] !== s[j]) {
      ops++;
    }
    if (ops > 2) {
      return false;
    }
    i++;
    j--;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Puts i on the first letter.', 'i walks the left half of the string.', 'Index 0 is the leftmost letter.', 'Comparing with a reversed copy would need extra memory.', 'Opening a squeeze from both ends.'),
      N(3, 'Puts j on the last letter.', 'j walks the right half, always mirroring i.', 'Index s.length - 1 is the rightmost letter.', 'Computing s.length - 1 - i each time works too but reads worse.', 'Opening a squeeze from both ends.'),
      N(4, 'Starts the change count ops at 0.', 'Only the number of changes needed decides the answer.', 'ops grows by one per bad mirror pair.', 'A list of bad pairs would also work but nobody needs which pairs they were.', 'Counting the cost of a repair.'),
      N(5, 'Keeps going while i is left of j.', 'When they meet (odd length) or cross (even length), every mirror pair has been checked.', 'Each pass moves both pointers inward by one.', 'A for loop to Math.floor(n / 2) does the same.', 'The squeeze loop of a palindrome check.'),
      N(6, 'Checks whether the mirror letters differ.', 'A palindrome needs every mirror pair to match.', 'A strict inequality between two one-letter strings.', 'Lower-casing first is not needed: the input is lowercase only.', 'The core test of any palindrome check.'),
      N(7, 'Counts one more change.', 'One change fixes the pair: set either letter to match the other.', 'ops grows by one.', 'Changing both letters would waste a change.', 'Paying for one repair.'),
      N(9, 'Checks whether more than two changes are already needed.', 'At most two changes are allowed, so a third bad pair decides the answer.', 'Compares ops with 2.', 'Checking only after the loop would also be correct but scans needlessly.', 'Stopping early once a budget is exceeded.'),
      N(10, 'Returns false: three or more pairs need fixing.', 'Each bad pair needs its own change and only two are allowed.', 'Ends the function at once.', 'Setting a flag and breaking would be longer.', 'Exiting early on a failed budget.'),
      N(12, 'Moves i one letter to the right.', 'The next mirror pair is one step inside.', 'i grows by one, to the next index.', 'Moving only one pointer would break the mirror pairing.', 'Closing in from the left.'),
      N(13, 'Moves j one letter to the left.', 'It stays the mirror partner of i.', 'j shrinks by one.', 'Moving both together keeps i + j equal to n - 1.', 'Closing in from the right.'),
      N(15, 'Returns true: at most two changes make it a palindrome.', 'With 0 bad pairs a change can still be spent harmlessly (the middle letter, or a matching pair changed together).', 'Reached only when the loop finishes without a third bad pair.', 'Returning ops >= 1 would wrongly reject strings that are already palindromes.', 'The accepting end of a budgeted check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each mirror pair is compared once, about n/2 comparisons, and only three numbers are stored.' },
  },
  teaching: {
    statement: 'You are given a string s of lowercase letters. One operation changes any single letter to any other letter. Decide whether doing exactly one or exactly two operations can leave s reading the same forwards and backwards.',
    inputFormat: 's: one word of lowercase letters a–z.',
    outputFormat: 'true if one or two letter changes can make s a palindrome, otherwise false.',
    intuition: 'Pair each letter with its mirror. A pair that already matches costs nothing; a pair that differs costs exactly one change. So the answer only depends on how many pairs differ: two or fewer is fine. Spare changes are never a problem, because changing the middle letter, or both letters of a pair together, keeps a palindrome a palindrome.',
    bruteForce: 'Compare s with its reversed copy and count disagreeing positions (each bad pair counts twice): O(n) time, O(n) memory.',
    optimal: 'Two pointers from both ends count bad mirror pairs and stop at the third: O(n) time, O(1) memory.',
    edgeCases: ['A single letter is already a palindrome, and changing it keeps it one: true.', 'A string that is already a palindrome is true, even though some change must be made.', 'Exactly two bad pairs is still true; three is false.', 'Two letters that differ, such as "ab", need one change: true.'],
    mistakes: ['Returning false for strings that are already palindromes because "at least one change is required".', 'Counting each bad pair twice when walking the whole string with one index.', 'Thinking one bad pair can need two changes; one change always fixes it.'],
    hints: ['If s[i] and its mirror letter differ, how many changes does that pair need?', 'If s is already a palindrome, can you spend a change without breaking it?'],
    interview: 'Confirm what "exactly one or two operations" means for strings that are already palindromes. Then give the two-pointer count with the early exit, and mention that the k-change version is the same loop with 2 replaced by k.',
  },
  examples: [
    { name: 'Two bad pairs, still fixable', raw: { s: 'abcdxyba' }, why: 'The pairs (c, y) and (d, x) differ; two changes fix them, so the answer is true.' },
    { name: 'Three bad pairs', raw: { s: 'mnopqr' }, why: 'Every mirror pair differs, so the third one triggers the early false.' },
    { name: 'A single letter', raw: { s: 'z' }, why: 'The smallest input: the pointers start crossed, the loop never runs, and the answer is true.' },
    { name: 'Already a palindrome', raw: { s: 'level' }, why: 'No pair differs; a harmless change to the middle letter keeps it a palindrome, so true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const half = randWord(rand, Math.ceil(n / 2), 'abc');
    const full = (half + half.slice(0, Math.floor(n / 2)).split('').reverse().join('')).split('');
    const flips = randInt(rand, 0, 4);
    for (let k = 0; k < flips; k++) full[randInt(rand, 0, n - 1)] = 'xyz'[randInt(rand, 0, 2)] ?? 'x';
    return { s: full.join('') };
  },
});
