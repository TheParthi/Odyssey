import { err, randInt, word } from '../inputs.js';
import { gridViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { CallTree, type Cell } from './dp/dp-1.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly a: string;
  readonly b: string;
}

const listing = `function solve({ a, b }) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n];
}`;

const LETTERS = { min: 1, max: 7, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' };
const MAX_TOTAL = 8;
const S = String;

/** The prefix table: row i is the first i letters of a, column j the first j letters of b. */
function prefixPic(a: string, b: string, cells: ReadonlyArray<ReadonlyArray<Cell>>, cur: readonly [number, number] | null, deps: ReadonlyArray<readonly [number, number]> = []): Viz {
  return gridViz(
    cells.map((row) => row.map((v) => (v === null ? '' : S(v)))),
    {
      rowLabels: ['', ...a],
      colLabels: ['', ...b],
      tones: cells.map((row, i) => row.map((v, j) => (cur !== null && cur[0] === i && cur[1] === j ? 'on' : v === null ? 'muted' : i === 0 || j === 0 ? 'off' : 'done'))),
      current: cur,
      deps,
      depsLabel: 'smaller prefixes read to compute it',
    },
  );
}

const lcsHeader = N(
  1,
  'Declares solve, which takes the two strings a and b.',
  'The longest common subsequence depends only on the two strings.',
  'The input object is destructured so both strings can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Two-sequence problems: diff tools, DNA alignment, spell-checkers.',
);

const lcsBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Plain recursion on the last letters',
  idea: 'f(i, j) is the answer for the first i letters of a and the first j of b. If their last letters match, that letter ends the answer: 1 + f(i − 1, j − 1). If not, drop one of them and take the better of the two. Correct, but with no memory the same prefix pairs are solved again and again: up to 139 calls for 4 + 4 letters with nothing in common.',
  listing: `function solve({ a, b }) {
  const f = (i, j) => {
    if (i === 0 || j === 0) {
      return 0;
    }
    if (a[i - 1] === b[j - 1]) {
      return 1 + f(i - 1, j - 1);
    }
    return Math.max(f(i - 1, j), f(i, j - 1));
  };
  return f(a.length, b.length);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    lcsHeader,
    N(2, 'Defines f(i, j): the LCS length of the first i letters of a and the first j letters of b.', 'Every smaller question is about two prefixes, so two lengths describe it fully.', 'An arrow function of two numbers that calls itself by name.', 'Passing the prefixes as strings would copy letters on every call.', 'Recursion over pairs of prefixes.'),
    N(3, 'Checks whether either prefix is empty.', 'Nothing can be common with an empty string.', 'i === 0 or j === 0 means one side has no letters left.', 'Stopping at one letter instead would need its own match rule.', 'The base case of every two-prefix recursion.'),
    N(4, 'Returns 0 for an empty prefix.', 'An empty string shares no letters with anything.', 'An early return that ends this call at once.', 'Any other value would count letters that do not exist.', 'Base cases that anchor a longest-subsequence recursion.'),
    N(6, 'Compares the last letters of the two prefixes.', 'Whether they match decides which smaller problems are needed.', 'a[i − 1] and b[j − 1], since prefix length i ends at index i − 1.', 'Looking at the last letters (not the first) keeps the indexes as lengths.', 'Splitting a two-sequence problem on its last elements.'),
    N(7, 'On a match, counts that letter and solves the two shorter prefixes.', 'A matching last letter can always end a longest common subsequence.', 'One recursive call on (i − 1, j − 1), plus 1.', 'Also trying to drop one letter here can never do better, so one call is enough.', 'The "take it" branch of sequence DPs.'),
    N(9, 'On a mismatch, drops a’s last letter or b’s and keeps the better.', 'The two last letters cannot both be in the answer, so at least one is dropped.', 'Two recursive calls combined with Math.max.', 'These two calls often meet at the same (i − 1, j − 1) pair — the repeated work a memo removes.', 'The "skip one side" branch of sequence DPs.'),
    N(11, 'Starts with both whole strings and returns the answer.', 'The full strings are what the question is about.', 'One call with the two lengths; the helper makes every other call.', 'Starting from the front with indexes 0, 0 works the same way, mirrored.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'Each mismatch makes two calls, so the call tree can reach 2 · C(m + n, m) − 1 calls (139 for 4 and 4 letters with nothing in common); the stack is at most m + n deep.' },
  run({ a, b }, t) {
    const calls = new CallTree();
    t.emit('define', 2, 'Define f(i, j): the LCS length of the first i letters of a and the first j letters of b.', calls.pic(), [['m', a.length], ['n', b.length]]);
    const go = (i: number, j: number): number => {
      const name = `f(${S(i)}, ${S(j)})`;
      calls.enter(name);
      const empty = i === 0 || j === 0;
      t.emit('call', 3, empty ? `${name} is called: one prefix is empty.` : `${name} is called: "${a.slice(0, i)}" against "${b.slice(0, j)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (empty) {
        calls.settle('0');
        t.emit('base', 4, 'An empty prefix shares nothing: return 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const x = a[i - 1] ?? '';
      const y = b[j - 1] ?? '';
      t.emit('compare', 6, x === y ? `Last letters "${x}" and "${y}" match.` : `Last letters "${x}" and "${y}" differ.`, calls.pic(), [['i', i], ['j', j]]);
      let out: number;
      if (x === y) {
        out = 1 + go(i - 1, j - 1);
        calls.settle(S(out));
        t.emit('match', 7, `${name} = 1 + f(${S(i - 1)}, ${S(j - 1)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      } else {
        const up = go(i - 1, j);
        const left = go(i, j - 1);
        out = Math.max(up, left);
        calls.settle(S(out));
        t.emit('skip', 9, `${name} = max(f(${S(i - 1)}, ${S(j)}), f(${S(i)}, ${S(j - 1)})) = max(${S(up)}, ${S(left)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      }
      calls.pop();
      return out;
    };
    const out = go(a.length, b.length);
    calls.finish(S(out));
    t.emit('answer', 11, `The longest common subsequence has length ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const lcsMemo: Approach<In, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but f(i, j) is stored in an (m + 1) × (n + 1) table the first time it is found and read back afterwards. There are only (m + 1)(n + 1) prefix pairs, each solved once, so the work drops to O(m · n); the table and the call stack still take memory.',
  listing: `function solve({ a, b }) {
  const memo = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(-1));
  const f = (i, j) => {
    if (i === 0 || j === 0) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    memo[i][j] = a[i - 1] === b[j - 1] ? 1 + f(i - 1, j - 1) : Math.max(f(i - 1, j), f(i, j - 1));
    return memo[i][j];
  };
  return f(a.length, b.length);
}`,
  syntaxLines: [6, 9, 12, 14],
  notes: [
    lcsHeader,
    N(2, 'Creates the memo: one slot per pair of prefix lengths, −1 meaning "not worked out".', 'Each (i, j) pair has one answer, so it only needs computing once.', 'Array.from builds a fresh row of −1s for every i.', 'fill(new Array(...)) would share one row between all i — a classic bug.', 'Memoisation over a two-part state.'),
    N(3, 'Defines f(i, j), which now reads and fills the shared memo.', 'Every call must see the same table for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether either prefix is empty.', 'Nothing can be common with an empty string.', 'i === 0 or j === 0 means one side has no letters left.', 'Storing 0 in row 0 and column 0 of the memo would replace this check.', 'The base case of every two-prefix recursion.'),
    N(5, 'Returns 0 for an empty prefix.', 'An empty string shares no letters with anything.', 'An early return that ends this call at once.', 'Any other value would count letters that do not exist.', 'Base cases that anchor a longest-subsequence recursion.'),
    N(7, 'Checks whether this pair of prefixes has been worked out already.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', '−1 is safe because a real LCS length is never negative.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored answer for this pair.', 'This is what turns exponential work into m · n work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Works out f(i, j) from the last letters and stores it.', 'Match: 1 + the diagonal pair; mismatch: the better of dropping either letter.', 'A conditional expression with the same calls as the plain recursion, written into the slot.', 'Storing before returning is the whole difference from plain recursion.', 'Top-down dynamic programming on two sequences.'),
    N(11, 'Returns the stored answer.', 'The caller builds its own answer from this one.', 'Reads back the slot just written.', 'Returning the expression directly would be the same number.', 'The end of a memoised recursive call.'),
    N(13, 'Starts with both whole strings and returns the answer.', 'The full strings are what the question is about.', 'One call; the helper fills the memo on the way.', 'Filling the table bottom-up (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'There are (m + 1)(n + 1) prefix pairs, each solved once with at most two look-ups; the memo holds them all and the call stack is at most m + n deep.' },
  run({ a, b }, t) {
    const m = a.length;
    const n = b.length;
    const memo: Cell[][] = Array.from({ length: m + 1 }, () => new Array<Cell>(n + 1).fill(null));
    const pic = (cur: readonly [number, number] | null, deps: ReadonlyArray<readonly [number, number]> = []) => prefixPic(a, b, memo, cur, deps);
    t.emit('memo', 2, `The memo has ${S(m + 1)} × ${S(n + 1)} empty slots, one per pair of prefix lengths.`, pic(null), [['m', m], ['n', n]]);
    t.emit('define', 3, 'Define f(i, j), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const name = `f(${S(i)}, ${S(j)})`;
      const empty = i === 0 || j === 0;
      t.emit('call', 4, empty ? `${name} is called: one prefix is empty.` : `${name} is called: "${a.slice(0, i)}" against "${b.slice(0, j)}".`, pic([i, j]), [['i', i], ['j', j]]);
      if (empty) {
        t.emit('base', 5, 'An empty prefix shares nothing: return 0.', pic([i, j]), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `${name} is not in the memo yet, so work it out.` : `${name} is already in the memo: ${S(known)}.`, pic([i, j]), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any further calls.`, pic([i, j]), [['returns', known]]);
        return known;
      }
      const x = a[i - 1] ?? '';
      const y = b[j - 1] ?? '';
      let out: number;
      let how: string;
      let deps: Array<readonly [number, number]>;
      if (x === y) {
        out = 1 + go(i - 1, j - 1);
        how = `"${x}" matches "${y}": 1 + f(${S(i - 1)}, ${S(j - 1)}) = ${S(out)}`;
        deps = [[i - 1, j - 1]];
      } else {
        const up = go(i - 1, j);
        const left = go(i, j - 1);
        out = Math.max(up, left);
        how = `"${x}" and "${y}" differ: max(${S(up)}, ${S(left)}) = ${S(out)}`;
        deps = [[i - 1, j], [i, j - 1]];
      }
      const row = memo[i];
      if (row !== undefined) row[j] = out;
      t.emit('store', 10, `${how}; store it as memo[${S(i)}][${S(j)}].`, pic([i, j], deps.filter(([p, q]) => p > 0 && q > 0)), [['stored', out]]);
      t.emit('return', 11, `${name} returns ${S(out)}.`, pic([i, j]), [['returns', out]]);
      return out;
    };
    const out = go(m, n);
    t.emit('answer', 13, `The longest common subsequence has length ${S(out)}.`, pic([m, n]), [['answer', out]]);
    return out;
  },
};

