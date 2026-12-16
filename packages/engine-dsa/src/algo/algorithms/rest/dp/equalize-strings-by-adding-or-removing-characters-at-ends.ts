import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly initial: string;
  readonly target: string;
}

const MAX_LEN = 8;
const TITLE = 'Equalize Strings by Adding or Removing Characters at Ends';
const SLUG = 'equalize-strings-by-adding-or-removing-characters-at-ends';

const header = solveNote(
  'returns the fewest end-of-string additions and removals that turn initial into target',
  'initial and target, two lowercase words',
  'A plain function is enough: both words are only read and one number comes back.',
  'Edit questions where only the ends of a string may change, so what survives is one unbroken piece.',
);

const at = (v: Vars, k: string): number => (typeof v[k] === 'number' ? v[k] : -1);

function range(from: number, count: number): number[] {
  return Array.from({ length: Math.max(0, count) }, (_, k) => from + k);
}

function drawPair(v: Vars, input: In): Viz {
  const i = at(v, 'i');
  const j = at(v, 'j');
  const len = Math.max(0, at(v, 'len'));
  const inI = i >= 0 && i < input.initial.length;
  const inJ = j >= 0 && j < input.target.length;
  return textViz(
    [
      { label: 'initial', text: input.initial, hot: inI ? [i + len] : [], done: inI ? range(i, len) : [] },
      { label: 'target', text: input.target, hot: inJ ? [j + len] : [], done: inJ ? range(j, len) : [] },
    ],
    'green: characters matched so far from the two starts; highlighted: the pair compared next',
  );
}

function drawTable(v: Vars, input: In): Viz {
  const m = input.initial.length;
  const n = input.target.length;
  const dp = Array.isArray(v['dp']) ? (v['dp'] as number[][]) : null;
  const i = at(v, 'i');
  const j = at(v, 'j');
  const best = Math.max(0, at(v, 'best'));
  const cells = range(0, m + 1).map((r) => range(0, n + 1).map((c) => (dp === null ? '' : r === 0 || c === 0 ? '0' : r < i || (r === i && c <= j) ? S(dp[r]?.[c] ?? 0) : '')));
  const tones = cells.map((row, r) => row.map((x, c) => (r === 0 || c === 0 ? ('muted' as const) : x !== '' && best > 0 && Number(x) === best ? ('done' as const) : x !== '' && x !== '0' ? ('on' as const) : ('plain' as const))));
  const cur = i >= 1 && i <= m && j >= 1 && j <= n;
  return gridViz(cells, {
    tones,
    rowLabels: ['-', ...input.initial],
    colLabels: ['-', ...input.target],
    current: cur ? [i, j] : null,
    deps: cur ? [[i - 1, j - 1]] : [],
    depsLabel: 'the diagonal cell: the common run ending one character earlier in both words',
  });
}

function longestCommon(a: string, b: string): number {
  let top = 0;
  for (let s = 0; s < a.length; s++) {
    for (let e = s + 1; e <= a.length; e++) {
      if (b.includes(a.slice(s, e))) top = Math.max(top, e - s);
    }
  }
  return top;
}

