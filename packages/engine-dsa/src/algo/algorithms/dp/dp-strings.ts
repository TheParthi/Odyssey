import { err, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree } from './dp-1.js';

/**
 * Dynamic programming on strings (Odyssey Sheet positions 461–466). Every problem here asks a
 * question about prefixes (or a stretch) of one or two short words. Each one climbs the same
 * ladder: plain recursion over two indices with its call tree (brute), the same recursion with a
 * two-dimensional memo (better), then a bottom-up loop that keeps only one or two rows (optimal;
 * the shortest common supersequence keeps the whole table because it walks back through it).
 * The words are kept short so the plain recursion's call tree stays short enough to step through.
 */

const S = String;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];

/** The letter at position k, or '' past the end (the compiler cannot see the bounds). */
const ch = (w: string, k: number): string => w[k] ?? '';

/** A table of cell texts as the grid picture, with the current cell lit and its inputs marked. */
function pic(cells: ReadonlyArray<ReadonlyArray<string>>, rowLabels: ReadonlyArray<string>, colLabels: ReadonlyArray<string>, cur: Pos | null, deps: ReadonlyArray<Pos>, depsLabel: string): Viz {
  const tones = cells.map((row, r) => row.map((text, c): Tone => (cur !== null && cur[0] === r && cur[1] === c ? 'on' : text === '' ? 'muted' : 'done')));
  return gridViz(cells, { rowLabels: [...rowLabels], colLabels: [...colLabels], tones, current: cur, deps: [...deps], depsLabel });
}

/** Labels for the prefix lengths 0 … w.length: "0 (empty)", then "1 a", "2 b", … (length and last letter). */
const prefixLabels = (w: string): string[] => ['0 (empty)', ...[...w].map((c, k) => `${S(k + 1)} ${c}`)];

/** Labels for the positions 0 … w.length − 1 of a word: "0 a", "1 b", … */
const indexLabels = (w: string): string[] => [...w].map((c, k) => `${S(k)} ${c}`);

/** A (a.length + 1) × (b.length + 1) table over prefix lengths, as the grid picture. */
function prefixGrid(a: string, b: string, cell: (i: number, j: number) => string, cur: Pos | null, deps: ReadonlyArray<Pos> = [], depsLabel = 'memo cells it reads'): Viz {
  const cells = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => cell(i, j)));
  return pic(cells, prefixLabels(a), prefixLabels(b), cur, deps, depsLabel);
}

/** An n × n table over the stretches s[i … j] of one word, as the grid picture. */
function stretchGrid(s: string, cell: (i: number, j: number) => string, cur: Pos | null, deps: ReadonlyArray<Pos> = [], depsLabel = 'memo cells it reads'): Viz {
  const cells = Array.from({ length: s.length }, (_, i) => Array.from({ length: s.length }, (_, j) => cell(i, j)));
  return pic(cells, indexLabels(s), indexLabels(s), cur, deps, depsLabel);
}

/** A few labelled rows of numbers (null drawn empty) as the grid picture. */
function rowsPic(rows: ReadonlyArray<{ label: string; cells: ReadonlyArray<number | null> }>, colLabels: ReadonlyArray<string>, cur: Pos | null, deps: ReadonlyArray<Pos> = [], depsLabel = 'slots read to compute it'): Viz {
  const cells = rows.map((r) => r.cells.map((v) => (v === null ? '' : S(v))));
  return pic(cells, rows.map((r) => r.label), colLabels, cur, deps, depsLabel);
}

const LOWER = /^[a-z]+$/;

/** Parses one lowercase word of min … max letters. */
const letters = (raw: string | undefined, field: string, max: number, min = 1): Parsed<string> => word(raw, field, { min, max, alphabet: LOWER, describe: 'lowercase letters a–z' });

/** Parses two words, each 1 … each letters long, together at most total letters. */
function twoWords(raw: Readonly<Record<string, string>>, f1: string, f2: string, each: number, total: number): Parsed<{ a: string; b: string }> {
  const a = letters(raw[f1], f1, each);
  if (!a.ok) return a;
  const b = letters(raw[f2], f2, each);
  if (!b.ok) return b;
  if (a.input.length + b.input.length > total) return err(f2, `The two words have ${S(a.input.length + b.input.length)} letters together; the limit is ${S(total)}.`);
  return { ok: true, input: { a: a.input, b: b.input } };
}

/** A random word of lo … hi letters drawn from the first `abc` letters of the alphabet. */
const randomWord = (rand: () => number, lo: number, hi: number, abc = 3): string =>
  Array.from({ length: randInt(rand, lo, hi) }, () => String.fromCharCode(97 + randInt(rand, 0, abc - 1))).join('');

/** Two random words whose lengths add up to at most `total`, each at most `each`. */
function randomPair(rand: () => number, each: number, total: number): [string, string] {
  const a = randomWord(rand, 1, Math.min(each, total - 1), rand() < 0.2 ? 2 : 3);
  const b = randomWord(rand, 1, Math.min(each, total - a.length), rand() < 0.2 ? 2 : 3);
  return [a, b];
}

/** Every stretch s[i … j] of a word (as text), for the oracles. */
function stretches(s: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) out.push(s.slice(i, j));
  return out;
}

/** Every subsequence of a word, one entry per choice of positions, for the oracles. */
function subsequences(s: string): string[] {
  const out: string[] = [];
  for (let mask = 0; mask < 1 << s.length; mask++) {
    let w = '';
    for (let k = 0; k < s.length; k++) if ((mask >> k) & 1) w += ch(s, k);
    out.push(w);
  }
  return out;
}

/** Whether `small` can be read inside `big` by skipping letters (a subsequence check), for the oracles. */
function isSubsequence(small: string, big: string): boolean {
  let k = 0;
  for (const c of big) if (k < small.length && c === small[k]) k++;
  return k === small.length;
}

// ───────────────────────────── 461 Longest common substring ─────────────────────────────

interface Str12 {
  readonly str1: string;
  readonly str2: string;
}

const lcsubHeader = N(
  1,
  'Declares solve, which takes the two words str1 and str2.',
  'The longest stretch the two words share depends only on their letters, in order.',
  'The input object is destructured so both words can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any two-string DP over prefixes of both words.',
);

const lcsubStopNotes = (check: number, ret: number) => [
  N(check, 'Checks whether a shared stretch can end at letters i − 1 of str1 and j − 1 of str2.', 'A stretch must be unbroken, so a single differing letter (or an empty prefix) ends it at once.', 'i === 0 or j === 0 means one prefix is empty; otherwise the two last letters are compared.', 'Testing the empty prefixes first keeps the letter comparison from reading past the start.', 'The stopping case of a recursion that walks two words backwards together.'),
  N(ret, 'Returns 0: no shared stretch ends at this pair of positions.', 'Unlike a subsequence, a substring cannot skip the mismatch and carry on.', 'An early return that ends this call without any further calls.', 'This reset to 0 is the one line that separates substring from subsequence.', 'Contiguous-match DPs, where a mismatch breaks the run.'),
];

const lcsubLoopNotes = (best: number, outer: number, inner: number, upd: number, ret: number, memo: boolean) => [
  N(best, 'Starts the best length found so far at 0.', 'If no letter is shared at all, the answer stays 0.', 'A plain variable that only ever grows.', 'Starting at -Infinity would need a special case for words with nothing in common.', 'Keeping a running maximum over many candidates.'),
  N(outer, 'Tries every place in str1 where a shared stretch could end.', 'The longest shared stretch ends somewhere in str1, and every end is tried.', 'i counts the length of the str1 prefix, from 1 to str1.length.', 'Trying every start instead works too, but then the stretch is grown forwards.', 'Enumerating every end position of a substring.'),
  N(inner, 'Pairs it with every place in str2 where the stretch could end.', 'The shared stretch ends at one position in each word, so every pair is a candidate.', 'j counts the length of the str2 prefix, from 1 to str2.length.', 'The order of the two loops does not matter for the answer.', 'Looking at every pair of positions in two sequences.'),
  N(upd, 'Measures the shared stretch ending at this pair and keeps the longest so far.', 'The answer is the biggest of all the run lengths, one per pair of end positions.', `Math.max of best and run(i, j)${memo ? ', which may be read from the memo' : ''}.`, memo ? 'With the memo, a run already measured from a later pair is not walked again.' : 'Without a memo, a long run is walked again from every pair that sits on it.', 'Turning "longest ending here" values into one overall answer.'),
  N(ret, 'Returns the longest shared stretch length.', 'After every pair has been tried, best holds the biggest run of all.', 'A plain return of the running maximum.', 'Returning the stretch itself would need its end position too, not just its length.', 'Reading a maximum out after a full scan.'),
];

