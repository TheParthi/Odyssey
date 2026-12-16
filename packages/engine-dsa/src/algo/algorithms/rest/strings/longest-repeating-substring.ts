import type { Parsed, Viz } from '../../../types.js';
import { lower, textViz } from '../../basics/kit.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns the length of the longest piece of s that appears at least twice (the copies may overlap), or 0 if none does',
  's',
  'A plain function fits: one string goes in and one length comes out.',
  'Spotting repeated material: a phrase pasted twice, a motif that recurs in a sequence.',
);

/** Brute force: the piece at i and the piece at j, each lit on its own row. */
function pairPic(v: Vars, input: In): Viz {
  const len = typeof v['len'] === 'number' ? v['len'] : 0;
  const span = (start: unknown): number[] => {
    const out: number[] = [];
    if (typeof start !== 'number') return out;
    for (let x = start; x < start + len && x < input.s.length; x++) out.push(x);
    return out;
  };
  return textViz(
    [
      { label: 'piece at i', text: input.s, hot: span(v['i']) },
      { label: 'piece at j', text: input.s, hot: span(v['j']) },
    ],
    'the two pieces of length len being compared',
  );
}

/** Optimal: the table of common-suffix lengths, with the cell being filled lit. */
function tablePic(v: Vars, input: In): Viz {
  const n = input.s.length;
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : [];
  const cells: string[][] = [];
  for (let r = 1; r <= n; r++) {
    const row = dp[r];
    cells.push(Array.from({ length: n }, (_, c) => (c + 1 > r && Array.isArray(row) && typeof row[c + 1] === 'number' ? S(row[c + 1]) : '')));
  }
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  const current: readonly [number, number] | null = i !== null && j !== null && i >= 1 && i <= n && j > i && j <= n ? [i - 1, j - 1] : null;
  const deps: (readonly [number, number])[] = current !== null && current[0] >= 1 ? [[current[0] - 1, current[1] - 1]] : [];
  return gridViz(cells, {
    rowLabels: input.s.split('').map((c, k) => `${S(k)}:${c}`),
    colLabels: input.s.split('').map((c, k) => `${S(k)}:${c}`),
    current,
    deps,
    depsLabel: 'the diagonal cell a match extends',
  });
}

