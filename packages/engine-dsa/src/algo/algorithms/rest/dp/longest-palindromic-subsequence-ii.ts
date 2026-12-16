import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_N = 8;

const header = solveNote(
  'returns the length of the longest even-length palindromic subsequence of s whose neighbouring letters differ, except the two in the middle',
  's',
  'A plain function is enough: one string in, one length out.',
  'Palindrome subsequence questions with an extra rule about neighbouring letters.',
);

function draw(v: Vars, input: In): Viz {
  const n = input.s.length;
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && v['i'] < n) hot.push(v['i']);
  if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < n) hot.push(v['j']);
  const last = typeof v['last'] === 'string' && v['last'] !== '' ? `outer letter not allowed: ${v['last']}` : 'no outer letter yet';
  return textViz([{ label: 's', text: input.s, hot }], `the window s[i..j]; ${last}`);
}

function drawRow(v: Vars, input: In): Viz {
  if (!Array.isArray(v['row']) || !Array.isArray(v['letters'])) return draw(v, input);
  const row = v['row'] as number[];
  const letters = v['letters'] as string[];
  const c = typeof v['c'] === 'number' && v['c'] < row.length ? v['c'] : null;
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  const j = typeof v['j'] === 'number' ? v['j'] : 0;
  return gridViz([row.map((x) => S(x))], {
    rowLabels: [`s[${S(i)}..${S(j)}]`],
    colLabels: [...letters.map((l) => `not ${l}`), 'any'],
    current: c === null ? null : [0, c],
    depsLabel: 'longest good palindrome inside s[i..j] whose outer letter is not the column\'s letter',
  });
}

function good(t: string): boolean {
  const m = t.length;
  if (m === 0 || m % 2 === 1) return false;
  for (let k = 0; k < m; k++) if (t[k] !== t[m - 1 - k]) return false;
  for (let k = 0; k + 1 < m; k++) if (k !== m / 2 - 1 && t[k] === t[k + 1]) return false;
  return true;
}