export const equalizeStringsByAddingOrRemovingCharactersAtEnds = problem<In, number>({
  id: SLUG,
  title: TITLE,
  source: restCredit(554, TITLE, [tufPage(SLUG, TITLE), doocs(3135, TITLE), leetcode(SLUG, 3135, TITLE)]),
  family: 'dp',
  catalogueIds: ['t0554'],
  fields: [
    { name: 'initial', label: 'initial', hint: `The word you start from: 1 to ${S(MAX_LEN)} lowercase letters.` },
    { name: 'target', label: 'target', hint: `The word you must reach: 1 to ${S(MAX_LEN)} lowercase letters.` },
  ],
  limits: `Each word 1–${S(MAX_LEN)} lowercase letters. (The original allows up to 1000 letters each; eight keeps the whole table on screen.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['initial'], 'initial', MAX_LEN);
    if (!a.ok) return a;
    const b = lower(raw['target'], 'target', MAX_LEN);
    if (!b.ok) return b;
    return { ok: true, input: { initial: a.input, target: b.input } };
  },
  oracle({ initial, target }) {
    return initial.length + target.length - 2 * longestCommon(initial, target);
  },
  format: (o) => S(o),
  pic: drawTable,
  brute: {
    name: 'Try every pair of starting points',
    idea: 'Whatever survives of initial is one unbroken piece that also appears in target. For every start in initial and every start in target, walk forward while the letters agree, and keep the longest such run.',
    watch: ['m', 'n', 'i', 'j', 'len', 'best'],
    pic: drawPair,
    listing: `function solve({ initial, target }) {
  const m = initial.length;
  const n = target.length;
  let best = 0;
  let i = 0;
  let j = 0;
  let len = 0;
  for (i = 0; i < m; i++) {
    for (j = 0; j < n; j++) {
      len = 0;
      while (i + len < m && j + len < n && initial[i + len] === target[j + len]) {
        len++;
      }
      if (len > best) {
        best = len;
      }
    }
  }
  return m + n - 2 * best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of initial as m.', 'The final count and every bound in the loops need it.', 'Reads the length property once.', 'Writing initial.length everywhere works but reads worse.', 'Naming sizes before nested loops.'),
      N(3, 'Stores the length of target as n.', 'The second word bounds the inner loop and the walk.', 'Reads the length property once.', 'Same choice as for m: a short name for a size.', 'Naming sizes before nested loops.'),
      N(4, 'Starts best, the longest shared run found, at 0.', 'If the words share no letter at all, nothing survives and best stays 0.', 'A plain number that only ever grows.', 'Starting at -1 would need a special case at the end.', 'A running maximum that begins at the empty answer.'),
      N(5, 'Declares i, the start position in initial.', 'Declaring it before the loop lets every step show its value.', 'let, so the for loop can reuse it.', 'A let inside the for header would hide it from the picture between passes.', 'Loop counters that the trace has to watch.'),
      N(6, 'Declares j, the start position in target.', 'Same reason as i: the picture marks both starts.', 'let, reused by the inner for loop.', 'Declaring it inside the loop would also work, only less visibly.', 'Loop counters that the trace has to watch.'),
      N(7, 'Declares len, the length of the current matching run.', 'The walk below grows it one letter at a time.', 'let, reset for every pair of starts.', 'Comparing whole slices instead would hide the letter-by-letter work.', 'A counter for an extend-while-equal walk.'),
      N(8, 'Picks every start position i in initial.', 'The surviving piece may begin anywhere in initial.', 'i runs from 0 to m - 1.', 'Only starts, not ends, are enumerated; the walk finds the end.', 'The outer loop of an all-starts search.'),
      N(9, 'Picks every start position j in target.', 'The surviving piece may sit anywhere inside target too.', 'j runs from 0 to n - 1.', 'Searching target with indexOf would hide how many comparisons happen.', 'The inner loop of an all-pairs search.'),
      N(10, 'Resets the run length for this pair of starts.', 'Each pair of starts begins its own fresh comparison.', 'Sets len back to 0.', 'Forgetting this would carry a run over from the previous pair.', 'Resetting a counter at the top of each attempt.'),
      N(11, 'Walks forward while both words still have letters and they agree.', 'A matching run is a piece of initial that also appears in target at j.', 'Checks both bounds first, then compares the next pair of letters.', 'Checking the letters before the bounds would read past the end.', 'Extend-while-equal, the core of any naive substring match.'),
      N(12, 'Counts one more matching letter.', 'The letters at i + len and j + len agreed, so the run is one longer.', 'len grows by one.', 'Building the matched text would cost more and show nothing new.', 'Growing a run during a scan.'),
      N(14, 'Checks whether this run is the longest so far.', 'Only the longest shared piece decides the answer.', 'A single comparison with best.', 'Math.max would do the same without the branch.', 'Keeping a running maximum.'),
      N(15, 'Records the new longest run.', 'A longer piece can be kept, so fewer letters need to change.', 'A plain assignment.', 'Saving i and j too would let the piece be printed.', 'Updating a running maximum.'),
      N(19, 'Returns the letters removed from initial plus the letters added for target.', 'Keeping best letters means removing m - best and adding n - best.', 'm + n - 2 * best combines both counts.', 'Returning best alone answers a different question.', 'Turning the longest shared piece into an edit count.'),
    ],
    complexity: { time: 'O(m·n·min(m, n))', space: 'O(1)', reason: 'Every one of the m·n pairs of starts may walk up to min(m, n) letters; only a few counters are stored.' },
  },
  optimal: {
    name: 'Longest common run table',
    idea: 'Let dp[i][j] be the length of the matching run that ends at letter i of initial and letter j of target. If those letters agree it is one more than the diagonal cell, otherwise 0. The largest cell is the piece to keep.',
    watch: ['m', 'n', 'i', 'j', 'dp', 'best'],
    listing: `function solve({ initial, target }) {
  const m = initial.length;
  const n = target.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  let best = 0;
  let i = 1;
  let j = 1;
  for (i = 1; i <= m; i++) {
    for (j = 1; j <= n; j++) {
      if (initial[i - 1] === target[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        best = Math.max(best, dp[i][j]);
      }
    }
  }
  return m + n - 2 * best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of initial as m.', 'The table has one row per letter of initial plus a zero row.', 'Reads the length property once.', 'A short name keeps the loop bounds readable.', 'Naming sizes before building a table.'),
      N(3, 'Stores the length of target as n.', 'The table has one column per letter of target plus a zero column.', 'Reads the length property once.', 'Same choice as m.', 'Naming sizes before building a table.'),
      N(4, 'Builds an (m + 1) by (n + 1) table of zeros.', 'Row 0 and column 0 stand for "no letters yet", so every diagonal lookup stays inside the table.', 'Array.from makes m + 1 separate rows, each a new array of n + 1 zeros.', 'new Array(m + 1).fill(row) would share one row object between all rows.', 'Setting up a 2-D DP table with a padding row and column.'),
      N(5, 'Starts best, the longest shared run, at 0.', 'If no letters agree anywhere, nothing can be kept.', 'A plain number that only grows.', 'Scanning the finished table for its maximum is a second pass this avoids.', 'Tracking the answer while filling the table.'),
      N(6, 'Declares i, the row being filled.', 'Declaring it before the loop lets the picture follow it.', 'Starts at 1 because row 0 is padding.', 'Starting at 0 would need bounds checks on the diagonal.', 'Loop counters that the trace has to watch.'),
      N(7, 'Declares j, the column being filled.', 'The picture marks the current cell (i, j).', 'Starts at 1 because column 0 is padding.', 'Same choice as i.', 'Loop counters that the trace has to watch.'),
      N(8, 'Visits every letter of initial, top to bottom.', 'Each row needs the row above it to be complete.', 'i runs from 1 to m.', 'Filling column by column works too, as long as the diagonal is ready.', 'Row-major filling of a DP table.'),
      N(9, 'Visits every letter of target, left to right.', 'Cell (i, j) only needs (i - 1, j - 1), which is already filled.', 'j runs from 1 to n.', 'Any order that fills the diagonal first is fine.', 'Row-major filling of a DP table.'),
      N(10, 'Checks whether letter i of initial equals letter j of target.', 'A run can only end here when the two last letters agree.', 'The table is shifted by one, so the letters are at i - 1 and j - 1.', 'Comparing initial[i] would be off by one because of the padding row.', 'The match test of longest-common-substring DP.'),
      N(11, 'Extends the run that ended one letter earlier in both words.', 'A matching pair continues whatever run ended just before it on both sides.', 'The diagonal value plus one; a mismatch leaves the cell at 0.', 'Taking the max of left and up would compute a subsequence, which may skip letters.', 'Substring DP: runs grow only along the diagonal.'),
      N(12, 'Keeps the longest run seen so far.', 'The longest run anywhere in the table is the piece to keep.', 'Math.max of best and the new cell.', 'An if comparison would do the same.', 'Tracking a maximum while filling.'),
      N(16, 'Returns the removals from initial plus the additions for target.', 'Keeping best letters means deleting m - best and adding n - best.', 'm + n - 2 * best.', 'Returning best would answer "how long is the shared piece" instead.', 'Turning a DP result into the asked-for count.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each of the m·n cells is filled once in constant time, and the whole table is kept (one row would be enough if only the count were needed).' },
  },
  teaching: {
    statement: 'You hold a word called initial and want to turn it into a word called target. In one operation you may add one letter at the front or at the back of your word, or remove one letter from the front or from the back. Return the fewest operations that make your word exactly equal to target.',
    inputFormat: 'initial: a lowercase word. target: a lowercase word. Either may be a single letter.',
    outputFormat: 'One whole number: the smallest number of add and remove operations needed.',
    intuition: 'Removing only from the ends leaves one unbroken piece of initial; adding only at the ends wraps letters around that piece. So the piece kept must appear unbroken in target as well. Keep the longest such shared piece: every other letter of initial is removed and every other letter of target is added.',
    bruteForce: 'For every start in initial and every start in target, walk forward while the letters match and keep the longest run: O(m·n·min(m, n)) time, O(1) memory.',
    optimal: 'Fill dp[i][j] = dp[i - 1][j - 1] + 1 when the letters agree (else 0); the largest cell L gives the answer m + n - 2L, in O(m·n) time.',
    edgeCases: ['Both words a single letter and different → remove it and add the other: 2.', 'Both words equal → 0 operations.', 'No letter in common → every letter is removed and every letter of target is added: m + n.', 'target inside initial → only removals are needed: m - n.'],
    mistakes: ['Computing the longest common subsequence instead of substring: letters in the middle cannot be removed, so the kept part must be unbroken.', 'Returning m + n - L instead of m + n - 2L: kept letters are neither removed nor added.', 'Indexing the letters with i and j directly while the table has a padding row and column.'],
    hints: ['If you only ever cut letters off the ends of initial, what shape does the part you keep have?', 'Once you know the kept piece has length L, how many letters were removed and how many added?'],
    interview: 'Say first that the kept part must be a common substring, then the formula m + n - 2L. The O(m·n) DP is the expected answer; mention that a rolling row cuts memory to O(n), and that binary search on L with rolling hashes is a faster alternative for long words.',
  },
  examples: [
    { name: 'A long shared piece', raw: { initial: 'rotor', target: 'motorcar' }, why: '"otor" is the longest piece both words share: remove "r" from rotor\'s front, then add "m" and "car": 1 + 4 = 5.' },
    { name: 'Single different letters', raw: { initial: 'a', target: 'b' }, why: 'The smallest inputs with nothing in common: remove one letter and add one, 2 operations.' },
    { name: 'Already equal', raw: { initial: 'kite', target: 'kite' }, why: 'The whole word is shared, so the answer is 0.' },
    { name: 'Several short runs', raw: { initial: 'banana', target: 'nab' }, why: 'Many pairs match for one or two letters; the longest run is 2, so the answer is 6 + 3 - 4 = 5.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abcd';
    return { initial: randWord(rand, randInt(rand, 1, MAX_LEN), letters), target: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
