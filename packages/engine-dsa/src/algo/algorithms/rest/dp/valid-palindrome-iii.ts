import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const MAX_LEN = 8;

const header = solveNote(
  'returns true when deleting at most k characters of s can leave a palindrome',
  's and k',
  'A plain function fits: the string is only read and a yes/no answer comes back.',
  'Edit-distance style questions on one string: how few changes make it symmetric.',
);

function draw(v: Vars, input: In): Viz {
  const { s } = input;
  const i = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < s.length ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < s.length ? v['j'] : null;
  if (Array.isArray(v['dp'])) {
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (j !== null) marks['j'] = j;
    return arrayViz(v['dp'] as number[], { marks, highlight: j === null ? [] : [j] });
  }
  if (Array.isArray(v['memo'])) {
    const memo = v['memo'] as unknown[][];
    const cells = memo.map((row) => row.map((x) => (typeof x === 'number' && x >= 0 ? S(x) : '')));
    return gridViz(cells, {
      rowLabels: [...s].map((c, r) => `${S(r)} ${c}`),
      colLabels: [...s].map((c, r) => `${S(r)} ${c}`),
      current: i !== null && j !== null ? [i, j] : null,
      depsLabel: 'row i, column j: fewest deletions for s[i..j]',
    });
  }
  const hot = [i, j].filter((x): x is number => x !== null);
  return textViz([{ label: 's', text: s, hot }], 'lit: the two ends being compared (i and j)');
}