export const longestPalindromicSubsequenceIi = problem<In, number>({
  id: 'longest-palindromic-subsequence-ii',
  title: 'Longest Palindromic Subsequence II',
  source: restCredit(752, 'Longest Palindromic Subsequence II', [
    tufPage('longest-palindromic-subsequence-ii', 'Longest Palindromic Subsequence II'),
    doocs(1682, 'Longest Palindromic Subsequence II'),
    leetcode('longest-palindromic-subsequence-ii', 1682, 'Longest Palindromic Subsequence II'),
  ]),
  family: 'dp',
  catalogueIds: ['t0752'],
  fields: [{ name: 's', label: 'String s', hint: `1 to ${S(MAX_N)} lowercase letters a–z.` }],
  limits: `1–${S(MAX_N)} lowercase letters. (The original allows 250; ${S(MAX_N)} keeps the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_N);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let best = 0;
    for (let mask = 1; mask < 1 << s.length; mask++) {
      let t = '';
      for (let k = 0; k < s.length; k++) if ((mask >> k) & 1) t += s[k];
      if (t.length > best && good(t)) best = t.length;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Match the ends, or drop one end',
    idea: 'Look at the window s[i..j] and the outer letter of the pair just placed around it (last). If both ends hold the same letter and it differs from last, wrap them around the best answer inside. Otherwise drop the left end or the right end and keep the longer result. Nothing is remembered, so windows are solved again and again.',
    watch: ['i', 'j', 'last'],
    listing: `function solve({ s }) {
  function longest(i, j, last) {
    if (i >= j) {
      return 0;
    }
    if (s[i] === s[j] && s[i] !== last) {
      return 2 + longest(i + 1, j - 1, s[i]);
    }
    return Math.max(longest(i + 1, j, last), longest(i, j - 1, last));
  }
  return longest(0, s.length - 1, '');
}`,
    notes: [
      header,
      N(2, 'Declares longest(i, j, last): the longest good palindrome inside s[i..j] whose outer letter is not last.', 'The pair placed just outside the window is the only earlier choice that limits what goes inside.', 'i and j are the window ends; last is the letter of the pair around it, or empty at the start.', 'Passing the whole palindrome built so far would work but blocks reuse.', 'An interval recursion with one extra piece of state.'),
      N(3, 'Checks whether the window has fewer than two letters.', 'A good palindrome has even length, so it needs at least two letters.', 'i >= j covers both an empty window and a single letter.', 'Returning 1 for one letter, as in the classic problem, would allow odd lengths.', 'The base case of an interval recursion.'),
      N(4, 'Returns 0 for a window too small to hold a pair.', 'No pair fits, so nothing can be added.', 'Returns 0 to the caller.', 'Any other value would add letters that do not exist.', 'A neutral base value for a maximum.'),
      N(6, 'Checks whether both ends match and differ from the outer letter.', 'Only then can these two letters become the new outer pair without two equal neighbours.', 'Compares s[i] with s[j], then s[i] with last.', 'Ignoring last gives the classic longest palindromic subsequence instead.', 'Testing whether the ends can be used as a pair.'),
      N(7, 'Uses the two ends as a pair and solves the inside with s[i] as the new outer letter.', 'Any good palindrome here can be moved so its outer pair sits on these two ends, so taking them never loses.', 'Adds 2 for the pair and recurses on s[i+1..j-1].', 'Also trying to drop an end here is safe but never gives more.', 'The match case of an interval recursion.'),
      N(9, 'Drops the left end or the right end and keeps the longer answer.', 'The ends cannot be paired, so one of them is not used.', 'Two calls on the shorter windows, combined with Math.max.', 'Dropping both ends at once would miss palindromes that use one of them.', 'The skip case of an interval recursion.'),
      N(11, 'Asks for the whole string with no outer letter yet.', 'At the start every letter may be the outer pair.', 'An empty string never equals a letter, so no pair is blocked.', 'A special marker like "#" works the same way.', 'Kicking off an interval recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'When the ends do not match, the call splits into two windows one letter shorter, so the calls can double per level; the recursion is at most n deep.' },
  },
  better: {
    name: 'Same recursion, memoised on (i, j, last)',
    idea: 'The answer for a window depends only on i, j and the outer letter last. Store it under that triple the first time; with n² windows and at most 27 values of last, the work drops from exponential to O(n² · C).',
    watch: ['i', 'j', 'last', 'key', 'best'],
    listing: `function solve({ s }) {
  const memo = new Map();
  function longest(i, j, last) {
    if (i >= j) {
      return 0;
    }
    const key = i + ',' + j + ',' + last;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let best = 0;
    if (s[i] === s[j] && s[i] !== last) {
      best = 2 + longest(i + 1, j - 1, s[i]);
    } else {
      best = Math.max(longest(i + 1, j, last), longest(i, j - 1, last));
    }
    memo.set(key, best);
    return best;
  }
  return longest(0, s.length - 1, '');
}`,
    notes: [
      header,
      N(2, 'Makes an empty memo of finished windows.', 'The same window with the same outer letter is reached along many paths.', 'A Map from "i,j,last" to a length.', 'A 3-D array needs the letters numbered first; the optimal version does that.', 'Top-down dynamic programming on three values.'),
      N(3, 'Declares longest(i, j, last), the same question as the plain recursion.', 'Caching changes how often it runs, not what it means.', 'i and j bound the window; last is the outer pair\'s letter.', 'Dropping last from the state would give wrong answers.', 'Wrapping a recursion with a cache.'),
      N(4, 'Checks whether the window has fewer than two letters.', 'No pair fits in it.', 'i >= j covers both empty and one-letter windows.', 'Storing these in the memo would waste space.', 'The base case of an interval recursion.'),
      N(5, 'Returns 0 for a window too small for a pair.', 'Nothing can be added there.', 'Returns 0 to the caller.', 'Returning 1 would allow odd lengths.', 'A neutral base value.'),
      N(7, 'Builds the memo key from i, j and last.', 'The three together are the whole state of the question.', 'Joins them with commas, for example "0,5,b".', 'Packing them into one number is faster but harder to read.', 'Turning a small tuple into a Map key.'),
      N(8, 'Checks whether this state was solved already.', 'If so the whole recursion below it is skipped.', 'Map.has looks the key up.', 'Without it this is the plain recursion again.', 'The cache lookup of memoised recursion.'),
      N(9, 'Returns the stored length.', 'It was worked out on an earlier path.', 'Map.get reads it back.', 'Recomputing gives the same number slowly.', 'A cache hit in memoised recursion.'),
      N(11, 'Starts this state\'s answer at 0.', 'One of the two branches below fills it.', 'A plain variable so the result can be stored before returning.', 'Returning straight from each branch would skip the memo write.', 'Collecting a result before caching it.'),
      N(12, 'Checks whether both ends match and differ from the outer letter.', 'Only then can they become the new outer pair.', 'Compares s[i] with s[j] and with last.', 'Ignoring last allows two equal letters side by side.', 'Testing whether the ends can be paired.'),
      N(13, 'Pairs the ends and solves the inside with s[i] as the outer letter.', 'Taking a usable matching pair never loses (the best answer can be moved onto these ends).', 'Adds 2 to the inside answer.', 'Also trying to drop an end is safe but never better.', 'The match case of an interval recursion.'),
      N(15, 'Drops one end or the other and keeps the longer answer.', 'The two ends cannot both be used as a pair here.', 'Math.max of the two shorter windows.', 'Dropping both ends would miss answers that use one of them.', 'The skip case of an interval recursion.'),
      N(17, 'Saves the answer for this state.', 'Every later visit reads it instead of recursing.', 'Map.set writes it.', 'Forgetting this line brings back the exponential cost.', 'Filling the cache after a miss.'),
      N(18, 'Returns the answer for this state.', 'The caller adds to it or compares it.', 'Returns best, the value just stored.', 'Returning memo.get(key) gives the same number.', 'Ending a memoised call.'),
      N(20, 'Asks for the whole string with no outer letter yet.', 'At the start any letter may form the outer pair.', 'The empty string never equals a letter.', 'Any marker that is not a lowercase letter would do.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n² · C)', space: 'O(n² · C)', reason: 'There are n² windows and C + 1 possible outer letters (C distinct letters in s), each state is solved once with constant work and stored in the memo.' },
  },
  optimal: {
    name: 'Bottom-up table over windows and outer letters',
    idea: 'Number the distinct letters 0..C-1 and use C for "no outer letter". dp[i][j][c] is the longest good palindrome inside s[i..j] whose outer letter is not letter c. Fill windows from the bottom-right (i from right to left, j growing), so every smaller window is ready.',
    watch: ['n', 'letters', 'none', 'i', 'j', 'code', 'row', 'c'],
    pic: drawRow,
    listing: `function solve({ s }) {
  const n = s.length;
  const letters = [...new Set(s)];
  const none = letters.length;
  const dp = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => new Array(none + 1).fill(0)));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) {
      const code = letters.indexOf(s[i]);
      const row = dp[i][j];
      for (let c = 0; c <= none; c++) {
        if (s[i] === s[j] && code !== c) {
          row[c] = 2 + dp[i + 1][j - 1][code];
        } else {
          row[c] = Math.max(dp[i + 1][j][c], dp[i][j - 1][c]);
        }
      }
    }
  }
  return dp[0][n - 1][none];
}`,
    notes: [
      header,
      N(2, 'Stores the length of s as n.', 'n sizes the table and ends the loops.', 'Reads s.length once.', 'Repeating s.length everywhere reads worse.', 'Naming a size used many times.'),
      N(3, 'Lists the distinct letters of s.', 'Only letters that occur can ever be an outer letter, so the table needs one column per distinct letter.', 'A Set drops repeats; spreading it gives an array in first-seen order.', 'Using all 26 letters works too but makes the table larger.', 'Compressing an alphabet before building a table.'),
      N(4, 'Uses the number of distinct letters as the code for "no outer letter".', 'At the start nothing blocks any letter, which needs its own column.', 'Codes 0..C-1 are letters; C means none.', 'A separate 2-D table for "none" would duplicate the logic.', 'Adding a sentinel state to a table.'),
      N(5, 'Builds dp[0..n][0..n][0..C], all zeros.', 'Windows with fewer than two letters hold 0, and the zeros already say that.', 'Nested Array.from calls make fresh inner arrays (fill would share one array).', 'A Map keyed by strings would also work, more slowly.', 'Setting up a 3-D dynamic programming table.'),
      N(6, 'Takes left ends i from right to left.', 'dp[i][j] reads rows i + 1 below it, which must be filled first.', 'i runs from n - 1 down to 0.', 'Looping by window length is the other valid order.', 'Choosing a fill order for an interval table.'),
      N(7, 'Takes right ends j from just after i to the end.', 'dp[i][j] also reads dp[i][j - 1], filled just before.', 'j runs from i + 1 to n - 1; single letters stay 0.', 'Starting at j = i would only rewrite zeros.', 'The inner loop of an interval table.'),
      N(8, 'Finds the code of the left end\'s letter.', 'If the ends are paired, this letter becomes the outer letter for the inside.', 'indexOf in the short letters list.', 'A Map from letter to code makes this O(1) for large alphabets.', 'Turning a character into a table index.'),
      N(9, 'Takes the cells for this window, one per outer letter.', 'All C + 1 cells of dp[i][j] are filled next.', 'row points at dp[i][j]; writing row[c] writes the table.', 'Writing dp[i][j][c] each time is the same, just longer.', 'Naming the slice of a table being filled.'),
      N(10, 'Takes every possible outer letter c, including "none".', 'The same window is needed under each outer letter.', 'c runs from 0 to none.', 'Skipping the letters that never occur is already done by the compression.', 'The state loop of a table with an extra dimension.'),
      N(11, 'Checks whether the ends match and are allowed under outer letter c.', 'The ends can be the new outer pair only if their letter is not c.', 'Compares s[i] with s[j] and the left letter\'s code with c.', 'Comparing letters instead of codes needs the letter for "none".', 'Testing whether the ends can be paired.'),
      N(12, 'Pairs the ends: 2 plus the inside, now with this letter as the outer one.', 'Taking a usable matching pair never loses.', 'Reads dp[i + 1][j - 1][code], already filled.', 'Taking the max with the skip options too is safe but unnecessary.', 'The match transition of an interval table.'),
      N(14, 'Drops the left or the right end and keeps the longer answer.', 'The ends cannot both be used here.', 'Reads dp[i + 1][j][c] and dp[i][j - 1][c], both filled.', 'Also reading dp[i + 1][j - 1] adds nothing: each of these already covers it.', 'The skip transition of an interval table.'),
      N(19, 'Returns the answer for the whole string with no outer letter.', 'dp[0][n - 1][none] is exactly the question asked.', 'For a single letter this is the 0 the table started with.', 'Taking the maximum over all c would wrongly allow a banned letter.', 'Reading the answer off a table.'),
    ],
    complexity: { time: 'O(n² · C)', space: 'O(n² · C)', reason: 'n² windows times C + 1 outer letters, each cell filled in constant time; the table holds every cell (C is at most 26, so this is O(n²) in practice).' },
  },
  teaching: {
    statement: 'Call a string good when it reads the same forwards and backwards, its length is even, and no two neighbouring letters are equal except the two letters in the very middle. Given a string s, find the length of the longest good string you can get by deleting some letters of s (keeping the rest in order). If none exists, the answer is 0.',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'One whole number: the length of the longest good subsequence, or 0 when there is none.',
    intuition: 'Build the palindrome from the outside in. The only thing an outer pair restricts is the next pair inside it, which must use a different letter. So solve each window s[i..j] together with the letter of the pair that surrounds it.',
    bruteForce: 'Recurse on the window: pair the ends when they match and differ from the outer letter, otherwise try dropping either end. The skip branch doubles the calls, so it is exponential.',
    optimal: 'Memoise or tabulate the state (i, j, outer letter): dp[i][j][c] from smaller windows, O(n² · C) time and memory, where C is the number of distinct letters.',
    edgeCases: ['A single letter → 0: one letter cannot make an even-length palindrome.', 'All letters the same, like "aaaa" → 2: a longer run would put equal letters side by side.', 'All letters different → 0: no two letters can pair up.', 'The whole string is already good, like "cabbac" → its full length.'],
    mistakes: ['Counting odd-length palindromes, as in the classic problem.', 'Forgetting the neighbour rule, so "aaaa" scores 4.', 'Applying the neighbour rule to the middle pair too (the middle two letters are always equal).', 'Dropping the outer letter from the memo key, which mixes answers from different states.'],
    hints: ['Build the palindrome from the outside pair inward. What does the outer pair forbid for the next pair?', 'What extra piece of information must the window state carry compared with the classic problem?', 'If the two ends match and are allowed, is there ever a reason not to use them?'],
    interview: 'Start from the classic longest palindromic subsequence recurrence, then explain why one extra parameter, the surrounding letter, is enough to enforce the neighbour rule. State O(n² · 26) and offer the memoised version first, the table second.',
  },
  examples: [
    { name: 'Already good', raw: { s: 'cabbac' }, why: 'Every neighbour differs except the middle "bb", so the whole string counts: 6.' },
    { name: 'A single letter', raw: { s: 'z' }, why: 'The smallest input: no even-length palindrome fits, so 0.' },
    { name: 'One letter repeated', raw: { s: 'aaaa' }, why: 'Any longer pick puts two a\'s side by side away from the middle, so the answer is 2.' },
    { name: 'Mixed letters', raw: { s: 'dbcadcbd' }, why: 'Several pairs are possible; the outer-letter rule decides which ones can nest.' },
    { name: 'All letters different', raw: { s: 'pqrst' }, why: 'No two letters can pair, so 0; the skip branch reaches the same windows twice, which the memo catches.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_N);
    return { s: randWord(rand, n, rand() < 0.5 ? 'ab' : 'abcd') };
  },
});
