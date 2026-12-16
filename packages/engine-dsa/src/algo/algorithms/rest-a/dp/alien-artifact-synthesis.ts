import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly a: string;
  readonly b: string;
}

const header = solveNote(
  'returns the best value of 4 · LCS(C, D) - |C| - |D| over a piece C of a and a piece D of b',
  'the two strings a and b (their lengths n and m are read from them)',
  'A plain function over two strings; a table of numbers is all the state needed.',
  'Scoring how well two noisy records share a common thread, with a penalty for length.',
);

/** Longest common subsequence by memoised recursion (the oracle's own method). */
function lcs(c: string, d: string): number {
  const memo = new Map<string, number>();
  const go = (x: number, y: number): number => {
    if (x === c.length || y === d.length) return 0;
    const key = `${S(x)},${S(y)}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    const v = c[x] === d[y] ? 1 + go(x + 1, y + 1) : Math.max(go(x + 1, y), go(x, y + 1));
    memo.set(key, v);
    return v;
  };
  return go(0, 0);
}

function table(cells: unknown, rows: string, cols: string, cur: readonly [number, number] | null): ReturnType<typeof gridViz> {
  const t = (cells as number[][]).map((r) => r.map((x) => S(x)));
  return gridViz(t, {
    rowLabels: ['-', ...rows.split('')].slice(0, t.length),
    colLabels: ['-', ...cols.split('')].slice(0, (t[0] ?? []).length),
    current: cur,
    depsLabel: 'cells this one is computed from',
    deps: cur === null ? [] : [[cur[0] - 1, cur[1] - 1], [cur[0] - 1, cur[1]], [cur[0], cur[1] - 1]],
  });
}

export const alienArtifactSynthesis = problem<In, number>({
  id: 'alien-artifact-synthesis',
  title: 'Alien Artifact Synthesis',
  source: restCredit(1170, 'Alien Artifact Synthesis', [page('TakeUForward practice page: "Alien Artifact Synthesis"', 'https://takeuforward.org/practice/dsa/alien-artifact-synthesis')]),
  family: 'dp',
  catalogueIds: ['t1170'],
  fields: [
    { name: 'a', label: 'First string a', hint: 'Lowercase letters a–z, 1 to 5 of them. Its length is n.' },
    { name: 'b', label: 'Second string b', hint: 'Lowercase letters a–z, 1 to 5 of them. Its length is m.' },
  ],
  limits: 'Each string 1–5 lowercase letters. (The original allows lengths up to 5,000 and also passes n and m; here they are read from the strings. Five letters keep the restart-at-every-pair search readable.)',
  parse(raw): Parsed<In> {
    const a = lower(raw['a'], 'a', 5);
    if (!a.ok) return a;
    const b = lower(raw['b'], 'b', 5);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    let best = 0;
    for (let i = 0; i < a.length; i++)
      for (let k = i + 1; k <= a.length; k++)
        for (let j = 0; j < b.length; j++)
          for (let l = j + 1; l <= b.length; l++) {
            const c = a.slice(i, k);
            const d = b.slice(j, l);
            best = Math.max(best, 4 * lcs(c, d) - c.length - d.length);
          }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const cur: readonly [number, number] | null = typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['i'] <= input.a.length && v['j'] <= input.b.length ? [v['i'], v['j']] : null;
      return table(v['dp'], input.a, input.b, cur);
    }
    if (Array.isArray(v['L']) && typeof v['i'] === 'number' && typeof v['j'] === 'number' && (v['L'] as number[][]).length > 0) {
      const L = v['L'] as number[][];
      const x = typeof v['x'] === 'number' ? v['x'] : -1;
      const y = typeof v['y'] === 'number' ? v['y'] : -1;
      const cur: readonly [number, number] | null = x >= 1 && y >= 1 && x < L.length && y < (L[0] ?? []).length ? [x, y] : null;
      return table(L, input.a.slice(v['i']), input.b.slice(v['j']), cur);
    }
    const i = typeof v['i'] === 'number' ? [v['i']] : [];
    const j = typeof v['j'] === 'number' ? [v['j']] : [];
    return textViz([
      { label: 'a', text: input.a, hot: i },
      { label: 'b', text: input.b, hot: j },
    ]);
  },
  brute: {
    name: 'Restart an LCS table at every pair of starts',
    idea: 'Fix where C starts in a (i) and where D starts in b (j). One ordinary LCS table grown from there gives LCS(C, D) for every pair of ends at once, so each cell is a candidate score 4 · L - x - y. Doing this for all n · m starts costs O(n² m²).',
    watch: ['best', 'i', 'j', 'L', 'x', 'y'],
    listing: `function solve({ a, b }) {
  let best = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      const L = [];
      for (let x = 0; x <= a.length - i; x++) {
        L.push(new Array(b.length - j + 1).fill(0));
      }
      for (let x = 1; x <= a.length - i; x++) {
        for (let y = 1; y <= b.length - j; y++) {
          if (a[i + x - 1] === b[j + y - 1]) {
            L[x][y] = L[x - 1][y - 1] + 1;
          } else {
            L[x][y] = Math.max(L[x - 1][y], L[x][y - 1]);
          }
          best = Math.max(best, 4 * L[x][y] - x - y);
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the score of choosing two empty pieces.', 'The problem allows empty pieces, so the answer is never below 0.', 'Any real pair of pieces only replaces 0 when it scores more.', 'Starting at -Infinity would need a final max with 0 anyway.', 'A running maximum with a natural floor.'),
      N(3, 'Picks the start i of the piece C inside a.', 'Every start position of C has to be tried.', 'i runs over every index of a.', 'Fixing the end instead of the start is the other natural choice, used by the fast version.', 'The outer loop over one side of a pair of substrings.'),
      N(4, 'Picks the start j of the piece D inside b.', 'Each start in a pairs with each start in b.', 'j runs over every index of b.', 'Skipping j when b[j] differs from a[i] is safe only with a proof that such starts never help.', 'The second loop over a pair of substrings.'),
      N(5, 'Creates an empty LCS table L for this pair of starts.', 'A fresh table is needed because L depends on where both pieces start.', 'L will get one row per prefix length of a[i..].', 'Reusing one table and clearing it saves memory but not time.', 'Setting up a DP table for one subproblem.'),
      N(6, 'Adds rows for prefix lengths 0 to n - i of a[i..].', 'Row 0 stands for an empty piece of a, whose LCS with anything is 0.', 'x counts how many letters of a[i..] are in the prefix.', 'Array.from with a callback would build the rows in one line too.', 'Allocating a DP table with a zero border.'),
      N(7, 'Pushes a row of zeros, one cell per prefix length of b[j..] plus one.', 'Column 0 is the empty piece of b; the rest are filled later.', 'new Array(len).fill(0) gives a row of zeros.', 'fill on a shared row object would alias rows; a new array per row avoids that.', 'Allocating one row of a DP table.'),
      N(9, 'Grows the piece C = a[i .. i + x - 1] one letter at a time.', 'Each length x is a possible end of C.', 'x runs from 1 to the letters left in a.', 'Looping over ends instead of lengths only renames the index.', 'The row loop of an LCS table.'),
      N(10, 'Grows the piece D = b[j .. j + y - 1] one letter at a time.', 'Each length y is a possible end of D.', 'y runs from 1 to the letters left in b.', 'Swapping the loop order would fill by columns instead, with the same result.', 'The column loop of an LCS table.'),
      N(11, 'Checks whether the last letters of the two pieces match.', 'Matching last letters can both end the common subsequence.', 'Compares a[i + x - 1] with b[j + y - 1].', 'Comparing first letters would need the table filled from the other corner.', 'The branch of the classic LCS recurrence.'),
      N(12, 'Extends the LCS of the two shorter pieces by one.', 'Both last letters join the common subsequence.', 'Takes the diagonal cell and adds 1.', 'Taking the max with the neighbours too is harmless but never larger.', 'The match case of LCS.'),
      N(14, 'Keeps the better of dropping C\'s last letter or D\'s last letter.', 'Without a match, one of the last letters is not in the best common subsequence.', 'Math.max of the cell above and the cell to the left.', 'Also checking the diagonal is unnecessary: it is never larger than either.', 'The mismatch case of LCS.'),
      N(16, 'Scores this pair of pieces and keeps the best.', 'C has x letters and D has y letters, with L[x][y] letters in common.', 'Computes 4 · L - x - y and takes the max with best.', 'Scoring only at the bottom-right cell would miss every shorter end.', 'Turning each DP cell into a candidate answer.'),
      N(21, 'Returns the best score found.', 'Every pair of starts and ends has been scored.', 'best is at least 0, the empty choice.', 'Returning the pieces would need their starts and ends stored too.', 'The end of an exhaustive DP search.'),
    ],
    complexity: { time: 'O(n² m²)', space: 'O(n m)', reason: 'Each of the n · m pairs of starts fills a table of up to n · m cells in O(1) each; only one table is alive at a time.' },
  },
  optimal: {
    name: 'One table of best scores ending at each pair of letters',
    idea: 'Let dp[i][j] be the best score of pieces ending right after a[i - 1] and b[j - 1] (empty allowed, so at least 0). Adding a letter to either piece costs 1, and a matching pair of last letters adds 4 - 2 = 2. So dp[i][j] = max(0, dp[i-1][j] - 1, dp[i][j-1] - 1, and dp[i-1][j-1] + 2 on a match).',
    watch: ['n', 'm', 'dp', 'i', 'j', 'best'],
    listing: `function solve({ a, b }) {
  const n = a.length;
  const m = b.length;
  const dp = [];
  for (let i = 0; i <= n; i++) {
    dp.push(new Array(m + 1).fill(0));
  }
  let best = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = Math.max(0, dp[i - 1][j] - 1, dp[i][j - 1] - 1);
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = Math.max(dp[i][j], dp[i - 1][j - 1] + 2);
      }
      best = Math.max(best, dp[i][j]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads n, the length of a.', 'The table has one row per prefix of a.', 'a.length; the original passes n separately.', 'Passing n in as the original does gives the same number.', 'Naming sizes before building a table.'),
      N(3, 'Reads m, the length of b.', 'The table has one column per prefix of b.', 'b.length; the original passes m separately.', 'Using b.length everywhere is the same, only longer.', 'Naming sizes before building a table.'),
      N(4, 'Creates the table dp, empty.', 'dp[i][j] will hold the best score of pieces ending at a[i - 1] and b[j - 1].', 'Rows are pushed next.', 'Two rolling rows would cut memory to O(m).', 'Setting up a 2D DP table.'),
      N(5, 'Adds rows 0 to n.', 'Row 0 means "nothing taken from a", whose best score is 0.', 'i counts rows including the zero border.', 'Array.from would build it in one expression.', 'Allocating a DP table with a zero border.'),
      N(6, 'Pushes a row of m + 1 zeros.', 'Zero is both the border value and the empty choice.', 'new Array(m + 1).fill(0) makes a fresh row.', 'Sharing one row object between rows would make them change together.', 'Allocating one row of a DP table.'),
      N(8, 'Starts best at 0, the score of two empty pieces.', 'The answer is never negative because empty pieces are allowed.', 'The maximum over all cells is taken as they are filled.', 'Reading the maximum after the loops would need another pass.', 'Tracking the best cell of a DP table.'),
      N(9, 'Moves the end of C through a, row i.', 'Every end position in a is considered.', 'i runs from 1 to n; row i means C ends at a[i - 1].', 'Running backwards would need the recurrence written for starts instead.', 'The row loop of a 2D DP.'),
      N(10, 'Moves the end of D through b, column j.', 'Every pair of ends gets its own best score.', 'j runs from 1 to m; column j means D ends at b[j - 1].', 'Column-major order works equally; each cell only needs earlier ones.', 'The column loop of a 2D DP.'),
      N(11, 'Starts the cell from the cheaper options: empty, or one letter added to one piece.', 'Adding an unmatched letter to C or to D lowers the score by 1.', 'Takes the max of 0, the cell above minus 1 and the cell to the left minus 1.', 'Omitting 0 would let negative scores leak in, but an empty pair always scores 0.', 'The "skip a letter" transitions of an edit-style DP.'),
      N(12, 'Checks whether the two end letters match.', 'Only a match can raise the common subsequence by one.', 'Compares a[i - 1] with b[j - 1].', 'Precomputing a match table only moves the comparison.', 'The branch of an LCS-style recurrence.'),
      N(13, 'Takes the diagonal plus 2 if that is better.', 'Both letters join C and D (-2) and the LCS grows by 1 (+4): net +2.', 'Compares with the value from line 11.', 'Adding 4 and subtracting the lengths separately would need lengths stored per cell.', 'Folding a length penalty into the LCS recurrence.'),
      N(15, 'Keeps the best score seen so far.', 'The best pair of pieces can end anywhere, not only at the last letters.', 'Math.max of best and this cell.', 'Returning dp[n][m] would only cover pieces ending at both strings\' ends.', 'Answer = maximum over all cells, as in "local alignment".'),
      N(18, 'Returns the best score over all pairs of ends.', 'Every possible end pair has been filled.', 'best is at least 0.', 'Returning the whole table would let a caller recover the pieces.', 'The end of a 2D DP.'),
    ],
    complexity: { time: 'O(n m)', space: 'O(n m)', reason: 'Each of the n · m cells is filled once from three neighbours in O(1); the table has (n + 1)(m + 1) cells (two rolling rows would make it O(m)).' },
  },
  teaching: {
    statement: 'You get two strings a and b of lowercase letters. Pick a contiguous piece C of a and a contiguous piece D of b (either may be empty). Their score is 4 × (length of the longest common subsequence of C and D) - (length of C) - (length of D). Return the largest score you can get; picking two empty pieces scores 0.',
    inputFormat: 'a and b: two strings of lowercase letters. The original also passes their lengths n and m.',
    outputFormat: 'One whole number: the best score, at least 0.',
    intuition: 'Building C and D letter by letter from left to right, every letter costs 1, and every pair of matching letters used in the common subsequence earns 4 back (2 net for the pair). That is a "local alignment" score: track the best score of pieces that end at each pair of positions, and restart at 0 whenever going negative.',
    bruteForce: 'Fix both start positions and grow a normal LCS table from there; every cell (x, y) scores 4 · L - x - y. That is n · m tables of up to n · m cells: O(n² m²).',
    optimal: 'dp[i][j] = max(0, dp[i-1][j] - 1, dp[i][j-1] - 1, dp[i-1][j-1] + 2 if a[i-1] = b[j-1]); answer = the maximum cell. O(n m) time.',
    edgeCases: ['No letter in common: every non-empty choice scores below 0, so the answer is 0.', 'Single letters that match: C = D = that letter scores 4 - 1 - 1 = 2.', 'Identical strings of length k: taking both whole scores 4k - 2k = 2k.', 'The best pieces may sit in the middle of both strings, not at their ends.'],
    mistakes: ['Returning dp[n][m] instead of the maximum over all cells.', 'Forgetting the 0 option, so a bad prefix drags every later cell down.', 'Using whole-string LCS: the pieces must be contiguous, but their common subsequence need not be.'],
    hints: ['If you extend C by one letter that does not match, what happens to the score?', 'What is the net gain when the last letters of C and D match and both are used?'],
    interview: 'Recognise it as a local-alignment (Smith–Waterman style) DP: rewrite the score as per-letter costs and per-match gains. Mention the O(n² m²) restart idea first, then the O(n m) recurrence and the O(m) memory version with two rows.',
  },
  examples: [
    { name: 'Common thread in the middle', raw: { a: 'xabcy', b: 'zacbw' }, why: 'The best pieces are inside both strings and share a subsequence of two letters.' },
    { name: 'Nothing in common', raw: { a: 'abc', b: 'xyz' }, why: 'Every non-empty choice loses points, so the empty choice wins with 0.' },
    { name: 'Single matching letter', raw: { a: 'a', b: 'a' }, why: 'The smallest case with a match: 4 · 1 - 1 - 1 = 2.' },
    { name: 'Identical strings', raw: { a: 'abab', b: 'abab' }, why: 'Taking both whole strings scores 4 · 4 - 8 = 8.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abcd';
    return { a: randWord(rand, randInt(rand, 1, 5), letters), b: randWord(rand, randInt(rand, 1, 5), letters) };
  },
});