const lcsubBrute: Approach<Str12, number> = {
  key: 'brute',
  name: 'Plain recursion: measure the run behind every pair',
  idea: 'run(i, j) counts how many letters match going backwards from letter i − 1 of str1 and letter j − 1 of str2: 0 at a mismatch, otherwise 1 + run(i − 1, j − 1). Trying run on every pair finds the longest shared stretch, but a long run is walked again from every pair that lies on it.',
  listing: `function solve({ str1, str2 }) {
  const run = (i, j) => {
    if (i === 0 || j === 0 || str1[i - 1] !== str2[j - 1]) {
      return 0;
    }
    return 1 + run(i - 1, j - 1);
  };
  let best = 0;
  for (let i = 1; i <= str1.length; i++) {
    for (let j = 1; j <= str2.length; j++) {
      best = Math.max(best, run(i, j));
    }
  }
  return best;
}`,
  syntaxLines: [5, 7, 12, 13, 15],
  notes: [
    lcsubHeader,
    N(2, 'Defines run(i, j): the length of the shared stretch that ends exactly at str1[i − 1] and str2[j − 1].', 'Every shared stretch ends at some pair of positions, so knowing every run gives the answer.', 'An arrow function that calls itself by name and reads both words from the outer scope.', 'Passing the words in as parameters works too but makes every call longer.', 'Top-down recursion over a pair of prefix lengths.'),
    ...lcsubStopNotes(3, 4),
    N(6, 'Counts this matching letter and asks how far the run reaches before it.', 'A stretch ending here is this letter plus the stretch ending one letter earlier in both words.', 'Adds 1 to the recursive answer for the pair (i − 1, j − 1).', 'A while loop stepping back would do the same; the recursion shows the subproblem plainly.', 'Diagonal recurrences in two-string DP.'),
    ...lcsubLoopNotes(8, 9, 10, 11, 14, false),
  ],
  complexity: { time: 'O(m · n · k)', space: 'O(k)', reason: 'Each of the m · n pairs walks back along its run, up to k = min(m, n) letters, with no memory of earlier walks; the call stack is at most k + 1 deep.' },
  run({ str1, str2 }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define run(i, j): the shared stretch ending at letter i − 1 of "${str1}" and letter j − 1 of "${str2}".`, calls.pic(), [['str1', str1], ['str2', str2]]);
    const go = (i: number, j: number): number => {
      calls.enter(`run(${S(i)},${S(j)})`);
      const a = ch(str1, i - 1);
      const b = ch(str2, j - 1);
      const empty = i === 0 || j === 0;
      const stop = empty || a !== b;
      t.emit('call', 3, empty ? `run(${S(i)}, ${S(j)}): one prefix is empty, so nothing more can match.` : stop ? `run(${S(i)}, ${S(j)}): "${a}" and "${b}" differ, so no shared stretch ends here.` : `run(${S(i)}, ${S(j)}): both letters are "${a}", so the stretch ends here and may reach further back.`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (stop) {
        calls.settle('0');
        t.emit('stop', 4, `run(${S(i)}, ${S(j)}) returns 0: the stretch is broken here.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const r = 1 + go(i - 1, j - 1);
      calls.settle(S(r));
      t.emit('extend', 6, `run(${S(i)}, ${S(j)}) = 1 + run(${S(i - 1)}, ${S(j - 1)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      calls.pop();
      return r;
    };
    let best = 0;
    t.emit('best', 8, 'best = 0: no shared stretch has been measured yet.', calls.pic(), [['best', 0]]);
    for (let i = 1; i <= str1.length; i++) {
      t.emit('end1', 9, `Stretches of str1 that end at letter ${S(i - 1)} ("${ch(str1, i - 1)}").`, calls.pic(), [['i', i]]);
      for (let j = 1; j <= str2.length; j++) {
        if (j === 1) t.emit('end2', 10, `Pair it with every end position in "${str2}".`, calls.pic(), [['i', i], ['j', j]]);
        const r = go(i, j);
        const was = best;
        best = Math.max(best, r);
        t.emit('best', 11, best > was ? `run(${S(i)}, ${S(j)}) = ${S(r)} beats ${S(was)}: best = ${S(best)}.` : `run(${S(i)}, ${S(j)}) = ${S(r)}; best stays ${S(best)}.`, calls.pic(), [['run', r], ['best', best]]);
      }
    }
    calls.finish(S(best));
    t.emit('answer', 14, `The longest shared stretch has ${S(best)} letter${best === 1 ? '' : 's'}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', best]]);
    return best;
  },
};

const lcsubMemo: Approach<Str12, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same run(i, j), but each run that is measured is written into an (m + 1) × (n + 1) table and read back the next time a longer run steps onto it. Every pair is measured once, so the work drops to O(m · n), at the cost of the table.',
  listing: `function solve({ str1, str2 }) {
  const memo = Array.from({ length: str1.length + 1 }, () => new Array(str2.length + 1).fill(null));
  const run = (i, j) => {
    if (i === 0 || j === 0 || str1[i - 1] !== str2[j - 1]) {
      return 0;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    memo[i][j] = 1 + run(i - 1, j - 1);
    return memo[i][j];
  };
  let best = 0;
  for (let i = 1; i <= str1.length; i++) {
    for (let j = 1; j <= str2.length; j++) {
      best = Math.max(best, run(i, j));
    }
  }
  return best;
}`,
  syntaxLines: [6, 9, 12, 17, 18, 20],
  notes: [
    lcsubHeader,
    N(2, 'Creates the memo: one row per str1 prefix length, one column per str2 prefix length, all null.', 'null means "not measured yet", which cannot be mistaken for a run length.', 'Array.from builds m + 1 fresh rows, each holding n + 1 nulls.', 'A Map keyed by "i,j" works too; a table matches the two indices directly.', 'Memoisation of a function of two whole numbers.'),
    N(3, 'Defines run(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and both words from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...lcsubStopNotes(4, 5),
    N(7, 'Checks whether the run at this pair has been measured before.', 'A known run can be returned at once instead of walking back along it again.', 'Every stored value is a number, never null, so !== null means known.', 'Using -1 for "unknown" is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored run length.', 'This is the saving: a long run is walked once, and every later step onto it costs one look-up.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(10, 'Measures the run at this pair and stores it.', 'Storing it lets the pair (i + 1, j + 1) reuse it if those letters match too.', 'The same 1 + run(i − 1, j − 1) as before, written into memo[i][j].', 'Filling the table bottom-up (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(11, 'Returns the run length just stored.', 'The caller adds its own letter to it, or compares it with best.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    ...lcsubLoopNotes(13, 14, 15, 16, 19, true),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Each of the (m + 1) · (n + 1) pairs is measured at most once, and every call does constant work besides; the memo holds all of them.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    const memo: (number | null)[][] = Array.from({ length: m + 1 }, () => new Array<number | null>(n + 1).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => prefixGrid(str1, str2, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(m + 1)} rows and ${S(n + 1)} columns, all empty.`, view(null), [['m', m], ['n', n]]);
    t.emit('define', 3, 'Define run(i, j), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const a = ch(str1, i - 1);
      const b = ch(str2, j - 1);
      const empty = i === 0 || j === 0;
      const stop = empty || a !== b;
      const cur: Pos = [i, j];
      t.emit('call', 4, empty ? `run(${S(i)}, ${S(j)}): one prefix is empty.` : stop ? `run(${S(i)}, ${S(j)}): "${a}" and "${b}" differ.` : `run(${S(i)}, ${S(j)}): both letters are "${a}".`, view(cur), [['i', i], ['j', j]]);
      if (stop) {
        t.emit('stop', 5, `run(${S(i)}, ${S(j)}) returns 0: the stretch is broken here.`, view(cur), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${S(known)} without walking back again.`, view(cur), [['returns', known]]);
        return known;
      }
      const r = 1 + go(i - 1, j - 1);
      const row = memo[i];
      if (row !== undefined) row[j] = r;
      t.emit('store', 10, `memo[${S(i)}][${S(j)}] = 1 + run(${S(i - 1)}, ${S(j - 1)}) = ${S(r)}.`, view(cur, [[i - 1, j - 1]]), [['memo[i][j]', r]]);
      t.emit('return', 11, `run(${S(i)}, ${S(j)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    let best = 0;
    t.emit('best', 13, 'best = 0: no shared stretch has been measured yet.', view(null), [['best', 0]]);
    for (let i = 1; i <= m; i++) {
      t.emit('end1', 14, `Stretches of str1 that end at letter ${S(i - 1)} ("${ch(str1, i - 1)}").`, view(null), [['i', i]]);
      for (let j = 1; j <= n; j++) {
        if (j === 1) t.emit('end2', 15, `Pair it with every end position in "${str2}".`, view(null), [['i', i], ['j', j]]);
        const r = go(i, j);
        const was = best;
        best = Math.max(best, r);
        t.emit('best', 16, best > was ? `run(${S(i)}, ${S(j)}) = ${S(r)} beats ${S(was)}: best = ${S(best)}.` : `run(${S(i)}, ${S(j)}) = ${S(r)}; best stays ${S(best)}.`, view([i, j]), [['run', r], ['best', best]]);
      }
    }
    t.emit('answer', 19, `The longest shared stretch has ${S(best)} letter${best === 1 ? '' : 's'}; each run was measured once.`, view(null), [['answer', best]]);
    return best;
  },
};

export const longestCommonSubstring: AlgorithmDef<Str12, number> = {
  id: 'longest-common-substring',
  title: 'Longest common substring',
  source: credit(830, 'Longest common substring', 461, 'longest-common-substring'),
  family: 'dp',
  catalogueIds: ['t0830'],
  fields: [
    { name: 'str1', label: 'First word (str1)', hint: 'Lowercase letters a–z, 1 to 5 of them.' },
    { name: 'str2', label: 'Second word (str2)', hint: 'Lowercase letters a–z, 1 to 5 of them.' },
  ],
  limits: 'Each word 1 to 5 lowercase letters. (The original allows up to 1,000 letters each; Odyssey stops at 5 so the plain recursion, at most 80 calls when both words are one repeated letter, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Str12> {
    const p = twoWords(raw, 'str1', 'str2', 5, 10);
    return p.ok ? { ok: true, input: { str1: p.input.a, str2: p.input.b } } : p;
  },
  optimalName: 'Bottom-up, one row swept right to left',
  approaches: [lcsubBrute, lcsubMemo],
  listing: `function solve({ str1, str2 }) {
  const row = new Array(str2.length + 1).fill(0);
  let best = 0;
  for (let i = 1; i <= str1.length; i++) {
    for (let j = str2.length; j >= 1; j--) {
      row[j] = str1[i - 1] === str2[j - 1] ? row[j - 1] + 1 : 0;
      best = Math.max(best, row[j]);
    }
  }
  return best;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    lcsubHeader,
    N(2, 'Makes one row: row[j] will hold the shared stretch ending at the current str1 letter and str2[j − 1].', 'Each run only needs the run one step back on the diagonal, which lives in the previous row.', 'new Array(n + 1).fill(0); slot 0 stands for the empty str2 prefix and stays 0.', 'A full (m + 1) × (n + 1) table works too but keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(3, 'Starts the best length found so far at 0.', 'If no letter is shared at all, the answer stays 0.', 'A plain variable that only ever grows.', 'Starting at -Infinity would need a special case for words with nothing in common.', 'Keeping a running maximum over many candidates.'),
    N(4, 'Takes the letters of str1 one at a time.', 'After letter i − 1 is processed, row describes runs ending at that letter.', 'i counts the length of the str1 prefix, from 1 to str1.length.', 'Swapping the roles of the words gives the same answer with a row as long as str1.', 'Row-by-row filling of a two-string table.'),
    N(5, 'Walks the str2 positions from right to left.', 'Going leftwards means row[j − 1] still holds the previous row\'s value: the diagonal neighbour.', 'A counting loop from str2.length down to 1.', 'Going rightwards would overwrite row[j − 1] first; then a second row (prev) would be needed.', 'The right-to-left sweep that lets one row stand in for two.'),
    N(6, 'Extends the diagonal run by one on a match, or resets it to 0 on a mismatch.', 'A shared stretch must be unbroken: one differing letter ends it.', 'A conditional expression that reads the old row[j − 1] and writes row[j].', 'This reset to 0 is what separates substring from subsequence, which keeps the max of two neighbours instead.', 'Contiguous-match DPs over two strings.'),
    N(7, 'Keeps the longest run seen anywhere so far.', 'The longest stretch can end at any pair, not just at the last letters.', 'Math.max of best and the value just written.', 'Reading dp[m][n] at the end, as for subsequences, would give the wrong answer here.', 'Taking a maximum over every cell of a DP table.'),
    N(10, 'Returns the longest shared stretch length.', 'After every pair has been filled, best holds the biggest run of all.', 'A plain return of the running maximum.', 'Remembering where best was set would also let the stretch itself be cut out of str1.', 'Reading a maximum out after a full scan.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'Two nested loops touch each (str1 letter, str2 letter) pair once with constant work; only one row of n + 1 run lengths is kept.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    const row = new Array<number>(n + 1).fill(0);
    const cols = prefixLabels(str2);
    const view = (i: number, cur: number | null, deps: number[] = []) =>
      rowsPic([{ label: `row (str1 up to ${S(i)})`, cells: row }], cols, cur === null ? null : [0, cur], deps.map((d) => [0, d] as const), 'diagonal slot it reads');
    t.emit('init', 2, `row = ${S(n + 1)} zeros: before any str1 letter, no run exists.`, view(0, null), [['n', n]]);
    let best = 0;
    t.emit('best', 3, 'best = 0: no shared stretch has been found yet.', view(0, null), [['best', 0]]);
    for (let i = 1; i <= m; i++) {
      const a = ch(str1, i - 1);
      t.emit('letter', 4, `Take str1 letter ${S(i - 1)}, "${a}". The row still holds runs ending at the letter before it.`, view(i - 1, null), [['i', i]]);
      t.emit('sweep', 5, `Sweep j from ${S(n)} down to 1, so row[j − 1] is still the diagonal value from the previous letter.`, view(i - 1, null), [['i', i]]);
      for (let j = n; j >= 1; j--) {
        const b = ch(str2, j - 1);
        const diag = row[j - 1] ?? 0;
        row[j] = a === b ? diag + 1 : 0;
        t.emit('cell', 6, a === b ? `"${a}" = "${b}": the run grows from ${S(diag)} to ${S(diag + 1)}.` : `"${a}" ≠ "${b}": no run ends here, row[${S(j)}] = 0.`, view(i, j, a === b ? [j - 1] : []), [['i', i], ['j', j], ['row[j]', row[j] ?? 0]]);
        const was = best;
        best = Math.max(best, row[j] ?? 0);
        t.emit('best', 7, best > was ? `New longest run: best = ${S(best)}.` : `best stays ${S(best)}.`, view(i, j), [['best', best]]);
      }
    }
    t.emit('answer', 10, `The longest shared stretch has ${S(best)} letter${best === 1 ? '' : 's'}.`, view(m, null), [['answer', best]]);
    return best;
  },
  oracle: ({ str1, str2 }) => stretches(str1).reduce((most, piece) => (str2.includes(piece) ? Math.max(most, piece.length) : most), 0),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given two words str1 and str2 made of lowercase letters. Find the length of the longest unbroken stretch of letters (a substring) that appears in both words. Letters may not be skipped: "ace" is not a substring of "abcde".',
    inputFormat: 'Two words of 1 to 5 lowercase letters each.',
    outputFormat: 'One whole number: the length of the longest substring both words share, or 0 if they share no letter.',
    intuition: 'Every shared stretch ends at some letter of str1 and some letter of str2. The stretch ending at that pair is one letter longer than the stretch ending one step back in both words, if the two letters match; if they differ, nothing ends there. So measure the run behind every pair and keep the biggest.',
    bruteForce: 'For every pair of end positions, walk backwards while the letters match. That is O(m · n · k) for runs up to k letters, and long runs are walked again from every pair that lies on them.',
    optimal: 'Fill run lengths bottom-up: row[j] = row[j − 1] + 1 on a match, else 0, sweeping j right to left so one row is enough, and keep the maximum over all cells. O(m · n) time, O(n) memory.',
    edgeCases: ['Two words with no letter in common give 0.', 'Letters shared in the same order but not side by side (like a subsequence) do not count as one stretch.', 'Identical words give their full length.'],
    mistakes: ['Copying the subsequence rule (take the max of the two neighbours on a mismatch) instead of resetting to 0.', 'Returning the bottom-right cell instead of the maximum over the whole table.', 'Sweeping the one row left to right, which overwrites the diagonal value before it is read.'],
    hints: ['Fix where the shared stretch ends in each word. What does it look like one letter earlier?', 'What happens to a run when the two letters differ?', 'Is the answer always at the last letters of both words?'],
    interview: 'Define run(i, j) as the shared stretch ending at both positions, note the mismatch reset to 0, take the max over all cells, then compress to one row swept right to left. Contrast it with the longest common subsequence, which is where interviewers like to probe.',
  },
  examples: [
    { name: 'Long shared run', raw: { str1: 'bcaab', str2: 'caabd' }, why: '"caab" sits in both words, so the answer is 4; the memo is read back as the run grows.' },
    { name: 'Subsequence is not enough', raw: { str1: 'abcd', str2: 'acd' }, why: '"acd" is a shared subsequence of length 3, but the longest unbroken stretch is "cd", so the answer is 2.' },
    { name: 'Nothing shared', raw: { str1: 'xyz', str2: 'pqr' }, why: 'No letter appears in both words, so every run is 0 and the answer is 0.' },
    { name: 'One letter each', raw: { str1: 'q', str2: 'q' }, why: 'The smallest input: the single letter matches, so the answer is 1.' },
  ],
  generate: (rand) => {
    if (rand() < 0.1) {
      const w = randomWord(rand, 1, 5, 2);
      return { str1: w, str2: w };
    }
    const [a, b] = randomPair(rand, 5, 10);
    return { str1: a, str2: b };
  },
};

// ───────────────────────────── 462 Longest palindromic subsequence ─────────────────────────────

interface OneWord {
  readonly s: string;
}

const wordField = () => ({
  fields: [{ name: 's', label: 'Word (s)', hint: 'Lowercase letters a–z, 1 to 6 of them.' }],
  limits: `1 to 6 lowercase letters. (The original allows up to 1,000; Odyssey stops at 6 so the plain recursion, at most 63 calls when every letter differs, stays short enough to watch.)`,
  parse(raw: Readonly<Record<string, string>>): Parsed<OneWord> {
    const s = letters(raw['s'], 's', 6);
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
});

const lpsHeader = N(
  1,
  'Declares solve, which takes the word s.',
  'The longest palindrome hidden in the word depends only on its letters, in order.',
  'The input object is destructured so the word can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Interval DP over the stretches of one string.',
);

const lpsBaseNotes = (empty: number, ret0: number, one: number, ret1: number) => [
  N(empty, 'Checks whether the stretch s[i … j] is empty (the ends have crossed).', 'Two matching neighbours send the recursion to the empty stretch between them.', 'i > j means there is no letter left between the two ends.', 'Stopping only at i === j would miss this case and read a stretch backwards.', 'Base cases of interval recursion.'),
  N(ret0, 'Returns 0: an empty stretch holds no palindrome letters.', 'The two matching letters outside it already counted themselves.', 'An early return that ends this call.', 'No other value is possible for zero letters.', 'Anchoring an interval recursion at the empty interval.'),
  N(one, 'Checks whether the stretch is a single letter.', 'One letter on its own reads the same both ways.', 'i === j means the two ends point at the same letter.', 'This could be folded into the match case, but then it would count the letter twice.', 'Base cases of interval recursion.'),
  N(ret1, 'Returns 1: a single letter is a palindrome of length 1.', 'Every word has at least this, so the answer is never below 1.', 'An early return that ends this call.', 'Returning 2 here, by treating it as a matching pair, is a classic slip.', 'Anchoring an interval recursion at length-one stretches.'),
];

const lpsMatchNote = (line: number, memo: boolean) =>
  N(line, 'When the two end letters match, keeps both and looks inside.', 'A palindrome can start and end with this pair, and whatever is inside must be a palindrome too.', `Adds 2 to the answer for s[i + 1 … j − 1]${memo ? ' and stores it in memo[i][j]' : ''}.`, 'Skipping one of the matching ends can never do better than keeping both.', 'Matching outer letters in palindrome problems.');

const lpsDropNote = (line: number, memo: boolean) =>
  N(line, 'When the end letters differ, drops one end or the other and keeps the better.', 'They cannot both be the outer pair of one palindrome, so at least one of them is left out.', `Math.max of the answers without the left letter and without the right letter${memo ? ', stored in memo[i][j]' : ''}.`, memo ? 'Both options share the stretch s[i + 1 … j − 1]; the memo solves it only once.' : 'Both options contain the stretch s[i + 1 … j − 1], which is why the plain recursion repeats work.', 'Skip-one-end choices in interval DP.');

const lpsBrute: Approach<OneWord, number> = {
  key: 'brute',
  name: 'Plain recursion over the two ends',
  idea: 'best(i, j) is the longest palindrome hidden in s[i … j]. Matching end letters both join it, giving 2 + best(i + 1, j − 1); otherwise one end is dropped and the better of the two smaller stretches wins. Correct, but the two drops overlap, so the calls can double with every letter.',
  listing: `function solve({ s }) {
  const best = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (i === j) {
      return 1;
    }
    if (s[i] === s[j]) {
      return 2 + best(i + 1, j - 1);
    }
    return Math.max(best(i + 1, j), best(i, j - 1));
  };
  return best(0, s.length - 1);
}`,
  syntaxLines: [5, 8, 11, 13, 15],
  notes: [
    lpsHeader,
    N(2, 'Defines best(i, j): the length of the longest palindromic subsequence of s[i … j].', 'The whole answer is best(0, n − 1), and each call shrinks the stretch from one end or both.', 'An arrow function that calls itself by name and reads s from the outer scope.', 'Finding the LCS of s and its reverse is the other classic route to the same number.', 'Top-down interval recursion.'),
    ...lpsBaseNotes(3, 4, 6, 7),
    N(9, 'Compares the two end letters of the stretch.', 'Whether they match decides whether both can wrap the palindrome.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    lpsMatchNote(10, false),
    lpsDropNote(12, false),
    N(14, 'Starts the recursion on the whole word.', 'The longest palindrome of the whole word is what the problem asks for.', 'One call with i = 0 and j = n − 1; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off an interval recursion on the full range.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'When the ends differ a call makes two more, each one letter shorter, so the calls can reach 2ⁿ − 1 (63 for 6 different letters); the call stack is at most n deep.' },
  run({ s }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define best(i, j): the longest palindrome hidden in a stretch of "${s}".`, calls.pic(), [['n', s.length]]);
    const go = (i: number, j: number): number => {
      calls.enter(`best(${S(i)},${S(j)})`);
      const piece = i > j ? '' : s.slice(i, j + 1);
      t.emit('call', 3, i > j ? `best(${S(i)}, ${S(j)}): the ends have crossed, so the stretch is empty.` : `best(${S(i)}, ${S(j)}): the stretch "${piece}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i > j) {
        calls.settle('0');
        t.emit('empty', 4, 'Returns 0: nothing is between the two matching letters.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      t.emit('one?', 6, i === j ? `"${piece}" is a single letter.` : `"${piece}" has ${S(j - i + 1)} letters, more than one.`, calls.pic(), [['i', i], ['j', j]]);
      if (i === j) {
        calls.settle('1');
        t.emit('one', 7, `Returns 1: "${piece}" on its own is a palindrome.`, calls.pic(), [['returns', 1]]);
        calls.pop();
        return 1;
      }
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('compare', 9, a === b ? `The ends "${a}" and "${b}" match.` : `The ends "${a}" and "${b}" differ.`, calls.pic(), [['s[i]', a], ['s[j]', b]]);
      let r: number;
      if (a === b) {
        const inner = go(i + 1, j - 1);
        r = 2 + inner;
        calls.settle(S(r));
        t.emit('match', 10, `best(${S(i)}, ${S(j)}) = 2 + best(${S(i + 1)}, ${S(j - 1)}) = 2 + ${S(inner)} = ${S(r)}.`, calls.pic(), [['returns', r]]);
      } else {
        const left = go(i + 1, j);
        const right = go(i, j - 1);
        r = Math.max(left, right);
        calls.settle(S(r));
        t.emit('drop', 12, `Without "${a}": ${S(left)}; without "${b}": ${S(right)}. best(${S(i)}, ${S(j)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      }
      calls.pop();
      return r;
    };
    const out = go(0, s.length - 1);
    calls.finish(S(out));
    t.emit('answer', 14, `The longest palindromic subsequence of "${s}" has ${S(out)} letter${out === 1 ? '' : 's'}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const lpsMemo: Approach<OneWord, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same best(i, j), but each stretch\'s answer is written into an n × n table the first time it is found and read back after that. There are only about n² / 2 stretches, so the work drops to O(n²), at the cost of the table.',
  listing: `function solve({ s }) {
  const memo = Array.from({ length: s.length }, () => new Array(s.length).fill(null));
  const best = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (i === j) {
      return 1;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    if (s[i] === s[j]) {
      memo[i][j] = 2 + best(i + 1, j - 1);
    } else {
      memo[i][j] = Math.max(best(i + 1, j), best(i, j - 1));
    }
    return memo[i][j];
  };
  return best(0, s.length - 1);
}`,
  syntaxLines: [6, 9, 12, 15, 17, 19, 21],
  notes: [
    lpsHeader,
    N(2, 'Creates the memo: one row per start i, one column per end j, all null.', 'null means "not worked out yet", which cannot be mistaken for a length.', 'Array.from builds n fresh rows of n nulls; only cells with i < j are ever filled.', 'A Map keyed by "i,j" works too; a table matches the two indices directly.', 'Memoisation of an interval function.'),
    N(3, 'Defines best(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and s from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...lpsBaseNotes(4, 5, 7, 8),
    N(10, 'Checks whether this stretch has been answered before.', 'A known answer can be returned at once instead of exploring the same stretches again.', 'Every stored value is a number, never null, so !== null means known.', 'Using -1 for "unknown" is the other common style.', 'Cache look-ups before doing work.'),
    N(11, 'Returns the stored answer.', 'This is the saving: a repeated stretch costs one look-up instead of a whole tree of calls.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(13, 'Compares the two end letters of the stretch.', 'Whether they match decides whether both can wrap the palindrome.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    lpsMatchNote(14, true),
    lpsDropNote(16, true),
    N(18, 'Returns the answer just stored.', 'The caller builds its own answer from this one.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(20, 'Starts the recursion on the whole word.', 'The longest palindrome of the whole word is what the problem asks for.', 'One call with i = 0 and j = n − 1; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised interval recursion.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are about n² / 2 stretches with i < j and each is worked out once with constant work; the memo holds n × n cells and the stack is up to n deep.' },
  run({ s }, t) {
    const n = s.length;
    const memo: (number | null)[][] = Array.from({ length: n }, () => new Array<number | null>(n).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => stretchGrid(s, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(n)} rows (start i) and ${S(n)} columns (end j), all empty.`, view(null), [['n', n]]);
    t.emit('define', 3, 'Define best(i, j), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const cur: Pos | null = i <= j ? [i, j] : null;
      t.emit('call', 4, i > j ? `best(${S(i)}, ${S(j)}): the ends have crossed, so the stretch is empty.` : `best(${S(i)}, ${S(j)}): the stretch "${s.slice(i, j + 1)}".`, view(cur), [['i', i], ['j', j]]);
      if (i > j) {
        t.emit('empty', 5, 'Returns 0: nothing is between the two matching letters.', view(null), [['returns', 0]]);
        return 0;
      }
      t.emit('one?', 7, i === j ? `"${ch(s, i)}" is a single letter.` : `The stretch has ${S(j - i + 1)} letters, more than one.`, view(cur), [['i', i], ['j', j]]);
      if (i === j) {
        t.emit('one', 8, `Returns 1: "${ch(s, i)}" on its own is a palindrome.`, view(cur), [['returns', 1]]);
        return 1;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 10, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 11, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('compare', 13, a === b ? `The ends "${a}" and "${b}" match.` : `The ends "${a}" and "${b}" differ.`, view(cur), [['s[i]', a], ['s[j]', b]]);
      const row = memo[i];
      let r: number;
      if (a === b) {
        const inner = go(i + 1, j - 1);
        r = 2 + inner;
        if (row !== undefined) row[j] = r;
        t.emit('match', 14, `memo[${S(i)}][${S(j)}] = 2 + ${S(inner)} = ${S(r)}.`, view(cur, i + 1 <= j - 1 ? [[i + 1, j - 1]] : []), [['memo[i][j]', r]]);
      } else {
        const left = go(i + 1, j);
        const right = go(i, j - 1);
        r = Math.max(left, right);
        if (row !== undefined) row[j] = r;
        t.emit('drop', 16, `memo[${S(i)}][${S(j)}] = max(${S(left)}, ${S(right)}) = ${S(r)}.`, view(cur, [[i + 1, j], [i, j - 1]]), [['memo[i][j]', r]]);
      }
      t.emit('return', 18, `best(${S(i)}, ${S(j)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(0, n - 1);
    t.emit('answer', 20, `The longest palindromic subsequence has ${S(out)} letter${out === 1 ? '' : 's'}; each stretch was worked out once.`, view(null), [['answer', out]]);
    return out;
  },
};

export const longestPalindromicSubsequence: AlgorithmDef<OneWord, number> = {
  id: 'longest-palindromic-subsequence',
  title: 'Longest palindromic subsequence',
  source: credit(148, 'Longest palindromic subsequence', 462, 'longest-palindromic-subsequence'),
  family: 'dp',
  catalogueIds: ['t0148'],
  ...wordField(),
  optimalName: 'Bottom-up, two rows of stretch answers',
  approaches: [lpsBrute, lpsMemo],
  listing: `function solve({ s }) {
  const n = s.length;
  let below = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const row = new Array(n).fill(0);
    row[i] = 1;
    for (let j = i + 1; j < n; j++) {
      if (s[i] === s[j]) {
        row[j] = below[j - 1] + 2;
      } else {
        row[j] = Math.max(below[j], row[j - 1]);
      }
    }
    below = row;
  }
  return below[n - 1];
}`,
  syntaxLines: [10, 12, 13, 15, 17],
  notes: [
    lpsHeader,
    N(2, 'Reads the length of the word.', 'The rows and both loops run over the positions 0 … n − 1.', 'A plain constant taken from s.length.', 'Writing s.length everywhere works but is longer to read.', 'Naming a size used several times.'),
    N(3, 'Makes the row below: answers for stretches that start one letter later (all 0 at first).', 'Each answer for start i needs only answers for start i + 1 and for start i itself.', 'new Array(n).fill(0); before any start is processed it stands for the empty stretches.', 'A full n × n table works too but keeps rows that are never read again.', 'Two-row interval DP.'),
    N(4, 'Takes the start positions from the last letter back to the first.', 'A stretch starting at i needs stretches starting at i + 1, so those must be done first.', 'A counting loop from n − 1 down to 0.', 'Filling by stretch length, shortest first, is the other valid order but needs the full table.', 'Choosing a fill order that respects the dependencies.'),
    N(5, 'Makes a fresh row for the stretches that start at i.', 'Its values are built from the row below and from its own left neighbour.', 'new Array(n).fill(0); slots left of i stay 0 and are never read as answers.', 'Updating one row in place needs a saved diagonal value, which is harder to read.', 'Rolling rows in two-dimensional DP.'),
    N(6, 'Sets the single-letter stretch s[i … i] to 1.', 'One letter on its own is a palindrome.', 'A single assignment to slot i.', 'Leaving it 0 would make every answer one too small.', 'Seeding the diagonal of an interval table.'),
    N(7, 'Walks the end position j to the right of i.', 'Each longer stretch s[i … j] reads s[i … j − 1], which was just filled to its left.', 'A counting loop from i + 1 to n − 1.', 'Walking j leftwards would read a slot that is not filled yet.', 'Growing intervals from a fixed start.'),
    N(8, 'Compares the two end letters of the stretch.', 'Whether they match decides whether both can wrap the palindrome.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    N(9, 'On a match, wraps the inner answer in the two matching letters.', 'The inner stretch s[i + 1 … j − 1] starts one later, so its answer is in the row below.', 'below[j − 1] + 2; for neighbouring letters below[j − 1] is the empty stretch, 0.', 'Reading row[j − 1] instead would use the wrong inner stretch.', 'Diagonal reads in interval DP.'),
    N(11, 'On a mismatch, keeps the better of dropping the left end or the right end.', 'Dropping s[i] leaves s[i + 1 … j] (row below); dropping s[j] leaves s[i … j − 1] (this row, left).', 'Math.max of below[j] and row[j − 1].', 'Both neighbours are needed; taking only one misses palindromes that use the other end.', 'Max-of-neighbours updates in two-dimensional DP.'),
    N(14, 'Moves down: this row becomes the row below for the next start.', 'The next start i − 1 reads the stretches starting at i.', 'A plain reassignment; the old row below is no longer needed.', 'Copying values over one by one works but is slower and longer.', 'Rolling two rows forward.'),
    N(16, 'Returns the answer for the whole word, s[0 … n − 1].', 'After the loop the last row built is the one for start 0.', 'Reads slot n − 1 of that row.', 'Reading slot 0 would give only the first letter\'s stretch, always 1.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The two loops visit each stretch with i < j once with constant work; only two rows of n values are alive at any time.' },
  run({ s }, t) {
    const n = s.length;
    let below = new Array<number>(n).fill(0);
    const cols = indexLabels(s);
    const view = (i: number, row: ReadonlyArray<number> | null, cur: number | null, deps: Pos[] = []) =>
      rowsPic([{ label: `below (start ${S(i + 1)})`, cells: below }, ...(row === null ? [] : [{ label: `row (start ${S(i)})`, cells: row }])], cols, cur === null ? null : [1, cur], deps);
    t.emit('size', 2, `n = ${S(n)} letters in "${s}".`, view(n - 1, null, null), [['n', n]]);
    t.emit('below', 3, 'below starts as all 0: the stretches past the last letter are empty.', view(n - 1, null, null), [['below', [...below]]]);
    for (let i = n - 1; i >= 0; i--) {
      t.emit('start', 4, `Stretches that start at ${S(i)} ("${ch(s, i)}").`, view(i, null, null), [['i', i]]);
      const row = new Array<number>(n).fill(0);
      t.emit('row', 5, `A fresh row for start ${S(i)}, all 0 for now.`, view(i, row, null), [['i', i]]);
      row[i] = 1;
      t.emit('one', 6, `row[${S(i)}] = 1: "${ch(s, i)}" alone is a palindrome.`, view(i, row, i), [['row[i]', 1]]);
      t.emit('ends', 7, i + 1 < n ? `Grow the end j from ${S(i + 1)} to ${S(n - 1)}.` : 'No letter lies to the right of the last one, so this row is done.', view(i, row, null), [['i', i]]);
      for (let j = i + 1; j < n; j++) {
        const a = ch(s, i);
        const b = ch(s, j);
        t.emit('compare', 8, a === b ? `"${s.slice(i, j + 1)}": the ends "${a}" and "${b}" match.` : `"${s.slice(i, j + 1)}": the ends "${a}" and "${b}" differ.`, view(i, row, j), [['i', i], ['j', j]]);
        if (a === b) {
          row[j] = (below[j - 1] ?? 0) + 2;
          t.emit('match', 9, `row[${S(j)}] = below[${S(j - 1)}] + 2 = ${S(row[j] ?? 0)}.`, view(i, row, j, [[0, j - 1]]), [['row[j]', row[j] ?? 0]]);
        } else {
          row[j] = Math.max(below[j] ?? 0, row[j - 1] ?? 0);
          t.emit('drop', 11, `row[${S(j)}] = max(below[${S(j)}] = ${S(below[j] ?? 0)}, row[${S(j - 1)}] = ${S(row[j - 1] ?? 0)}) = ${S(row[j] ?? 0)}.`, view(i, row, j, [[0, j], [1, j - 1]]), [['row[j]', row[j] ?? 0]]);
        }
      }
      below = row;
      t.emit('shift', 14, `Row for start ${S(i)} becomes the row below.`, view(i - 1, null, null), [['below', [...below]]]);
    }
    const out = below[n - 1] ?? 0;
    t.emit('answer', 16, `below[${S(n - 1)}] = ${S(out)}: the longest palindromic subsequence of "${s}".`, view(-1, null, null), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => subsequences(s).reduce((most, w) => (w === [...w].reverse().join('') ? Math.max(most, w.length) : most), 0),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a word s of lowercase letters. Remove any letters you like (or none), keeping the rest in order, so that what is left reads the same forwards and backwards. Find the length of the longest such palindrome.',
    inputFormat: 'One word of 1 to 6 lowercase letters.',
    outputFormat: 'One whole number: the length of the longest palindromic subsequence.',
    intuition: 'Look at the two ends of a stretch. If they match, both can be the outer pair of the palindrome, and the rest must come from inside. If they differ, at least one of them is not used, so drop the left end or the right end and keep the better.',
    bruteForce: 'Recurse on the stretch (i, j) with that rule. When the ends differ both options shrink by one letter and share the same inner stretch, so up to 2ⁿ − 1 calls are made.',
    optimal: 'Fill answers for every stretch bottom-up, start i from the right, end j growing to the right, keeping only the row for start i + 1 and the row being built. O(n²) time, O(n) memory. (Equivalently: the LCS of s and its reverse.)',
    edgeCases: ['A single letter gives 1.', 'Two equal neighbours wrap an empty stretch, which contributes 0.', 'A word with all letters different still has a palindrome of length 1.'],
    mistakes: ['Counting a single middle letter as a matching pair, giving 2 instead of 1.', 'Filling the table start-first from the left, which reads answers that do not exist yet.', 'Confusing subsequence with substring and requiring the palindrome letters to be next to each other.'],
    hints: ['Look at the first and last letters. What changes when they match?', 'When they differ, can both of them be in the palindrome?', 'Which stretches does s[i … j] depend on, and which order fills them first?'],
    interview: 'Give the interval recurrence, point out the overlapping inner stretch, memoise to O(n²), then fill bottom-up with i descending and keep two rows. Mention the LCS-with-reverse view as a cross-check.',
  },
  examples: [
    { name: 'Hidden palindrome', raw: { s: 'kabxak' }, why: '"kaxak" (dropping the b) reads the same both ways, so the answer is 5.' },
    { name: 'All different', raw: { s: 'wxyz' }, why: 'No two letters match, so the answer is 1, and the memo is read back for shared inner stretches.' },
    { name: 'Equal neighbours', raw: { s: 'zz' }, why: 'The two ends match and wrap an empty stretch: 2 + 0 = 2.' },
    { name: 'Single letter', raw: { s: 'm' }, why: 'The smallest input: one letter is a palindrome of length 1.' },
  ],
  generate: (rand) => ({ s: randomWord(rand, 1, 6, rand() < 0.3 ? 2 : 3) }),
};

// ───────────────────────────── 463 Minimum insertions to make string palindrome ─────────────────────────────

const minInsHeader = N(
  1,
  'Declares solve, which takes the word s.',
  'How many letters must be added to make the word a palindrome depends only on its letters.',
  'The input object is destructured so the word can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Interval DP over the stretches of one string.',
);

const minInsBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether the stretch s[i … j] has at most one letter.', 'An empty stretch or a single letter already reads the same both ways.', 'i >= j covers both the crossed ends (empty) and the single letter.', 'Splitting it into i > j and i === j is fine but both give the same answer here.', 'Base cases of interval recursion.'),
  N(ret, 'Returns 0: nothing needs to be inserted.', 'A stretch of zero or one letter is already a palindrome.', 'An early return that ends this call.', 'No other value is possible: inserting into a palindrome can only cost more.', 'Anchoring an interval recursion at its smallest stretches.'),
];

const minInsMatchNote = (line: number, memo: boolean) =>
  N(line, 'When the end letters match, they already mirror each other, so only the inside needs fixing.', 'Adding letters around two matching ends never helps; the inner stretch decides the cost.', `The answer for s[i + 1 … j − 1], with nothing added${memo ? ', stored in memo[i][j]' : ''}.`, 'Inserting a copy of one end anyway would always cost one more than this.', 'Matching outer letters in palindrome problems.');

const minInsDropNote = (line: number, memo: boolean) =>
  N(line, 'When the ends differ, inserts a mirror for one of them and fixes the rest.', 'Mirroring s[i] on the right leaves s[i + 1 … j]; mirroring s[j] on the left leaves s[i … j − 1].', `1 for the inserted letter plus Math.min of the two smaller stretches${memo ? ', stored in memo[i][j]' : ''}.`, memo ? 'Both options share the stretch s[i + 1 … j − 1]; the memo solves it only once.' : 'Both options contain the stretch s[i + 1 … j − 1], which is why the plain recursion repeats work.', 'Min-of-two-choices interval recurrences.');

const minInsBrute: Approach<OneWord, number> = {
  key: 'brute',
  name: 'Plain recursion over the two ends',
  idea: 'ins(i, j) is the fewest letters to insert so s[i … j] becomes a palindrome. Matching ends cost nothing and leave the inside; differing ends cost one inserted mirror letter plus the cheaper of the two smaller stretches. Correct, but the two options overlap, so the calls can double with every letter.',
  listing: `function solve({ s }) {
  const ins = (i, j) => {
    if (i >= j) {
      return 0;
    }
    if (s[i] === s[j]) {
      return ins(i + 1, j - 1);
    }
    return 1 + Math.min(ins(i + 1, j), ins(i, j - 1));
  };
  return ins(0, s.length - 1);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    minInsHeader,
    N(2, 'Defines ins(i, j): the fewest insertions that turn s[i … j] into a palindrome.', 'The whole answer is ins(0, n − 1), and each call shrinks the stretch from one end or both.', 'An arrow function that calls itself by name and reads s from the outer scope.', 'Computing n minus the longest palindromic subsequence gives the same number.', 'Top-down interval recursion.'),
    ...minInsBaseNotes(3, 4),
    N(6, 'Compares the two end letters of the stretch.', 'Whether they match decides whether an insertion is needed at this level.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    minInsMatchNote(7, false),
    minInsDropNote(9, false),
    N(11, 'Starts the recursion on the whole word.', 'The cost for the whole word is what the problem asks for.', 'One call with i = 0 and j = n − 1; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off an interval recursion on the full range.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'When the ends differ a call makes two more, each one letter shorter, so the calls can reach 2ⁿ − 1 (63 for 6 different letters); the call stack is at most n deep.' },
  run({ s }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define ins(i, j): the fewest insertions that make a stretch of "${s}" a palindrome.`, calls.pic(), [['n', s.length]]);
    const go = (i: number, j: number): number => {
      calls.enter(`ins(${S(i)},${S(j)})`);
      t.emit('call', 3, i > j ? `ins(${S(i)}, ${S(j)}): the ends have crossed, so the stretch is empty.` : i === j ? `ins(${S(i)}, ${S(j)}): the single letter "${ch(s, i)}".` : `ins(${S(i)}, ${S(j)}): the stretch "${s.slice(i, j + 1)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i >= j) {
        calls.settle('0');
        t.emit('base', 4, 'Returns 0: this stretch already reads the same both ways.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('compare', 6, a === b ? `The ends "${a}" and "${b}" match.` : `The ends "${a}" and "${b}" differ.`, calls.pic(), [['s[i]', a], ['s[j]', b]]);
      let r: number;
      if (a === b) {
        r = go(i + 1, j - 1);
        calls.settle(S(r));
        t.emit('match', 7, `ins(${S(i)}, ${S(j)}) = ins(${S(i + 1)}, ${S(j - 1)}) = ${S(r)}: the matching ends cost nothing.`, calls.pic(), [['returns', r]]);
      } else {
        const left = go(i + 1, j);
        const right = go(i, j - 1);
        r = 1 + Math.min(left, right);
        calls.settle(S(r));
        t.emit('insert', 9, `Mirror "${a}" on the right: 1 + ${S(left)}; mirror "${b}" on the left: 1 + ${S(right)}. ins(${S(i)}, ${S(j)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      }
      calls.pop();
      return r;
    };
    const out = go(0, s.length - 1);
    calls.finish(S(out));
    t.emit('answer', 11, `"${s}" needs ${S(out)} insertion${out === 1 ? '' : 's'}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const minInsMemo: Approach<OneWord, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same ins(i, j), but each stretch\'s cost is written into an n × n table the first time it is found and read back after that. There are only about n² / 2 stretches, so the work drops to O(n²), at the cost of the table.',
  listing: `function solve({ s }) {
  const memo = Array.from({ length: s.length }, () => new Array(s.length).fill(null));
  const ins = (i, j) => {
    if (i >= j) {
      return 0;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    if (s[i] === s[j]) {
      memo[i][j] = ins(i + 1, j - 1);
    } else {
      memo[i][j] = 1 + Math.min(ins(i + 1, j), ins(i, j - 1));
    }
    return memo[i][j];
  };
  return ins(0, s.length - 1);
}`,
  syntaxLines: [6, 9, 12, 14, 16, 18],
  notes: [
    minInsHeader,
    N(2, 'Creates the memo: one row per start i, one column per end j, all null.', 'null means "not worked out yet", which cannot be mistaken for a cost of 0.', 'Array.from builds n fresh rows of n nulls; only cells with i < j are ever filled.', 'A Map keyed by "i,j" works too; a table matches the two indices directly.', 'Memoisation of an interval function.'),
    N(3, 'Defines ins(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and s from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...minInsBaseNotes(4, 5),
    N(7, 'Checks whether this stretch has been answered before.', 'A known cost can be returned at once instead of exploring the same stretches again.', 'Every stored value is a number, never null, so !== null means known.', 'Using -1 for "unknown" is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored cost.', 'This is the saving: a repeated stretch costs one look-up instead of a whole tree of calls.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(10, 'Compares the two end letters of the stretch.', 'Whether they match decides whether an insertion is needed at this level.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    minInsMatchNote(11, true),
    minInsDropNote(13, true),
    N(15, 'Returns the cost just stored.', 'The caller builds its own cost from this one.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(17, 'Starts the recursion on the whole word.', 'The cost for the whole word is what the problem asks for.', 'One call with i = 0 and j = n − 1; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised interval recursion.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are about n² / 2 stretches with i < j and each is worked out once with constant work; the memo holds n × n cells and the stack is up to n deep.' },
  run({ s }, t) {
    const n = s.length;
    const memo: (number | null)[][] = Array.from({ length: n }, () => new Array<number | null>(n).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => stretchGrid(s, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(n)} rows (start i) and ${S(n)} columns (end j), all empty.`, view(null), [['n', n]]);
    t.emit('define', 3, 'Define ins(i, j), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const cur: Pos | null = i <= j ? [i, j] : null;
      t.emit('call', 4, i > j ? `ins(${S(i)}, ${S(j)}): the ends have crossed, so the stretch is empty.` : i === j ? `ins(${S(i)}, ${S(j)}): the single letter "${ch(s, i)}".` : `ins(${S(i)}, ${S(j)}): the stretch "${s.slice(i, j + 1)}".`, view(cur), [['i', i], ['j', j]]);
      if (i >= j) {
        t.emit('base', 5, 'Returns 0: this stretch already reads the same both ways.', view(cur), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('compare', 10, a === b ? `The ends "${a}" and "${b}" match.` : `The ends "${a}" and "${b}" differ.`, view(cur), [['s[i]', a], ['s[j]', b]]);
      const row = memo[i];
      let r: number;
      if (a === b) {
        r = go(i + 1, j - 1);
        if (row !== undefined) row[j] = r;
        t.emit('match', 11, `memo[${S(i)}][${S(j)}] = ${S(r)}: the matching ends cost nothing.`, view(cur, i + 1 < j - 1 ? [[i + 1, j - 1]] : []), [['memo[i][j]', r]]);
      } else {
        const left = go(i + 1, j);
        const right = go(i, j - 1);
        r = 1 + Math.min(left, right);
        if (row !== undefined) row[j] = r;
        t.emit('insert', 13, `memo[${S(i)}][${S(j)}] = 1 + min(${S(left)}, ${S(right)}) = ${S(r)}.`, view(cur, [[i + 1, j], [i, j - 1]]), [['memo[i][j]', r]]);
      }
      t.emit('return', 15, `ins(${S(i)}, ${S(j)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(0, n - 1);
    t.emit('answer', 17, `"${s}" needs ${S(out)} insertion${out === 1 ? '' : 's'}; each stretch was worked out once.`, view(null), [['answer', out]]);
    return out;
  },
};

export const minInsertionsPalindrome: AlgorithmDef<OneWord, number> = {
  id: 'min-insertions-palindrome',
  title: 'Minimum insertions to make string palindrome',
  source: credit(170, 'Minimum insertions to make string palindrome', 463, 'minimum-insertions-to-make-string-palindrome'),
  family: 'dp',
  catalogueIds: ['t0170'],
  ...wordField(),
  optimalName: 'Bottom-up, two rows of stretch costs',
  approaches: [minInsBrute, minInsMemo],
  listing: `function solve({ s }) {
  const n = s.length;
  let below = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const row = new Array(n).fill(0);
    for (let j = i + 1; j < n; j++) {
      if (s[i] === s[j]) {
        row[j] = below[j - 1];
      } else {
        row[j] = 1 + Math.min(below[j], row[j - 1]);
      }
    }
    below = row;
  }
  return below[n - 1];
}`,
  syntaxLines: [9, 11, 12, 14, 16],
  notes: [
    minInsHeader,
    N(2, 'Reads the length of the word.', 'The rows and both loops run over the positions 0 … n − 1.', 'A plain constant taken from s.length.', 'Writing s.length everywhere works but is longer to read.', 'Naming a size used several times.'),
    N(3, 'Makes the row below: costs for stretches that start one letter later (all 0 at first).', 'Each cost for start i needs only costs for start i + 1 and for start i itself.', 'new Array(n).fill(0); before any start is processed it stands for empty stretches.', 'A full n × n table works too but keeps rows that are never read again.', 'Two-row interval DP.'),
    N(4, 'Takes the start positions from the last letter back to the first.', 'A stretch starting at i needs stretches starting at i + 1, so those must be done first.', 'A counting loop from n − 1 down to 0.', 'Filling by stretch length, shortest first, is the other valid order but needs the full table.', 'Choosing a fill order that respects the dependencies.'),
    N(5, 'Makes a fresh row for the stretches that start at i, all 0.', 'Slot i (a single letter) is already right at 0; the rest is filled next.', 'new Array(n).fill(0); slots left of i are never read as answers.', 'Updating one row in place needs a saved diagonal value, which is harder to read.', 'Rolling rows in two-dimensional DP.'),
    N(6, 'Walks the end position j to the right of i.', 'Each longer stretch s[i … j] reads s[i … j − 1], which was just filled to its left.', 'A counting loop from i + 1 to n − 1.', 'Walking j leftwards would read a slot that is not filled yet.', 'Growing intervals from a fixed start.'),
    N(7, 'Compares the two end letters of the stretch.', 'Whether they match decides whether an insertion is needed at this level.', 'A strict comparison of s[i] and s[j].', 'Comparing in the other order changes nothing.', 'Looking at both ends of an interval.'),
    N(8, 'On a match, copies the inner stretch\'s cost.', 'The inner stretch s[i + 1 … j − 1] starts one later, so its cost is in the row below.', 'below[j − 1]; for neighbouring letters that slot is an empty stretch with cost 0.', 'Adding 1 here would charge for letters that already mirror each other.', 'Diagonal reads in interval DP.'),
    N(10, 'On a mismatch, pays one insertion and keeps the cheaper smaller stretch.', 'Dropping s[i] leaves s[i + 1 … j] (row below); dropping s[j] leaves s[i … j − 1] (this row, left).', '1 + Math.min of below[j] and row[j − 1].', 'Both neighbours are needed; taking only one can miss the cheaper mirror.', 'Min-of-neighbours updates in two-dimensional DP.'),
    N(13, 'Moves down: this row becomes the row below for the next start.', 'The next start i − 1 reads the stretches starting at i.', 'A plain reassignment; the old row below is no longer needed.', 'Copying values over one by one works but is slower and longer.', 'Rolling two rows forward.'),
    N(15, 'Returns the cost for the whole word, s[0 … n − 1].', 'After the loop the last row built is the one for start 0.', 'Reads slot n − 1 of that row.', 'Reading slot 0 would give the single first letter\'s cost, always 0.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The two loops visit each stretch with i < j once with constant work; only two rows of n values are alive at any time.' },
  run({ s }, t) {
    const n = s.length;
    let below = new Array<number>(n).fill(0);
    const cols = indexLabels(s);
    const view = (i: number, row: ReadonlyArray<number> | null, cur: number | null, deps: Pos[] = []) =>
      rowsPic([{ label: `below (start ${S(i + 1)})`, cells: below }, ...(row === null ? [] : [{ label: `row (start ${S(i)})`, cells: row }])], cols, cur === null ? null : [1, cur], deps);
    t.emit('size', 2, `n = ${S(n)} letters in "${s}".`, view(n - 1, null, null), [['n', n]]);
    t.emit('below', 3, 'below starts as all 0: the stretches past the last letter are empty.', view(n - 1, null, null), [['below', [...below]]]);
    for (let i = n - 1; i >= 0; i--) {
      t.emit('start', 4, `Stretches that start at ${S(i)} ("${ch(s, i)}").`, view(i, null, null), [['i', i]]);
      const row = new Array<number>(n).fill(0);
      t.emit('row', 5, `A fresh row for start ${S(i)}; row[${S(i)}] = 0 because one letter is already a palindrome.`, view(i, row, i), [['i', i]]);
      t.emit('ends', 6, i + 1 < n ? `Grow the end j from ${S(i + 1)} to ${S(n - 1)}.` : 'No letter lies to the right of the last one, so this row is done.', view(i, row, null), [['i', i]]);
      for (let j = i + 1; j < n; j++) {
        const a = ch(s, i);
        const b = ch(s, j);
        t.emit('compare', 7, a === b ? `"${s.slice(i, j + 1)}": the ends "${a}" and "${b}" match.` : `"${s.slice(i, j + 1)}": the ends "${a}" and "${b}" differ.`, view(i, row, j), [['i', i], ['j', j]]);
        if (a === b) {
          row[j] = below[j - 1] ?? 0;
          t.emit('match', 8, `row[${S(j)}] = below[${S(j - 1)}] = ${S(row[j] ?? 0)}.`, view(i, row, j, [[0, j - 1]]), [['row[j]', row[j] ?? 0]]);
        } else {
          row[j] = 1 + Math.min(below[j] ?? 0, row[j - 1] ?? 0);
          t.emit('insert', 10, `row[${S(j)}] = 1 + min(below[${S(j)}] = ${S(below[j] ?? 0)}, row[${S(j - 1)}] = ${S(row[j - 1] ?? 0)}) = ${S(row[j] ?? 0)}.`, view(i, row, j, [[0, j], [1, j - 1]]), [['row[j]', row[j] ?? 0]]);
        }
      }
      below = row;
      t.emit('shift', 13, `Row for start ${S(i)} becomes the row below.`, view(i - 1, null, null), [['below', [...below]]]);
    }
    const out = below[n - 1] ?? 0;
    t.emit('answer', 15, `below[${S(n - 1)}] = ${S(out)}: "${s}" needs ${S(out)} insertion${out === 1 ? '' : 's'}.`, view(-1, null, null), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => s.length - subsequences(s).reduce((most, w) => (w === [...w].reverse().join('') ? Math.max(most, w.length) : most), 0),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a word s of lowercase letters. You may insert any letters at any positions. Find the fewest insertions that make the word read the same forwards and backwards.',
    inputFormat: 'One word of 1 to 6 lowercase letters.',
    outputFormat: 'One whole number: the minimum number of letters to insert.',
    intuition: 'Look at the two ends of a stretch. Matching ends already mirror each other, so only the inside needs work. Differing ends need one inserted letter to mirror one of them; then the rest of the stretch, without that end, must be fixed too.',
    bruteForce: 'Recurse on the stretch (i, j) with that rule. When the ends differ both options shrink by one letter and share the same inner stretch, so up to 2ⁿ − 1 calls are made.',
    optimal: 'Fill costs for every stretch bottom-up, start i from the right, end j growing to the right, keeping only two rows. O(n²) time, O(n) memory. The answer always equals n minus the longest palindromic subsequence: the letters outside that palindrome each need one mirror.',
    edgeCases: ['A word that is already a palindrome needs 0 insertions.', 'A single letter needs 0 insertions.', 'A word with all letters different needs n − 1 insertions.'],
    mistakes: ['Charging an insertion when the end letters already match.', 'Counting the letters that differ from their mirror position, which ignores that insertions shift positions.', 'Filling the table start-first from the left, which reads costs that do not exist yet.'],
    hints: ['Look at the first and last letters. When do they cost nothing?', 'When they differ, which letter could you insert, and what is left to fix?', 'How does the answer relate to the longest palindromic subsequence?'],
    interview: 'Give the interval recurrence or the n − LPS identity, show the overlap, memoise to O(n²), then fill bottom-up with two rows. Explaining why n − LPS is optimal (each leftover letter needs exactly one mirror) is a strong finish.',
  },
  examples: [
    { name: 'Matching ends', raw: { s: 'tpqt' }, why: 'The t\'s match; "pq" needs one more letter ("tpqpt"), so the answer is 1.' },
    { name: 'All different', raw: { s: 'wxyz' }, why: 'Every letter but one needs a mirror: 3 insertions, and the memo is read back for shared inner stretches.' },
    { name: 'Already a palindrome', raw: { s: 'deed' }, why: 'Both pairs of ends match, so nothing is inserted: 0.' },
    { name: 'Single letter', raw: { s: 'k' }, why: 'The smallest input: one letter is already a palindrome, so 0.' },
  ],
  generate: (rand) => ({ s: randomWord(rand, 1, 6, rand() < 0.3 ? 2 : 3) }),
};

// ───────────────────────────── 464 Minimum insertions or deletions to convert string A to B ─────────────────────────────

/** The longest common subsequence length of two short words, by trying every subsequence of a (oracles only). */
const lcsByEnumeration = (a: string, b: string): number => subsequences(a).reduce((most, w) => (isSubsequence(w, b) ? Math.max(most, w.length) : most), 0);

const pairFields = [
  { name: 'str1', label: 'First word (str1)', hint: 'Lowercase letters a–z, 1 to 5 of them.' },
  { name: 'str2', label: 'Second word (str2)', hint: 'Lowercase letters a–z, 1 to 5; at most 7 letters in the two words together.' },
];

const parsePair7 = (raw: Readonly<Record<string, string>>): Parsed<Str12> => {
  const p = twoWords(raw, 'str1', 'str2', 5, 7);
  return p.ok ? { ok: true, input: { str1: p.input.a, str2: p.input.b } } : p;
};

const opsHeader = N(
  1,
  'Declares solve, which takes the starting word str1 and the target word str2.',
  'The fewest edits depend only on the letters of the two words, in order.',
  'The input object is destructured so both words can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any two-string DP over prefixes of both words.',
);

const opsBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether either prefix is empty.', 'With nothing left on one side there is no choice to make any more.', 'i === 0 means str1\'s prefix is used up; j === 0 means str2\'s prefix is.', 'Two separate ifs work too; i + j covers both cases in one return.', 'Base cases of a two-prefix recursion.'),
  N(ret, 'Returns i + j: delete what is left of str1, or insert what is left of str2.', 'One of the two numbers is 0, so this is the count of letters on the non-empty side.', 'Adds the two prefix lengths; only one of them is non-zero (or both are 0).', 'Writing i === 0 ? j : i says the same thing in a longer way.', 'Anchoring an edit-distance recursion at the empty prefix.'),
];

const opsMatchNote = (line: number, memo: boolean) =>
  N(line, 'When the last letters match, keeps that letter and costs nothing for it.', 'A shared letter can stay where it is; only the shorter prefixes need work.', `The answer for (i − 1, j − 1), with nothing added${memo ? ', stored in memo[i][j]' : ''}.`, 'Deleting and re-inserting a matching letter would cost 2 and never helps.', 'Matching last letters in edit-distance DPs.');

const opsDropNote = (line: number, memo: boolean) =>
  N(line, 'When the last letters differ, deletes str1\'s letter or inserts str2\'s letter, whichever is cheaper.', 'Without substitutions these are the only two moves that settle one of the two last letters.', `1 plus Math.min of ops(i − 1, j) (delete) and ops(i, j − 1) (insert)${memo ? ', stored in memo[i][j]' : ''}.`, memo ? 'Both options share the pair (i − 1, j − 1); the memo solves it only once.' : 'Both options reach the pair (i − 1, j − 1), which is why the plain recursion repeats work.', 'Min-of-two-moves edit-distance recurrences.');

const opsBrute: Approach<Str12, number> = {
  key: 'brute',
  name: 'Plain recursion on the last letters',
  idea: 'ops(i, j) is the fewest insertions and deletions that turn the first i letters of str1 into the first j letters of str2. Matching last letters cost nothing; otherwise delete str1\'s last letter or insert str2\'s, and keep the cheaper. Correct, but both moves lead to the same smaller pairs, so the calls can double with every letter.',
  listing: `function solve({ str1, str2 }) {
  const ops = (i, j) => {
    if (i === 0 || j === 0) {
      return i + j;
    }
    if (str1[i - 1] === str2[j - 1]) {
      return ops(i - 1, j - 1);
    }
    return 1 + Math.min(ops(i - 1, j), ops(i, j - 1));
  };
  return ops(str1.length, str2.length);
}`,
  syntaxLines: [5, 8, 10, 12],
  notes: [
    opsHeader,
    N(2, 'Defines ops(i, j): the fewest edits turning the first i letters of str1 into the first j letters of str2.', 'The whole answer is ops(m, n), and each call settles one last letter.', 'An arrow function that calls itself by name and reads both words from the outer scope.', 'Counting (m − LCS) deletions plus (n − LCS) insertions gives the same number.', 'Top-down recursion over two prefix lengths.'),
    ...opsBaseNotes(3, 4),
    N(6, 'Compares the last letters of the two prefixes.', 'Whether they match decides whether an edit is needed at this step.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    opsMatchNote(7, false),
    opsDropNote(9, false),
    N(11, 'Starts the recursion with both whole words.', 'Turning all of str1 into all of str2 is what the problem asks for.', 'One call with the two lengths; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off a two-prefix recursion from the full problem.'),
  ],
  complexity: { time: 'O(2^(m+n))', space: 'O(m + n)', reason: 'When the last letters differ a call makes two more, each one letter shorter, so the calls can reach 2 · C(m + n, m) − 1 (69 for 4 and 3 letters); the stack is at most m + n deep.' },
  run({ str1, str2 }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define ops(i, j): the fewest edits from a prefix of "${str1}" to a prefix of "${str2}".`, calls.pic(), [['m', str1.length], ['n', str2.length]]);
    const go = (i: number, j: number): number => {
      calls.enter(`ops(${S(i)},${S(j)})`);
      t.emit('call', 3, `ops(${S(i)}, ${S(j)}): from "${str1.slice(0, i)}" to "${str2.slice(0, j)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i === 0 || j === 0) {
        calls.settle(S(i + j));
        t.emit('base', 4, i === 0 && j === 0 ? 'Returns 0: both prefixes are empty.' : i === 0 ? `Returns ${S(j)}: insert the ${S(j)} letter${j === 1 ? '' : 's'} "${str2.slice(0, j)}".` : `Returns ${S(i)}: delete the ${S(i)} letter${i === 1 ? '' : 's'} "${str1.slice(0, i)}".`, calls.pic(), [['returns', i + j]]);
        calls.pop();
        return i + j;
      }
      const a = ch(str1, i - 1);
      const b = ch(str2, j - 1);
      t.emit('compare', 6, a === b ? `The last letters "${a}" and "${b}" match.` : `The last letters "${a}" and "${b}" differ.`, calls.pic(), [['str1[i-1]', a], ['str2[j-1]', b]]);
      let r: number;
      if (a === b) {
        r = go(i - 1, j - 1);
        calls.settle(S(r));
        t.emit('match', 7, `ops(${S(i)}, ${S(j)}) = ops(${S(i - 1)}, ${S(j - 1)}) = ${S(r)}: "${a}" stays.`, calls.pic(), [['returns', r]]);
      } else {
        const del = go(i - 1, j);
        const ins = go(i, j - 1);
        r = 1 + Math.min(del, ins);
        calls.settle(S(r));
        t.emit('edit', 9, `Delete "${a}": 1 + ${S(del)}; insert "${b}": 1 + ${S(ins)}. ops(${S(i)}, ${S(j)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      }
      calls.pop();
      return r;
    };
    const out = go(str1.length, str2.length);
    calls.finish(S(out));
    t.emit('answer', 11, `Turning "${str1}" into "${str2}" takes ${S(out)} edit${out === 1 ? '' : 's'}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const opsMemo: Approach<Str12, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same ops(i, j), but each pair\'s answer is written into an (m + 1) × (n + 1) table the first time it is found and read back after that. Each pair is solved once, so the work drops to O(m · n), at the cost of the table.',
  listing: `function solve({ str1, str2 }) {
  const memo = Array.from({ length: str1.length + 1 }, () => new Array(str2.length + 1).fill(null));
  const ops = (i, j) => {
    if (i === 0 || j === 0) {
      return i + j;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    if (str1[i - 1] === str2[j - 1]) {
      memo[i][j] = ops(i - 1, j - 1);
    } else {
      memo[i][j] = 1 + Math.min(ops(i - 1, j), ops(i, j - 1));
    }
    return memo[i][j];
  };
  return ops(str1.length, str2.length);
}`,
  syntaxLines: [6, 9, 12, 14, 16, 18],
  notes: [
    opsHeader,
    N(2, 'Creates the memo: one row per str1 prefix length, one column per str2 prefix length, all null.', 'null means "not worked out yet", which cannot be mistaken for a cost of 0.', 'Array.from builds m + 1 fresh rows, each holding n + 1 nulls.', 'A Map keyed by "i,j" works too; a table matches the two indices directly.', 'Memoisation of a function of two whole numbers.'),
    N(3, 'Defines ops(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and both words from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...opsBaseNotes(4, 5),
    N(7, 'Checks whether this pair has been answered before.', 'A known cost can be returned at once instead of exploring the same pairs again.', 'Every stored value is a number, never null, so !== null means known.', 'Using -1 for "unknown" is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored cost.', 'This is the saving: a repeated pair costs one look-up instead of a whole tree of calls.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(10, 'Compares the last letters of the two prefixes.', 'Whether they match decides whether an edit is needed at this step.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    opsMatchNote(11, true),
    opsDropNote(13, true),
    N(15, 'Returns the cost just stored.', 'The caller builds its own cost from this one.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(17, 'Starts the recursion with both whole words.', 'Turning all of str1 into all of str2 is what the problem asks for.', 'One call with the two lengths; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'There are (m + 1) · (n + 1) pairs and each is worked out once with constant work; the memo holds all of them and the stack is up to m + n deep.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    const memo: (number | null)[][] = Array.from({ length: m + 1 }, () => new Array<number | null>(n + 1).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => prefixGrid(str1, str2, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(m + 1)} rows and ${S(n + 1)} columns, all empty.`, view(null), [['m', m], ['n', n]]);
    t.emit('define', 3, 'Define ops(i, j), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const cur: Pos = [i, j];
      t.emit('call', 4, `ops(${S(i)}, ${S(j)}): from "${str1.slice(0, i)}" to "${str2.slice(0, j)}".`, view(cur), [['i', i], ['j', j]]);
      if (i === 0 || j === 0) {
        t.emit('base', 5, i === 0 && j === 0 ? 'Returns 0: both prefixes are empty.' : i === 0 ? `Returns ${S(j)}: insert "${str2.slice(0, j)}".` : `Returns ${S(i)}: delete "${str1.slice(0, i)}".`, view(cur), [['returns', i + j]]);
        return i + j;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const a = ch(str1, i - 1);
      const b = ch(str2, j - 1);
      t.emit('compare', 10, a === b ? `The last letters "${a}" and "${b}" match.` : `The last letters "${a}" and "${b}" differ.`, view(cur), [['str1[i-1]', a], ['str2[j-1]', b]]);
      const row = memo[i];
      let r: number;
      if (a === b) {
        r = go(i - 1, j - 1);
        if (row !== undefined) row[j] = r;
        t.emit('match', 11, `memo[${S(i)}][${S(j)}] = ${S(r)}: "${a}" stays at no cost.`, view(cur, [[i - 1, j - 1]]), [['memo[i][j]', r]]);
      } else {
        const del = go(i - 1, j);
        const ins = go(i, j - 1);
        r = 1 + Math.min(del, ins);
        if (row !== undefined) row[j] = r;
        t.emit('edit', 13, `memo[${S(i)}][${S(j)}] = 1 + min(delete ${S(del)}, insert ${S(ins)}) = ${S(r)}.`, view(cur, [[i - 1, j], [i, j - 1]]), [['memo[i][j]', r]]);
      }
      t.emit('return', 15, `ops(${S(i)}, ${S(j)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(m, n);
    t.emit('answer', 17, `Turning "${str1}" into "${str2}" takes ${S(out)} edit${out === 1 ? '' : 's'}; each pair was worked out once.`, view(null), [['answer', out]]);
    return out;
  },
};

export const minInsertDelete: AlgorithmDef<Str12, number> = {
  id: 'min-insert-delete',
  title: 'Minimum insertions or deletions to convert string A to B',
  source: credit(416, 'Minimum insertions or deletions to convert string A to B', 464, 'minimum-insertions-or-deletions-to-convert-string-a-to-b'),
  family: 'dp',
  catalogueIds: ['t0416'],
  fields: pairFields,
  limits: 'Each word 1 to 5 lowercase letters, at most 7 letters in the two words together. (The original allows up to 1,000 letters each; Odyssey stops here so the plain recursion, at most 69 calls, stays short enough to watch.)',
  parse: parsePair7,
  optimalName: 'Bottom-up, two rows of costs',
  approaches: [opsBrute, opsMemo],
  listing: `function solve({ str1, str2 }) {
  const n = str2.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= str1.length; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        cur[j] = prev[j - 1];
      } else {
        cur[j] = 1 + Math.min(prev[j], cur[j - 1]);
      }
    }
    prev = cur;
  }
  return prev[n];
}`,
  syntaxLines: [9, 11, 12, 14, 16],
  notes: [
    opsHeader,
    N(2, 'Reads the length of the target word.', 'Every row has one slot per str2 prefix length, 0 … n.', 'A plain constant taken from str2.length.', 'Writing str2.length everywhere works but is longer to read.', 'Naming a size used several times.'),
    N(3, 'Makes row 0: turning an empty str1 prefix into j letters takes j insertions.', 'This is the base case for every pair with i = 0.', 'Array.from with the index as the value gives 0, 1, …, n.', 'A full (m + 1) × (n + 1) table works too but keeps rows that are never read again.', 'Seeding the first row of an edit-distance table.'),
    N(4, 'Takes the letters of str1 one at a time.', 'Row i needs only row i − 1 and its own left neighbour.', 'i counts the length of the str1 prefix, from 1 to str1.length.', 'Swapping the roles of the words works with rows as long as str1.', 'Row-by-row filling of a two-string table.'),
    N(5, 'Starts row i with slot 0 = i: turning i letters into nothing takes i deletions.', 'This is the base case for every pair with j = 0.', 'An array literal holding just i; the loop appends the rest.', 'Pre-filling n + 1 zeros and setting slot 0 works the same.', 'Seeding the first column of an edit-distance table.'),
    N(6, 'Walks the str2 prefix lengths from 1 to n.', 'Each slot reads its left neighbour, which must already be filled.', 'A counting loop from 1 to n.', 'Walking right to left would read a slot of this row that does not exist yet.', 'Left-to-right filling of a DP row.'),
    N(7, 'Compares the last letters of the two prefixes.', 'Whether they match decides whether an edit is needed at this step.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    N(8, 'On a match, copies the diagonal cost from the previous row.', 'The shared letter stays, so only the two shorter prefixes need work.', 'Reads prev[j − 1] into cur[j].', 'Adding 1 here would charge for a letter that needs no edit.', 'Diagonal reads in two-string DP.'),
    N(10, 'On a mismatch, pays one edit and keeps the cheaper of delete or insert.', 'Delete uses (i − 1, j), the slot above; insert uses (i, j − 1), the slot to the left.', '1 + Math.min of prev[j] and cur[j − 1].', 'Adding a substitution option here would turn this into the full edit distance.', 'Min-of-neighbours updates in two-dimensional DP.'),
    N(13, 'Moves down: this row becomes the previous row for the next letter.', 'The next str1 letter reads the costs just computed.', 'A plain reassignment; the older row is no longer needed.', 'Copying values over one by one works but is slower and longer.', 'Rolling two rows forward.'),
    N(15, 'Returns the cost for the two whole words.', 'After the last str1 letter, slot n covers all of both words.', 'Reads slot n of the last row.', 'Computing m + n − 2 · LCS gives the same number.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'Two nested loops fill each (i, j) pair once with constant work; only two rows of n + 1 costs are alive at any time.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    const cols = prefixLabels(str2);
    const view = (i: number, cur: ReadonlyArray<number | null> | null, at: number | null, deps: Pos[] = []) =>
      rowsPic([{ label: `prev (str1 prefix ${S(i - 1)})`, cells: prev }, ...(cur === null ? [] : [{ label: `cur (str1 prefix ${S(i)})`, cells: cur }])], cols, at === null ? null : [1, at], deps);
    t.emit('size', 2, `n = ${S(n)} letters in the target "${str2}".`, view(1, null, null), [['n', n]]);
    t.emit('row0', 3, `prev = ${prev.join(', ')}: from an empty start, j letters need j insertions.`, view(1, null, null), [['prev', [...prev]]]);
    for (let i = 1; i <= m; i++) {
      const a = ch(str1, i - 1);
      t.emit('letter', 4, `Take str1 letter ${S(i - 1)}, "${a}": prefix "${str1.slice(0, i)}".`, view(i, null, null), [['i', i]]);
      const cur: (number | null)[] = Array.from({ length: n + 1 }, () => null);
      cur[0] = i;
      t.emit('col0', 5, `cur[0] = ${S(i)}: turning "${str1.slice(0, i)}" into nothing takes ${S(i)} deletion${i === 1 ? '' : 's'}.`, view(i, cur, 0), [['cur[0]', i]]);
      t.emit('sweep', 6, `Fill cur[1 … ${S(n)}] from left to right.`, view(i, cur, null), [['i', i]]);
      for (let j = 1; j <= n; j++) {
        const b = ch(str2, j - 1);
        t.emit('compare', 7, a === b ? `"${a}" and "${b}" match.` : `"${a}" and "${b}" differ.`, view(i, cur, j), [['i', i], ['j', j]]);
        if (a === b) {
          cur[j] = prev[j - 1] ?? 0;
          t.emit('match', 8, `cur[${S(j)}] = prev[${S(j - 1)}] = ${S(cur[j] ?? 0)}: "${a}" stays.`, view(i, cur, j, [[0, j - 1]]), [['cur[j]', cur[j] ?? 0]]);
        } else {
          const del = prev[j] ?? 0;
          const ins = cur[j - 1] ?? 0;
          cur[j] = 1 + Math.min(del, ins);
          t.emit('edit', 10, `cur[${S(j)}] = 1 + min(delete ${S(del)}, insert ${S(ins)}) = ${S(cur[j] ?? 0)}.`, view(i, cur, j, [[0, j], [1, j - 1]]), [['cur[j]', cur[j] ?? 0]]);
        }
      }
      prev = cur.map((v) => v ?? 0);
      t.emit('shift', 13, `cur becomes prev: ${prev.join(', ')}.`, view(i + 1, null, null), [['prev', [...prev]]]);
    }
    const out = prev[n] ?? 0;
    t.emit('answer', 15, `prev[${S(n)}] = ${S(out)}: turning "${str1}" into "${str2}" takes ${S(out)} edit${out === 1 ? '' : 's'}.`, view(m + 1, null, null), [['answer', out]]);
    return out;
  },
  oracle: ({ str1, str2 }) => str1.length + str2.length - 2 * lcsByEnumeration(str1, str2),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a starting word str1 and a target word str2. In one step you may delete one letter of str1 or insert one letter anywhere. Find the fewest steps (insertions and deletions together) that turn str1 into str2.',
    inputFormat: 'Two words of 1 to 5 lowercase letters each, at most 7 letters together.',
    outputFormat: 'One whole number: the total number of insertions plus deletions.',
    intuition: 'Letters that can stay are exactly a common subsequence of both words. Look at the last letters of the two prefixes: if they match, that letter stays for free; if not, either str1\'s last letter is deleted or str2\'s last letter is inserted.',
    bruteForce: 'Recurse on the two prefix lengths with that rule. When the last letters differ both moves shrink one prefix and lead to the same smaller pairs, so the calls grow exponentially.',
    optimal: 'Fill the costs row by row, keeping the previous row and the current one: a match copies the diagonal, a mismatch takes 1 + the smaller of above and left. O(m · n) time, O(n) memory. The answer equals m + n − 2 · LCS.',
    edgeCases: ['Equal words need 0 steps.', 'Words with no letter in common need m + n steps: delete everything, insert everything.', 'When str1 is already a subsequence of str2, only insertions are needed.'],
    mistakes: ['Allowing a substitution as one step, which turns this into the general edit distance and gives too small an answer.', 'Starting row 0 and column 0 at 0 instead of j and i.', 'Reporting only the insertions or only the deletions instead of their total.'],
    hints: ['Which letters of str1 can stay where they are?', 'What is the longest set of letters that can stay?', 'Once you know it, how many deletions and how many insertions are left?'],
    interview: 'Reduce it to the longest common subsequence: delete m − L letters, insert n − L, total m + n − 2L. Or give the direct two-move recurrence, memoise, and roll two rows. Contrast with edit distance, which also allows replacements.',
  },
  examples: [
    { name: 'Some letters stay', raw: { str1: 'mint', str2: 'tin' }, why: '"in" can stay: delete m and t, insert t at the front, so the answer is 3.' },
    { name: 'Nothing shared', raw: { str1: 'xy', str2: 'pq' }, why: 'Every letter is deleted and every target letter inserted: 4 steps, with memo reads for the shared smaller pairs.' },
    { name: 'Equal words', raw: { str1: 'abc', str2: 'abc' }, why: 'Every letter matches its partner, so no step is needed: 0.' },
    { name: 'Only insert', raw: { str1: 'b', str2: 'ab' }, why: 'str1 is already inside str2; one insertion of "a" finishes it, so 1.' },
  ],
  generate: (rand) => {
    if (rand() < 0.1) {
      const w = randomWord(rand, 1, 3, 3);
      return { str1: w, str2: w };
    }
    const [a, b] = randomPair(rand, 5, 7);
    return { str1: a, str2: b };
  },
};

// ───────────────────────────── 465 Shortest common supersequence ─────────────────────────────

const scsHeader = N(
  1,
  'Declares solve, which takes the two words str1 and str2.',
  'The shortest word containing both depends only on their letters, in order.',
  'The input object is destructured so both words can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any two-string DP over prefixes of both words.',
);

const scsBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether either prefix is empty.', 'With one side used up, the shortest answer is simply the other side.', 'i === 0 means str1\'s prefix is empty; j === 0 means str2\'s prefix is.', 'Two separate ifs work too; one return covers both cases here.', 'Base cases of a two-prefix recursion.'),
  N(ret, 'Returns whatever is left of the non-empty prefix.', 'Every remaining letter must appear, and nothing else is needed.', 'Joins str1.slice(0, i) and str2.slice(0, j); one of the two is the empty string.', 'Writing i === 0 ? str2.slice(0, j) : str1.slice(0, i) says the same thing in a longer way.', 'Anchoring a string-building recursion at the empty prefix.'),
];

const scsMatchNote = (line: number, memo: boolean) =>
  N(line, 'When the last letters match, writes that letter once and solves the shorter prefixes.', 'One copy of a shared letter serves both words, which is where the saving comes from.', `Appends str1[i − 1] to the answer for (i − 1, j − 1)${memo ? ' and stores it in memo[i][j]' : ''}.`, 'Writing the letter twice would still be a supersequence, just a longer one.', 'Sharing matching letters in supersequence problems.');

const scsTieNote = (line: number, memo: boolean) =>
  N(line, 'Keeps the shorter of the two answers; on a tie, the one ending with str1\'s letter.', 'Both are valid supersequences; the problem wants a shortest one, and the tie rule makes the answer fixed.', `A length comparison with <=, so a tie picks a${memo ? '; the winner is stored in memo[i][j]' : ''}.`, 'Using < instead would pick str2\'s letter on ties: just as short, but a different word.', 'Choosing between candidate answers with a fixed tie rule.');

const scsBrute: Approach<Str12, string> = {
  key: 'brute',
  name: 'Plain recursion that builds the word',
  idea: 'scs(i, j) builds a shortest word containing the first i letters of str1 and the first j of str2. Matching last letters are written once; otherwise it tries ending with str1\'s letter and with str2\'s letter and keeps the shorter (str1\'s on a tie). Correct, but both tries lead to the same smaller pairs, so the calls grow exponentially.',
  listing: `function solve({ str1, str2 }) {
  const scs = (i, j) => {
    if (i === 0 || j === 0) {
      return str1.slice(0, i) + str2.slice(0, j);
    }
    if (str1[i - 1] === str2[j - 1]) {
      return scs(i - 1, j - 1) + str1[i - 1];
    }
    const a = scs(i - 1, j) + str1[i - 1];
    const b = scs(i, j - 1) + str2[j - 1];
    return a.length <= b.length ? a : b;
  };
  return scs(str1.length, str2.length);
}`,
  syntaxLines: [5, 8, 12, 14],
  notes: [
    scsHeader,
    N(2, 'Defines scs(i, j): a shortest word that contains the first i letters of str1 and the first j of str2 as subsequences.', 'The whole answer is scs(m, n), and each call settles the last letter of the word it builds.', 'An arrow function that calls itself by name and returns a string.', 'Returning only lengths would be cheaper, but then the word has to be rebuilt afterwards.', 'Top-down recursion that builds its answer, not just a number.'),
    ...scsBaseNotes(3, 4),
    N(6, 'Compares the last letters of the two prefixes.', 'A shared last letter can end the word once for both prefixes.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    scsMatchNote(7, false),
    N(9, 'Tries ending the word with str1\'s last letter.', 'Then the rest of the word must still cover str1 without that letter, and all of the str2 prefix.', 'Builds scs(i − 1, j) and appends str1[i − 1].', 'Both tries are needed: either letter may be the better one to end with.', 'Trying each way to place the last letter.'),
    N(10, 'Tries ending the word with str2\'s last letter.', 'Then the rest must cover all of the str1 prefix and str2 without that letter.', 'Builds scs(i, j − 1) and appends str2[j − 1].', 'This second call is where repeated work starts: both tries reach scs(i − 1, j − 1).', 'Trying each way to place the last letter.'),
    scsTieNote(11, false),
    N(13, 'Starts the recursion with both whole words.', 'A shortest word containing both whole words is what the problem asks for.', 'One call with the two lengths; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off a two-prefix recursion from the full problem.'),
  ],
  complexity: { time: 'O(2^(m+n) · (m + n))', space: 'O((m + n)²)', reason: 'Up to 2 · C(m + n, m) − 1 calls (69 for 4 and 3 letters), each building a word of up to m + n letters; the stack holds up to m + n calls, each with its own partial word.' },
  run({ str1, str2 }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define scs(i, j): a shortest word holding a prefix of "${str1}" and a prefix of "${str2}".`, calls.pic(), [['m', str1.length], ['n', str2.length]]);
    const go = (i: number, j: number): string => {
      calls.enter(`scs(${S(i)},${S(j)})`);
      t.emit('call', 3, `scs(${S(i)}, ${S(j)}): cover "${str1.slice(0, i)}" and "${str2.slice(0, j)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i === 0 || j === 0) {
        const r = str1.slice(0, i) + str2.slice(0, j);
        calls.settle(r === '' ? '""' : r);
        t.emit('base', 4, r === '' ? 'Returns the empty word: both prefixes are empty.' : `Returns "${r}": one prefix is empty, so the other is the whole answer.`, calls.pic(), [['returns', r]]);
        calls.pop();
        return r;
      }
      const x = ch(str1, i - 1);
      const y = ch(str2, j - 1);
      t.emit('compare', 6, x === y ? `The last letters "${x}" and "${y}" match.` : `The last letters "${x}" and "${y}" differ.`, calls.pic(), [['str1[i-1]', x], ['str2[j-1]', y]]);
      let r: string;
      if (x === y) {
        r = go(i - 1, j - 1) + x;
        calls.settle(r);
        t.emit('match', 7, `scs(${S(i)}, ${S(j)}) = scs(${S(i - 1)}, ${S(j - 1)}) + "${x}" = "${r}".`, calls.pic(), [['returns', r]]);
      } else {
        const a = go(i - 1, j) + x;
        t.emit('endA', 9, `Ending with "${x}" gives a = "${a}" (${S(a.length)} letters).`, calls.pic(), [['a', a]]);
        const b = go(i, j - 1) + y;
        t.emit('endB', 10, `Ending with "${y}" gives b = "${b}" (${S(b.length)} letters).`, calls.pic(), [['a', a], ['b', b]]);
        r = a.length <= b.length ? a : b;
        calls.settle(r);
        t.emit('pick', 11, a.length < b.length ? `"${a}" is shorter, so scs(${S(i)}, ${S(j)}) = "${r}".` : a.length === b.length ? `Both have ${S(a.length)} letters; the tie goes to a, "${r}".` : `"${b}" is shorter, so scs(${S(i)}, ${S(j)}) = "${r}".`, calls.pic(), [['returns', r]]);
      }
      calls.pop();
      return r;
    };
    const out = go(str1.length, str2.length);
    calls.finish(out);
    t.emit('answer', 13, `A shortest common supersequence is "${out}" (${S(out.length)} letters), found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const scsMemo: Approach<Str12, string> = {
  key: 'better',
  name: 'Recursion with a memo table of words',
  idea: 'The same scs(i, j), but the word built for each pair is written into an (m + 1) × (n + 1) table and read back after that. Each pair is built once, so the calls drop to O(m · n); each stored word still costs up to m + n letters, which the table-and-walk method avoids.',
  listing: `function solve({ str1, str2 }) {
  const memo = Array.from({ length: str1.length + 1 }, () => new Array(str2.length + 1).fill(null));
  const scs = (i, j) => {
    if (i === 0 || j === 0) {
      return str1.slice(0, i) + str2.slice(0, j);
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    if (str1[i - 1] === str2[j - 1]) {
      memo[i][j] = scs(i - 1, j - 1) + str1[i - 1];
    } else {
      const a = scs(i - 1, j) + str1[i - 1];
      const b = scs(i, j - 1) + str2[j - 1];
      memo[i][j] = a.length <= b.length ? a : b;
    }
    return memo[i][j];
  };
  return scs(str1.length, str2.length);
}`,
  syntaxLines: [6, 9, 12, 16, 18, 20],
  notes: [
    scsHeader,
    N(2, 'Creates the memo: one row per str1 prefix length, one column per str2 prefix length, all null.', 'null means "not built yet", which cannot be mistaken for the empty word.', 'Array.from builds m + 1 fresh rows, each holding n + 1 nulls.', 'Storing only lengths and walking back afterwards (the optimal approach) saves the memory of the words.', 'Memoisation of a function of two whole numbers.'),
    N(3, 'Defines scs(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and both words from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...scsBaseNotes(4, 5),
    N(7, 'Checks whether the word for this pair has been built before.', 'A known word can be returned at once instead of rebuilding the same subtree of calls.', 'Every stored value is a string, never null, so !== null means known.', 'Testing for undefined in a Map is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored word.', 'This is the saving: a repeated pair costs one look-up instead of a whole tree of calls.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the word is known.', 'Cache hits that skip work.'),
    N(10, 'Compares the last letters of the two prefixes.', 'A shared last letter can end the word once for both prefixes.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    scsMatchNote(11, true),
    N(13, 'Tries ending the word with str1\'s last letter.', 'Then the rest of the word must still cover str1 without that letter, and all of the str2 prefix.', 'Builds scs(i − 1, j), possibly from the memo, and appends str1[i − 1].', 'Both tries are needed: either letter may be the better one to end with.', 'Trying each way to place the last letter.'),
    N(14, 'Tries ending the word with str2\'s last letter.', 'Then the rest must cover all of the str1 prefix and str2 without that letter.', 'Builds scs(i, j − 1), possibly from the memo, and appends str2[j − 1].', 'Both tries reach scs(i − 1, j − 1); with the memo it is built only once.', 'Trying each way to place the last letter.'),
    scsTieNote(15, true),
    N(17, 'Returns the word just stored.', 'The caller builds its own word from this one.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(19, 'Starts the recursion with both whole words.', 'A shortest word containing both whole words is what the problem asks for.', 'One call with the two lengths; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(m · n · (m + n))', space: 'O(m · n · (m + n))', reason: 'Each of the (m + 1) · (n + 1) pairs is built once, but building and storing its word copies up to m + n letters.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    const memo: (string | null)[][] = Array.from({ length: m + 1 }, () => new Array<string | null>(n + 1).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : v;
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => prefixGrid(str1, str2, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(m + 1)} rows and ${S(n + 1)} columns, all empty.`, view(null), [['m', m], ['n', n]]);
    t.emit('define', 3, 'Define scs(i, j), which reads and fills the memo with words.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): string => {
      const cur: Pos = [i, j];
      t.emit('call', 4, `scs(${S(i)}, ${S(j)}): cover "${str1.slice(0, i)}" and "${str2.slice(0, j)}".`, view(cur), [['i', i], ['j', j]]);
      if (i === 0 || j === 0) {
        const r = str1.slice(0, i) + str2.slice(0, j);
        t.emit('base', 5, r === '' ? 'Returns the empty word: both prefixes are empty.' : `Returns "${r}": one prefix is empty.`, view(cur), [['returns', r]]);
        return r;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds "${known}" for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored "${known}" without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const x = ch(str1, i - 1);
      const y = ch(str2, j - 1);
      t.emit('compare', 10, x === y ? `The last letters "${x}" and "${y}" match.` : `The last letters "${x}" and "${y}" differ.`, view(cur), [['str1[i-1]', x], ['str2[j-1]', y]]);
      const row = memo[i];
      let r: string;
      if (x === y) {
        r = go(i - 1, j - 1) + x;
        if (row !== undefined) row[j] = r;
        t.emit('match', 11, `memo[${S(i)}][${S(j)}] = "${r}": the shared "${x}" is written once.`, view(cur, [[i - 1, j - 1]]), [['memo[i][j]', r]]);
      } else {
        const a = go(i - 1, j) + x;
        t.emit('endA', 13, `Ending with "${x}" gives a = "${a}".`, view(cur, [[i - 1, j]]), [['a', a]]);
        const b = go(i, j - 1) + y;
        t.emit('endB', 14, `Ending with "${y}" gives b = "${b}".`, view(cur, [[i, j - 1]]), [['a', a], ['b', b]]);
        r = a.length <= b.length ? a : b;
        if (row !== undefined) row[j] = r;
        t.emit('pick', 15, a.length === b.length ? `Both have ${S(a.length)} letters; the tie goes to a: memo[${S(i)}][${S(j)}] = "${r}".` : `memo[${S(i)}][${S(j)}] = "${r}", the shorter one.`, view(cur, [[i - 1, j], [i, j - 1]]), [['memo[i][j]', r]]);
      }
      t.emit('return', 17, `scs(${S(i)}, ${S(j)}) returns "${r}".`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(m, n);
    t.emit('answer', 19, `A shortest common supersequence is "${out}" (${S(out.length)} letters); each pair was built once.`, view(null), [['answer', out]]);
    return out;
  },
};

export const shortestCommonSupersequence: AlgorithmDef<Str12, string> = {
  id: 'shortest-common-supersequence',
  title: 'Shortest common supersequence',
  source: credit(400, 'Shortest common supersequence', 465, 'shortest-common-supersequence'),
  family: 'dp',
  catalogueIds: ['t0400'],
  fields: pairFields,
  limits: 'Each word 1 to 5 lowercase letters, at most 7 letters in the two words together. (The original allows up to 1,000 letters each; Odyssey stops here so the plain recursion, at most 69 calls, stays short enough to watch.)',
  parse: parsePair7,
  optimalName: 'Bottom-up length table, then walk back',
  approaches: [scsBrute, scsMemo],
  listing: `function solve({ str1, str2 }) {
  const m = str1.length, n = str2.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i + j));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  let i = m, j = n, out = '';
  while (i > 0 && j > 0) {
    if (str1[i - 1] === str2[j - 1]) {
      out = str1[i - 1] + out;
      i--;
      j--;
    } else if (dp[i - 1][j] <= dp[i][j - 1]) {
      out = str1[i - 1] + out;
      i--;
    } else {
      out = str2[j - 1] + out;
      j--;
    }
  }
  return str1.slice(0, i) + str2.slice(0, j) + out;
}`,
  syntaxLines: [8, 10, 11, 12, 22, 25, 26, 28],
  notes: [
    scsHeader,
    N(2, 'Reads the lengths of the two words.', 'The table has one row per str1 prefix and one column per str2 prefix.', 'Two constants declared together from the two lengths.', 'Writing str1.length everywhere works but is longer to read.', 'Naming sizes used several times.'),
    N(3, 'Makes the length table, seeded with i + j everywhere.', 'Row 0 and column 0 must hold j and i: with one side empty, the answer is the other side.', 'Array.from builds m + 1 rows of n + 1 cells, each set to i + j; the inside is overwritten next.', 'Two rows would be enough for the length alone, but walking back to build the word needs the whole table.', 'Seeding the edges of a two-string DP table.'),
    N(4, 'Takes the str1 prefixes one length at a time.', 'Each cell needs the cell above, which is in the row before.', 'i counts the str1 prefix length from 1 to m.', 'Filling column by column works just as well.', 'Row-by-row filling of a two-string table.'),
    N(5, 'Walks the str2 prefix lengths from left to right.', 'Each cell also needs its left neighbour, which must be filled first.', 'j counts the str2 prefix length from 1 to n.', 'Walking right to left would read a cell that is not filled yet.', 'Left-to-right filling of a DP row.'),
    N(6, 'Compares the last letters of the two prefixes.', 'A shared last letter can end the word once for both prefixes.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Working from the first letters instead is the same idea mirrored.', 'Looking at the last letters of two prefixes.'),
    N(7, 'On a match, the shortest length is the diagonal plus one shared letter.', 'One copy of the letter serves both words.', 'Adds 1 to dp[i − 1][j − 1], the cell up and to the left.', 'Adding 2 would write the shared letter twice.', 'Diagonal reads in two-string DP.'),
    N(9, 'On a mismatch, adds one letter to the shorter of the two smaller answers.', 'The word ends with str1\'s letter (above) or str2\'s letter (left).', '1 + Math.min of the cell above and the cell to the left.', 'This is the same shape as the insert-or-delete cost; only the base edges differ.', 'Min-of-neighbours updates in two-dimensional DP.'),
    N(13, 'Starts the walk back at the bottom-right cell with an empty word.', 'The word is built from its last letter to its first, following the choices that gave each length.', 'Three variables declared together: the two prefix lengths and the word built so far.', 'Building the word from the front would need a table over suffixes instead.', 'Reconstructing an answer from a DP table.'),
    N(14, 'Keeps walking while both prefixes still have letters.', 'Once one side is empty, the rest of the other side is copied in one go.', 'A while loop on i > 0 && j > 0.', 'Walking until both reach 0 inside the loop works too but needs extra cases.', 'Back-tracking through a two-dimensional table.'),
    N(15, 'Checks whether the two current last letters match.', 'A match was where the table shared one letter, so the walk must do the same.', 'A strict comparison of str1[i − 1] and str2[j − 1].', 'Checking the table values instead of the letters works but is harder to read.', 'Following the recurrence\'s choices backwards.'),
    N(16, 'Puts the shared letter at the front of the word.', 'The walk moves backwards, so each new letter comes before the ones already placed.', 'String concatenation with the letter first.', 'Pushing to an array and reversing once at the end avoids repeated string copies on long words.', 'Building a string while walking backwards.'),
    N(17, 'Steps back one letter in str1.', 'That letter of str1 is now covered by the word.', 'Decrements i by one with the -- operator.', 'Both indices move on a match, so both decrements are needed.', 'Moving diagonally in a DP table.'),
    N(18, 'Steps back one letter in str2.', 'The shared letter also covers this letter of str2.', 'Decrements j by one with the -- operator.', 'Leaving j alone would write the same letter again later.', 'Moving diagonally in a DP table.'),
    N(19, 'On a mismatch, checks whether ending with str1\'s letter is at least as short.', 'The cell above is the length if the word ends with str1\'s letter; the cell left, with str2\'s.', 'A <= comparison, so a tie picks str1\'s letter, the same rule as the recursions.', 'Using < would pick str2\'s letter on ties: just as short, but a different word.', 'Choosing a step in a back-track with a fixed tie rule.'),
    N(20, 'Puts str1\'s last letter at the front of the word.', 'The word ends with this letter at this point in the walk.', 'String concatenation with the letter first.', 'Same front-insertion as for a match, with only str1\'s letter.', 'Building a string while walking backwards.'),
    N(21, 'Steps back one letter in str1 only.', 'Only str1\'s letter was used, so str2\'s current letter is still to be placed.', 'Decrements i by one with the -- operator.', 'Moving j too would skip a letter of str2.', 'Moving up in a DP table.'),
    N(23, 'Otherwise puts str2\'s last letter at the front of the word.', 'Ending with str2\'s letter was strictly shorter here.', 'String concatenation with the letter first.', 'Same front-insertion as before, with str2\'s letter.', 'Building a string while walking backwards.'),
    N(24, 'Steps back one letter in str2 only.', 'Only str2\'s letter was used, so str1\'s current letter is still to be placed.', 'Decrements j by one with the -- operator.', 'Moving i too would skip a letter of str1.', 'Moving left in a DP table.'),
    N(27, 'Adds the leftover letters of whichever word was not used up, then returns the word.', 'When one side reaches 0, the other side\'s remaining prefix must still appear, in order.', 'One of the two slices is empty; both are put in front of the word built so far.', 'Two small while loops copying letter by letter do the same in more lines.', 'Finishing a back-track at the table\'s edge.'),
  ],
  complexity: { time: 'O(m · n)', space: 'O(m · n)', reason: 'Filling the table touches each of the (m + 1) · (n + 1) cells once and the walk takes at most m + n steps; the whole table is kept because the walk reads it.' },
  run({ str1, str2 }, t) {
    const m = str1.length;
    const n = str2.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i + j));
    const get = (i: number, j: number): number => dp[i]?.[j] ?? 0;
    const view = (cur: Pos | null, deps: Pos[] = []) => prefixGrid(str1, str2, (i, j) => S(get(i, j)), cur, deps, 'cells it reads');
    t.emit('size', 2, `m = ${S(m)} letters in "${str1}", n = ${S(n)} letters in "${str2}".`, view(null), [['m', m], ['n', n]]);
    t.emit('table', 3, 'Every cell starts as i + j. Row 0 and column 0 keep it: with one word empty, the answer is the other prefix.', view(null), [['dp', 'seeded']]);
    for (let i = 1; i <= m; i++) {
      t.emit('row', 4, `Row ${S(i)}: str1 prefix "${str1.slice(0, i)}".`, view(null), [['i', i]]);
      for (let j = 1; j <= n; j++) {
        if (j === 1) t.emit('cols', 5, `Across the str2 prefixes from "${str2.slice(0, 1)}" to "${str2}".`, view(null), [['i', i], ['j', j]]);
        const x = ch(str1, i - 1);
        const y = ch(str2, j - 1);
        t.emit('compare', 6, x === y ? `"${x}" and "${y}" match.` : `"${x}" and "${y}" differ.`, view([i, j]), [['i', i], ['j', j]]);
        const row = dp[i];
        if (x === y) {
          if (row !== undefined) row[j] = get(i - 1, j - 1) + 1;
          t.emit('match', 7, `dp[${S(i)}][${S(j)}] = ${S(get(i - 1, j - 1))} + 1 = ${S(get(i, j))}.`, view([i, j], [[i - 1, j - 1]]), [['dp[i][j]', get(i, j)]]);
        } else {
          if (row !== undefined) row[j] = 1 + Math.min(get(i - 1, j), get(i, j - 1));
          t.emit('min', 9, `dp[${S(i)}][${S(j)}] = 1 + min(${S(get(i - 1, j))}, ${S(get(i, j - 1))}) = ${S(get(i, j))}.`, view([i, j], [[i - 1, j], [i, j - 1]]), [['dp[i][j]', get(i, j)]]);
        }
      }
    }
    let i = m;
    let j = n;
    let out = '';
    t.emit('walk', 13, `The shortest length is dp[${S(m)}][${S(n)}] = ${S(get(m, n))}. Walk back from that cell to build the word.`, view([i, j]), [['i', i], ['j', j], ['out', '""']]);
    for (;;) {
      const more = i > 0 && j > 0;
      t.emit('while', 14, more ? `Both prefixes still have letters (i = ${S(i)}, j = ${S(j)}).` : i === 0 && j === 0 ? 'Both words are used up.' : `One word is used up (i = ${S(i)}, j = ${S(j)}).`, view([i, j]), [['i', i], ['j', j], ['out', out]]);
      if (!more) break;
      const x = ch(str1, i - 1);
      const y = ch(str2, j - 1);
      t.emit('compare', 15, x === y ? `"${x}" and "${y}" match.` : `"${x}" and "${y}" differ.`, view([i, j]), [['i', i], ['j', j]]);
      if (x === y) {
        out = x + out;
        t.emit('put', 16, `Put the shared "${x}" in front: out = "${out}".`, view([i, j], [[i - 1, j - 1]]), [['out', out]]);
        i--;
        t.emit('up', 17, `i = ${S(i)}: str1's letter is covered.`, view([i, j]), [['i', i]]);
        j--;
        t.emit('left', 18, `j = ${S(j)}: the walk is now on the diagonal cell.`, view([i, j]), [['j', j]]);
        continue;
      }
      const up = get(i - 1, j);
      const left = get(i, j - 1);
      t.emit('choose', 19, up <= left ? `Above holds ${S(up)}, left holds ${S(left)}: end with str1's "${x}"${up === left ? ' (a tie goes to str1)' : ''}.` : `Above holds ${S(up)}, left holds ${S(left)}: str2's "${y}" is shorter.`, view([i, j], [[i - 1, j], [i, j - 1]]), [['above', up], ['left', left]]);
      if (up <= left) {
        out = x + out;
        t.emit('put', 20, `Put "${x}" in front: out = "${out}".`, view([i, j]), [['out', out]]);
        i--;
        t.emit('up', 21, `i = ${S(i)}: the walk moves up.`, view([i, j]), [['i', i]]);
      } else {
        out = y + out;
        t.emit('put', 23, `Put "${y}" in front: out = "${out}".`, view([i, j]), [['out', out]]);
        j--;
        t.emit('left', 24, `j = ${S(j)}: the walk moves left.`, view([i, j]), [['j', j]]);
      }
    }
    const rest = str1.slice(0, i) + str2.slice(0, j);
    out = rest + out;
    t.emit('answer', 27, `${rest === '' ? 'Nothing is left over' : `Add the leftover "${rest}" in front`}: the answer is "${out}" (${S(out.length)} letters).`, view([i, j]), [['answer', out]]);
    return out;
  },
  oracle: ({ str1, str2 }) => {
    // Longest common subsequence lengths of every pair of prefixes, then the same tie rule:
    // with differing letters, use str1's letter when dropping it keeps at least as long an LCS.
    const L = Array.from({ length: str1.length + 1 }, () => new Array<number>(str2.length + 1).fill(0));
    const lcs = (i: number, j: number): number => L[i]?.[j] ?? 0;
    for (let i = 1; i <= str1.length; i++) {
      for (let j = 1; j <= str2.length; j++) {
        const row = L[i];
        if (row !== undefined) row[j] = str1[i - 1] === str2[j - 1] ? lcs(i - 1, j - 1) + 1 : Math.max(lcs(i - 1, j), lcs(i, j - 1));
      }
    }
    const picked: string[] = [];
    let i = str1.length;
    let j = str2.length;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && str1[i - 1] === str2[j - 1]) {
        picked.push(ch(str1, i - 1));
        i--;
        j--;
      } else if (j === 0 || (i > 0 && lcs(i - 1, j) >= lcs(i, j - 1))) {
        picked.push(ch(str1, i - 1));
        i--;
      } else {
        picked.push(ch(str2, j - 1));
        j--;
      }
    }
    return picked.reverse().join('');
  },
  format: (o) => `${o} (length ${S(o.length)})`,
  teaching: {
    statement: 'You are given two words str1 and str2. Find a shortest word that contains both of them as subsequences (each can be read inside it by skipping letters). The original accepts any shortest such word; Odyssey fixes one rule so every answer is the same word: when ending with either word\'s letter gives the same shortest length, the letter of str1 is used.',
    inputFormat: 'Two words of 1 to 5 lowercase letters each, at most 7 letters together.',
    outputFormat: 'The shortest common supersequence chosen by the tie rule, followed by its length.',
    intuition: 'The letters both words share in order can be written once; everything else must be written once for its own word. So the shortest length is m + n minus the longest common subsequence, and the word itself comes from walking back through the table of lengths, writing a shared letter once and any other letter on its own.',
    bruteForce: 'Recurse on the two prefix lengths, building the word: write a matching last letter once, otherwise try ending with either word\'s last letter and keep the shorter. The calls grow exponentially and every call builds a string.',
    optimal: 'Fill a table of shortest lengths for every pair of prefixes, then walk back from the bottom-right cell: on a match write the letter and move diagonally, otherwise move to the smaller of above and left, writing that word\'s letter. O(m · n) time and memory; the walk is why the whole table is kept.',
    edgeCases: ['Equal words: the answer is the word itself.', 'Words with no letter in common: the answer has m + n letters, every letter written once.', 'When one word is a subsequence of the other, the longer word is already the answer.'],
    mistakes: ['Returning only the length when the word itself is asked for.', 'Forgetting the leftover letters once one word is used up in the walk.', 'Writing a shared letter twice, once for each word.'],
    hints: ['Which letters could be written once and still serve both words?', 'How does the shortest length relate to the longest common subsequence?', 'With the table of lengths filled, which neighbour tells you the last letter of the word?'],
    interview: 'State the length as m + n − LCS, fill the table (LCS or SCS lengths), and rebuild the word by walking back from the corner, including the leftover prefix at the edge. Say how ties are broken and that any shortest answer is accepted.',
  },
  examples: [
    { name: 'Shared middle', raw: { str1: 'cab', str2: 'abd' }, why: '"ab" is shared and written once, so the word "cabd" has 4 letters.' },
    { name: 'Nothing shared', raw: { str1: 'xy', str2: 'pq' }, why: 'Every letter is written once: "pqxy" (4 letters), ending with str1\'s letters on every tie; the memo is read back.' },
    { name: 'One inside the other', raw: { str1: 'ace', str2: 'ce' }, why: '"ce" can already be read inside "ace", so the answer is "ace" with 3 letters.' },
    { name: 'Tie between two orders', raw: { str1: 'ab', str2: 'ba' }, why: 'Both "aba" and "bab" have 3 letters; the tie rule ends the word with str1\'s last letter, so the answer is "bab".' },
  ],
  generate: (rand) => {
    if (rand() < 0.1) {
      const w = randomWord(rand, 1, 3, 3);
      return { str1: w, str2: w };
    }
    const [a, b] = randomPair(rand, 5, 7);
    return { str1: a, str2: b };
  },
};

// ───────────────────────────── 466 Distinct subsequences ─────────────────────────────

interface WordPattern {
  readonly s: string;
  readonly t: string;
}

const distinctHeader = N(
  1,
  'Declares solve, which takes the word s and the pattern t.',
  'How many ways t can be read inside s depends only on the letters of both, in order.',
  'The input object is destructured so both strings can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting DP over prefixes of two strings.',
);

const distinctMod = (line: number) =>
  N(line, 'Names the modulus 1,000,000,007 that the count is reported under.', 'With long words the count can grow past what an int holds, so the original asks for it modulo this prime.', 'A constant used after every addition; within Odyssey\'s limits it never actually changes a value.', 'Taking the remainder only at the end would let intermediate sums overflow in fixed-size integers.', 'Counting problems whose answers grow very fast.');

const distinctBaseNotes = (done: number, ret1: number, short: number, ret0: number) => [
  N(done, 'Checks whether the whole pattern prefix has been matched (j is 0).', 'Nothing is left to find, so the letters chosen so far form one complete way.', 'j === 0 means the pattern prefix is empty.', 'This test must come before i < j, or an empty pattern inside an empty word would count as 0.', 'Base cases of a counting recursion.'),
  N(ret1, 'Returns 1: exactly one way to read an empty pattern, by taking no more letters.', 'Each finished branch is one distinct choice of positions, so it counts once.', 'An early return that ends this call.', 'Returning 0 here would make every count 0.', 'Anchoring a count at the empty goal.'),
  N(short, 'Checks whether fewer word letters are left than pattern letters.', 'Then the pattern cannot fit, whatever is chosen.', 'i < j compares the two prefix lengths; it also covers i === 0.', 'Testing only i === 0 works too but explores branches that are already hopeless.', 'Pruning a recursion that cannot succeed.'),
  N(ret0, 'Returns 0: no way exists on this branch.', 'Too few letters remain to place the rest of the pattern.', 'An early return that ends this call.', 'No other value is possible for an impossible branch.', 'Pruned branches in counting recursions.'),
];

const distinctMatchNote = (line: number, memo: boolean) =>
  N(line, 'When the last letters match, counts the ways that use this word letter plus the ways that skip it.', 'The pattern\'s last letter can be placed on this word letter, or on an earlier copy; both kinds of way are different and both count.', `Adds ways(i − 1, j − 1) and ways(i − 1, j), then takes the remainder by MOD${memo ? ', stored in memo[i][j]' : ''}.`, 'Using only the first term would miss the ways that place the letter earlier.', 'Use-it-or-skip-it counting.');

const distinctSkipNote = (line: number, memo: boolean) =>
  N(line, 'When the last letters differ, this word letter cannot be used, so it is skipped.', 'The pattern\'s last letter must sit on some earlier word letter.', `The count for (i − 1, j)${memo ? ', stored in memo[i][j]' : ''}.`, 'Skipping a pattern letter instead would count subsequences that miss part of t.', 'Skipping an unusable item in counting DP.');

const distinctBrute: Approach<WordPattern, number> = {
  key: 'brute',
  name: 'Plain recursion: use or skip each word letter',
  idea: 'ways(i, j) counts the ways to read the first j pattern letters inside the first i word letters. A matching last word letter can be used for the pattern\'s last letter or skipped; a different one can only be skipped. Correct, but the same (i, j) pairs are reached again and again.',
  listing: `function solve({ s, t }) {
  const MOD = 1000000007;
  const ways = (i, j) => {
    if (j === 0) {
      return 1;
    }
    if (i < j) {
      return 0;
    }
    if (s[i - 1] === t[j - 1]) {
      return (ways(i - 1, j - 1) + ways(i - 1, j)) % MOD;
    }
    return ways(i - 1, j);
  };
  return ways(s.length, t.length);
}`,
  syntaxLines: [6, 9, 12, 14, 16],
  notes: [
    distinctHeader,
    distinctMod(2),
    N(3, 'Defines ways(i, j): how many ways the first j letters of t can be read inside the first i letters of s.', 'The whole answer is ways(n, k), and each call settles the last word letter.', 'An arrow function that calls itself by name and reads s and t from the outer scope.', 'Walking forward from the first letters is the same idea mirrored.', 'Top-down counting recursion over two prefix lengths.'),
    ...distinctBaseNotes(4, 5, 7, 8),
    N(10, 'Compares the last word letter with the last pattern letter.', 'Only a matching letter can be used for the pattern\'s last letter.', 'A strict comparison of s[i − 1] and t[j − 1].', 'Comparing in the other order changes nothing.', 'Looking at the last letters of two prefixes.'),
    distinctMatchNote(11, false),
    distinctSkipNote(13, false),
    N(15, 'Starts the count with the whole word and the whole pattern.', 'The ways to read all of t inside all of s are what the problem asks for.', 'One call with the two lengths; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off a counting recursion from the full problem.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each matching letter splits a call into two, so the calls can grow exponentially with the word length; the call stack is at most n + 1 deep.' },
  run({ s, t: pat }, tr) {
    const calls = new CallTree();
    tr.emit('mod', 2, 'MOD = 1,000,000,007; with words this short it never changes a count.', calls.pic(), [['MOD', 1000000007]]);
    tr.emit('define', 3, `Define ways(i, j): the ways to read a prefix of "${pat}" inside a prefix of "${s}".`, calls.pic(), [['n', s.length], ['k', pat.length]]);
    const go = (i: number, j: number): number => {
      calls.enter(`ways(${S(i)},${S(j)})`);
      tr.emit('call', 4, `ways(${S(i)}, ${S(j)}): read "${pat.slice(0, j)}" inside "${s.slice(0, i)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (j === 0) {
        calls.settle('1');
        tr.emit('found', 5, 'Returns 1: the whole pattern prefix has been placed, so this is one way.', calls.pic(), [['returns', 1]]);
        calls.pop();
        return 1;
      }
      tr.emit('fits?', 7, i < j ? `Only ${S(i)} word letter${i === 1 ? '' : 's'} left for ${S(j)} pattern letters.` : `${S(i)} word letters are enough room for ${S(j)} pattern letter${j === 1 ? '' : 's'}.`, calls.pic(), [['i', i], ['j', j]]);
      if (i < j) {
        calls.settle('0');
        tr.emit('none', 8, 'Returns 0: the pattern cannot fit in what is left.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const a = ch(s, i - 1);
      const b = ch(pat, j - 1);
      tr.emit('compare', 10, a === b ? `Word letter "${a}" matches pattern letter "${b}".` : `Word letter "${a}" differs from pattern letter "${b}".`, calls.pic(), [['s[i-1]', a], ['t[j-1]', b]]);
      let r: number;
      if (a === b) {
        const use = go(i - 1, j - 1);
        const skip = go(i - 1, j);
        r = (use + skip) % 1000000007;
        calls.settle(S(r));
        tr.emit('both', 11, `Use it: ${S(use)} way${use === 1 ? '' : 's'}; skip it: ${S(skip)}. ways(${S(i)}, ${S(j)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      } else {
        r = go(i - 1, j);
        calls.settle(S(r));
        tr.emit('skip', 13, `"${a}" cannot be used, so ways(${S(i)}, ${S(j)}) = ways(${S(i - 1)}, ${S(j)}) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      }
      calls.pop();
      return r;
    };
    const out = go(s.length, pat.length);
    calls.finish(S(out));
    tr.emit('answer', 15, `"${pat}" can be read inside "${s}" in ${S(out)} way${out === 1 ? '' : 's'}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const distinctMemo: Approach<WordPattern, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same ways(i, j), but each count is written into an (n + 1) × (k + 1) table the first time it is found and read back after that. Each pair is counted once, so the work drops to O(n · k), at the cost of the table.',
  listing: `function solve({ s, t }) {
  const MOD = 1000000007;
  const memo = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(null));
  const ways = (i, j) => {
    if (j === 0) {
      return 1;
    }
    if (i < j) {
      return 0;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    if (s[i - 1] === t[j - 1]) {
      memo[i][j] = (ways(i - 1, j - 1) + ways(i - 1, j)) % MOD;
    } else {
      memo[i][j] = ways(i - 1, j);
    }
    return memo[i][j];
  };
  return ways(s.length, t.length);
}`,
  syntaxLines: [7, 10, 13, 16, 18, 20, 22],
  notes: [
    distinctHeader,
    distinctMod(2),
    N(3, 'Creates the memo: one row per word prefix length, one column per pattern prefix length, all null.', 'null means "not counted yet", which cannot be mistaken for a count of 0.', 'Array.from builds n + 1 fresh rows, each holding k + 1 nulls.', 'A Map keyed by "i,j" works too; a table matches the two indices directly.', 'Memoisation of a function of two whole numbers.'),
    N(4, 'Defines ways(i, j), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo, s and t from the outer scope.', 'Passing the memo in as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...distinctBaseNotes(5, 6, 8, 9),
    N(11, 'Checks whether this pair has been counted before.', 'A known count can be returned at once instead of exploring the same branches again.', 'Every stored value is a number, never null, so !== null means known.', 'Using -1 for "unknown" is the other common style.', 'Cache look-ups before doing work.'),
    N(12, 'Returns the stored count.', 'This is the saving: a repeated pair costs one look-up instead of a whole tree of calls.', 'Reads memo[i][j] and returns it.', 'Nothing simpler is possible once the count is known.', 'Cache hits that skip work.'),
    N(14, 'Compares the last word letter with the last pattern letter.', 'Only a matching letter can be used for the pattern\'s last letter.', 'A strict comparison of s[i − 1] and t[j − 1].', 'Comparing in the other order changes nothing.', 'Looking at the last letters of two prefixes.'),
    distinctMatchNote(15, true),
    distinctSkipNote(17, true),
    N(19, 'Returns the count just stored.', 'The caller builds its own count from this one.', 'Reads memo[i][j] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(21, 'Starts the count with the whole word and the whole pattern.', 'The ways to read all of t inside all of s are what the problem asks for.', 'One call with the two lengths; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised counting recursion.'),
  ],
  complexity: { time: 'O(n · k)', space: 'O(n · k)', reason: 'There are (n + 1) · (k + 1) pairs and each is counted once with constant work; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ s, t: pat }, tr) {
    const n = s.length;
    const k = pat.length;
    const memo: (number | null)[][] = Array.from({ length: n + 1 }, () => new Array<number | null>(k + 1).fill(null));
    const cell = (i: number, j: number): string => {
      const v = memo[i]?.[j];
      return v === null || v === undefined ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => prefixGrid(s, pat, cell, cur, deps);
    tr.emit('mod', 2, 'MOD = 1,000,000,007; with words this short it never changes a count.', view(null), [['MOD', 1000000007]]);
    tr.emit('memo', 3, `The memo has ${S(n + 1)} rows and ${S(k + 1)} columns, all empty.`, view(null), [['n', n], ['k', k]]);
    tr.emit('define', 4, 'Define ways(i, j), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const cur: Pos = [i, j];
      tr.emit('call', 5, `ways(${S(i)}, ${S(j)}): read "${pat.slice(0, j)}" inside "${s.slice(0, i)}".`, view(cur), [['i', i], ['j', j]]);
      if (j === 0) {
        tr.emit('found', 6, 'Returns 1: the whole pattern prefix has been placed, so this is one way.', view(cur), [['returns', 1]]);
        return 1;
      }
      tr.emit('fits?', 8, i < j ? `Only ${S(i)} word letter${i === 1 ? '' : 's'} left for ${S(j)} pattern letters.` : `${S(i)} word letters are enough room for ${S(j)} pattern letter${j === 1 ? '' : 's'}.`, view(cur), [['i', i], ['j', j]]);
      if (i < j) {
        tr.emit('none', 9, 'Returns 0: the pattern cannot fit in what is left.', view(cur), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[j] ?? null;
      tr.emit('memo?', 11, known === null ? `The memo has nothing for (${S(i)}, ${S(j)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(j)}).`, view(cur), [['memo[i][j]', known === null ? 'null' : known]]);
      if (known !== null) {
        tr.emit('hit', 12, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const a = ch(s, i - 1);
      const b = ch(pat, j - 1);
      tr.emit('compare', 14, a === b ? `Word letter "${a}" matches pattern letter "${b}".` : `Word letter "${a}" differs from pattern letter "${b}".`, view(cur), [['s[i-1]', a], ['t[j-1]', b]]);
      const row = memo[i];
      let r: number;
      if (a === b) {
        const use = go(i - 1, j - 1);
        const skip = go(i - 1, j);
        r = (use + skip) % 1000000007;
        if (row !== undefined) row[j] = r;
        tr.emit('both', 15, `memo[${S(i)}][${S(j)}] = use ${S(use)} + skip ${S(skip)} = ${S(r)}.`, view(cur, [[i - 1, j - 1], [i - 1, j]]), [['memo[i][j]', r]]);
      } else {
        r = go(i - 1, j);
        if (row !== undefined) row[j] = r;
        tr.emit('skip', 17, `memo[${S(i)}][${S(j)}] = ways(${S(i - 1)}, ${S(j)}) = ${S(r)}: "${a}" is skipped.`, view(cur, [[i - 1, j]]), [['memo[i][j]', r]]);
      }
      tr.emit('return', 19, `ways(${S(i)}, ${S(j)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(n, k);
    tr.emit('answer', 21, `"${pat}" can be read inside "${s}" in ${S(out)} way${out === 1 ? '' : 's'}; each pair was counted once.`, view(null), [['answer', out]]);
    return out;
  },
};

export const distinctSubsequences: AlgorithmDef<WordPattern, number> = {
  id: 'distinct-subsequences',
  title: 'Distinct subsequences',
  source: credit(227, 'Distinct subsequences', 466, 'distinct-subsequences'),
  family: 'dp',
  catalogueIds: ['t0227'],
  fields: [
    { name: 's', label: 'Word (s)', hint: 'Lowercase letters a–z, 1 to 6 of them.' },
    { name: 't', label: 'Pattern (t)', hint: 'Lowercase letters a–z, 1 to 3 of them.' },
  ],
  limits: 'Word 1 to 6 lowercase letters, pattern 1 to 3. (The original allows up to 1,000 letters each and reports the count modulo 1,000,000,007; Odyssey stops here so the plain recursion, at most 69 calls (word "aaaaaa", pattern "aaa"), stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<WordPattern> {
    const s = letters(raw['s'], 's', 6);
    if (!s.ok) return s;
    const t = letters(raw['t'], 't', 3);
    if (!t.ok) return t;
    return { ok: true, input: { s: s.input, t: t.input } };
  },
  optimalName: 'Bottom-up, one row swept right to left',
  approaches: [distinctBrute, distinctMemo],
  listing: `function solve({ s, t }) {
  const MOD = 1000000007;
  const ways = new Array(t.length + 1).fill(0);
  ways[0] = 1;
  for (let i = 1; i <= s.length; i++) {
    for (let j = t.length; j >= 1; j--) {
      if (s[i - 1] === t[j - 1]) {
        ways[j] = (ways[j] + ways[j - 1]) % MOD;
      }
    }
  }
  return ways[t.length];
}`,
  syntaxLines: [9, 10, 11, 13],
  notes: [
    distinctHeader,
    distinctMod(2),
    N(3, 'Makes one row: ways[j] counts the ways to read the first j pattern letters in the word letters seen so far.', 'Each count needs only the counts for one word letter fewer, which this row still holds.', 'new Array(k + 1).fill(0): before any word letter, no non-empty pattern prefix can be read.', 'A full (n + 1) × (k + 1) table works too but keeps rows that are never read again.', 'Space-saving counting DP with one row.'),
    N(4, 'Sets ways[0] = 1: the empty pattern can be read in exactly one way.', 'Every complete way ends by reaching the empty pattern, so this seed feeds every count.', 'A single assignment to slot 0.', 'Leaving it 0 would make every count 0.', 'Seeding the base case of a counting table.'),
    N(5, 'Takes the word letters one at a time.', 'After letter i − 1 is processed, the row counts ways inside the first i word letters.', 'i counts the length of the word prefix, from 1 to s.length.', 'An index loop is needed because the letter and its position are both used.', 'Adding one item at a time to a counting table.'),
    N(6, 'Walks the pattern positions from right to left.', 'Going leftwards means ways[j − 1] still counts ways without this word letter, so it is used at most once per way.', 'A counting loop from t.length down to 1.', 'Going rightwards would let one word letter fill two pattern letters.', 'The right-to-left sweep that lets one row stand in for two.'),
    N(7, 'Checks whether this word letter matches pattern letter j − 1.', 'Only a matching letter can be used for that pattern letter.', 'A strict comparison of s[i − 1] and t[j − 1].', 'When they differ nothing changes: every old way still works without this letter.', 'Conditional updates in counting DP.'),
    N(8, 'Adds the ways that use this word letter for pattern letter j − 1.', 'Old ways[j] skip the letter; old ways[j − 1] use it. Both kinds are different ways, so they add up.', 'ways[j] + ways[j − 1], then the remainder by MOD, written back into slot j.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Use-it-or-skip-it counting with a rolling row.'),
    N(12, 'Returns the count for the whole pattern.', 'After every word letter has been processed, slot k counts every way to read all of t.', 'Reads slot t.length and returns it.', 'Returning early once the count is known is not possible: later letters can add more ways.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'Two nested loops visit each (word letter, pattern letter) pair once with constant work; only one row of k + 1 counts is kept.' },
  run({ s, t: pat }, tr) {
    const n = s.length;
    const k = pat.length;
    const ways = new Array<number>(k + 1).fill(0);
    const cols = prefixLabels(pat);
    const view = (i: number, cur: number | null, deps: number[] = []) =>
      rowsPic([{ label: `ways (word prefix ${S(i)})`, cells: ways }], cols, cur === null ? null : [0, cur], deps.map((d) => [0, d] as const), 'slots read to update it');
    tr.emit('mod', 2, 'MOD = 1,000,000,007; with words this short it never changes a count.', view(0, null), [['MOD', 1000000007]]);
    tr.emit('init', 3, `ways = ${S(k + 1)} zeros: no pattern letter can be read in an empty word.`, view(0, null), [['k', k]]);
    ways[0] = 1;
    tr.emit('seed', 4, 'ways[0] = 1: the empty pattern is read in exactly one way.', view(0, 0), [['ways[0]', 1]]);
    for (let i = 1; i <= n; i++) {
      const a = ch(s, i - 1);
      tr.emit('letter', 5, `Take word letter ${S(i - 1)}, "${a}".`, view(i - 1, null), [['i', i]]);
      tr.emit('sweep', 6, `Sweep j from ${S(k)} down to 1, so ways[j − 1] still leaves "${a}" unused.`, view(i - 1, null), [['i', i]]);
      for (let j = k; j >= 1; j--) {
        const b = ch(pat, j - 1);
        tr.emit('compare', 7, a === b ? `"${a}" matches pattern letter ${S(j - 1)}, "${b}".` : `"${a}" differs from pattern letter ${S(j - 1)}, "${b}": ways[${S(j)}] stays ${S(ways[j] ?? 0)}.`, view(i, j), [['i', i], ['j', j]]);
        if (a === b) {
          const skip = ways[j] ?? 0;
          const use = ways[j - 1] ?? 0;
          ways[j] = (skip + use) % 1000000007;
          tr.emit('add', 8, `ways[${S(j)}] = ${S(skip)} (skip "${a}") + ${S(use)} (use "${a}") = ${S(ways[j] ?? 0)}.`, view(i, j, [j, j - 1]), [['ways[j]', ways[j] ?? 0]]);
        }
      }
    }
    const out = ways[k] ?? 0;
    tr.emit('answer', 12, `ways[${S(k)}] = ${S(out)}: "${pat}" can be read inside "${s}" in ${S(out)} way${out === 1 ? '' : 's'}.`, view(n, k), [['answer', out]]);
    return out;
  },
  oracle: ({ s, t }) => subsequences(s).filter((w) => w === t).length,
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a word s and a pattern t. Count the different ways to read t inside s by deleting some letters of s (or none) and keeping the rest in order. Two ways are different when they keep different positions of s. The original reports the count modulo 1,000,000,007.',
    inputFormat: 'A word of 1 to 6 lowercase letters and a pattern of 1 to 3 lowercase letters.',
    outputFormat: 'One whole number: the number of ways, modulo 1,000,000,007 (never reached within Odyssey\'s limits).',
    intuition: 'Look at the last letter of the word. If it differs from the pattern\'s last letter it cannot be used, so drop it. If it matches, there are two separate kinds of way: those that use it for the pattern\'s last letter, and those that skip it. Add them.',
    bruteForce: 'Recurse on (word prefix, pattern prefix) with that rule, returning 1 when the pattern is used up and 0 when it no longer fits. The same pairs are reached many times, so the calls grow exponentially.',
    optimal: 'Keep one row ways[0 … k] with ways[0] = 1. For each word letter, sweep j from k down to 1 and, on a match, add ways[j − 1] into ways[j]. O(n · k) time, O(k) memory.',
    edgeCases: ['A pattern longer than the word gives 0.', 'A pattern letter missing from the word gives 0.', 'Repeated letters multiply the ways: "aa" can be read inside "aaa" in 3 ways.'],
    mistakes: ['Sweeping the one-row loop left to right, which lets one word letter be used twice.', 'Seeding ways[0] with 0, which makes every count 0.', 'Counting distinct strings instead of distinct choices of positions.'],
    hints: ['What can happen to the last letter of the word?', 'When it matches, are the ways that use it and the ways that skip it ever the same way?', 'If one row is updated in place, in which direction must j move?'],
    interview: 'Give the use-or-skip recurrence with base cases ways(·, 0) = 1 and ways(i < j) = 0, memoise, then compress to one row swept right to left. Mention the modulus and that the counts can grow exponentially.',
  },
  examples: [
    { name: 'Several ways', raw: { s: 'bobob', t: 'bob' }, why: 'The first b can pair with either o, and so on: there are 4 ways, and the memo is read back for repeated pairs.' },
    { name: 'Repeated letter', raw: { s: 'kkkk', t: 'kk' }, why: 'Any 2 of the 4 k\'s can be kept, so there are 6 ways.' },
    { name: 'Letter missing', raw: { s: 'xyz', t: 'q' }, why: 'No word letter matches "q", so every branch ends with 0.' },
    { name: 'Pattern too long', raw: { s: 'ab', t: 'abc' }, why: 'Three pattern letters cannot fit in two word letters, so the answer is 0 at once.' },
    { name: 'Single letters', raw: { s: 'z', t: 'z' }, why: 'The smallest input: the one letter is kept in the one way, so 1.' },
  ],
  generate: (rand) => {
    const abc = rand() < 0.4 ? 2 : 3;
    return { s: randomWord(rand, 1, 6, abc), t: randomWord(rand, 1, 3, abc) };
  },
};
