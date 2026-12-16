import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import type { Pic } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const TITLE = 'Almost-Palindromic Substring';

const header = solveNote(
  'returns the length of the longest stretch of s that becomes a palindrome once exactly one of its letters is deleted',
  's',
  'A plain function over the string; nothing needs to persist between calls.',
  'Spotting text that is one typo away from reading the same both ways.',
);

/** Two-pointer check with one allowed skip: an independent test of a single substring. */
function oneSkipPalindrome(t: string): boolean {
  const isPal = (a: number, b: number): boolean => {
    let x = a;
    let y = b;
    while (x < y) {
      if (t[x] !== t[y]) return false;
      x++;
      y--;
    }
    return true;
  };
  let l = 0;
  let r = t.length - 1;
  while (l < r && t[l] === t[r]) {
    l++;
    r--;
  }
  if (l >= r) return true;
  return isPal(l + 1, r) || isPal(l, r - 1);
}

const brutePic: Pic<In> = (v, input) => {
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const d = typeof v['d'] === 'number' ? v['d'] : -1;
  const hot: number[] = [];
  for (let k = i; k >= 0 && k < j && k < input.s.length; k++) if (k !== d) hot.push(k);
  const off: number[] = d >= 0 && d < input.s.length ? [d] : [];
  const t = typeof v['t'] === 'string' ? v['t'] : '';
  return textViz([
    { label: 's', text: input.s, hot, off },
    { label: 'after the deletion', text: t },
  ]);
};

const tablePic: Pic<In> = (v, input) => {
  const n = input.s.length;
  const len = typeof v['len'] === 'number' ? v['len'] : 1;
  const ci = typeof v['i'] === 'number' ? v['i'] : -1;
  const almost = Array.isArray(v['almost']) ? (v['almost'] as boolean[][]) : [];
  const done = (i: number, j: number): boolean => j - i + 1 < len || (j - i + 1 === len && i <= ci);
  const cells = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j): string => (j < i ? '' : j === i ? '1 letter' : done(i, j) ? (almost[i]?.[j] === true ? 'yes' : 'no') : '')),
  );
  const cj = ci >= 0 ? ci + len - 1 : -1;
  const current: readonly [number, number] | null = ci >= 0 && cj < n && v['j'] !== undefined ? [ci, cj] : null;
  const tones = cells.map((row, i) => row.map((c, j): 'plain' | 'on' | 'done' | 'muted' => (current !== null && current[0] === i && current[1] === j ? 'on' : c === 'yes' ? 'done' : c === 'no' ? 'muted' : 'plain')));
  const deps: Array<readonly [number, number]> = current === null ? [] : [[ci + 1, cj - 1], [ci + 1, cj], [ci, cj - 1]].filter((p): p is [number, number] => (p[0] ?? 0) <= (p[1] ?? -1) && (p[0] ?? 0) < n && (p[1] ?? 0) >= 0);
  return gridViz(cells, {
    tones,
    current,
    deps,
    rowLabels: Array.from({ length: n }, (_, i) => `i=${S(i)} ${input.s[i] ?? ''}`),
    colLabels: Array.from({ length: n }, (_, j) => `j=${S(j)} ${input.s[j] ?? ''}`),
    depsLabel: 'inner and one-shorter stretches read to decide s[i..j]',
  });
};

