import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly t: string;
}

const MAX_LEN = 10;
const ALPHABET = 'abcdeXY12';

const header = solveNote(
  'returns true when exactly one insert, delete or replace turns s into t',
  's and t',
  'A plain function fits: two strings go in and one yes/no answer comes out.',
  'Typo checks: is the typed word just one keystroke away from a known word?',
);

/** Reads one string of letters and digits; an empty field is the empty string, which the problem allows. */
function text(raw: string | undefined, field: string): Parsed<string> {
  const v = (raw ?? '').trim();
  if (v.length > MAX_LEN) return err(field, `${S(v.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[A-Za-z0-9]*$/.test(v)) return err(field, `${field} may only hold letters and digits (no spaces or symbols).`);
  return { ok: true, input: v };
}

/** Brute force: the edit-distance table, with the cell being filled lit. */
function tablePic(v: Vars, input: In): Viz {
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : [];
  const m = input.s.length;
  const n = input.t.length;
  const cells: string[][] = [];
  for (let r = 0; r <= m; r++) {
    const row = dp[r];
    cells.push(Array.from({ length: n + 1 }, (_, c) => (Array.isArray(row) && typeof row[c] === 'number' ? S(row[c]) : '')));
  }
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  const current: readonly [number, number] | null = i !== null && j !== null && i >= 1 && i <= m && j >= 1 && j <= n ? [i, j] : null;
  const deps: (readonly [number, number])[] = current === null ? [] : [[current[0] - 1, current[1] - 1], [current[0] - 1, current[1]], [current[0], current[1] - 1]];
  return gridViz(cells, {
    rowLabels: ['""', ...input.s.split('')],
    colLabels: ['""', ...input.t.split('')],
    current,
    deps,
    depsLabel: 'the three neighbours the cell is computed from (replace, delete, insert)',
  });
}

/** Optimal: the shorter string a over the longer string b, with the pair being compared lit. */
function scanPic(v: Vars, input: In): Viz {
  const a = typeof v['a'] === 'string' ? v['a'] : input.s;
  const b = typeof v['b'] === 'string' ? v['b'] : input.t;
  const ha: number[] = [];
  const hb: number[] = [];
  if (typeof v['k'] === 'number' && typeof v['skip'] === 'number') {
    if (v['k'] < a.length) ha.push(v['k']);
    if (v['k'] + 1 - v['skip'] < b.length) hb.push(v['k'] + 1 - v['skip']);
  } else if (typeof v['i'] === 'number') {
    if (v['i'] < a.length) ha.push(v['i']);
    if (v['i'] < b.length) hb.push(v['i']);
  }
  return textViz(
    [
      { label: 'a (shorter)', text: a, hot: ha },
      { label: 'b (longer)', text: b, hot: hb },
    ],
    'the two characters being compared are lit',
  );
}

export const oneEditDistance = problem<In, boolean>({
  id: 'one-edit-distance',
  title: 'One Edit Distance',
  source: restCredit(345, 'One Edit Distance', [
    tufPage('one-edit-distance', 'One Edit Distance'),
    doocs(161, 'One Edit Distance'),
    leetcode('one-edit-distance', 161, 'One Edit Distance'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0345'],
  fields: [
    { name: 's', label: 'String s', hint: `Letters and digits, 0 to ${S(MAX_LEN)} of them. Leave empty for the empty string.` },
    { name: 't', label: 'String t', hint: `Letters and digits, 0 to ${S(MAX_LEN)} of them. Leave empty for the empty string.` },
  ],
  limits: `Each string 0–${S(MAX_LEN)} letters or digits. (The original allows 10,000 characters each; ten keeps the whole edit table on screen.)`,
  parse(raw): Parsed<In> {
    const s = text(raw['s'], 's');
    if (!s.ok) return s;
    const t = text(raw['t'], 't');
    if (!t.ok) return t;
    return { ok: true, input: { s: s.input, t: t.input } };
  },
  oracle({ s, t }) {
    if (s.length === t.length) {
      let diff = 0;
      for (let k = 0; k < s.length; k++) if (s[k] !== t[k]) diff++;
      return diff === 1;
    }
    const long = s.length > t.length ? s : t;
    const short = s.length > t.length ? t : s;
    if (long.length - short.length !== 1) return false;
    for (let k = 0; k < long.length; k++) if (long.slice(0, k) + long.slice(k + 1) === short) return true;
    return false;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: scanPic,
  brute: {
    name: 'Fill the whole edit-distance table',
    idea: 'Compute the full edit distance between s and t with the classic table, where each cell is the fewest edits between two prefixes, and answer whether the bottom-right cell is exactly 1. It answers a bigger question than asked, so it pays for every cell.',
    watch: ['m', 'n', 'i', 'j', 'dp'],
    pic: tablePic,
    listing: `function solve({ s, t }) {
  const m = s.length;
  const n = t.length;
  const dp = [];
  for (let i = 0; i <= m; i++) {
    dp.push(new Array(n + 1).fill(0));
    dp[i][0] = i;
  }
  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s[i - 1] === t[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n] === 1;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s in m.', 'The table needs one row per prefix of s, from the empty prefix to all of s.', 'A plain read of s.length.', 'Reading s.length everywhere works but makes the loop bounds harder to read.', 'Naming sizes before building a table.'),
      N(3, 'Stores the length of t in n.', 'The table needs one column per prefix of t, from empty to all of t.', 'A plain read of t.length.', 'Same reason as m: the short name keeps the bounds readable.', 'Naming sizes before building a table.'),
      N(4, 'Starts the table dp as an empty list of rows.', 'dp[i][j] will hold the fewest edits that turn the first i characters of s into the first j of t.', 'Rows are pushed one at a time in the next loop.', 'Array.from with a factory builds it in one line, but hides the shape.', 'Setting up a two-dimensional dynamic-programming table.'),
      N(5, 'Walks over every row index i from 0 to m.', 'Every prefix of s, including the empty one, needs its own row.', 'i runs from 0 up to and including m, so there are m + 1 rows.', 'Stopping at i < m would drop the row for the whole of s.', 'Building the rows of a table.'),
      N(6, 'Adds a fresh row of n + 1 zeros.', 'Each row must be a separate array so that writing one cell does not change other rows.', 'new Array(n + 1).fill(0) makes a new array every time this line runs.', 'Filling the outer array with one shared row would alias every row together.', 'Allocating a row of a table safely.'),
      N(7, 'Sets the first cell of row i to i.', 'Turning i characters of s into the empty string takes exactly i deletions.', 'Column 0 stands for the empty prefix of t.', 'This could also be a separate loop; doing it here saves one pass.', 'Filling the base column of an edit-distance table.'),
      N(9, 'Walks over every column index j from 0 to n.', 'The top row needs its base values too.', 'j runs from 0 up to and including n.', 'Starting at 1 would also work since dp[0][0] is already 0.', 'Filling the base row of a table.'),
      N(10, 'Sets the top cell of column j to j.', 'Building j characters of t from an empty s takes exactly j insertions.', 'Row 0 stands for the empty prefix of s.', 'Leaving it 0 would claim the empty string already matches every prefix of t.', 'Filling the base row of an edit-distance table.'),
      N(12, 'Walks over the rows for s prefixes of length 1 to m.', 'Each cell depends on the row above, so rows are filled top to bottom.', 'i starts at 1 because row 0 is already final.', 'Filling column by column works equally well.', 'The outer loop of a table fill.'),
      N(13, 'Walks over the columns for t prefixes of length 1 to n.', 'Each cell also depends on the cell to its left, so columns go left to right.', 'j starts at 1 because column 0 is already final.', 'Any order that visits the three neighbours first would be correct.', 'The inner loop of a table fill.'),
      N(14, 'Checks whether the last characters of the two prefixes match.', 'Matching last characters cost nothing, so the answer is the one without them.', 'Index i - 1 in s is the last character of the i-long prefix; likewise j - 1 in t.', 'Taking the minimum of all three cases even on a match also works, but the match case is never worse.', 'The case split of the edit-distance recurrence.'),
      N(15, 'Copies the diagonal value: no new edit is needed.', 'Both prefixes end with the same character, so they cost what their shorter versions cost.', 'Reads dp[i - 1][j - 1], already filled.', 'Adding 0 to the minimum of three would give the same result in this problem.', 'Extending a match in a sequence-comparison table.'),
      N(17, 'Takes one edit plus the cheapest of replace, delete or insert.', 'The last characters differ, so one edit must handle one of them.', 'Diagonal is replace, the cell above is delete from s, the cell to the left is insert into s.', 'Trying each edit as its own branch gives the same minimum in more lines.', 'The heart of the edit-distance recurrence.'),
      N(21, 'Returns whether the full edit distance is exactly 1.', 'Zero edits means the strings are equal, which does not count; two or more is too many.', 'dp[m][n] compares all of s with all of t.', 'Checking <= 1 would wrongly accept two equal strings.', 'Answering a yes/no question from a computed distance.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Every one of the (m + 1)(n + 1) cells is filled once, in constant time, and the whole table is kept.' },
  },
  optimal: {
    name: 'Walk both strings to the first difference',
    idea: 'Call the shorter string a and the longer b. If they differ in length by more than one, no single edit helps. Walk both from the left; at the first mismatch the edit must happen there, so the rest must match exactly (shifted by one if the lengths differ). With no mismatch, only an extra last character in b counts.',
    watch: ['a', 'b', 'i', 'skip', 'k'],
    listing: `function solve({ s, t }) {
  const a = s.length <= t.length ? s : t;
  const b = s.length <= t.length ? t : s;
  if (b.length - a.length > 1) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      const skip = a.length === b.length ? 1 : 0;
      for (let k = i + skip; k < a.length; k++) {
        if (a[k] !== b[k + 1 - skip]) {
          return false;
        }
      }
      return true;
    }
  }
  return b.length - a.length === 1;
}`,
    notes: [
      header,
      N(2, 'Names the shorter (or equal) string a.', 'Deleting from the longer string is the same as inserting into the shorter, so one direction covers both.', 'A conditional expression picks s when it is not longer than t.', 'Swapping by calling solve again with the arguments reversed works, but adds a second call to follow.', 'Reducing symmetric cases to one.'),
      N(3, 'Names the longer (or equal) string b.', 'With a fixed as the shorter one, only "insert into a" and "replace" remain to handle.', 'The same test as the line above, with the other choice.', 'Destructuring a swap would need an extra temporary array.', 'Reducing symmetric cases to one.'),
      N(4, 'Checks whether the lengths differ by two or more.', 'One edit changes the length by at most one, so a bigger gap is impossible.', 'b is never shorter than a, so the difference is never negative.', 'Math.abs(s.length - t.length) > 1 says the same without the swap.', 'A cheap early rejection before any scanning.'),
      N(5, 'Returns false: the strings are too far apart in length.', 'No single insert, delete or replace can close a gap of two characters.', 'The function ends here without looking at any character.', 'Letting the scan run would also reach false, after needless work.', 'Exiting early on an impossible case.'),
      N(7, 'Walks the positions of the shorter string, i.', 'The first place where a and b disagree is where the one edit has to go.', 'i runs over a; b is at least as long, so b[i] always exists.', 'Walking from the right end instead also works.', 'Scanning two strings side by side.'),
      N(8, 'Checks whether the characters at i differ.', 'Everything before i matched, so this is the first difference.', 'A strict inequality between two one-character strings.', 'Comparing char codes says the same with more noise.', 'Finding the first mismatch.'),
      N(9, 'Sets skip to 1 for a replace, 0 for an insert.', 'Equal lengths mean the edit is a replace and both strings resume after i; otherwise b has an extra character at i.', 'skip shifts where the comparison resumes in a and in b.', 'Two separate loops, one per case, would be clearer to some readers but longer.', 'Folding two similar cases into one loop.'),
      N(10, 'Walks the rest of a from where the comparison resumes.', 'After the one allowed edit, everything else must match exactly.', 'k starts at i + skip, skipping the replaced character, or at i when b has the extra one.', 'Comparing slices does the same in one line but copies the strings.', 'Checking the remainder after a single allowed change.'),
      N(11, 'Checks a[k] against its partner in b.', 'With a replace, partners sit at the same index; with an insert, b is one ahead.', 'k + 1 - skip is k for a replace and k + 1 for an insert.', 'Keeping two separate indices also works.', 'Comparing aligned characters after a shift.'),
      N(12, 'Returns false: a second difference was found.', 'The one edit is already spent at position i, so this mismatch cannot be fixed.', 'Ends the function inside both loops.', 'Counting mismatches and testing at the end would scan the whole tail.', 'Stopping as soon as an answer is certain.'),
      N(15, 'Returns true: the single edit at i explains every difference.', 'The remainder matched completely after the edit.', 'Reached only after the inner loop found no second mismatch.', 'Breaking out and testing a flag after the loop is longer.', 'Confirming a candidate after a full check.'),
      N(18, 'Returns true only if b is one character longer.', 'No mismatch inside a means either the strings are equal (zero edits) or b just has one extra character at the end.', 'Equal strings give a difference of 0, which is false.', 'Returning true here would accept two equal strings.', 'Handling the "no difference found" ending.'),
    ],
    complexity: { time: 'O(m)', space: 'O(1)', reason: 'Each character of the shorter string is compared at most once across both loops; only a few indices are stored.' },
  },
  teaching: {
    statement: 'Given two strings s and t, decide whether they are exactly one edit apart. An edit is inserting one character, deleting one character, or replacing one character with a different one. Two identical strings are zero edits apart, so they do not count.',
    inputFormat: 's and t: strings of letters and digits; either may be empty.',
    outputFormat: 'true if exactly one edit turns s into t, otherwise false.',
    intuition: 'All the characters before the first difference already agree, so the single edit has to happen right there. After it, nothing else may differ. Whether the edit was a replace or an insert is decided by the lengths, so one left-to-right walk settles the question.',
    bruteForce: 'Compute the full edit distance with the (m + 1) × (n + 1) table and check it equals 1: O(m·n) time and memory.',
    optimal: 'Make a the shorter string, reject length gaps over one, find the first mismatch and check the remainder lines up (same index for a replace, shifted by one for an insert): O(m) time, O(1) memory.',
    edgeCases: ['Both strings empty → zero edits, so false.', 'One empty and the other a single character → one insert, so true.', 'Equal strings → false: no edit is not one edit.', 'The only difference is an extra last character → the scan finds no mismatch and the length check decides.', 'Upper- and lowercase letters are different characters.'],
    mistakes: ['Returning true for two identical strings.', 'Forgetting the case where the extra character is at the very end, so no mismatch is ever seen.', 'Shifting both indices after a mismatch when the lengths differ (that treats an insert as a replace).'],
    hints: ['If the strings differ in length by two, can one edit possibly be enough?', 'Once you find the first place they disagree, what must be true about everything after it?'],
    interview: 'Clarify that equal strings return false and that case matters. Mention the edit-distance table as the baseline, then the linear one-pass check; point out that swapping so a is shorter removes the delete case.',
  },
  examples: [
    { name: 'One replaced character', raw: { s: 'cobalt', t: 'cobolt' }, why: 'Same length, one position differs (a → o) and the rest matches: true.' },
    { name: 'One inserted at the front', raw: { s: 'rain', t: 'brain' }, why: 'The mismatch is at index 0; after skipping the extra b, the rest lines up: true.' },
    { name: 'Two differences', raw: { s: 'garden', t: 'gordan' }, why: 'The first difference is at index 1, a second one at index 4, so one edit is not enough: false.' },
    { name: 'Identical strings', raw: { s: 'Echo7', t: 'Echo7' }, why: 'No mismatch and equal lengths: zero edits, which is false.' },
    { name: 'Extra character at the end', raw: { s: 'X12', t: 'X123' }, why: 'The scan finds no mismatch; t is longer by one, so true.' },
    { name: 'Lengths too far apart', raw: { s: 'ab', t: 'abcd' }, why: 'The gap of two characters is rejected before any scanning: false.' },
    { name: 'Empty against one character', raw: { s: '', t: 'Q' }, why: 'The smallest true case: one insert into the empty string.' },
  ],
  generate(rand) {
    const pick = (): string => ALPHABET[randInt(rand, 0, ALPHABET.length - 1)] ?? 'a';
    const n = randInt(rand, 0, 8);
    let s = '';
    for (let k = 0; k < n; k++) s += pick();
    let t = s;
    const edits = randInt(rand, 0, 2);
    for (let e = 0; e < edits; e++) {
      const kind = randInt(rand, 0, 2);
      const at = randInt(rand, 0, t.length);
      if (kind === 0 && t.length < MAX_LEN) t = t.slice(0, at) + pick() + t.slice(at);
      else if (kind === 1 && t.length > 0) t = t.slice(0, Math.min(at, t.length - 1)) + t.slice(Math.min(at, t.length - 1) + 1);
      else if (t.length > 0) {
        const p = Math.min(at, t.length - 1);
        t = t.slice(0, p) + pick() + t.slice(p + 1);
      }
    }
    if (rand() < 0.15) t = Array.from({ length: randInt(rand, 0, MAX_LEN) }, pick).join('');
    return rand() < 0.5 ? { s, t } : { s: t, t: s };
  },
});