export const lcs: AlgorithmDef<In, number> = {
  id: 'lcs',
  title: 'Longest common subsequence',
  source: tufCredit(25, 'Longest common subsequence', 460, [tufPage('longest-common-subsequence', 'Longest common subsequence'), leetcode('longest-common-subsequence', 1143, 'Longest Common Subsequence')]),
  family: 'dp',
  catalogueIds: ['t0025'],
  fields: [
    { name: 'a', label: 'First string', hint: 'Lowercase letters, 1 to 7; both strings together at most 8.' },
    { name: 'b', label: 'Second string', hint: 'Lowercase letters, 1 to 7; both strings together at most 8.' },
  ],
  limits: 'Each string 1 to 7 lowercase letters, both together at most 8. (The original allows up to 1,000 letters each. Odyssey used to allow 8 + 8; the limit was lowered so the plain recursion, which makes up to 139 calls for 4 + 4 letters with nothing in common and about twice as many for every extra letter, stays short enough to watch.)',
  parse(raw) {
    const a = word(raw['a'], 'a', LETTERS);
    if (!a.ok) return a;
    const b = word(raw['b'], 'b', LETTERS);
    if (!b.ok) return b;
    if (a.input.length + b.input.length > MAX_TOTAL) return err('b', `The two strings have ${S(a.input.length + b.input.length)} letters together; the limit is ${S(MAX_TOTAL)}.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  optimalName: 'Bottom-up prefix table',
  approaches: [lcsBrute, lcsMemo],
  run({ a, b }, t) {
    const m = a.length;
    const n = b.length;
    const dp: Array<Array<number | null>> = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null)));
    let cur: [number, number] | null = null;
    const get = (i: number, j: number) => dp[i]?.[j] ?? 0;
    const pic = (deps: Array<[number, number]> = [], match = false): Viz =>
      gridViz(
        dp.map((row) => row.map((v) => (v === null ? '' : String(v)))),
        {
          rowLabels: ['', ...a],
          colLabels: ['', ...b],
          tones: dp.map((row, i) => row.map((v, j) => (cur !== null && cur[0] === i && cur[1] === j ? (match ? 'on' : 'plain') : v === null ? 'muted' : i === 0 || j === 0 ? 'off' : 'done'))),
          current: cur,
          deps,
        },
      );
    t.emit('size', 2, `a has ${String(m)} letters, b has ${String(n)}.`, pic(), [['m', m], ['n', n]]);
    t.emit('table', 3, `A ${String(m + 1)} × ${String(n + 1)} table. dp[i][j] will be the LCS length of the first i letters of a and the first j of b. Row 0 and column 0 are 0: nothing is common with an empty string.`, pic());
    for (let i = 1; i <= m; i++) {
      t.emit('row', 4, `Row ${String(i)}: prefixes of a ending in "${a[i - 1] ?? ''}".`, pic(), [['i', i]]);
      for (let j = 1; j <= n; j++) {
        cur = [i, j];
        if (j === 1) t.emit('col', 5, `Across the columns: compare "${a[i - 1] ?? ''}" with each letter of b.`, pic(), [['i', i], ['j', j]]);
        const same = a[i - 1] === b[j - 1];
        t.emit('compare', 6, `a[${String(i - 1)}] = "${a[i - 1] ?? ''}", b[${String(j - 1)}] = "${b[j - 1] ?? ''}": ${same ? 'the same letter' : 'different letters'}.`, pic([], same), [['i', i], ['j', j]]);
        if (same) {
          (dp[i] ?? [])[j] = get(i - 1, j - 1) + 1;
          t.emit('match', 7, `They match, so this letter can end a common subsequence: take the best without both letters, dp[${String(i - 1)}][${String(j - 1)}] = ${String(get(i - 1, j - 1))}, and add 1 → ${String(get(i, j))}.`, pic([[i - 1, j - 1]], true), [['dp[i][j]', get(i, j)]]);
        } else {
          (dp[i] ?? [])[j] = Math.max(get(i - 1, j), get(i, j - 1));
          t.emit('skip', 9, `They differ, so at least one of them is not in the subsequence. Drop a's letter (${String(get(i - 1, j))}) or b's (${String(get(i, j - 1))}): the larger is ${String(get(i, j))}.`, pic([[i - 1, j], [i, j - 1]]), [['dp[i][j]', get(i, j)]]);
        }
      }
    }
    cur = [m, n];
    t.emit('done', 13, `The bottom-right cell covers both whole strings: the longest common subsequence has length ${String(get(m, n))}.`, pic(), [['answer', get(m, n)]]);
    return get(m, n);
  },
  oracle({ a, b }) {
    // Try every subsequence of the shorter string and keep the longest that is also in the other.
    const [s, l] = a.length <= b.length ? [a, b] : [b, a];
    const isSub = (x: string, y: string) => {
      let k = 0;
      for (const ch of y) if (k < x.length && x[k] === ch) k++;
      return k === x.length;
    };
    let best = 0;
    for (let mask = 0; mask < 1 << s.length; mask++) {
      let sub = '';
      for (let k = 0; k < s.length; k++) if ((mask & (1 << k)) !== 0) sub += s[k] ?? '';
      if (sub.length > best && isSub(sub, l)) best = sub.length;
    }
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [8, 10, 11, 12, 14],
  notes: [
    { line: 1, what: 'Declares the function and takes the two strings.', why: 'The question compares two sequences.', how: 'Strings are read by index, never changed.', choice: 'Working on the strings directly; the same code works on arrays of anything comparable with `===`.', when: 'Diff tools, DNA alignment, spell-checkers — anything comparing sequences.' },
    { line: 2, what: 'Reads the two lengths.', why: 'They size the table and bound the loops.', how: 'Two constants, set once.', choice: 'Naming them m and n as in most write-ups of this problem.', when: 'Any two-sequence DP.' },
    { line: 3, what: 'Creates an (m+1) × (n+1) table of zeros.', why: 'dp[i][j] is the answer for the first i letters of a and the first j of b; row 0 and column 0 are the empty prefixes, whose answer is 0.', how: '`Array.from` with a function gives every row its own array.', choice: 'The extra row and column remove every "is this the first letter?" special case. `new Array(m+1).fill(new Array(n+1))` would share one row everywhere — a classic bug.', when: 'Two-dimensional DP tables.' },
    { line: 4, what: 'Goes through a’s prefixes, shortest first.', why: 'Each cell needs the row above it.', how: '`i` from 1 to m.', choice: 'Row by row, so every cell above and to the left is ready.', when: 'Filling a table in dependency order.' },
    { line: 5, what: 'Goes through b’s prefixes, shortest first.', why: 'Each cell needs the cell to its left.', how: '`j` from 1 to n.', choice: 'Left to right inside each row.', when: 'Inner loop of a 2-D DP.' },
    { line: 6, what: 'Compares the last letter of each prefix.', why: 'The answer for these two prefixes depends on whether their last letters match.', how: '`a[i - 1]` because the table is shifted by one from the string.', choice: 'Deciding on the last letters is what splits the problem into smaller prefixes.', when: 'Any DP over two prefixes.' },
    { line: 7, what: 'On a match, extends the best answer without both letters by one.', why: 'A matching last letter can always end the common subsequence; using it never hurts.', how: 'Reads the diagonal cell.', choice: 'Taking the diagonal + 1 without also checking up and left is safe: up and left can never beat it by more than 0.', when: 'The "take it" branch of sequence DPs.' },
    { line: 9, what: 'On a mismatch, takes the better of dropping a’s letter or b’s letter.', why: 'The two last letters cannot both be in the subsequence, so at least one is dropped.', how: 'Reads the cell above and the cell to the left.', choice: 'The maximum of two smaller problems; recursion without the table would solve the same ones many times over.', when: 'The "skip one side" branch of sequence DPs: edit distance, interleaving.' },
    { line: 13, what: 'Returns the bottom-right cell.', why: 'It covers both whole strings.', how: 'One read of the last cell.', choice: 'Returning the length; walking back through the table from here recovers the subsequence itself.', when: 'The end of a 2-D DP.' },
  ],
  complexity: { time: 'O(m × n)', space: 'O(m × n)', reason: 'Every one of the m × n cells is filled once with constant work. Keeping only two rows brings memory down to O(n).' },
  teaching: {
    statement: 'Given two strings, find the length of the longest sequence of letters that appears in both, in the same order but not necessarily side by side.',
    inputFormat: 'Two strings of lowercase letters, each 1 to 7 long and at most 8 letters together.',
    outputFormat: 'The length of their longest common subsequence.',
    intuition: 'Look at the last letter of each string. If they match, that letter can end the answer; if not, one of them is useless, so drop one and try both ways. Every smaller question is about prefixes — and there are only m × n of those.',
    bruteForce: 'Plain recursion on the last letters: on a match take 1 + the two shorter prefixes, otherwise the better of dropping either letter. Correct, but the same prefix pairs are solved many times, so the calls grow exponentially; a memo table fixes that.',
    optimal: 'Fill a table of prefix answers: diagonal + 1 on a match, the larger of up and left otherwise. O(m × n).',
    edgeCases: ['No letter in common at all: the answer is 0.', 'Identical strings: the answer is their full length.', 'One string inside the other as a subsequence: the shorter length.', 'Repeated letters, where several different subsequences reach the same length.'],
    mistakes: ['Confusing subsequence (gaps allowed) with substring (contiguous).', 'Off-by-one between table indices and string indices.', 'Taking up/left on a match and missing the +1.'],
    hints: ['What happens if the last letters of both strings are equal?', 'And if they differ, which letter can you safely throw away?', 'How many different pairs of prefixes are there?'],
    interview: 'State dp[i][j] in words before writing anything, give both cases, then mention reconstructing the string and the two-row memory trick.',
  },
  examples: [
    { name: 'Order matters', raw: { a: 'lake', b: 'ale' }, why: 'All three letters of "ale" are in "lake", but not in that order; "ae" and "le" are common. Answer 2.' },
    { name: 'One inside the other', raw: { a: 'bead', b: 'bd' }, why: '"bd" appears in "bead" with gaps, so the whole of it is common. Answer 2.' },
    { name: 'Nothing in common', raw: { a: 'dog', b: 'cat' }, why: 'Every comparison is a mismatch. Answer 0.' },
    { name: 'Repeated letters', raw: { a: 'abab', b: 'baa' }, why: '"ba" and "aa" are both common; no three letters are. Answer 2.' },
  ],
  generate(rand) {
    const pick = (len: number) => Array.from({ length: len }, () => 'abcd'[randInt(rand, 0, 3)] ?? 'a').join('');
    const m = randInt(rand, 1, MAX_TOTAL - 1);
    return { a: pick(m), b: pick(randInt(rand, 1, MAX_TOTAL - m)) };
  },
};