export const almostPalindromicSubstring = problem<In, number>({
  id: 'almost-palindromic-substring',
  title: TITLE,
  source: restCredit(1355, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/almost-palindromic-substring')]),
  family: 'dp',
  catalogueIds: ['t1355'],
  fields: [{ name: 's', label: 'Text s', hint: '2 to 10 lowercase letters a–z, no spaces.' }],
  limits: '2–10 lowercase letters. (The original allows up to 2,500 letters; ten keep the whole table on screen and the brute force short.)',
  parse(raw): Parsed<In> {
    const w = lower(raw['s'], 's', 10);
    if (!w.ok) return w;
    if (w.input.length < 2) return err('s', 'Enter at least 2 letters: a stretch needs one letter to delete and something left over.');
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    let best = 0;
    for (let a = 0; a < s.length; a++)
      for (let b = a + 2; b <= s.length; b++) if (b - a > best && oneSkipPalindrome(s.slice(a, b))) best = b - a;
    return best;
  },
  format: (o) => S(o),
  pic: brutePic,
  brute: {
    name: 'Delete each letter of each stretch',
    idea: 'For every stretch s[i..j) of length at least 2, delete each of its letters in turn and test whether what is left reads the same reversed. Keep the longest stretch that passes. About n³ deletions, each costing O(n) to build and compare.',
    watch: ['best', 'i', 'j', 'd', 't'],
    pic: brutePic,
    listing: `function solve({ s }) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 2; j <= s.length; j++) {
      for (let d = i; d < j; d++) {
        const t = s.slice(i, d) + s.slice(d + 1, j);
        if (t === t.split('').reverse().join('') && j - i > best) {
          best = j - i;
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best length found so far at 0.', 'Any stretch that passes will be longer, so 0 is a safe starting point.', 'A plain number that only ever grows.', 'Starting at 2 would also work, since every two-letter stretch passes.', 'Keeping a running maximum over many candidates.'),
      N(3, 'Picks the first letter i of the stretch.', 'Every position may be where the longest stretch begins.', 'i runs over every index of s from left to right.', 'Trying lengths from longest down would allow an early stop, at the cost of clarity.', 'The outer loop of any all-substrings search.'),
      N(4, 'Picks the end j of the stretch, just past its last letter.', 'Stretches must keep at least one letter after the deletion, so j starts at i + 2.', 'j is exclusive, so the stretch is s.slice(i, j) and its length is j - i.', 'An inclusive end would need +1 in every length and slice.', 'Enumerating every substring by its two ends.'),
      N(5, 'Picks the letter d inside the stretch to delete.', 'Exactly one letter must go, and any of them might be the odd one out.', 'd runs from i up to j - 1, one deletion per pass.', 'Comparing from both ends first would find the right d directly; that is the faster idea.', 'Trying every single edit of a candidate.'),
      N(6, 'Builds the stretch with letter d removed, t.', 'The palindrome test has to look at what is left after the deletion.', 'The part before d and the part after d are sliced and joined.', 'Skipping d while comparing would avoid the copy but hides the idea.', 'Simulating one edit before checking a property.'),
      N(7, 'Checks that t reads the same reversed and that this stretch beats the best.', 'Only a palindrome after the deletion counts, and only a longer stretch improves the answer.', 'The reverse is built by splitting into letters, reversing and joining, then compared as text.', 'A two-pointer comparison avoids building the reversed copy.', 'Testing a candidate and a record in one condition.'),
      N(8, 'Records this stretch length as the new best.', 'It is the longest stretch seen so far that passes.', 'j - i is the length of s.slice(i, j).', 'Keeping i and j too would let the stretch itself be printed.', 'Updating a running maximum.'),
      N(13, 'Returns the longest passing length.', 'Every stretch and every deletion inside it has been tried.', 'best is at least 2, since any two letters lose one and leave a single letter.', 'Returning the stretch itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^4)', space: 'O(n)', reason: 'There are about n³/6 (stretch, deletion) choices and each builds and reverses a string of up to n letters; only one such string is held at a time.' },
  },
  optimal: {
    name: 'Interval table: palindrome and almost-palindrome',
    idea: 'Fill two tables over stretches s[i..j] from short to long. pal says the stretch is a palindrome. almost says it becomes one after one deletion: either its end letters match and the inside is almost, or deleting the first or last letter leaves a palindrome.',
    watch: ['n', 'pal', 'almost', 'best', 'len', 'i', 'j'],
    pic: tablePic,
    listing: `function solve({ s }) {
  const n = s.length;
  const pal = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(true));
  const almost = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(true));
  let best = 0;
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      const j = i + len - 1;
      pal[i][j] = s[i] === s[j] && pal[i + 1][j - 1];
      almost[i][j] = (s[i] === s[j] && almost[i + 1][j - 1]) || pal[i + 1][j] || pal[i][j - 1];
      if (almost[i][j]) {
        best = len;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s as n.', 'The tables and both loops are sized by it.', 'A plain read of s.length.', 'Reading s.length each time works too; n keeps the lines short.', 'Naming the input size before building tables.'),
      N(3, 'Builds the palindrome table pal, every cell true at first.', 'Empty and one-letter stretches are palindromes, and those cells are never overwritten.', 'An (n + 1) by (n + 1) grid, so that pal[i + 1][j - 1] never falls off the edge.', 'Special-casing lengths 1 and 2 would avoid the padding but add branches.', 'Interval DP where short stretches are trivially true.'),
      N(4, 'Builds the almost table, every cell true at first.', 'A stretch of zero or one letter counts as almost: the inside of a three-letter stretch with matching ends may be one letter.', 'Same shape and padding as pal.', 'A single table of "deletions needed" (0, 1 or more) would merge the two tables.', 'Pairing a strict table with a relaxed one.'),
      N(5, 'Starts the best length at 0.', 'The loop raises it each time a passing stretch is found.', 'Lengths are visited in increasing order, so the last pass that succeeds is the longest.', 'Scanning the finished table afterwards gives the same result.', 'A running maximum over a DP table.'),
      N(6, 'Picks the stretch length len, shortest first.', 'Each cell reads only shorter stretches, which must already be filled.', 'len grows from 2 up to n.', 'Looping i downward and j upward is the other valid fill order.', 'The usual order for interval DP.'),
      N(7, 'Picks where the stretch starts, i.', 'Every start that leaves room for len letters is a stretch to decide.', 'i runs while i + len still fits inside s.', 'A while loop would do the same.', 'Visiting every interval of one length.'),
      N(8, 'Works out the last index j of the stretch.', 'Both tables are indexed by the first and last letter.', 'j = i + len - 1, an inclusive end.', 'Looping over j and deriving i is equivalent.', 'Turning a (start, length) pair into two ends.'),
      N(9, 'Decides whether s[i..j] is a palindrome.', 'The almost rule below needs to know which shorter stretches are full palindromes.', 'The end letters must match and the inside s[i+1..j-1] must already be a palindrome.', 'Expanding around each centre fills the same facts in another order.', 'The classic palindrome interval table.'),
      N(10, 'Decides whether s[i..j] is one deletion away from a palindrome.', 'This is exactly the property the answer asks about.', 'Either the ends match and the inside is almost, or deleting s[i] or s[j] leaves a palindrome.', 'Trying every deletion position is the slow version this replaces.', 'A DP where one "mistake" may be spent somewhere inside.'),
      N(11, 'Checks whether this stretch passed.', 'Only passing stretches can raise the answer.', 'Reads the cell just written.', 'Folding it into Math.max works, but the branch shows when it fires.', 'Turning a table cell into an answer update.'),
      N(12, 'Records len as the best length so far.', 'Lengths come in increasing order, so the newest pass is also the longest.', 'A plain assignment; no comparison is needed.', 'best = Math.max(best, len) is the defensive equivalent.', 'Keeping the answer while filling the table.'),
      N(16, 'Returns the longest passing length.', 'Every stretch has been decided.', 'best is at least 2 because every two-letter stretch passes.', 'Returning the table instead would answer every stretch at once.', 'The end of an interval DP.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'Each of the about n²/2 stretches is decided in constant time from cells already filled; the two tables hold (n + 1)² cells each.' },
  },
  teaching: {
    statement: 'You are given a string s of lowercase letters. Call a stretch of consecutive letters almost-palindromic when deleting exactly one of its letters leaves something that reads the same forwards and backwards. Return the length of the longest almost-palindromic stretch of s.',
    inputFormat: 's: lowercase letters a–z, at least 2 of them.',
    outputFormat: 'One whole number: the length of the longest almost-palindromic stretch.',
    intuition: 'Compare a stretch from both ends. If the end letters match, the question passes to the inside. If they differ, one of them must be the deleted letter, and the rest must then be a true palindrome. That gives a rule over shorter stretches, so a table filled from short to long answers every stretch.',
    bruteForce: 'Try every stretch and every letter to delete, and test the leftover by reversing it: O(n⁴) time, O(n) memory.',
    optimal: 'Fill a palindrome table and an almost table over all stretches, shortest first, each cell in O(1): O(n²) time and memory.',
    edgeCases: ['Any two letters pass, so the answer is never below 2.', 'A palindrome of length 2 or more is itself almost-palindromic: delete its middle letter (or one of the two middle letters).', 'The whole string may pass, giving n.', 'A string with no matching letters anywhere still answers 2.'],
    mistakes: ['Forgetting that a stretch which is already a palindrome still passes, because deleting a middle letter keeps it one.', 'Letting a stretch use two deletions when the ends mismatch twice; after one deletion the rest must be a true palindrome.', 'Filling the table in an order where a cell reads a longer stretch that is not decided yet.'],
    hints: ['If the two end letters of a stretch differ, which letters could the deleted one be?', 'Once the single deletion has been used, what must the rest of the stretch be?'],
    interview: 'Clarify that exactly one letter is deleted and that a one-letter leftover counts as a palindrome. Start from the per-stretch two-pointer check (O(n³) overall), then present the interval DP. Expanding around centres while allowing one skip is another O(n²) route worth mentioning.',
  },
  examples: [
    { name: 'One stray letter inside', raw: { s: 'kayzak' }, why: 'Deleting z leaves kayak, so the whole string of 6 passes.' },
    { name: 'Not the whole string', raw: { s: 'xmadamq' }, why: 'Deleting x or q is not enough for all 7 letters; the answer 6 drops one end.' },
    { name: 'Nothing matches', raw: { s: 'pqrst' }, why: 'No three-letter stretch can lose a letter and read the same both ways, so the answer is 2.' },
    { name: 'Smallest input', raw: { s: 'zz' }, why: 'Two letters always pass: deleting one leaves a single letter.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const letters = rand() < 0.4 ? 'ab' : rand() < 0.6 ? 'abc' : 'abcde';
    if (rand() < 0.3) {
      const half = randWord(rand, Math.floor(n / 2), letters);
      const mirror = half + (n % 2 === 1 ? randWord(rand, 1, letters) : '') + half.split('').reverse().join('');
      const at = randInt(rand, 0, mirror.length);
      const s = (mirror.slice(0, at) + randWord(rand, 1, 'xyz') + mirror.slice(at)).slice(0, 10);
      return { s: s.length < 2 ? 'ab' : s };
    }
    return { s: randWord(rand, n, letters) };
  },
});