export const validPalindromeIII = problem<In, boolean>({
  id: 'valid-palindrome-iii',
  title: 'Valid Palindrome III',
  source: restCredit(423, 'Valid Palindrome III', [
    tufPage('valid-palindrome-iii', 'Valid Palindrome III'),
    doocs(1216, 'Valid Palindrome III'),
    leetcode('valid-palindrome-iii', 1216, 'Valid Palindrome III'),
  ]),
  family: 'dp',
  catalogueIds: ['t0423'],
  fields: [
    { name: 's', label: 'String s', hint: `Lowercase letters a to z, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'k', label: 'Deletions allowed k', hint: 'A whole number from 1 up to the length of s.' },
  ],
  limits: `s has 1–${S(MAX_LEN)} lowercase letters; 1 ≤ k ≤ length of s. (The original allows 1000 letters; ${S(MAX_LEN)} keeps the plain recursion, which can branch twice per mismatch, within the step budget.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, s.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    const n = s.length;
    for (let mask = 0; mask < 1 << n; mask++) {
      let removed = 0;
      let kept = '';
      for (let p = 0; p < n; p++) {
        if ((mask >> p) & 1) removed++;
        else kept += s.charAt(p);
      }
      if (removed <= k && kept === [...kept].reverse().join('')) return true;
    }
    return false;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Recurse on the two ends',
    idea: 'Look at the two ends of s[i..j]. If they match, they can both stay, so solve the inside. If not, one of them must go: try deleting the left one and the right one, and take the cheaper. Compare the fewest deletions with k. Each mismatch can branch twice, so the work can double per character.',
    watch: ['i', 'j'],
    listing: `function solve({ s, k }) {
  function del(i, j) {
    if (i >= j) {
      return 0;
    }
    if (s[i] === s[j]) {
      return del(i + 1, j - 1);
    }
    return 1 + Math.min(del(i + 1, j), del(i, j - 1));
  }
  return del(0, s.length - 1) <= k;
}`,
    notes: [
      header,
      N(2, 'Declares del(i, j): the fewest deletions that make s[i..j] a palindrome.', 'Comparing that number with k answers the question.', 'i and j are the two ends of the piece being solved.', 'Recursing with "deletions left" instead of a count also works but is harder to cache.', 'Interval recursion on a string.'),
      N(3, 'Checks whether the piece is empty or one letter.', 'Such a piece is already a palindrome.', 'i >= j means at most one character remains.', 'Testing only i === j would miss the empty piece after two ends match.', 'The base case of an interval recursion.'),
      N(4, 'Returns 0 deletions.', 'Nothing needs to go.', 'Zero is neutral for the sums the callers build.', 'Returning true would lose the count needed for the comparison.', 'The value of a solved piece.'),
      N(6, 'Checks whether the two end letters match.', 'Matching ends can both stay as the outer pair of the palindrome.', 'Compares s[i] with s[j].', 'Trying deletions even when they match is never better.', 'The match test of palindrome DP.'),
      N(7, 'Solves the inside, s[i + 1..j - 1].', 'With the ends kept, only the inside still needs fixing.', 'One recursive call with both ends moved in.', 'Branching here too would find the same answer, slower.', 'Shrinking an interval from both ends.'),
      N(9, 'Deletes one end (left or right), solves the rest, and keeps the cheaper option plus 1.', 'The ends differ, so at least one of them cannot be in the palindrome.', 'Two recursive calls; Math.min picks the fewer deletions; + 1 counts the deleted letter.', 'Deleting both ends at once can cost more than needed.', 'The branching step of an edit-distance style recursion.'),
      N(11, 'Returns whether the fewest deletions for the whole string are at most k.', 'Deleting fewer than k letters is allowed.', 'del(0, n - 1) covers all of s.', 'Stopping as soon as k is used up would save work but complicates the code.', 'Turning a minimum into a yes/no answer.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every mismatch branches into two calls on a piece one letter shorter, so up to about 2^n calls; the stack is at most n deep.' },
  },
  better: {
    name: 'Memoise each interval',
    idea: 'del(i, j) depends only on i and j, and the plain recursion reaches the same interval by many deletion orders. Store each answer in an n × n table: only about n²/2 intervals exist, each solved once.',
    watch: ['i', 'j', 'memo'],
    listing: `function solve({ s, k }) {
  const n = s.length;
  const memo = Array.from({ length: n }, () => new Array(n).fill(-1));
  function del(i, j) {
    if (i >= j) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    if (s[i] === s[j]) {
      memo[i][j] = del(i + 1, j - 1);
    } else {
      memo[i][j] = 1 + Math.min(del(i + 1, j), del(i, j - 1));
    }
    return memo[i][j];
  }
  return del(0, n - 1) <= k;
}`,
    notes: [
      header,
      N(2, 'Reads the length of s, n.', 'The memo table is n by n.', 's.length gives it.', 'Using s.length everywhere works too.', 'Naming a size once.'),
      N(3, 'Makes an n × n memo of -1s.', 'Each interval s[i..j] has one answer worth storing once.', 'Array.from builds n separate rows; -1 means "not solved yet".', 'fill with one shared row would make every row the same array, a classic bug.', 'Top-down dynamic programming over intervals.'),
      N(4, 'Declares del(i, j): the fewest deletions that make s[i..j] a palindrome.', 'The answer depends only on the two ends, so it can be cached.', 'Same rule as the plain recursion, with a memo check.', 'Passing "deletions left" would add a third dimension to the cache.', 'A memoised interval recursion.'),
      N(5, 'Checks whether the piece is empty or one letter.', 'Such a piece is already a palindrome.', 'i >= j means at most one character remains.', 'Storing these in the memo too would also work.', 'The base case of an interval recursion.'),
      N(6, 'Returns 0 deletions.', 'Nothing needs to go.', 'Zero is neutral for the callers\' sums.', 'Returning true would lose the count.', 'The value of a solved piece.'),
      N(8, 'Checks whether this interval is already solved.', 'Then its answer is reused without recursing.', 'Any value other than -1 is a stored count.', 'A Map keyed by "i,j" works the same way.', 'The lookup of a memoised call.'),
      N(9, 'Returns the stored count.', 'This is where the repeated work is saved.', 'memo[i][j] already holds del(i, j).', 'Recomputing gives the same value, slowly.', 'A memo hit, the payoff of caching.'),
      N(11, 'Checks whether the two end letters match.', 'Matching ends can both stay in the palindrome.', 'Compares s[i] with s[j].', 'Trying deletions when they match is never better.', 'The match test of palindrome DP.'),
      N(12, 'Stores the inside\'s answer as this interval\'s answer.', 'With both ends kept, only the inside needs fixing.', 'One recursive call with both ends moved in.', 'Returning without storing would lose the saving.', 'Shrinking an interval from both ends.'),
      N(14, 'Stores 1 + the cheaper of deleting the left end or the right end.', 'The ends differ, so one of them must go.', 'Two recursive calls, usually answered by the memo.', 'Deleting both ends at once can cost more than needed.', 'The memoised branching step.'),
      N(16, 'Returns this interval\'s stored answer.', 'The caller adds it to its own count.', 'memo[i][j] was just written.', 'Returning the expression directly skips one read.', 'Finishing a memoised call.'),
      N(18, 'Returns whether the whole string needs at most k deletions.', 'Deleting fewer than k letters is allowed.', 'del(0, n - 1) covers all of s.', 'Comparing n minus the longest palindromic subsequence with k is the same test.', 'Turning a minimum into a yes/no answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'About n²/2 intervals, each solved once with O(1) work; the table has n × n slots.' },
  },
  optimal: {
    name: 'Bottom-up table in one row',
    idea: 'Fill the answers for intervals from the bottom row up: i from n - 2 down to 0 and j from i + 1 to the end. dp[j] holds del(i + 1, j) before it is overwritten with del(i, j); diag keeps the old dp[j - 1], which is del(i + 1, j - 1). One row of n numbers is enough.',
    watch: ['i', 'j', 'diag', 'keep', 'dp'],
    listing: `function solve({ s, k }) {
  const n = s.length;
  const dp = new Array(n).fill(0);
  let i = 0;
  let j = 0;
  let diag = 0;
  let keep = 0;
  for (i = n - 2; i >= 0; i--) {
    diag = 0;
    for (j = i + 1; j < n; j++) {
      keep = dp[j];
      if (s[i] === s[j]) {
        dp[j] = diag;
      } else {
        dp[j] = 1 + Math.min(dp[j], dp[j - 1]);
      }
      diag = keep;
    }
  }
  return dp[n - 1] <= k;
}`,
    notes: [
      header,
      N(2, 'Reads the length of s, n.', 'The row and both loops run over the n positions.', 's.length gives it.', 'Using s.length everywhere works too.', 'Naming a size once.'),
      N(3, 'Makes one row dp of n zeros.', 'dp[j] will hold del(i, j) for the row i being filled; one-letter pieces need 0 deletions.', 'new Array(n).fill(0).', 'A full n × n table also works, using O(n²) memory.', 'A rolling row for an interval DP.'),
      N(4, 'Declares i, the left end of the intervals in this row.', 'Declared once so the panel shows it every step.', 'The outer loop sets it from n - 2 down.', 'let i inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(5, 'Declares j, the right end of the interval.', 'Declared once so the panel shows it every step.', 'The inner loop sets it from i + 1 up.', 'let j inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(6, 'Declares diag, the answer for the inside interval s[i + 1..j - 1].', 'Matching ends reuse the inside\'s answer, which the row has already overwritten.', 'It is refreshed from keep after each j.', 'A full 2D table would read it directly as table[i + 1][j - 1].', 'Saving the diagonal value in a one-row DP.'),
      N(7, 'Declares keep, a copy of dp[j] before it changes.', 'That old value is the next j\'s diagonal.', 'Set at the top of each inner pass.', 'Reading dp[j] after overwriting it would give the wrong value.', 'Preparing loop variables for a watched listing.'),
      N(8, 'Walks the left end i from the second-to-last position down to 0.', 'del(i, j) needs answers with left end i + 1, so those rows come first.', 'i starts at n - 2: a piece starting at n - 1 is a single letter.', 'Filling by interval length is another valid order.', 'Bottom-up order for an interval DP.'),
      N(9, 'Resets diag to 0 for the new row.', 'For j = i + 1 the inside piece is empty, which needs 0 deletions.', 'A plain assignment.', 'Special-casing j = i + 1 would do the same with more code.', 'Starting a row of a rolling DP.'),
      N(10, 'Walks the right end j from i + 1 to the end.', 'Each j needs del(i, j - 1), which this row has just filled.', 'j runs left to right.', 'Going right to left would read values from the wrong row.', 'Filling one DP row in dependency order.'),
      N(11, 'Saves the old dp[j], which is del(i + 1, j).', 'After this pass it becomes the diagonal for j + 1.', 'keep = dp[j] before dp[j] is overwritten.', 'Keeping two full rows avoids the juggling at twice the memory.', 'Preserving a value before overwriting it.'),
      N(12, 'Checks whether the two end letters match.', 'Matching ends can both stay in the palindrome.', 'Compares s[i] with s[j].', 'Trying deletions when they match is never better.', 'The match test of palindrome DP.'),
      N(13, 'Sets del(i, j) to the inside\'s answer, diag.', 'Both ends stay, so only s[i + 1..j - 1] needs fixing.', 'diag holds del(i + 1, j - 1).', 'Reading dp[j - 1] here would use this row\'s value, which is wrong.', 'The match transition.'),
      N(15, 'Sets del(i, j) to 1 + the cheaper of dropping s[i] (dp[j]) or s[j] (dp[j - 1]).', 'The ends differ, so one must be deleted.', 'dp[j] still holds del(i + 1, j); dp[j - 1] already holds del(i, j - 1).', 'Computing the longest palindromic subsequence instead gives n - LPS deletions, the same number.', 'The mismatch transition.'),
      N(17, 'Moves the saved old dp[j] into diag for the next j.', 'For j + 1 the inside interval is s[i + 1..j], whose answer was the old dp[j].', 'A plain copy: diag = keep.', 'Forgetting this makes every later match read a stale diagonal.', 'Rolling the diagonal along a row.'),
      N(20, 'Returns whether del(0, n - 1) is at most k.', 'dp[n - 1] after the last row is the fewest deletions for all of s.', 'A single comparison.', 'Returning dp[n - 1] would answer "how many", a different question.', 'Reading the answer from the final DP cell.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the about n²/2 intervals is filled once with O(1) work; only one row of n numbers plus two scalars is kept.' },
  },
  teaching: {
    statement: 'Given a lowercase string s and a whole number k, decide whether you can delete at most k characters (anywhere in s) so that what is left reads the same forwards and backwards.',
    inputFormat: 's: a string of lowercase letters. k: a whole number from 1 to the length of s.',
    outputFormat: 'true if at most k deletions can leave a palindrome, otherwise false.',
    intuition: 'Compute the fewest deletions needed. Look at the two ends: if they match they can both stay; if not, one of them must go. The fewest deletions for a piece depends only on its two ends, so there are only n²/2 subproblems.',
    bruteForce: 'Recurse on the ends, branching on every mismatch into "delete left" and "delete right": up to O(2^n) calls.',
    optimal: 'Interval DP over (i, j), memoised or filled bottom-up, with one rolling row: O(n²) time, O(n) memory. Equivalently, the fewest deletions is n minus the longest palindromic subsequence.',
    edgeCases: ['A single letter is already a palindrome → true.', 'A string that is already a palindrome needs 0 deletions → true for any k.', 'All letters different → n - 1 deletions are needed, so true only when k ≥ n - 1.'],
    mistakes: ['Greedily deleting whichever end mismatches first, without trying both.', 'Thinking deletions must be next to each other: they can be anywhere.', 'In the one-row version, reading the diagonal after it was overwritten.'],
    hints: ['If the first and last letters match, is there ever a reason to delete one of them?', 'How many different (i, j) pieces can the recursion ask about?'],
    interview: 'Turn the yes/no into "fewest deletions ≤ k", show the end-matching recursion, then memoise and go bottom-up. Mention the link to the longest palindromic subsequence and the O(n) memory trick.',
  },
  examples: [
    { name: 'One deletion is enough', raw: { s: 'racxecar', k: '1' }, why: 'Deleting either x or e leaves a palindrome ("racecar"), so one deletion suffices: true. The middle pair mismatches, so both branches are tried.' },
    { name: 'Not enough deletions', raw: { s: 'pqrst', k: '3' }, why: 'All five letters differ, so four deletions are needed; three is not enough: false.' },
    { name: 'A single letter', raw: { s: 'm', k: '1' }, why: 'The smallest input is already a palindrome: true, and no loop pass runs.' },
    { name: 'Repeated sub-pieces', raw: { s: 'abcbda', k: '2' }, why: 'The outer a…a match, then b…d mismatch and both branches reach the same smaller pieces, which the memo reuses; 1 deletion is needed: true.' },
  ],
  generate(rand) {
    const letters = 'abcdefghijklmnopqrstuvwxyz'.slice(0, randInt(rand, 1, 4));
    const n = randInt(rand, 1, MAX_LEN);
    const s = Array.from({ length: n }, () => letters.charAt(randInt(rand, 0, letters.length - 1))).join('');
    return { s, k: S(randInt(rand, 1, n)) };
  },
});
