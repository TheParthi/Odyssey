import { lower, randWord, textViz, type TextRow } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the smallest index whose letter equals the letter at the mirrored position from the end, or -1 when no index does',
  's',
  'A plain function is enough: the work is one scan over a short string.',
  'Palindrome checks, comparing a sequence with its reverse, or any front-and-back pairing of positions.',
);

export const earliestMirrorMatchIndex = problem<In, number>({
  id: 'earliest-mirror-match-index',
  title: 'Earliest Mirror Match Index',
  source: restCredit(1328, 'Earliest Mirror Match Index', [
    page('TakeUForward practice page: "Earliest Mirror Match Index"', 'https://takeuforward.org/practice/dsa/earliest-mirror-match-index'),
  ]),
  family: 'string',
  catalogueIds: ['t1328'],
  fields: [{ name: 's', label: 'String s', hint: '1 to 12 lowercase letters a–z.' }],
  limits: '1–12 lowercase letters. (The original allows up to 100 letters; twelve keeps every step readable.)',
  parse(raw): Parsed<In> {
    const w = lower(raw['s'], 's', 12);
    if (!w.ok) return w;
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    let best = -1;
    for (let p = s.length - 1; p >= 0; p--) if (s.charAt(p) === s.charAt(s.length - 1 - p)) best = p;
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : input.s.length - 1 - i;
    const hot: number[] = i >= 0 && i < input.s.length ? [i, j] : [];
    const rows: TextRow[] = [{ label: 's', text: input.s, hot }];
    if (typeof v['rev'] === 'string') rows.push({ label: 'reversed', text: v['rev'], hot: i >= 0 ? [i] : [] });
    return textViz(rows);
  },
  brute: {
    name: 'Build the reverse and compare position by position',
    idea: 'The letter at the mirrored position of i is the letter at index i of the reversed string. Build the reversed string one letter at a time, then walk both strings together and stop at the first index where they agree.',
    watch: ['n', 'rev', 'k', 'i'],
    listing: `function solve({ s }) {
  const n = s.length;
  let rev = '';
  for (let k = n - 1; k >= 0; k--) {
    rev += s[k];
  }
  for (let i = 0; i < n; i++) {
    if (s[i] === rev[i]) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s as n.', 'Both loops and the mirror formula n - 1 - i depend on it.', 'Reads s.length once into a constant.', 'Reading s.length in every loop test works too but is noisier.', 'Naming a size that several loops use.'),
      N(3, 'Starts the reversed copy as an empty string.', 'The letters will be appended from the last one to the first.', 'An empty string grows with +=, one letter per pass.', 'A one-liner with split, reverse and join hides the steps the trace should show.', 'Building a derived string piece by piece.'),
      N(4, 'Walks over s from its last index down to 0.', 'Reading backwards and appending forwards produces the reverse.', 'k starts at n - 1 and drops by one until it passes 0.', 'Writing into a fixed array at index n - 1 - k works as well.', 'Any time a sequence must be read in reverse order.'),
      N(5, 'Appends the letter at index k to the reversed copy.', 'After every pass rev holds the last few letters of s, in reverse.', 'String concatenation with +=.', 'An array of letters joined at the end avoids repeated string copies.', 'Collecting characters in a new order.'),
      N(7, 'Walks over every index i from the front.', 'The smallest matching index is wanted, so the first hit can be returned.', 'i runs from 0 to n - 1.', 'Stopping at the middle is enough, as the optimal shows; this version checks all n.', 'A left-to-right search for the first match.'),
      N(8, 'Checks whether the letter at i equals the letter at i in the reverse.', 'rev[i] is s[n - 1 - i], the mirrored letter.', 'One character comparison per index.', 'Comparing s[i] with s[n - 1 - i] directly skips building rev.', 'Testing one position against its mirror.'),
      N(9, 'Returns i, the first index that matches its mirror.', 'Every smaller index was checked and failed.', 'The search stops at the first hit.', 'Collecting all hits and taking the smallest does more work.', 'Returning the first index that satisfies a test.'),
      N(12, 'Returns -1 because no index matched its mirror.', 'This only happens for an even length: with an odd length the middle letter is its own mirror.', 'Reached only after the loop checked every index.', 'Returning null would also signal "none" but the task asks for -1.', 'Reporting that a search found nothing.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass builds the reversed copy of n letters and one pass compares them; the copy itself takes n characters of extra space.' },
  },
  optimal: {
    name: 'Two pointers that meet in the middle',
    idea: 'Index i matches exactly when its mirror n - 1 - i matches, so only the first half needs checking. Move a front pointer up and a back pointer down together and stop at the first pair of equal letters; if they cross without a match, the answer is -1.',
    watch: ['n', 'i', 'j'],
    listing: `function solve({ s }) {
  const n = s.length;
  let i = 0;
  let j = n - 1;
  while (i <= j) {
    if (s[i] === s[j]) {
      return i;
    }
    i++;
    j--;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s as n.', 'The back pointer starts at the last index, n - 1.', 'Reads s.length once into a constant.', 'Reading s.length directly where needed works too.', 'Naming a size used to place a pointer.'),
      N(3, 'Puts the front pointer i on the first letter.', 'Indices are tried from the smallest, so the first match is the answer.', 'i starts at 0 and only moves right.', 'A for loop over i with j computed each time also works.', 'The left end of a two-pointer scan.'),
      N(4, 'Puts the back pointer j on the last letter, the mirror of index 0.', 'j always equals n - 1 - i, the mirrored position of i.', 'j starts at n - 1 and only moves left.', 'Computing n - 1 - i on each pass avoids a second variable.', 'The right end of a two-pointer scan.'),
      N(5, 'Keeps going while the pointers have not crossed.', 'Past the middle every index is the mirror of one already checked, so it cannot be smaller and match.', 'The test i <= j includes the middle letter when n is odd.', 'Looping to n would repeat each pair from the other side.', 'Front-and-back scans that meet in the middle.'),
      N(6, 'Checks whether the letters at i and j are the same.', 'That is exactly the mirror-match condition for index i.', 'One character comparison per pass.', 'Comparing with a reversed copy, as the brute force does, needs extra space.', 'Testing a pair of mirrored positions.'),
      N(7, 'Returns i, the smallest index matching its mirror.', 'Every smaller index was checked on an earlier pass and failed.', 'Stops the scan at the first equal pair.', 'Returning j would give the larger index of the pair instead.', 'Returning the first index that satisfies a test.'),
      N(9, 'Moves the front pointer one step right.', 'The pair (i, j) did not match, so the next index is tried.', 'i grows by exactly one.', 'A for loop header could do this increment instead.', 'Advancing the left pointer.'),
      N(10, 'Moves the back pointer one step left.', 'It must stay the mirror of i, which just grew by one.', 'j drops by one, keeping i + j equal to n - 1.', 'Recomputing j from i works as well.', 'Advancing the right pointer in step.'),
      N(12, 'Returns -1 because the pointers crossed without a match.', 'Only an even-length string can get here; an odd length meets at the middle letter, which matches itself.', 'Reached after every pair of the first half failed.', 'Returning null would also mean "none" but the task asks for -1.', 'Reporting that a search found nothing.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n / 2 + 1 pairs are compared, each in constant time, and only two index variables are kept.' },
  },
  teaching: {
    statement: 'You are given a string s of n lowercase letters. The mirror of index i is index n - 1 - i (the same distance from the end as i is from the start). Return the smallest index i whose letter equals the letter at its mirror. An index that is its own mirror (the middle of an odd-length string) always matches. If no index matches, return -1.',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'One number: the smallest matching index, or -1.',
    intuition: 'Index i matches its mirror exactly when the mirror matches i, so matches come in pairs around the middle and the smallest one lies in the first half. Walk inward from both ends and stop at the first equal pair.',
    bruteForce: 'Build the reversed string and compare it with s index by index from the front, stopping at the first equal letter: O(n) time and O(n) extra space.',
    optimal: 'Two pointers i = 0 and j = n - 1 move toward each other; return i at the first s[i] = s[j]; if they cross, return -1: O(n) time, O(1) space.',
    edgeCases: ['A single letter: it is its own mirror, so the answer is 0.', 'Odd length: the middle letter always matches, so the answer is never -1.', 'Even length with no equal mirrored pair, such as "ab": the answer is -1.', 'A string whose first and last letters agree: the answer is 0 at once.'],
    mistakes: ['Comparing s[i] with s[n - i] instead of s[n - 1 - i] (off by one).', 'Forgetting that the middle index of an odd-length string matches itself.', 'Scanning the whole string and returning the last match instead of the first.'],
    hints: ['Which index is the mirror of index 0? Of index 1?', 'If index i matches its mirror, what about the mirror index itself?', 'Do you ever need to look past the middle?'],
    interview: 'State the mirror formula n - 1 - i out loud, note the symmetry (a match at i implies one at n - 1 - i), and conclude that the first half suffices. Mention that -1 is only possible for even lengths. The TakeUForward page\'s second worked example does not agree with its own rule; Odyssey follows the rule as written.',
  },
  examples: [
    { name: 'Match in the middle', raw: { s: 'lemon' }, why: 'l–n and e–o differ; the middle m is its own mirror, so the answer is 2.' },
    { name: 'Match on the second pair', raw: { s: 'xyzzyw' }, why: 'x and w differ, then y and y agree: the answer is 1.' },
    { name: 'No match at all', raw: { s: 'pqrstq' }, why: 'An even length where p–q, q–t and r–s all differ: the answer is -1.' },
    { name: 'Ends agree', raw: { s: 'neon' }, why: 'The first and last letters are both n, so the answer is 0.' },
    { name: 'One letter', raw: { s: 'a' }, why: 'The smallest string: index 0 is its own mirror.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 10);
    return { s: randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdefg') };
  },
});