export const longestRepeatingSubstring = problem<In, number>({
  id: 'longest-repeating-substring',
  title: 'Longest Repeating Substring',
  source: restCredit(443, 'Longest Repeating Substring', [
    tufPage('longest-repeating-substring', 'Longest Repeating Substring'),
    doocs(1062, 'Longest Repeating Substring'),
    leetcode('longest-repeating-substring', 1062, 'Longest Repeating Substring'),
  ]),
  family: 'dp',
  catalogueIds: ['t0443'],
  fields: [{ name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 2,000; ten keeps the whole table on screen.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['s'], 's', MAX_LEN);
    if (!a.ok) return a;
    return { ok: true, input: { s: a.input } };
  },
  oracle({ s }) {
    let best = 0;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j <= s.length; j++) {
        const piece = s.slice(i, j);
        if (s.indexOf(piece, i + 1) !== -1) best = Math.max(best, piece.length);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: tablePic,
  brute: {
    name: 'Try lengths from longest down',
    idea: 'For each length from n - 1 down to 1, compare every pair of pieces of that length. The first length with a matching pair is the answer, because no longer length had one. Many pairs are compared, each by building two slices.',
    watch: ['len', 'i', 'j'],
    pic: pairPic,
    listing: `function solve({ s }) {
  for (let len = s.length - 1; len >= 1; len--) {
    for (let i = 0; i + len <= s.length; i++) {
      for (let j = i + 1; j + len <= s.length; j++) {
        if (s.slice(i, i + len) === s.slice(j, j + len)) {
          return len;
        }
      }
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Picks a piece length len, from n - 1 down to 1.', 'Trying long lengths first means the first success is the answer; the whole string can never repeat, so n - 1 is the most.', 'len shrinks by one each round.', 'Going up from 1 would have to finish every length before knowing the best.', 'Searching candidates from best to worst so the first hit wins.'),
      N(3, 'Picks the start i of the first piece.', 'The first copy may start anywhere that leaves room for len letters.', 'i + len <= s.length keeps the piece inside the string.', 'Collecting all pieces of this length into a set would avoid the pair loop.', 'The outer loop of an all-pairs comparison.'),
      N(4, 'Picks the start j of a later piece.', 'The second copy must start at a different place; starting after i visits each pair once.', 'j begins at i + 1, so overlapping copies are allowed.', 'Starting j at i + len would wrongly forbid overlapping copies.', 'Enumerating unordered pairs of positions.'),
      N(5, 'Checks whether the two pieces are the same text.', 'Equal pieces mean this piece occurs at least twice.', 'Two slices of length len compared as strings.', 'Comparing letter by letter can stop early, but slices read more plainly.', 'Testing a candidate pair.'),
      N(6, 'Returns len: a repeated piece of this length exists.', 'Every longer length was already tried without success.', 'Leaves all three loops at once.', 'Recording it and continuing would waste work on shorter lengths.', 'Returning the first success of a best-first search.'),
      N(11, 'Returns 0: no piece appears twice.', 'Even single letters were all different, so nothing repeats.', 'Reached only when every length failed.', 'Returning -1 would not match the problem\'s "0 if none".', 'Reporting the empty result after an exhausted search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n)', reason: 'There are n lengths, about n² pairs per length, and each comparison builds slices of up to n letters; the slices take O(n) memory at a time.' },
  },
  optimal: {
    name: 'Table of common-suffix lengths',
    idea: 'Let dp[i][j] (with i < j) be how many letters match when reading backwards from position i - 1 and position j - 1 together. If those two letters are equal, the match is one longer than the one ending just before both. The largest cell is the longest piece that occurs twice.',
    watch: ['n', 'i', 'j', 'dp', 'best'],
    listing: `function solve({ s }) {
  const n = s.length;
  const dp = [];
  for (let i = 0; i <= n; i++) {
    dp.push(new Array(n + 1).fill(0));
  }
  let best = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = i + 1; j <= n; j++) {
      if (s[i - 1] === s[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        best = Math.max(best, dp[i][j]);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s in n.', 'The table has one row and one column per position, plus a border of zeros.', 'A plain read of s.length.', 'Reading s.length in every bound works but is noisier.', 'Naming a size before building a table.'),
      N(3, 'Starts the table dp as an empty list of rows.', 'dp[i][j] will be the length of the common piece ending at positions i - 1 and j - 1.', 'Rows are pushed in the next loop.', 'Keeping only the previous row would cut memory to O(n).', 'Setting up a two-dimensional dynamic-programming table.'),
      N(4, 'Walks over row indices 0 to n.', 'Row 0 is the zero border; rows 1 to n stand for positions 0 to n - 1.', 'i runs up to and including n.', 'Stopping at n - 1 would drop the last position.', 'Building the rows of a table.'),
      N(5, 'Adds a fresh row of n + 1 zeros.', 'Each row must be its own array, and zero is the right value for any pair that does not match.', 'new Array(n + 1).fill(0) runs anew for every row.', 'Filling the outer array with one shared row would alias all rows.', 'Allocating a table row safely.'),
      N(7, 'Starts the best length at 0.', 'Zero is the answer when no letter repeats.', 'A running maximum.', 'Scanning the table at the end gives the same value with another pass.', 'Keeping a running maximum.'),
      N(8, 'Walks over the first position i (1-based).', 'Every pair of end positions must be considered once.', 'i runs from 1 to n; row i - 1 is already filled when row i is computed.', 'Walking by diagonals also works and is how the space-saving version goes.', 'The outer loop of a pairwise table fill.'),
      N(9, 'Walks over the later position j, always after i.', 'The two copies must end at different positions; j > i counts each pair once.', 'j runs from i + 1 to n.', 'Filling j < i too would just mirror the same values.', 'Enumerating ordered pairs of end positions.'),
      N(10, 'Checks whether the letters at the two positions are equal.', 'A common piece can only end here if its last letters match.', 'Positions are 1-based in the table, so the letters are s[i - 1] and s[j - 1].', 'Comparing longer slices here would redo work the table already holds.', 'The case split of a longest-common-suffix recurrence.'),
      N(11, 'Extends the match ending one step earlier by one letter.', 'The pieces ending at i - 1 and j - 1 in the table, shifted back by one, matched for dp[i - 1][j - 1] letters.', 'Reads the diagonal cell, which is already final.', 'Mismatched pairs keep their 0, so no else branch is needed.', 'Extending a match in a sequence-comparison table.'),
      N(12, 'Keeps the larger of best and this cell.', 'This cell is the length of a piece that appears at two places.', 'Math.max with the freshly written cell.', 'An if (dp[i][j] > best) assignment does the same.', 'Updating a running maximum while filling a table.'),
      N(16, 'Returns the longest repeated length.', 'Every pair of end positions has been considered.', 'best is still 0 if no two letters were ever equal.', 'Returning the piece itself would need its end position too.', 'Reading the answer from a running maximum.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'About n²/2 cells are filled, each in constant time, and the full (n + 1) × (n + 1) table is kept.' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters, find the longest piece (a run of consecutive letters) that appears in at least two different places. The two places may overlap. Return its length, or 0 if every letter of the string is different.',
    inputFormat: 's: a non-empty string of lowercase letters a–z.',
    outputFormat: 'One whole number: the length of the longest piece that occurs at least twice, or 0.',
    intuition: 'A piece that occurs twice ends at two positions i and j, and reading backwards from them the letters agree for its whole length. So the question becomes: over all pairs of positions, what is the longest backwards agreement? Each pair\'s value is the previous pair\'s value plus one when the letters match.',
    bruteForce: 'For each length from long to short, compare every pair of pieces of that length: about O(n⁴) with slicing.',
    optimal: 'Fill dp[i][j] = dp[i - 1][j - 1] + 1 when s[i - 1] equals s[j - 1] (i < j), keeping the largest: O(n²) time and memory. Binary search on the length with rolling hashes is another known route.',
    edgeCases: ['A single letter → nothing can repeat, so 0.', 'All letters different → 0.', 'The same letter n times → n - 1, using overlapping copies.', 'Overlapping copies count, as in "abab" + "ab": the copies may share letters.'],
    mistakes: ['Forbidding overlap (starting the second copy only after the first ends).', 'Letting i equal j, which compares a piece with itself and always "finds" the whole string.', 'Off-by-one between 1-based table indices and 0-based string positions.'],
    hints: ['If a piece of length 4 appears twice, does a piece of length 3 also appear twice?', 'Think about the last letters of the two copies: what must be true of the letters just before them?'],
    interview: 'Ask whether overlapping copies count. Give the table solution first, then mention binary search on the length with a rolling hash (O(n log n) expected) or a suffix array for very long strings.',
  },
  examples: [
    { name: 'Overlapping copies', raw: { s: 'tomtomtom' }, why: '"tomtom" starts at 0 and at 3, sharing the middle "tom": the answer is 6.' },
    { name: 'A short repeat', raw: { s: 'hellohey' }, why: '"he" appears at 0 and at 5, and nothing longer repeats: 2.' },
    { name: 'All letters different', raw: { s: 'wxyz' }, why: 'No letter appears twice, so the answer is 0.' },
    { name: 'One letter many times', raw: { s: 'aaaa' }, why: '"aaa" appears at 0 and at 1: overlap gives n - 1 = 3.' },
    { name: 'A single letter', raw: { s: 'q' }, why: 'The smallest input: nothing can repeat, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const alpha = rand() < 0.5 ? 'ab' : 'abcdefg';
    let s = '';
    for (let k = 0; k < n; k++) s += alpha[randInt(rand, 0, alpha.length - 1)] ?? 'a';
    return { s };
  },
});
