import { err, intList, intValue, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at, type Cell } from './dp-1.js';

/**
 * Partition DP — Odyssey Sheet positions 473–476. Each problem splits a row (a word, a list, the
 * cut points of a stick, a boolean expression) into pieces and asks for the best split or the
 * number of splits. They climb the usual ladder: plain recursion with the calls drawn (brute),
 * the same recursion with a memo (better), then a bottom-up table (optimal). Inputs are kept tiny
 * so the plain recursion stays short enough to step through.
 */

const S = String;
const fmt = (v: Cell | undefined): string => (v === null || v === undefined ? '' : v === Infinity ? '∞' : S(v));

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];

/**
 * One DP row under an input row. The DP row may be one slot longer than the input (the "past the
 * end" slot), so the input row is padded with a blank. `span` lights the input slots being used.
 */
function linePic(top: ReadonlyArray<string>, topLabel: string, dp: ReadonlyArray<Cell>, label: string, cur: number | null, deps: ReadonlyArray<number> = [], span: Pos | null = null): Viz {
  const width = dp.length;
  const topCells = Array.from({ length: width }, (_, j) => top[j] ?? '');
  const inSpan = (j: number): boolean => span !== null && j >= span[0] && j <= span[1];
  return gridViz([topCells, dp.map(fmt)], {
    rowLabels: [topLabel, label],
    colLabels: dp.map((_, j) => S(j)),
    tones: [topCells.map((_, j): Tone => (inSpan(j) ? 'on' : 'plain')), dp.map((v, j): Tone => (j === cur ? 'on' : v === null ? 'muted' : 'done'))],
    current: cur === null ? null : [1, cur],
    deps: deps.map((d) => [1, d] as const),
    depsLabel: 'earlier answers read to compute it',
  });
}

/** A square table of text cells; '' is drawn as an empty (muted) slot. */
function boxPic(rows: ReadonlyArray<string>, cols: ReadonlyArray<string>, cells: ReadonlyArray<ReadonlyArray<string>>, cur: Pos | null, deps: ReadonlyArray<Pos> = []): Viz {
  return gridViz(cells, {
    rowLabels: [...rows],
    colLabels: [...cols],
    tones: cells.map((r, i) => r.map((v, j): Tone => (cur !== null && cur[0] === i && cur[1] === j ? 'on' : v === '' ? 'muted' : 'done'))),
    current: cur,
    deps: [...deps],
    depsLabel: 'smaller answers read to compute it',
  });
}

const memoLook = (line: number, what: string): LineNote =>
  N(line, `Checks whether ${what} has been worked out already.`, 'A stored answer can be returned without any more calls.', 'Compares the memo slot with its "empty" marker.', 'The marker is safe because no real answer here can equal it.', 'The cache look-up that comes before any real work.');
const memoHit = (line: number): LineNote =>
  N(line, 'Returns the stored answer straight away.', 'This is what turns exponential work into one visit per memo slot.', 'Reads the slot and returns it without recursing.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.');
const memoStore = (line: number): LineNote =>
  N(line, 'Stores the answer just found in the memo.', 'Any later call with the same arguments gets it for free.', 'Writes the result into its slot, replacing the empty marker.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.');
const memoRet = (line: number): LineNote =>
  N(line, 'Returns the answer for this call to its caller.', 'The caller combines it with its own other options.', 'A plain return of the value just stored.', 'Returning the memo slot itself would give the same value.', 'The end of a memoised recursive call.');
const memoDefine = (line: number, fn: string): LineNote =>
  N(line, `Defines ${fn}, which now reads and fills the shared memo.`, 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.');

const byLine = (a: LineNote, b: LineNote): number => a.line - b.line;

// ───────────────────────────── 473 Palindrome partitioning II ─────────────────────────────

interface Text {
  readonly s: string;
}

const MAX_TEXT = 6;

const isPalText = (s: string, a: number, b: number): boolean => {
  const piece = s.slice(a, b + 1);
  return piece === [...piece].reverse().join('');
};

/** Random short words over two or three letters; sometimes one letter repeated (the most calls). */
function randomText(rand: () => number): string {
  const n = randInt(rand, 1, MAX_TEXT);
  if (rand() < 0.15) return 'q'.repeat(n);
  const letters = rand() < 0.5 ? 'ab' : 'abc';
  return Array.from({ length: n }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('');
}

const palHeader = N(
  1,
  'Declares solve, which takes the word to be cut into palindromes.',
  'The fewest cuts depends only on the letters and their order.',
  'The input object is destructured so the word can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Front-partition DP over the positions of a string.',
);
const palN = N(2, 'Names the length of the word n.', 'Position n means "past the last letter", where the recursion stops.', 'Reads s.length once.', 'Writing s.length each time works but is longer to read.', 'Naming a length that is used several times.');
const palCheck = N(3, 'Defines isPal(a, b): is the piece from letter a to letter b a palindrome?', 'Only palindromic pieces may be cut off, so every candidate piece is tested.', 'Slices the piece out and compares it with its own reverse.', 'A table of all palindromic pieces, built once, would make each test O(1) instead of O(length).', 'Checking a substring against a property before using it.');
const palLoop = (line: number): LineNote =>
  N(line, 'Tries every end j for the first piece, which starts at letter i.', 'The first piece can be any length; each choice leaves a different rest to cut.', 'A counting loop from i up to the last letter.', 'Trying only the longest palindrome first is greedy and can miss the best split.', 'Front partitioning: choose the first piece, recurse on the rest.');
const palIf = (line: number): LineNote =>
  N(line, 'Checks whether the piece i..j is a palindrome.', 'A piece that is not a palindrome is not allowed, so that choice is skipped.', 'Calls isPal on the two ends of the piece.', 'Testing inside the loop keeps the recursion free of invalid states.', 'Filtering choices by a validity test.');

const palBrute: Approach<Text, number> = {
  key: 'brute',
  name: 'Plain recursion: choose the first palindrome piece',
  idea: 'f(i) is the fewest palindrome pieces that make up the letters from i to the end. The first piece is s[i..j] for some palindromic j, and the rest is f(j + 1). The cuts are pieces − 1. Correct, but the same starting points are reached along many paths: a word of six equal letters makes 64 calls.',
  listing: `function solve({ s }) {
  const n = s.length;
  const isPal = (a, b) => s.slice(a, b + 1) === [...s.slice(a, b + 1)].reverse().join('');
  const f = (i) => {
    if (i === n) {
      return 0;
    }
    let best = Infinity;
    for (let j = i; j < n; j++) {
      if (isPal(i, j)) {
        best = Math.min(best, 1 + f(j + 1));
      }
    }
    return best;
  };
  return f(0) - 1;
}`,
  syntaxLines: [7, 12, 13, 15, 17],
  notes: [
    palHeader,
    palN,
    palCheck,
    N(4, 'Defines f(i): the fewest palindrome pieces that cover letters i to n − 1.', 'The whole answer is f(0) − 1, and f is defined through later starting points.', 'An arrow function that calls itself by name and reads s from the outer scope.', 'Counting pieces instead of cuts avoids a special case for a word that is already a palindrome.', 'Top-down recursion over the start of what is left.'),
    N(5, 'Checks whether nothing is left to cut.', 'The recursion has to stop, and an empty rest needs no pieces at all.', 'i === n means every letter has already been placed in a piece.', 'Stopping at the last letter instead would need its own special case.', 'The base case of a front-partition recursion.'),
    N(6, 'Returns 0 pieces for the empty rest.', 'No letters are left, so no more pieces are needed.', 'An early return that ends this call at once.', 'No other value makes sense: zero letters take zero pieces.', 'Base cases that anchor a minimum-count recursion.'),
    N(8, 'Starts the best piece count at Infinity.', 'Any real split will be smaller, so the first one found replaces it.', 'A let that the loop keeps lowering.', 'Starting at n (every letter alone) also works and is always reachable.', 'Running minimum over a set of choices.'),
    palLoop(9),
    palIf(10),
    N(11, 'Prices cutting the piece i..j off first and keeps the fewer pieces.', 'One piece is used here; the rest from j + 1 is the same question again.', 'Recursively finds f(j + 1), adds 1 and takes Math.min with best.', 'Nothing is stored, so the same f(j + 1) is solved again by other branches.', 'Minimum-count recurrences over a list of choices.'),
    N(14, 'Returns the fewest pieces for the letters from i on.', 'The caller builds its own answer from this one.', 'A plain return of the running minimum.', 'Nothing is stored, which is exactly why the same starts are recomputed.', 'The end of a recursive call that combines its options.'),
    N(16, 'Turns the fewest pieces for the whole word into the fewest cuts.', 'k pieces in a row need exactly k − 1 cuts between them.', 'Calls f(0) for the whole word and subtracts 1.', 'Counting cuts inside the recursion needs an extra rule for the last piece.', 'Converting a piece count into a cut count at the boundary.'),
  ],
  complexity: { time: 'O(2ⁿ·n)', space: 'O(n)', reason: 'Every way of splitting the word can be explored, and there are 2^(n−1) of them (64 calls for six equal letters); each palindrome test costs up to n, and the stack is up to n deep.' },
  run({ s }, t) {
    const n = s.length;
    const calls = new CallTree();
    t.emit('n', 2, `n = ${S(n)}: the word has ${S(n)} letter(s).`, calls.pic(), [['n', n]]);
    t.emit('define', 3, 'Define isPal(a, b), which tests whether a piece reads the same both ways.', calls.pic(), [['s', s]]);
    t.emit('define', 4, 'Define f(i): the fewest palindrome pieces for the letters from i to the end.', calls.pic(), [['n', n]]);
    const go = (i: number): number => {
      calls.enter(`f(${S(i)})`);
      t.emit('call', 5, i === n ? `f(${S(n)}) is called: no letters are left.` : `f(${S(i)}) is called: cut "${s.slice(i)}" into palindromes.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      if (i === n) {
        calls.settle('0');
        t.emit('base', 6, `f(${S(n)}) = 0: an empty rest needs no pieces.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let best = Infinity;
      t.emit('init', 8, `best = ∞ until the first palindromic first piece of "${s.slice(i)}" is found.`, calls.pic(), [['best', '∞']]);
      for (let j = i; j < n; j++) {
        const piece = s.slice(i, j + 1);
        t.emit('loop', 9, `Try the first piece "${piece}" (letters ${S(i)} to ${S(j)}).`, calls.pic(), [['i', i], ['j', j]]);
        const ok = isPalText(s, i, j);
        t.emit('pal?', 10, ok ? `"${piece}" reads the same both ways, so it may be cut off.` : `"${piece}" is not a palindrome, so this piece is not allowed.`, calls.pic(), [['piece', piece]]);
        if (ok) {
          const sub = go(j + 1);
          const before = best;
          best = Math.min(best, 1 + sub);
          t.emit('take', 11, `"${piece}" + f(${S(j + 1)}) = 1 + ${S(sub)} = ${S(1 + sub)} piece(s); best = min(${fmt(before)}, ${S(1 + sub)}) = ${S(best)}.`, calls.pic(), [['best', best]]);
        }
      }
      calls.settle(S(best));
      t.emit('return', 14, `f(${S(i)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const pieces = go(0);
    calls.finish(S(pieces - 1));
    t.emit('answer', 16, `The whole word needs ${S(pieces)} piece(s), so ${S(pieces - 1)} cut(s). (${S(calls.size)} calls in all.)`, calls.pic(), [['answer', pieces - 1]]);
    return pieces - 1;
  },
};

const palMemo: Approach<Text, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, with f(i) stored the first time it is found. There are only n starting points, each tries up to n pieces, and each test costs up to n, so the work drops to O(n³); the memo and the stack take O(n).',
  listing: `function solve({ s }) {
  const n = s.length;
  const isPal = (a, b) => s.slice(a, b + 1) === [...s.slice(a, b + 1)].reverse().join('');
  const memo = new Array(n).fill(-1);
  const f = (i) => {
    if (i === n) {
      return 0;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    let best = Infinity;
    for (let j = i; j < n; j++) {
      if (isPal(i, j)) {
        best = Math.min(best, 1 + f(j + 1));
      }
    }
    memo[i] = best;
    return best;
  };
  return f(0) - 1;
}`,
  syntaxLines: [8, 11, 16, 17, 20, 22],
  notes: [
    palHeader,
    palN,
    palCheck,
    N(4, 'Creates the memo: one slot per starting letter, −1 meaning "not worked out yet".', 'Each starting point has one answer, so it only needs computing once.', 'new Array(n).fill(-1) gives n empty slots.', '−1 is safe because a piece count is never negative.', 'Memoisation of a one-argument recursion.'),
    memoDefine(5, 'f(i)'),
    N(6, 'Checks whether nothing is left to cut.', 'An empty rest needs no pieces, so the recursion stops here.', 'i === n means every letter is already in a piece.', 'Storing memo[n] = 0 up front would also work in place of this check.', 'The base case of a front-partition recursion.'),
    N(7, 'Returns 0 pieces for the empty rest.', 'No letters are left, so no more pieces are needed.', 'An early return that ends this call at once.', 'No other value makes sense: zero letters take zero pieces.', 'Base cases that anchor a minimum-count recursion.'),
    memoLook(9, 'the start i'),
    memoHit(10),
    N(12, 'Starts the best piece count at Infinity.', 'Any real split will be smaller, so the first one found replaces it.', 'A let that the loop keeps lowering.', 'Starting at n (every letter alone) also works and is always reachable.', 'Running minimum over a set of choices.'),
    palLoop(13),
    palIf(14),
    N(15, 'Prices cutting the piece i..j off first and keeps the fewer pieces.', 'One piece is used here; the rest from j + 1 is the same question again.', 'f(j + 1) is often a memo hit now, so this call returns at once.', 'Without the memo this call would redo every split of the rest.', 'Minimum-count recurrences over a list of choices.'),
    memoStore(18),
    memoRet(19),
    N(21, 'Turns the fewest pieces for the whole word into the fewest cuts.', 'k pieces in a row need exactly k − 1 cuts between them.', 'Calls f(0) for the whole word and subtracts 1.', 'A loop from the last letter backwards (the optimal approach) avoids recursion entirely.', 'Converting a piece count into a cut count at the boundary.'),
  ].sort(byLine),
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Each of the n starts is solved once; it tries up to n pieces and each palindrome test reads up to n letters. The memo has n slots and the stack is up to n deep.' },
  run({ s }, t) {
    const n = s.length;
    const memo: Cell[] = new Array<Cell>(n + 1).fill(null);
    memo[n] = 0;
    const letters = [...s];
    const pic = (cur: number | null, deps: number[] = [], span: Pos | null = null) => linePic(letters, 'letter', memo, 'pieces', cur, deps, span);
    t.emit('n', 2, `n = ${S(n)}: the word has ${S(n)} letter(s). Slot ${S(n)} in the picture is the empty rest, worth 0.`, pic(null), [['n', n]]);
    t.emit('define', 3, 'Define isPal(a, b), which tests whether a piece reads the same both ways.', pic(null), [['s', s]]);
    t.emit('memo', 4, `The memo has ${S(n)} empty slot(s), one per starting letter.`, pic(null), [['memo', 'empty']]);
    t.emit('define', 5, 'Define f(i), which reads and fills the memo.', pic(null), [['n', n]]);
    const go = (i: number): number => {
      t.emit('call', 6, i === n ? `f(${S(n)}) is called: no letters are left.` : `f(${S(i)}) is called: cut "${s.slice(i)}" into palindromes.`, pic(i), [['i', i]]);
      if (i === n) {
        t.emit('base', 7, `f(${S(n)}) = 0: an empty rest needs no pieces.`, pic(n), [['returns', 0]]);
        return 0;
      }
      const known = memo[i] ?? null;
      t.emit('memo?', 9, known === null ? `f(${S(i)}) is not in the memo yet, so work it out.` : `f(${S(i)}) is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
      if (known !== null) {
        t.emit('hit', 10, `Return the stored f(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
        return known;
      }
      let best = Infinity;
      t.emit('init', 12, `best = ∞ until the first palindromic first piece of "${s.slice(i)}" is found.`, pic(i), [['best', '∞']]);
      for (let j = i; j < n; j++) {
        const piece = s.slice(i, j + 1);
        t.emit('loop', 13, `Try the first piece "${piece}" (letters ${S(i)} to ${S(j)}).`, pic(i, [], [i, j]), [['j', j]]);
        const ok = isPalText(s, i, j);
        t.emit('pal?', 14, ok ? `"${piece}" reads the same both ways, so it may be cut off.` : `"${piece}" is not a palindrome, so this piece is not allowed.`, pic(i, [], [i, j]), [['piece', piece]]);
        if (ok) {
          const sub = go(j + 1);
          const before = best;
          best = Math.min(best, 1 + sub);
          t.emit('take', 15, `"${piece}" + f(${S(j + 1)}) = 1 + ${S(sub)} = ${S(1 + sub)}; best = min(${fmt(before)}, ${S(1 + sub)}) = ${S(best)}.`, pic(i, [j + 1], [i, j]), [['best', best]]);
        }
      }
      memo[i] = best;
      t.emit('store', 18, `Store f(${S(i)}) = ${S(best)} in the memo.`, pic(i), [['stored', best]]);
      t.emit('return', 19, `f(${S(i)}) returns ${S(best)}.`, pic(i), [['returns', best]]);
      return best;
    };
    const pieces = go(0);
    t.emit('answer', 21, `The whole word needs ${S(pieces)} piece(s), so ${S(pieces - 1)} cut(s).`, pic(0), [['answer', pieces - 1]]);
    return pieces - 1;
  },
};

export const palindromePartitioningII: AlgorithmDef<Text, number> = {
  id: 'palindrome-partitioning-ii',
  title: 'Palindrome partitioning II: fewest cuts',
  source: credit(208, 'Palindrome partitioning II', 473, 'palindrome-partitioning-ii-'),
  family: 'dp',
  catalogueIds: ['t0208'],
  fields: [{ name: 's', label: 'Word', hint: '1 to 6 lowercase letters.' }],
  limits: '1 to 6 lowercase letters. (The original allows up to 2,000 letters; Odyssey stops at 6 because the plain recursion makes 2ⁿ calls when every piece is a palindrome — 64 calls and about 350 steps for six equal letters — and doubles with each extra letter.)',
  parse(raw) {
    const w = word(raw['s'], 's', { min: 1, max: MAX_TEXT, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Bottom-up table from the last letter backwards',
  approaches: [palBrute, palMemo],
  listing: `function solve({ s }) {
  const n = s.length;
  const isPal = (a, b) => s.slice(a, b + 1) === [...s.slice(a, b + 1)].reverse().join('');
  const dp = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let best = Infinity;
    for (let j = i; j < n; j++) {
      if (isPal(i, j)) {
        best = Math.min(best, 1 + dp[j + 1]);
      }
    }
    dp[i] = best;
  }
  return dp[0] - 1;
}`,
  syntaxLines: [10, 11, 13, 15],
  notes: [
    palHeader,
    palN,
    palCheck,
    N(4, 'Creates dp: dp[i] will be the fewest palindrome pieces for the letters from i on.', 'Slot n is the empty rest and must be 0; the other slots are overwritten by the loop.', 'n + 1 slots filled with 0, so dp[n] = 0 comes for free.', 'Keeping the memo and recursion works too, but the loop needs no call stack.', 'Tabulating a front-partition recurrence.'),
    N(5, 'Visits the starting letters from the last one back to the first.', 'dp[i] reads dp[j + 1] for j ≥ i, so every later slot must be finished first.', 'A counting loop that runs downwards from n − 1 to 0.', 'Going forwards would read slots that are not filled yet.', 'Bottom-up DP whose answers depend on later positions.'),
    N(6, 'Starts the best piece count for start i at Infinity.', 'Any real split will be smaller, so the first one found replaces it.', 'A fresh let for every i.', 'Starting at n − i (every letter alone) also works and is always reachable.', 'Running minimum over a set of choices.'),
    palLoop(7),
    palIf(8),
    N(9, 'Prices cutting the piece i..j off first and keeps the fewer pieces.', 'One piece is used here; dp[j + 1] already holds the best for the rest.', 'Reads dp[j + 1], adds 1 and takes Math.min with best.', 'This is the recursion’s line with f(j + 1) replaced by a table read.', 'Minimum-count recurrences over a list of choices.'),
    N(12, 'Stores the fewest pieces for the letters from i on.', 'Earlier starts will read this slot when their first piece ends at i − 1.', 'Writes best into dp[i].', 'Storing straight into dp[i] inside the loop works too; a local keeps the line short.', 'Filling one table slot per outer pass.'),
    N(14, 'Turns the fewest pieces for the whole word into the fewest cuts.', 'k pieces in a row need exactly k − 1 cuts between them.', 'Reads dp[0] and subtracts 1.', 'Counting cuts directly needs a special case for a word that is one palindrome.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'n starts × up to n piece ends, and each palindrome test reads up to n letters; a table of which pieces are palindromes, built first, would bring it to O(n²) time with O(n²) memory.' },
  run({ s }, t) {
    const n = s.length;
    const dp: Cell[] = new Array<Cell>(n + 1).fill(null);
    dp[n] = 0;
    const letters = [...s];
    const pic = (cur: number | null, deps: number[] = [], span: Pos | null = null) => linePic(letters, 'letter', dp, 'pieces', cur, deps, span);
    t.emit('n', 2, `n = ${S(n)}: the word has ${S(n)} letter(s).`, pic(null), [['n', n]]);
    t.emit('define', 3, 'Define isPal(a, b), which tests whether a piece reads the same both ways.', pic(null), [['s', s]]);
    t.emit('init', 4, `dp has ${S(n + 1)} slots; dp[${S(n)}] = 0 because the empty rest needs no pieces.`, pic(n), [['dp[n]', 0]]);
    for (let i = n - 1; i >= 0; i--) {
      t.emit('loop', 5, `Start i = ${S(i)}: cut "${s.slice(i)}" into the fewest palindromes.`, pic(i), [['i', i]]);
      let best = Infinity;
      t.emit('init', 6, 'best = ∞ until a palindromic first piece is found.', pic(i), [['best', '∞']]);
      for (let j = i; j < n; j++) {
        const piece = s.slice(i, j + 1);
        t.emit('loop', 7, `Try the first piece "${piece}" (letters ${S(i)} to ${S(j)}).`, pic(i, [], [i, j]), [['j', j]]);
        const ok = isPalText(s, i, j);
        t.emit('pal?', 8, ok ? `"${piece}" reads the same both ways, so it may be cut off.` : `"${piece}" is not a palindrome, so this piece is not allowed.`, pic(i, [], [i, j]), [['piece', piece]]);
        if (ok) {
          const sub = dp[j + 1] ?? 0;
          const before = best;
          best = Math.min(best, 1 + sub);
          t.emit('take', 9, `"${piece}" + dp[${S(j + 1)}] = 1 + ${S(sub)} = ${S(1 + sub)}; best = min(${fmt(before)}, ${S(1 + sub)}) = ${S(best)}.`, pic(i, [j + 1], [i, j]), [['best', best]]);
        }
      }
      dp[i] = best;
      t.emit('store', 12, `dp[${S(i)}] = ${S(best)}: the fewest pieces for "${s.slice(i)}".`, pic(i), [['dp[i]', best]]);
    }
    const out = (dp[0] ?? 1) - 1;
    t.emit('done', 14, `dp[0] = ${S(dp[0] ?? 1)} piece(s), so the word needs ${S(out)} cut(s).`, pic(0), [['answer', out]]);
    return out;
  },
  oracle({ s }) {
    // Try every set of cut positions (a bit mask over the n − 1 gaps) and keep the fewest cuts
    // whose pieces are all palindromes.
    const n = s.length;
    let best = n - 1;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      let start = 0;
      let ok = true;
      let cuts = 0;
      for (let g = 0; g < n && ok; g++) {
        const cutHere = g === n - 1 || ((mask >> g) & 1) === 1;
        if (!cutHere) continue;
        const piece = s.slice(start, g + 1);
        if (piece.split('').reverse().join('') !== piece) ok = false;
        if (g < n - 1) cuts++;
        start = g + 1;
      }
      if (ok) best = Math.min(best, cuts);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Cut a word into pieces so that every piece reads the same forwards and backwards (a palindrome). Single letters always count as palindromes, so a split always exists. What is the smallest number of cuts needed?',
    inputFormat: 'One word of 1 to 6 lowercase letters.',
    outputFormat: 'One whole number: the fewest cuts so that every piece is a palindrome.',
    intuition: 'Decide the first piece. It has to be a palindrome that starts at the first letter; whatever is left is the same problem on a shorter word. Trying every palindromic first piece and taking the best rest gives the answer, and the rest only depends on where it starts — so there are just n different questions.',
    bruteForce: 'Recursion over the start of what is left: try every palindromic first piece and recurse on the rest. Correct, but the same starting points are re-solved again and again — up to 2ⁿ calls.',
    optimal: 'Fill dp[i] = the fewest pieces for the letters from i on, from the last letter backwards: dp[i] = min over palindromic s[i..j] of 1 + dp[j + 1], with dp[n] = 0. The answer is dp[0] − 1. O(n³) as written, O(n²) with a palindrome table.',
    edgeCases: ['A single letter is already a palindrome, so no cut is needed: 0.', 'A word that is a palindrome as a whole needs 0 cuts.', 'All letters different: every letter is its own piece, so n − 1 cuts.'],
    mistakes: ['Greedily cutting off the longest palindrome first, which can force extra cuts later.', 'Returning the number of pieces instead of pieces − 1.', 'Filling the table from the front, so dp[j + 1] is read before it is known.', 'Forgetting that dp[n] (the empty rest) must be 0, not Infinity.'],
    hints: ['If you choose the first piece, what problem is left?', 'How many different "rests" can there be in a word of n letters?', 'Is it easier to count pieces or cuts — and how do they relate?'],
    interview: 'Describe front partitioning: f(i) = min over palindromic s[i..j] of 1 + f(j + 1), answer f(0) − 1. Walk recursion → memo → table, then mention precomputing isPal[i][j] (from shorter pieces to longer) to reach O(n²) time.',
  },
  examples: [
    { name: 'Two palindromes', raw: { s: 'abacdc' }, why: '"aba" + "cdc" uses one cut. f(3) is reached both after "aba" and after "a" + "b" + "a", so the memo answers it the second time.' },
    { name: 'Longest first is not forced', raw: { s: 'abbaab' }, why: '"abba" + "a" + "b" and "a" + "b" + "baab" both use 2 cuts; no split into two palindromes exists.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'A single letter is already a palindrome, so 0 cuts.' },
    { name: 'All different', raw: { s: 'wxyz' }, why: 'No two letters match, so every letter is its own piece: 3 cuts.' },
  ],
  generate: (rand) => ({ s: randomText(rand) }),
};

// ───────────────────────────── 474 Partition array for maximum sum ─────────────────────────────

interface Blocks {
  readonly arr: number[];
  readonly k: number;
}

const MAX_BLOCK_ITEMS = 6;

function parseBlocks(raw: Readonly<Record<string, string>>): Parsed<Blocks> {
  const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_BLOCK_ITEMS, lo: 0, hi: 20 });
  if (!a.ok) return a;
  const k = intValue(raw['k'], 'k', 1, MAX_BLOCK_ITEMS);
  if (!k.ok) return k;
  if (k.input > a.input.length) return err('k', `k may be at most the number of values (${S(a.input.length)}).`);
  return { ok: true, input: { arr: a.input, k: k.input } };
}

/** Random values and a k; sometimes k equals the length (the most calls). */
function randomBlocks(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_BLOCK_ITEMS);
  const arr = Array.from({ length: n }, () => randInt(rand, 0, 20));
  const k = rand() < 0.2 ? n : randInt(rand, 1, n);
  return { arr: arr.join(', '), k: S(k) };
}

const blockHeader = N(
  1,
  'Declares solve, which takes the values and the longest allowed block length k.',
  'The best total depends only on the values, their order and k.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Front-partition DP over an array with a cap on the piece length.',
);
const blockN = N(2, 'Names the number of values n.', 'Position n means "past the last value", where the recursion stops.', 'Reads arr.length once.', 'Writing arr.length each time works but is longer to read.', 'Naming a length that is used several times.');
const blockLoop = (line: number, start: string): LineNote =>
  N(line, `Tries every end j for the block that starts at ${start}, at most k values long.`, 'The block may hold 1 to k values, and each length leaves a different rest.', 'j runs from the start up to the smaller of n − 1 and start + k − 1.', 'Math.min(n, …) stops the block from running past the end of the array.', 'Front partitioning with a maximum piece length.');
const blockBig = (line: number): LineNote =>
  N(line, 'Grows the largest value inside the current block by one more value.', 'Every value in the block becomes this maximum, so it is all that matters about the block.', 'Math.max of the running maximum and arr[j].', 'Recomputing the max of the whole block each time would cost an extra factor of k.', 'Keeping a running maximum while a window grows.');

const blockBrute: Approach<Blocks, number> = {
  key: 'brute',
  name: 'Plain recursion: choose the first block',
  idea: 'f(i) is the best total for the values from i to the end. The first block runs from i to some j at most k long; all its values turn into the block’s maximum, worth big × length, and the rest is f(j + 1). Correct, but the same starts are re-solved many times: six values with k = 6 make 64 calls.',
  listing: `function solve({ arr, k }) {
  const n = arr.length;
  const f = (i) => {
    if (i === n) {
      return 0;
    }
    let best = 0;
    let big = 0;
    for (let j = i; j < Math.min(n, i + k); j++) {
      big = Math.max(big, arr[j]);
      best = Math.max(best, big * (j - i + 1) + f(j + 1));
    }
    return best;
  };
  return f(0);
}`,
  syntaxLines: [6, 12, 14, 16],
  notes: [
    blockHeader,
    blockN,
    N(3, 'Defines f(i): the largest total for the values from i to the end.', 'The whole answer is f(0), and f is defined through later starting points.', 'An arrow function that calls itself by name and reads arr and k from the outer scope.', 'A separate top-level function with arr and k passed in works the same way.', 'Top-down recursion over the start of what is left.'),
    N(4, 'Checks whether no values are left.', 'The recursion has to stop, and an empty rest adds nothing.', 'i === n means every value is already in a block.', 'Stopping at the last value instead would need its own special case.', 'The base case of a front-partition recursion.'),
    N(5, 'Returns 0 for the empty rest.', 'With no values left there is nothing more to add.', 'An early return that ends this call at once.', 'No other value makes sense: an empty array sums to 0.', 'Base cases that anchor a maximum-sum recursion.'),
    N(7, 'Starts the best total for start i at 0.', 'Values are never negative, so any real split is at least 0.', 'A let that the loop keeps raising.', 'Starting at -Infinity also works and would allow negative values.', 'Running maximum over a set of choices.'),
    N(8, 'Starts the block’s largest value at 0.', 'The block is empty before the loop adds its first value.', 'A let that grows as j moves right.', '0 is a safe floor because values are never negative.', 'Running maximum of a growing window.'),
    blockLoop(9, 'i'),
    blockBig(10),
    N(11, 'Prices the block i..j plus the best rest, and keeps the larger total.', 'All length values of the block become big, worth big × length; the rest is the same question again.', 'big × (j − i + 1) plus the recursive f(j + 1), compared with best.', 'Nothing is stored, so the same f(j + 1) is solved again by other branches.', 'Maximum-sum recurrences over a list of choices.'),
    N(13, 'Returns the best total for the values from i on.', 'The caller builds its own answer from this one.', 'A plain return of the running maximum.', 'Nothing is stored, which is exactly why the same starts are recomputed.', 'The end of a recursive call that combines its options.'),
    N(15, 'Starts the recursion at the first value and returns its answer.', 'Splitting the whole array is what the problem asks about.', 'One call; the helper makes every other call it needs.', 'Starting from the end and moving back is the same idea read the other way.', 'Kicking off a top-down recursion.'),
  ],
  complexity: { time: 'O(kⁿ)', space: 'O(n)', reason: 'Each call can make up to k more, so the calls grow exponentially (64 calls for six values with k = 6); the stack is at most n deep.' },
  run({ arr, k }, t) {
    const n = arr.length;
    const calls = new CallTree();
    t.emit('n', 2, `n = ${S(n)} value(s); a block may hold at most k = ${S(k)}.`, calls.pic(), [['n', n], ['k', k]]);
    t.emit('define', 3, 'Define f(i): the largest total for the values from i to the end.', calls.pic(), [['n', n]]);
    const go = (i: number): number => {
      calls.enter(`f(${S(i)})`);
      t.emit('call', 4, i === n ? `f(${S(n)}) is called: no values are left.` : `f(${S(i)}) is called: split the values from index ${S(i)} on.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      if (i === n) {
        calls.settle('0');
        t.emit('base', 5, `f(${S(n)}) = 0: an empty rest adds nothing.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let best = 0;
      t.emit('init', 7, `best = 0 for start ${S(i)}; every split will be at least that.`, calls.pic(), [['best', 0]]);
      let big = 0;
      t.emit('init', 8, 'big = 0: the block starting here is still empty.', calls.pic(), [['big', 0]]);
      for (let j = i; j < Math.min(n, i + k); j++) {
        t.emit('loop', 9, `Let the first block end at index ${S(j)}: it holds ${S(j - i + 1)} value(s).`, calls.pic(), [['i', i], ['j', j]]);
        big = Math.max(big, at(arr, j));
        t.emit('big', 10, `Adding ${S(at(arr, j))} makes the block’s largest value ${S(big)}.`, calls.pic(), [['big', big]]);
        const sub = go(j + 1);
        const total = big * (j - i + 1) + sub;
        const before = best;
        best = Math.max(best, total);
        t.emit('take', 11, `${S(big)} × ${S(j - i + 1)} + f(${S(j + 1)}) = ${S(big * (j - i + 1))} + ${S(sub)} = ${S(total)}; best = max(${S(before)}, ${S(total)}) = ${S(best)}.`, calls.pic(), [['best', best]]);
      }
      calls.settle(S(best));
      t.emit('return', 13, `f(${S(i)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const out = go(0);
    calls.finish(S(out));
    t.emit('answer', 15, `The largest total is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const blockMemo: Approach<Blocks, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, with f(i) stored the first time it is found. There are only n starts and each tries at most k block lengths, so the work drops to O(n·k); the memo and the stack take O(n).',
  listing: `function solve({ arr, k }) {
  const n = arr.length;
  const memo = new Array(n).fill(-1);
  const f = (i) => {
    if (i === n) {
      return 0;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    let best = 0;
    let big = 0;
    for (let j = i; j < Math.min(n, i + k); j++) {
      big = Math.max(big, arr[j]);
      best = Math.max(best, big * (j - i + 1) + f(j + 1));
    }
    memo[i] = best;
    return best;
  };
  return f(0);
}`,
  syntaxLines: [7, 10, 16, 19, 21],
  notes: [
    blockHeader,
    blockN,
    N(3, 'Creates the memo: one slot per start, −1 meaning "not worked out yet".', 'Each start has one answer, so it only needs computing once.', 'new Array(n).fill(-1) gives n empty slots.', '−1 is safe because a total of non-negative values is never negative.', 'Memoisation of a one-argument recursion.'),
    memoDefine(4, 'f(i)'),
    N(5, 'Checks whether no values are left.', 'An empty rest adds nothing, so the recursion stops here.', 'i === n means every value is already in a block.', 'Storing memo[n] = 0 up front would also work in place of this check.', 'The base case of a front-partition recursion.'),
    N(6, 'Returns 0 for the empty rest.', 'With no values left there is nothing more to add.', 'An early return that ends this call at once.', 'No other value makes sense: an empty array sums to 0.', 'Base cases that anchor a maximum-sum recursion.'),
    memoLook(8, 'the start i'),
    memoHit(9),
    N(11, 'Starts the best total for start i at 0.', 'Values are never negative, so any real split is at least 0.', 'A let that the loop keeps raising.', 'Starting at -Infinity also works and would allow negative values.', 'Running maximum over a set of choices.'),
    N(12, 'Starts the block’s largest value at 0.', 'The block is empty before the loop adds its first value.', 'A let that grows as j moves right.', '0 is a safe floor because values are never negative.', 'Running maximum of a growing window.'),
    blockLoop(13, 'i'),
    blockBig(14),
    N(15, 'Prices the block i..j plus the best rest, and keeps the larger total.', 'All values of the block become big; the rest is the same question again.', 'f(j + 1) is often a memo hit now, so this call returns at once.', 'Without the memo this call would redo every split of the rest.', 'Maximum-sum recurrences over a list of choices.'),
    memoStore(17),
    memoRet(18),
    N(20, 'Starts the recursion at the first value and returns its answer.', 'Splitting the whole array is what the problem asks about.', 'One call; the helper fills the memo on the way.', 'A loop from the last value backwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ].sort(byLine),
  complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n starts is solved once and tries at most k block lengths with constant work each; the memo has n slots and the stack is up to n deep.' },
  run({ arr, k }, t) {
    const n = arr.length;
    const memo: Cell[] = new Array<Cell>(n + 1).fill(null);
    memo[n] = 0;
    const top = arr.map(S);
    const pic = (cur: number | null, deps: number[] = [], span: Pos | null = null) => linePic(top, 'value', memo, 'best', cur, deps, span);
    t.emit('n', 2, `n = ${S(n)} value(s), k = ${S(k)}. Slot ${S(n)} in the picture is the empty rest, worth 0.`, pic(null), [['n', n], ['k', k]]);
    t.emit('memo', 3, `The memo has ${S(n)} empty slot(s), one per start.`, pic(null), [['memo', 'empty']]);
    t.emit('define', 4, 'Define f(i), which reads and fills the memo.', pic(null), [['n', n]]);
    const go = (i: number): number => {
      t.emit('call', 5, i === n ? `f(${S(n)}) is called: no values are left.` : `f(${S(i)}) is called: split the values from index ${S(i)} on.`, pic(i), [['i', i]]);
      if (i === n) {
        t.emit('base', 6, `f(${S(n)}) = 0: an empty rest adds nothing.`, pic(n), [['returns', 0]]);
        return 0;
      }
      const known = memo[i] ?? null;
      t.emit('memo?', 8, known === null ? `f(${S(i)}) is not in the memo yet, so work it out.` : `f(${S(i)}) is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
      if (known !== null) {
        t.emit('hit', 9, `Return the stored f(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
        return known;
      }
      let best = 0;
      t.emit('init', 11, `best = 0 for start ${S(i)}; every split will be at least that.`, pic(i), [['best', 0]]);
      let big = 0;
      t.emit('init', 12, 'big = 0: the block starting here is still empty.', pic(i), [['big', 0]]);
      for (let j = i; j < Math.min(n, i + k); j++) {
        t.emit('loop', 13, `Let the first block end at index ${S(j)}: it holds ${S(j - i + 1)} value(s).`, pic(i, [], [i, j]), [['j', j]]);
        big = Math.max(big, at(arr, j));
        t.emit('big', 14, `Adding ${S(at(arr, j))} makes the block’s largest value ${S(big)}.`, pic(i, [], [i, j]), [['big', big]]);
        const sub = go(j + 1);
        const total = big * (j - i + 1) + sub;
        const before = best;
        best = Math.max(best, total);
        t.emit('take', 15, `${S(big)} × ${S(j - i + 1)} + f(${S(j + 1)}) = ${S(total)}; best = max(${S(before)}, ${S(total)}) = ${S(best)}.`, pic(i, [j + 1], [i, j]), [['best', best]]);
      }
      memo[i] = best;
      t.emit('store', 17, `Store f(${S(i)}) = ${S(best)} in the memo.`, pic(i), [['stored', best]]);
      t.emit('return', 18, `f(${S(i)}) returns ${S(best)}.`, pic(i), [['returns', best]]);
      return best;
    };
    const out = go(0);
    t.emit('answer', 20, `The largest total is ${S(out)}.`, pic(0), [['answer', out]]);
    return out;
  },
};

export const partitionArrayMaxSum: AlgorithmDef<Blocks, number> = {
  id: 'partition-array-max-sum',
  title: 'Partition array for maximum sum',
  source: credit(394, 'Partition Array for Maximum Sum', 474, 'partition-array-for-maximum-sum'),
  family: 'dp',
  catalogueIds: ['t0394'],
  fields: [
    { name: 'arr', label: 'Values', hint: '1 to 6 whole numbers from 0 to 20, commas between.' },
    { name: 'k', label: 'Longest block (k)', hint: 'A whole number from 1 to the number of values.' },
  ],
  limits: '1 to 6 values from 0 to 20, and k from 1 to the number of values. (The original allows up to 500 values up to 10⁹; Odyssey stops at 6 because the plain recursion makes 2ⁿ calls when k = n — 64 calls and about 380 steps for six values.)',
  parse: parseBlocks,
  optimalName: 'Bottom-up table from the last value backwards',
  approaches: [blockBrute, blockMemo],
  listing: `function solve({ arr, k }) {
  const n = arr.length;
  const dp = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let big = 0;
    for (let j = i; j < Math.min(n, i + k); j++) {
      big = Math.max(big, arr[j]);
      dp[i] = Math.max(dp[i], big * (j - i + 1) + dp[j + 1]);
    }
  }
  return dp[0];
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    blockHeader,
    blockN,
    N(3, 'Creates dp: dp[i] will be the largest total for the values from i on.', 'Slot n is the empty rest and must be 0; the others start at 0 and only grow.', 'n + 1 slots filled with 0.', 'Keeping the memo and recursion works too, but the loop needs no call stack.', 'Tabulating a front-partition recurrence.'),
    N(4, 'Visits the starts from the last value back to the first.', 'dp[i] reads dp[j + 1] for j ≥ i, so every later slot must be finished first.', 'A counting loop that runs downwards from n − 1 to 0.', 'Going forwards would read slots that are not filled yet.', 'Bottom-up DP whose answers depend on later positions.'),
    N(5, 'Starts the block’s largest value at 0 for this start.', 'The block starting at i is empty before the inner loop adds values.', 'A fresh let for every i.', '0 is a safe floor because values are never negative.', 'Running maximum of a growing window.'),
    blockLoop(6, 'i'),
    blockBig(7),
    N(8, 'Prices the block i..j plus the best rest, and keeps the larger total in dp[i].', 'All values of the block become big; dp[j + 1] already holds the best for the rest.', 'big × (j − i + 1) + dp[j + 1], compared with the current dp[i].', 'This is the recursion’s line with f(j + 1) replaced by a table read.', 'Maximum-sum recurrences over a list of choices.'),
    N(11, 'Returns the largest total for the whole array.', 'dp[0] covers every value from the first one on.', 'A plain read of slot 0.', 'Nothing else is left to compute.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n starts tries at most k block lengths with constant work each, and one table of n + 1 totals is kept.' },
  run({ arr, k }, t) {
    const n = arr.length;
    const dp: Cell[] = new Array<Cell>(n + 1).fill(null);
    dp[n] = 0;
    const top = arr.map(S);
    const pic = (cur: number | null, deps: number[] = [], span: Pos | null = null) => linePic(top, 'value', dp, 'best', cur, deps, span);
    t.emit('n', 2, `n = ${S(n)} value(s); a block may hold at most k = ${S(k)}.`, pic(null), [['n', n], ['k', k]]);
    t.emit('init', 3, `dp has ${S(n + 1)} slots; dp[${S(n)}] = 0 because the empty rest adds nothing.`, pic(n), [['dp[n]', 0]]);
    for (let i = n - 1; i >= 0; i--) {
      t.emit('loop', 4, `Start i = ${S(i)}: find the best split of the values from index ${S(i)} on.`, pic(i), [['i', i]]);
      dp[i] = 0;
      let big = 0;
      t.emit('init', 5, 'big = 0: the block starting here is still empty.', pic(i), [['big', 0]]);
      for (let j = i; j < Math.min(n, i + k); j++) {
        t.emit('loop', 6, `Let the first block end at index ${S(j)}: it holds ${S(j - i + 1)} value(s).`, pic(i, [], [i, j]), [['j', j]]);
        big = Math.max(big, at(arr, j));
        t.emit('big', 7, `Adding ${S(at(arr, j))} makes the block’s largest value ${S(big)}.`, pic(i, [], [i, j]), [['big', big]]);
        const before = dp[i] ?? 0;
        const total = big * (j - i + 1) + (dp[j + 1] ?? 0);
        dp[i] = Math.max(before, total);
        t.emit('take', 8, `${S(big)} × ${S(j - i + 1)} + dp[${S(j + 1)}] = ${S(total)}; dp[${S(i)}] = max(${S(before)}, ${S(total)}) = ${fmt(dp[i])}.`, pic(i, [j + 1], [i, j]), [['dp[i]', fmt(dp[i])]]);
      }
    }
    const out = dp[0] ?? 0;
    t.emit('done', 11, `The largest total is dp[0] = ${S(out)}.`, pic(0), [['answer', out]]);
    return out;
  },
  oracle({ arr, k }) {
    // Try every set of cut positions (a bit mask over the n − 1 gaps); keep the splits whose
    // blocks are at most k long and score each block as its maximum times its length.
    const n = arr.length;
    let best = 0;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      let start = 0;
      let total = 0;
      let ok = true;
      for (let g = 0; g < n; g++) {
        if (g < n - 1 && ((mask >> g) & 1) === 0) continue;
        const block = arr.slice(start, g + 1);
        if (block.length > k) ok = false;
        total += Math.max(...block) * block.length;
        start = g + 1;
      }
      if (ok) best = Math.max(best, total);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Split a list of non-negative whole numbers into consecutive blocks, each holding between 1 and k values. Then every value in a block is replaced by the largest value of that block. What is the largest possible sum of the list after the replacement?',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 20, and k, a whole number from 1 to the length of the list.',
    outputFormat: 'One whole number: the largest sum that can be reached.',
    intuition: 'Decide the first block. It starts at the first value and holds 1 to k values; it is worth its largest value times its length, and what is left is the same problem on a shorter list. The rest only depends on where it starts, so there are just n different questions.',
    bruteForce: 'Recursion over the start of what is left: try every first block of length 1 to k and recurse on the rest. Correct, but the same starts are re-solved again and again — up to 2ⁿ calls when k = n.',
    optimal: 'Fill dp[i] = the best total for the values from i on, from the last value backwards: dp[i] = max over j in i..i + k − 1 of max(arr[i..j]) × (j − i + 1) + dp[j + 1], with dp[n] = 0. Keep the block maximum as a running value. O(n·k) time, O(n) memory.',
    edgeCases: ['k = 1: no value can change, so the answer is the plain sum.', 'k equal to the length: one block can cover everything, worth max × n, which is often but not always the best.', 'A single value: the answer is that value.'],
    mistakes: ['Letting a block run past the end of the list when i + k > n.', 'Recomputing the block maximum from scratch for every j, which adds a factor of k.', 'Filling the table from the front, so dp[j + 1] is read before it is known.', 'Forgetting that the block length is j − i + 1, not j − i.'],
    hints: ['If you fix the first block, what is it worth and what problem is left?', 'As the first block grows by one value, how does its maximum change?', 'How many different "rests" can a list of n values have?'],
    interview: 'State f(i) = max over block ends j of maxBlock × length + f(j + 1), keep the running maximum while j grows, and walk recursion → memo → table. Mention it is O(n·k) and that the same front-partition pattern solves palindrome cuts and word break.',
  },
  examples: [
    { name: 'Blocks of two', raw: { arr: '4, 1, 7, 2, 6', k: '2' }, why: '[4] [1, 7] [2, 6] becomes 4 + 7 + 7 + 6 + 6 = 30. f(2) is reached both after [4, 1] and after [4] [1], so the memo answers it the second time.' },
    { name: 'k = 1', raw: { arr: '3, 0, 5', k: '1' }, why: 'Every block is a single value, so nothing changes: 3 + 0 + 5 = 8.' },
    { name: 'One block covers all', raw: { arr: '2, 9, 1', k: '3' }, why: 'One block of all three values turns each into 9: 27.' },
    { name: 'Single value', raw: { arr: '0', k: '1' }, why: 'One value in one block; the sum is 0.' },
  ],
  generate: (rand) => randomBlocks(rand),
};

// ───────────────────────────── 475 Minimum cost to cut the stick ─────────────────────────────

interface Stick {
  readonly n: number;
  readonly cuts: number[];
}

const MAX_CUTS = 4;
const MAX_STICK = 20;

function parseStick(raw: Readonly<Record<string, string>>): Parsed<Stick> {
  const n = intValue(raw['n'], 'n', 2, MAX_STICK);
  if (!n.ok) return n;
  const c = intList(raw['cuts'], 'cuts', { min: 1, max: MAX_CUTS, lo: 1, hi: MAX_STICK - 1 });
  if (!c.ok) return c;
  if (c.input.some((x) => x >= n.input)) return err('cuts', `Every cut must lie strictly inside the stick, between 1 and ${S(n.input - 1)}.`);
  if (new Set(c.input).size !== c.input.length) return err('cuts', 'Each cut position may appear only once.');
  return { ok: true, input: { n: n.input, cuts: c.input } };
}

/** A random stick and up to four distinct cut positions inside it. */
function randomStick(rand: () => number): Record<string, string> {
  const n = randInt(rand, 2, MAX_STICK);
  const m = randInt(rand, 1, Math.min(MAX_CUTS, n - 1));
  const spots = Array.from({ length: n - 1 }, (_, i) => i + 1).sort(() => rand() - 0.5);
  return { n: S(n), cuts: spots.slice(0, m).join(', ') };
}

const stickPoints = (n: number, cuts: ReadonlyArray<number>): number[] => [0, ...[...cuts].sort((x, y) => x - y), n];

/** The (i, j) table over cut numbers 1..m, drawn from a full-size table that also has the end markers. */
function stickPic(c: ReadonlyArray<number>, table: ReadonlyArray<ReadonlyArray<Cell>>, cur: Pos | null, deps: ReadonlyArray<Pos> = []): Viz {
  const m = c.length - 2;
  const idx = Array.from({ length: m }, (_, k) => k + 1);
  const inside = (p: Pos): boolean => p[0] >= 1 && p[1] <= m && p[0] <= p[1];
  return boxPic(
    idx.map((i) => `i = ${S(i)} (cut ${S(at(c, i))})`),
    idx.map((j) => `j = ${S(j)}`),
    idx.map((i) => idx.map((j) => (j < i ? '' : fmt(table[i]?.[j] ?? null)))),
    cur !== null && inside(cur) ? [cur[0] - 1, cur[1] - 1] : null,
    deps.filter(inside).map((d) => [d[0] - 1, d[1] - 1] as const),
  );
}

const stickHeader = N(
  1,
  'Declares solve, which takes the stick length and the cut positions.',
  'The cheapest order of cuts depends only on the length and where the cuts go.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Interval DP: the best way to process a range of items.',
);
const stickPts = N(2, 'Builds c: the cut positions in order, with 0 and n added at the ends.', 'Any piece of stick then runs from c[i − 1] to c[j + 1] for the cuts i..j inside it.', 'Sorts a copy of cuts and spreads it between 0 and n.', 'Sorting a copy keeps the caller’s array unchanged; the ends save special cases for the outer pieces.', 'Interval DP where the item order matters and the ends act as sentinels.');
const stickLoop = (line: number): LineNote =>
  N(line, 'Tries every cut p of this piece as the first cut to make.', 'Whichever cut is made first splits the piece into two smaller, independent pieces.', 'A counting loop over the cut numbers i to j.', 'Making the cuts left to right is just one of these orders and is often not the cheapest.', 'Interval DP: choose the split point, solve both sides.');
const stickPrice = (line: number, how: string, choice: string): LineNote =>
  N(line, 'Prices cutting at p first and keeps the cheaper total.', 'The first cut costs the whole piece length c[j + 1] − c[i − 1]; then the left and right pieces are cut on their own.', how, choice, 'Minimum-cost interval recurrences.');

const stickBrute: Approach<Stick, number> = {
  key: 'brute',
  name: 'Plain recursion: choose the first cut of each piece',
  idea: 'f(i, j) is the cheapest way to make cuts i..j inside the piece from c[i − 1] to c[j + 1]. Whichever cut p is made first costs the piece length and leaves the two sides f(i, p − 1) and f(p + 1, j). Correct, but the same pieces are solved many times: four cuts make 81 calls.',
  listing: `function solve({ n, cuts }) {
  const c = [0, ...cuts.slice().sort((x, y) => x - y), n];
  const f = (i, j) => {
    if (i > j) {
      return 0;
    }
    let best = Infinity;
    for (let p = i; p <= j; p++) {
      best = Math.min(best, c[j + 1] - c[i - 1] + f(i, p - 1) + f(p + 1, j));
    }
    return best;
  };
  return f(1, c.length - 2);
}`,
  syntaxLines: [6, 10, 12, 14],
  notes: [
    stickHeader,
    stickPts,
    N(3, 'Defines f(i, j): the least cost to make cuts i to j inside their piece.', 'The piece holding cuts i..j runs from c[i − 1] to c[j + 1], so (i, j) is all a piece needs.', 'An arrow function of two numbers that calls itself by name.', 'Passing the piece ends (from, to) works too, but cut numbers index the table directly.', 'Interval recursion over a range of sorted items.'),
    N(4, 'Checks whether this piece has no cuts left in it.', 'A piece with no cuts costs nothing more, so the recursion stops.', 'i > j means the range of cuts is empty.', 'Stopping at i === j would need its own cost line for a single cut.', 'The base case of an interval recursion.'),
    N(5, 'Returns 0 for a piece with no cuts.', 'Nothing is cut, so nothing is paid.', 'An early return that ends this call at once.', 'No other value makes sense for an empty range.', 'Base cases that anchor a minimum-cost recursion.'),
    N(7, 'Starts the best cost for this piece at Infinity.', 'Any real order of cuts will be cheaper, so the first one replaces it.', 'A let that the loop keeps lowering.', 'There is always at least one cut here, so Infinity never survives.', 'Running minimum over a set of choices.'),
    stickLoop(8),
    stickPrice(9, 'Piece length plus the two recursive calls, compared with best by Math.min.', 'Nothing is stored, so the same pieces are solved again by other branches.'),
    N(11, 'Returns the least cost for this piece.', 'The caller adds it to its own first-cut cost.', 'A plain return of the running minimum.', 'Nothing is stored, which is exactly why the same pieces are recomputed.', 'The end of a recursive call that combines its options.'),
    N(13, 'Asks for the whole stick: every cut, from 1 to m.', 'c has m + 2 entries, so the last real cut is c.length − 2.', 'One call; the helper makes every other call it needs.', 'Passing cuts.length is the same number.', 'Kicking off an interval recursion on the full range.'),
  ],
  complexity: { time: 'O(3ᵐ)', space: 'O(m)', reason: 'Each piece tries every first cut and recurses on both sides, so the calls grow like 3ᵐ (81 for four cuts); the stack is at most m + 1 deep.' },
  run({ n, cuts }, t) {
    const c = stickPoints(n, cuts);
    const m = cuts.length;
    const calls = new CallTree();
    t.emit('points', 2, `c = [${c.join(', ')}]: the ${S(m)} cut(s) in order, with the stick ends 0 and ${S(n)} added.`, calls.pic(), [['c', c.join(', ')]]);
    t.emit('define', 3, 'Define f(i, j): the least cost to make cuts i..j inside their piece.', calls.pic(), [['m', m]]);
    const go = (i: number, j: number): number => {
      calls.enter(`f(${S(i)}, ${S(j)})`);
      const from = at(c, i - 1);
      const to = at(c, j + 1);
      t.emit('call', 4, i > j ? `f(${S(i)}, ${S(j)}) is called: the piece ${S(from)}–${S(to)} has no cuts left.` : `f(${S(i)}, ${S(j)}) is called: piece ${S(from)}–${S(to)} with cut(s) at ${c.slice(i, j + 1).join(', ')}.`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i > j) {
        calls.settle('0');
        t.emit('base', 5, `f(${S(i)}, ${S(j)}) = 0: nothing to cut, nothing to pay.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let best = Infinity;
      t.emit('init', 7, `best = ∞ for the piece ${S(from)}–${S(to)}.`, calls.pic(), [['best', '∞']]);
      for (let p = i; p <= j; p++) {
        t.emit('loop', 8, `Make the cut at ${S(at(c, p))} first (cut number ${S(p)}).`, calls.pic(), [['p', p]]);
        const left = go(i, p - 1);
        const right = go(p + 1, j);
        const total = to - from + left + right;
        const before = best;
        best = Math.min(best, total);
        t.emit('take', 9, `Length ${S(to - from)} + left ${S(left)} + right ${S(right)} = ${S(total)}; best = min(${fmt(before)}, ${S(total)}) = ${S(best)}.`, calls.pic(), [['best', best]]);
      }
      calls.settle(S(best));
      t.emit('return', 11, `f(${S(i)}, ${S(j)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const out = go(1, m);
    calls.finish(S(out));
    t.emit('answer', 13, `The cheapest order of cuts costs ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const stickMemo: Approach<Stick, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with f(i, j) stored the first time it is found. There are about m²/2 pieces and each tries up to m first cuts, so the work drops to O(m³); the table takes O(m²).',
  listing: `function solve({ n, cuts }) {
  const c = [0, ...cuts.slice().sort((x, y) => x - y), n];
  const memo = c.map(() => new Array(c.length).fill(-1));
  const f = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    let best = Infinity;
    for (let p = i; p <= j; p++) {
      best = Math.min(best, c[j + 1] - c[i - 1] + f(i, p - 1) + f(p + 1, j));
    }
    memo[i][j] = best;
    return best;
  };
  return f(1, c.length - 2);
}`,
  syntaxLines: [7, 10, 14, 17, 19],
  notes: [
    stickHeader,
    stickPts,
    N(3, 'Creates the memo: a square table over cut numbers, every slot −1.', 'Each piece (i, j) has one answer, so it only needs computing once.', 'c.map builds a fresh row of c.length slots for every index of c.', 'Array(n).fill(row) would share one row between all indices — a classic bug.', 'Memoisation over a two-part state.'),
    memoDefine(4, 'f(i, j)'),
    N(5, 'Checks whether this piece has no cuts left in it.', 'A piece with no cuts costs nothing more, so the recursion stops.', 'i > j means the range of cuts is empty.', 'Empty ranges are never stored, so the memo only holds real pieces.', 'The base case of an interval recursion.'),
    N(6, 'Returns 0 for a piece with no cuts.', 'Nothing is cut, so nothing is paid.', 'An early return that ends this call at once.', 'No other value makes sense for an empty range.', 'Base cases that anchor a minimum-cost recursion.'),
    memoLook(8, 'the piece (i, j)'),
    memoHit(9),
    N(11, 'Starts the best cost for this piece at Infinity.', 'Any real order of cuts will be cheaper, so the first one replaces it.', 'A let that the loop keeps lowering.', 'There is always at least one cut here, so Infinity never survives.', 'Running minimum over a set of choices.'),
    stickLoop(12),
    stickPrice(13, 'The two calls are often memo hits now, so they return at once.', 'Without the memo the same smaller pieces would be cut again and again.'),
    memoStore(15),
    memoRet(16),
    N(18, 'Asks for the whole stick: every cut, from 1 to m.', 'c has m + 2 entries, so the last real cut is c.length − 2.', 'One call; the helper fills the memo on the way.', 'Filling the table from short pieces to long ones (the optimal approach) avoids recursion.', 'Kicking off a memoised interval recursion.'),
  ].sort(byLine),
  complexity: { time: 'O(m³)', space: 'O(m²)', reason: 'About m²/2 pieces are each solved once, trying up to m first cuts with constant work each; the memo holds (m + 2)² slots.' },
  run({ n, cuts }, t) {
    const c = stickPoints(n, cuts);
    const m = cuts.length;
    const memo: Cell[][] = c.map(() => new Array<Cell>(c.length).fill(null));
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => stickPic(c, memo, cur, deps);
    t.emit('points', 2, `c = [${c.join(', ')}]: the ${S(m)} cut(s) in order, with the stick ends 0 and ${S(n)} added.`, pic(null), [['c', c.join(', ')]]);
    t.emit('memo', 3, `The memo has a slot for every pair of cut numbers; the picture shows i ≤ j for cuts 1 to ${S(m)}.`, pic(null), [['memo', 'empty']]);
    t.emit('define', 4, 'Define f(i, j), which reads and fills the memo.', pic(null), [['m', m]]);
    const go = (i: number, j: number): number => {
      const from = at(c, i - 1);
      const to = at(c, j + 1);
      t.emit('call', 5, i > j ? `f(${S(i)}, ${S(j)}) is called: the piece ${S(from)}–${S(to)} has no cuts left.` : `f(${S(i)}, ${S(j)}) is called: piece ${S(from)}–${S(to)}.`, pic([i, j]), [['i', i], ['j', j]]);
      if (i > j) {
        t.emit('base', 6, `f(${S(i)}, ${S(j)}) = 0: nothing to cut, nothing to pay.`, pic(null), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 8, known === null ? `f(${S(i)}, ${S(j)}) is not in the memo yet, so work it out.` : `f(${S(i)}, ${S(j)}) is already in the memo: ${S(known)}.`, pic([i, j]), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 9, `Return the stored ${S(known)} without any further calls.`, pic([i, j]), [['returns', known]]);
        return known;
      }
      let best = Infinity;
      t.emit('init', 11, `best = ∞ for the piece ${S(from)}–${S(to)}.`, pic([i, j]), [['best', '∞']]);
      for (let p = i; p <= j; p++) {
        t.emit('loop', 12, `Make the cut at ${S(at(c, p))} first (cut number ${S(p)}).`, pic([i, j]), [['p', p]]);
        const left = go(i, p - 1);
        const right = go(p + 1, j);
        const total = to - from + left + right;
        const before = best;
        best = Math.min(best, total);
        t.emit('take', 13, `Length ${S(to - from)} + left ${S(left)} + right ${S(right)} = ${S(total)}; best = min(${fmt(before)}, ${S(total)}) = ${S(best)}.`, pic([i, j], [[i, p - 1], [p + 1, j]]), [['best', best]]);
      }
      const row = memo[i];
      if (row !== undefined) row[j] = best;
      t.emit('store', 15, `Store f(${S(i)}, ${S(j)}) = ${S(best)} in the memo.`, pic([i, j]), [['stored', best]]);
      t.emit('return', 16, `f(${S(i)}, ${S(j)}) returns ${S(best)}.`, pic([i, j]), [['returns', best]]);
      return best;
    };
    const out = go(1, m);
    t.emit('answer', 18, `The cheapest order of cuts costs ${S(out)}.`, pic([1, m]), [['answer', out]]);
    return out;
  },
};

export const minCostCutStick: AlgorithmDef<Stick, number> = {
  id: 'min-cost-cut-stick',
  title: 'Minimum cost to cut a stick',
  source: credit(343, 'Minimum cost to cut the stick', 475, 'minimum-cost-to-cut-the-stick'),
  family: 'dp',
  catalogueIds: ['t0343'],
  fields: [
    { name: 'n', label: 'Stick length', hint: 'A whole number from 2 to 20.' },
    { name: 'cuts', label: 'Cut positions', hint: '1 to 4 different whole numbers strictly between 0 and the length, commas between.' },
  ],
  limits: 'A stick of length 2 to 20 with 1 to 4 different cut positions. (The original allows lengths up to 100,000 and up to 100 cuts; Odyssey stops at 4 cuts because the plain recursion makes 3ᵐ calls — 81 calls for four cuts — and would make 243 for five.)',
  parse: parseStick,
  optimalName: 'Bottom-up table from short pieces to long ones',
  approaches: [stickBrute, stickMemo],
  listing: `function solve({ n, cuts }) {
  const c = [0, ...cuts.slice().sort((x, y) => x - y), n];
  const m = cuts.length;
  const dp = Array.from({ length: m + 2 }, () => new Array(m + 2).fill(0));
  for (let i = m; i >= 1; i--) {
    for (let j = i; j <= m; j++) {
      let best = Infinity;
      for (let p = i; p <= j; p++) {
        best = Math.min(best, c[j + 1] - c[i - 1] + dp[i][p - 1] + dp[p + 1][j]);
      }
      dp[i][j] = best;
    }
  }
  return dp[1][m];
}`,
  syntaxLines: [10, 12, 13, 15],
  notes: [
    stickHeader,
    stickPts,
    N(3, 'Names the number of cuts m.', 'The real cuts are numbers 1 to m in c; 0 and m + 1 are the stick ends.', 'Reads cuts.length once.', 'c.length − 2 is the same number, but m says what it means.', 'Naming a size that bounds several loops.'),
    N(4, 'Creates dp: dp[i][j] will be the least cost for cuts i..j, all 0 to start.', 'Empty ranges (i > j) must read as 0, and the extra row and column cover p − 1 = i − 1 and p + 1 = j + 1.', 'An (m + 2) × (m + 2) table built with a fresh row per index.', 'Array(n).fill(row) would share one row between all indices — a classic bug.', 'Tabulating an interval recurrence.'),
    N(5, 'Visits the left cut i from the last one back to the first.', 'dp[i][j] reads dp[p + 1][j] with p + 1 > i, so later rows must be finished first.', 'A counting loop that runs downwards from m to 1.', 'Looping over piece lengths from short to long is the other common order.', 'Bottom-up interval DP.'),
    N(6, 'Visits the right cut j from i up to the last cut.', 'dp[i][j] reads dp[i][p − 1] with p − 1 < j, so earlier columns of this row come first.', 'A counting loop that runs upwards from i to m.', 'j < i would be an empty range, which stays 0.', 'Bottom-up interval DP.'),
    N(7, 'Starts the best cost for the piece (i, j) at Infinity.', 'Any real order of cuts will be cheaper, so the first one replaces it.', 'A fresh let for every (i, j).', 'There is always at least one cut here, so Infinity never survives.', 'Running minimum over a set of choices.'),
    stickLoop(8),
    stickPrice(9, 'Piece length plus two table reads, compared with best by Math.min.', 'This is the recursion’s line with both calls replaced by table reads.'),
    N(11, 'Stores the least cost for cuts i..j.', 'Longer pieces to the left and above will read this slot.', 'Writes best into dp[i][j].', 'Writing straight into dp[i][j] inside the loop works too; a local keeps the line short.', 'Filling one table slot per (i, j).'),
    N(14, 'Returns the least cost for the whole stick: cuts 1 to m.', 'dp[1][m] covers the piece from 0 to n with every cut inside it.', 'A plain read of one table slot.', 'Nothing else is left to compute.', 'The end of a bottom-up interval DP.'),
  ],
  complexity: { time: 'O(m³)', space: 'O(m²)', reason: 'About m²/2 pieces, each trying up to m first cuts with constant work, plus O(m log m) for the sort; the table has (m + 2)² slots.' },
  run({ n, cuts }, t) {
    const c = stickPoints(n, cuts);
    const m = cuts.length;
    const shown: Cell[][] = c.map(() => new Array<Cell>(c.length).fill(null));
    const val = (i: number, j: number): number => (i > j ? 0 : (shown[i]?.[j] ?? 0));
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => stickPic(c, shown, cur, deps);
    t.emit('points', 2, `c = [${c.join(', ')}]: the ${S(m)} cut(s) in order, with the stick ends 0 and ${S(n)} added.`, pic(null), [['c', c.join(', ')]]);
    t.emit('m', 3, `m = ${S(m)}: the real cuts are numbers 1 to ${S(m)} in c.`, pic(null), [['m', m]]);
    t.emit('init', 4, `dp is a ${S(m + 2)} × ${S(m + 2)} table of 0s; empty ranges keep their 0.`, pic(null), [['dp', 'zeros']]);
    for (let i = m; i >= 1; i--) {
      t.emit('loop', 5, `Left cut i = ${S(i)} (at ${S(at(c, i))}).`, pic(null), [['i', i]]);
      for (let j = i; j <= m; j++) {
        t.emit('loop', 6, `Right cut j = ${S(j)}: the piece ${S(at(c, i - 1))}–${S(at(c, j + 1))}.`, pic([i, j]), [['j', j]]);
        let best = Infinity;
        t.emit('init', 7, `best = ∞ for the piece ${S(at(c, i - 1))}–${S(at(c, j + 1))}.`, pic([i, j]), [['best', '∞']]);
        const len = at(c, j + 1) - at(c, i - 1);
        for (let p = i; p <= j; p++) {
          t.emit('loop', 8, `Make the cut at ${S(at(c, p))} first (cut number ${S(p)}).`, pic([i, j]), [['p', p]]);
          const left = val(i, p - 1);
          const right = val(p + 1, j);
          const before = best;
          best = Math.min(best, len + left + right);
          t.emit('take', 9, `Length ${S(len)} + dp[${S(i)}][${S(p - 1)}] ${S(left)} + dp[${S(p + 1)}][${S(j)}] ${S(right)} = ${S(len + left + right)}; best = min(${fmt(before)}, ${S(len + left + right)}) = ${S(best)}.`, pic([i, j], [[i, p - 1], [p + 1, j]]), [['best', best]]);
        }
        const row = shown[i];
        if (row !== undefined) row[j] = best;
        t.emit('store', 11, `dp[${S(i)}][${S(j)}] = ${S(best)}.`, pic([i, j]), [['dp[i][j]', best]]);
      }
    }
    const out = val(1, m);
    t.emit('done', 14, `The cheapest order of cuts for the whole stick costs dp[1][${S(m)}] = ${S(out)}.`, pic([1, m]), [['answer', out]]);
    return out;
  },
  oracle({ n, cuts }) {
    // Try every order of the cuts, paying the length of the piece each cut lands in.
    let best = Infinity;
    const walk = (left: number[], made: number[], spent: number): void => {
      if (left.length === 0) {
        best = Math.min(best, spent);
        return;
      }
      for (const x of left) {
        const lo = Math.max(0, ...made.filter((y) => y < x));
        const hi = Math.min(n, ...made.filter((y) => y > x));
        walk(left.filter((y) => y !== x), [...made, x], spent + hi - lo);
      }
    };
    walk([...cuts], [], 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A stick of length n is marked from 0 to n, and some positions inside it must be cut. The cuts may be made in any order, and each cut costs the length of the piece it is made in. What is the least total cost to make every cut?',
    inputFormat: 'The stick length n, a whole number from 2 to 20, and 1 to 4 different cut positions, each strictly between 0 and n.',
    outputFormat: 'One whole number: the least total cost over all orders of cutting.',
    intuition: 'Sort the cuts and add the two ends. Look at one piece and the cuts inside it: whichever of them is made first costs the full piece length and splits the piece into two pieces that never affect each other again. So the best cost of a piece is its length plus the best first-cut choice — the same question on two smaller ranges of cuts.',
    bruteForce: 'Recursion over a range of sorted cuts (i, j): try each cut as the first one and add the costs of the two sides. Correct, but the same ranges are re-solved many times — 3ᵐ calls.',
    optimal: 'Fill dp[i][j] = least cost for cuts i..j with i going down and j going up, dp[i][j] = c[j + 1] − c[i − 1] + min over p of dp[i][p − 1] + dp[p + 1][j], empty ranges 0. O(m³) time, O(m²) memory.',
    edgeCases: ['A single cut always costs exactly n, whatever its position.', 'Cuts given out of order must be sorted first, or the ranges stop meaning pieces.', 'Evenly spread cuts are cheapest when the middle one is made first.'],
    mistakes: ['Forgetting to sort the cuts, so c[i − 1]..c[j + 1] is not really the piece.', 'Forgetting to add 0 and n as ends, so the outer pieces have no length.', 'Using the cut positions themselves as table indices, which makes the table n × n instead of m × m.', 'Filling i upwards, so dp[p + 1][j] is read before it is known.'],
    hints: ['After the first cut in a piece, do the two halves affect each other?', 'How can a piece be named using only cut numbers, if the ends 0 and n are added?', 'Which cut of a piece should you try first — and how many choices are there?'],
    interview: 'Recognise matrix-chain style interval DP: sort, add sentinels 0 and n, define f(i, j) over cut indices, try each cut as the first, cost = piece length + both sides. Walk recursion → memo → table and give O(m³) time, independent of n.',
  },
  examples: [
    { name: 'Unsorted cuts', raw: { n: '10', cuts: '6, 2, 5' }, why: 'After sorting, c = [0, 2, 5, 6, 10]. Cutting at 5 first (10), then 2 (5) and 6 (5) costs 20; f(2, 2) is needed both after cutting at 2 and after cutting at 6, so the memo answers it the second time.' },
    { name: 'Middle first', raw: { n: '12', cuts: '3, 6, 9' }, why: 'Cutting at 6 first costs 12, then each half of length 6 needs one cut of 6: 24. Starting at 3 would cost 27.' },
    { name: 'One cut', raw: { n: '9', cuts: '4' }, why: 'A single cut always costs the whole length: 9.' },
    { name: 'Shortest stick', raw: { n: '2', cuts: '1' }, why: 'The only possible cut costs 2.' },
  ],
  generate: (rand) => randomStick(rand),
};

// ───────────────────────────── 476 Evaluate a boolean expression to true ─────────────────────────────

interface Expr {
  readonly expr: string;
}

const MAX_EXPR = 9;

/** Random T/F operands (1 to 5) joined by random operators. */
function randomExpr(rand: () => number): string {
  const m = randInt(rand, 1, (MAX_EXPR + 1) / 2);
  const parts: string[] = [];
  for (let a = 0; a < m; a++) {
    if (a > 0) parts.push('&|^'[randInt(rand, 0, 2)] ?? '&');
    parts.push(rand() < 0.5 ? 'T' : 'F');
  }
  return parts.join('');
}

/** How many true groupings one operator makes from the counts of its two sides. */
function trueWays(op: string, lt: number, lf: number, rt: number, rf: number): number {
  if (op === '&') return lt * rt;
  if (op === '|') return lt * rt + lt * rf + lf * rt;
  return lt * rf + lf * rt;
}

const opRule = (op: string): string =>
  op === '&' ? 'both sides true' : op === '|' ? 'at least one side true' : 'exactly one side true';

type Pair = readonly [number, number];

/** The table over operand numbers a ≤ b (operand a sits at character 2a). Each cell shows its true and false counts. */
function boolPic(expr: string, table: ReadonlyArray<ReadonlyArray<Pair | null>>, cur: Pos | null, deps: ReadonlyArray<Pos> = []): Viz {
  const m = (expr.length + 1) / 2;
  const idx = Array.from({ length: m }, (_, a) => a);
  return boxPic(
    idx.map((a) => `${S(2 * a)}: ${expr[2 * a] ?? ''}`),
    idx.map((b) => `to ${S(2 * b)}`),
    idx.map((a) => idx.map((b) => {
      const p = table[a]?.[b] ?? null;
      return b < a || p === null ? '' : `T${S(p[0])} F${S(p[1])}`;
    })),
    cur === null ? null : [cur[0] / 2, cur[1] / 2],
    deps.map((d) => [d[0] / 2, d[1] / 2] as const),
  );
}

const boolHeader = N(
  1,
  'Declares solve, which takes the expression of T, F and operators.',
  'The number of true groupings depends only on the symbols and their order.',
  'The input object is destructured so the string can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Interval DP over an expression, the matrix-chain pattern.',
);
const boolBase = (line: number): LineNote[] => [
  N(line, 'Checks whether the range is a single operand.', 'One T or F cannot be grouped any further, so the recursion stops.', 'i === j means the range starts and ends on the same character.', 'Operands sit at even positions, so i and j are always even here.', 'The base case of an interval recursion.'),
  N(line + 1, 'Returns [1, 0] for T and [0, 1] for F.', 'A lone T is true in exactly one way and false in none; F is the other way round.', 'A conditional expression on the character.', 'Returning both counts at once saves a second recursion for "false".', 'Base cases that return a small tuple of counts.'),
];
const boolLoop = (line: number): LineNote =>
  N(line, 'Tries every operator k inside the range as the one applied last.', 'Every full grouping has exactly one outermost operator, so this splits all groupings without overlap.', 'k starts one after i and jumps by 2, so it only lands on operators.', 'Stepping by 1 would also land on operands, which cannot split anything.', 'Interval DP: choose the split point, solve both sides.');
const boolLeft = (line: number, how: string): LineNote =>
  N(line, 'Gets the true and false counts of the left side, i to k − 1.', 'The outermost operator combines whatever its two sides evaluate to.', how, 'Asking for both counts in one call halves the number of calls.', 'Combining the answers of two independent sub-ranges.');
const boolRight = (line: number, how: string): LineNote =>
  N(line, 'Gets the true and false counts of the right side, k + 1 to j.', 'The right side is grouped independently of the left one.', how, 'Asking for both counts in one call halves the number of calls.', 'Combining the answers of two independent sub-ranges.');
const boolYes = (line: number, target: string): LineNote =>
  N(line, `Adds the groupings that make this split true to ${target}.`, '& needs both sides true; | needs at least one true side; ^ needs exactly one true side.', 'Multiplies the counts of matching sides, because every left grouping pairs with every right one.', 'Counting true outcomes directly avoids listing every grouping.', 'Counting combinations with the product rule.');
const boolAll = (line: number, target: string): LineNote =>
  N(line, `Adds every grouping of this split, true or false, to ${target}.`, 'The false count is then "all minus true", with no extra rules for each operator.', 'Total left groupings times total right groupings.', 'Working out the false count per operator works too but repeats the case analysis.', 'Counting the complement instead of each case.');

const BOOL_LINE = "expr[k] === '&' ? lt * rt : expr[k] === '|' ? lt * rt + lt * rf + lf * rt : lt * rf + lf * rt";

const boolBrute: Approach<Expr, number> = {
  key: 'brute',
  name: 'Plain recursion: choose the last operator',
  idea: 'f(i, j) returns two counts for the range i..j: how many groupings make it true and how many make it false. The operator applied last splits the range in two, and its rule combines the counts of the sides. Correct, but the same ranges are solved many times: five operands make 81 calls.',
  listing: `function solve({ expr }) {
  const f = (i, j) => {
    if (i === j) {
      return expr[i] === 'T' ? [1, 0] : [0, 1];
    }
    let yes = 0, all = 0;
    for (let k = i + 1; k < j; k += 2) {
      const [lt, lf] = f(i, k - 1);
      const [rt, rf] = f(k + 1, j);
      yes += ${BOOL_LINE};
      all += (lt + lf) * (rt + rf);
    }
    return [yes, all - yes];
  };
  return f(0, expr.length - 1)[0];
}`,
  syntaxLines: [5, 12, 14, 16],
  notes: [
    boolHeader,
    N(2, 'Defines f(i, j): the [true, false] counts of groupings for characters i to j.', 'Both counts are needed, because an operator’s result depends on whether each side is true or false.', 'An arrow function of two positions that calls itself by name.', 'Two functions, or a third "want true?" argument, also work but make twice the calls.', 'Interval recursion that returns a small tuple.'),
    ...boolBase(3),
    N(6, 'Starts the true count and the total count at 0.', 'Both are sums over the possible last operators.', 'One let line declares both running sums.', 'Keeping a false count instead of a total works the same way.', 'Running sums over a set of choices.'),
    boolLoop(7),
    boolLeft(8, 'A recursive call, unpacked into lt (true) and lf (false).'),
    boolRight(9, 'A recursive call, unpacked into rt (true) and rf (false).'),
    boolYes(10, 'yes'),
    boolAll(11, 'all'),
    N(13, 'Returns [true count, false count] for this range.', 'The caller combines these counts with its own operator.', 'The false count is all − yes.', 'Nothing is stored, so the same range is solved again by other branches.', 'The end of a recursive call that combines its options.'),
    N(15, 'Asks for the whole expression and keeps only its true count.', 'The question asks how many groupings make the whole thing true.', 'One call on 0..length − 1, then [0] picks the true count.', 'The original asks for the count modulo 1,000,000,007; Odyssey’s limits keep it far below that, so no modulus is applied.', 'Kicking off an interval recursion on the full range.'),
  ],
  complexity: { time: 'O(3ᵐ)', space: 'O(m)', reason: 'Every range tries every last operator and recurses on both sides, so the calls grow like 3ᵐ for m operands (81 for five); the stack is at most m deep.' },
  run({ expr }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define f(i, j): how many groupings of characters i..j are true and how many are false. "${expr}" has ${S((expr.length + 1) / 2)} operand(s).`, calls.pic(), [['length', expr.length]]);
    const go = (i: number, j: number): Pair => {
      const part = expr.slice(i, j + 1);
      calls.enter(`f(${S(i)}, ${S(j)}) ${part}`);
      t.emit('call', 3, i === j ? `f(${S(i)}, ${S(j)}) is called on the single operand ${part}.` : `f(${S(i)}, ${S(j)}) is called on "${part}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i === j) {
        const v: Pair = expr[i] === 'T' ? [1, 0] : [0, 1];
        calls.settle(`T${S(v[0])} F${S(v[1])}`);
        t.emit('base', 4, `${part} on its own is ${part === 'T' ? 'true in one way' : 'false in one way'}: [${S(v[0])}, ${S(v[1])}].`, calls.pic(), [['returns', `[${S(v[0])}, ${S(v[1])}]`]]);
        calls.pop();
        return v;
      }
      let yes = 0;
      let all = 0;
      t.emit('init', 6, `yes = 0 and all = 0 for "${part}".`, calls.pic(), [['yes', 0], ['all', 0]]);
      for (let k = i + 1; k < j; k += 2) {
        const op = expr[k] ?? '&';
        t.emit('loop', 7, `Apply the ${op} at position ${S(k)} last: "${expr.slice(i, k)}" ${op} "${expr.slice(k + 1, j + 1)}".`, calls.pic(), [['k', k]]);
        const [lt, lf] = go(i, k - 1);
        t.emit('left', 8, `Left side "${expr.slice(i, k)}": ${S(lt)} true, ${S(lf)} false.`, calls.pic(), [['lt', lt], ['lf', lf]]);
        const [rt, rf] = go(k + 1, j);
        t.emit('right', 9, `Right side "${expr.slice(k + 1, j + 1)}": ${S(rt)} true, ${S(rf)} false.`, calls.pic(), [['rt', rt], ['rf', rf]]);
        const add = trueWays(op, lt, lf, rt, rf);
        yes += add;
        t.emit('yes', 10, `${op} is true when ${opRule(op)}: ${S(add)} way(s); yes = ${S(yes)}.`, calls.pic(), [['yes', yes]]);
        all += (lt + lf) * (rt + rf);
        t.emit('all', 11, `${S(lt + lf)} × ${S(rt + rf)} = ${S((lt + lf) * (rt + rf))} grouping(s) in this split; all = ${S(all)}.`, calls.pic(), [['all', all]]);
      }
      calls.settle(`T${S(yes)} F${S(all - yes)}`);
      t.emit('return', 13, `f(${S(i)}, ${S(j)}) returns [${S(yes)}, ${S(all - yes)}].`, calls.pic(), [['returns', `[${S(yes)}, ${S(all - yes)}]`]]);
      calls.pop();
      return [yes, all - yes];
    };
    const [out] = go(0, expr.length - 1);
    calls.finish(S(out));
    t.emit('answer', 15, `${S(out)} grouping(s) make the whole expression true (${S(calls.size)} calls in all).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const boolMemo: Approach<Expr, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with the [true, false] pair of each range stored the first time it is found. There are about m²/2 ranges and each tries up to m last operators, so the work drops to O(m³); the table takes O(m²).',
  listing: `function solve({ expr }) {
  const memo = [...expr].map(() => new Array(expr.length).fill(null));
  const f = (i, j) => {
    if (i === j) {
      return expr[i] === 'T' ? [1, 0] : [0, 1];
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    let yes = 0, all = 0;
    for (let k = i + 1; k < j; k += 2) {
      const [lt, lf] = f(i, k - 1);
      const [rt, rf] = f(k + 1, j);
      yes += ${BOOL_LINE};
      all += (lt + lf) * (rt + rf);
    }
    memo[i][j] = [yes, all - yes];
    return memo[i][j];
  };
  return f(0, expr.length - 1)[0];
}`,
  syntaxLines: [6, 9, 16, 19, 21],
  notes: [
    boolHeader,
    N(2, 'Creates the memo: one slot per pair of positions, null meaning "not worked out yet".', 'Each range has one [true, false] pair, so it only needs computing once.', 'Builds a fresh row of length slots for every character of the expression.', 'Only even positions are used; a table over operand numbers would be smaller but needs index arithmetic.', 'Memoisation over a two-part state.'),
    memoDefine(3, 'f(i, j)'),
    ...boolBase(4),
    memoLook(7, 'the range (i, j)'),
    memoHit(8),
    N(10, 'Starts the true count and the total count at 0.', 'Both are sums over the possible last operators.', 'One let line declares both running sums.', 'Keeping a false count instead of a total works the same way.', 'Running sums over a set of choices.'),
    boolLoop(11),
    boolLeft(12, 'A call that is often a memo hit now, unpacked into lt and lf.'),
    boolRight(13, 'A call that is often a memo hit now, unpacked into rt and rf.'),
    boolYes(14, 'yes'),
    boolAll(15, 'all'),
    memoStore(17),
    memoRet(18),
    N(20, 'Asks for the whole expression and keeps only its true count.', 'The question asks how many groupings make the whole thing true.', 'One call on 0..length − 1, then [0] picks the true count.', 'The original asks for the count modulo 1,000,000,007; Odyssey’s limits keep it far below that, so no modulus is applied.', 'Kicking off a memoised interval recursion.'),
  ].sort(byLine),
  complexity: { time: 'O(m³)', space: 'O(m²)', reason: 'About m²/2 ranges are each solved once, trying up to m last operators with constant work; the memo holds a slot per pair of positions.' },
  run({ expr }, t) {
    const m = (expr.length + 1) / 2;
    const memo: (Pair | null)[][] = Array.from({ length: m }, () => new Array<Pair | null>(m).fill(null));
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boolPic(expr, memo, cur, deps);
    const put = (i: number, j: number, v: Pair): void => {
      const row = memo[i / 2];
      if (row !== undefined) row[j / 2] = v;
    };
    t.emit('memo', 2, `The memo has a slot for every range; the picture shows the ${S(m)} operand(s) by position.`, pic(null), [['memo', 'empty']]);
    t.emit('define', 3, 'Define f(i, j), which reads and fills the memo.', pic(null), [['length', expr.length]]);
    const go = (i: number, j: number): Pair => {
      const part = expr.slice(i, j + 1);
      t.emit('call', 4, i === j ? `f(${S(i)}, ${S(j)}) is called on the single operand ${part}.` : `f(${S(i)}, ${S(j)}) is called on "${part}".`, pic([i, j]), [['i', i], ['j', j]]);
      if (i === j) {
        const v: Pair = expr[i] === 'T' ? [1, 0] : [0, 1];
        t.emit('base', 5, `${part} on its own is ${part === 'T' ? 'true in one way' : 'false in one way'}: [${S(v[0])}, ${S(v[1])}].`, pic([i, j]), [['returns', `[${S(v[0])}, ${S(v[1])}]`]]);
        return v;
      }
      const known = memo[i / 2]?.[j / 2] ?? null;
      t.emit('memo?', 7, known === null ? `f(${S(i)}, ${S(j)}) is not in the memo yet, so work it out.` : `f(${S(i)}, ${S(j)}) is already in the memo: [${S(known[0])}, ${S(known[1])}].`, pic([i, j]), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored [${S(known[0])}, ${S(known[1])}] without any further calls.`, pic([i, j]), [['returns', `[${S(known[0])}, ${S(known[1])}]`]]);
        return known;
      }
      let yes = 0;
      let all = 0;
      t.emit('init', 10, `yes = 0 and all = 0 for "${part}".`, pic([i, j]), [['yes', 0], ['all', 0]]);
      for (let k = i + 1; k < j; k += 2) {
        const op = expr[k] ?? '&';
        t.emit('loop', 11, `Apply the ${op} at position ${S(k)} last: "${expr.slice(i, k)}" ${op} "${expr.slice(k + 1, j + 1)}".`, pic([i, j]), [['k', k]]);
        const [lt, lf] = go(i, k - 1);
        t.emit('left', 12, `Left side "${expr.slice(i, k)}": ${S(lt)} true, ${S(lf)} false.`, pic([i, j], [[i, k - 1]]), [['lt', lt], ['lf', lf]]);
        const [rt, rf] = go(k + 1, j);
        t.emit('right', 13, `Right side "${expr.slice(k + 1, j + 1)}": ${S(rt)} true, ${S(rf)} false.`, pic([i, j], [[i, k - 1], [k + 1, j]]), [['rt', rt], ['rf', rf]]);
        const add = trueWays(op, lt, lf, rt, rf);
        yes += add;
        t.emit('yes', 14, `${op} is true when ${opRule(op)}: ${S(add)} way(s); yes = ${S(yes)}.`, pic([i, j], [[i, k - 1], [k + 1, j]]), [['yes', yes]]);
        all += (lt + lf) * (rt + rf);
        t.emit('all', 15, `${S(lt + lf)} × ${S(rt + rf)} = ${S((lt + lf) * (rt + rf))} grouping(s) in this split; all = ${S(all)}.`, pic([i, j], [[i, k - 1], [k + 1, j]]), [['all', all]]);
      }
      const v: Pair = [yes, all - yes];
      put(i, j, v);
      t.emit('store', 17, `Store f(${S(i)}, ${S(j)}) = [${S(yes)}, ${S(all - yes)}] in the memo.`, pic([i, j]), [['stored', `[${S(yes)}, ${S(all - yes)}]`]]);
      t.emit('return', 18, `f(${S(i)}, ${S(j)}) returns [${S(yes)}, ${S(all - yes)}].`, pic([i, j]), [['returns', `[${S(yes)}, ${S(all - yes)}]`]]);
      return v;
    };
    const [out] = go(0, expr.length - 1);
    t.emit('answer', 20, `${S(out)} grouping(s) make the whole expression true.`, pic([0, expr.length - 1]), [['answer', out]]);
    return out;
  },
};

export const booleanExpressionWays: AlgorithmDef<Expr, number> = {
  id: 'boolean-expression-ways',
  title: 'Evaluate a boolean expression to true: count the groupings',
  source: credit(350, 'Different Ways to Evaluate a Boolean Expression', 476, 'different-ways-to-evaluate-a-boolean-expression'),
  family: 'dp',
  catalogueIds: ['t0350'],
  fields: [{ name: 'expr', label: 'Expression', hint: 'T and F joined by &, | or ^, for example F^T|T. 1 to 5 operands.' }],
  limits: '1 to 5 operands (an expression of at most 9 characters). (The original allows expressions up to 100 characters and asks for the count modulo 1,000,000,007; Odyssey stops at 5 operands because the plain recursion makes 3ᵐ calls — 81 calls and about 390 steps for five operands. With 5 operands there are at most 14 groupings, so the modulus never changes the answer and is left out.)',
  parse(raw) {
    const w = word(raw['expr'], 'expr', { min: 1, max: MAX_EXPR, alphabet: /^[TF]([&|^][TF])*$/, describe: 'T and F alternating with the operators &, | and ^ (starting and ending with T or F)' });
    return w.ok ? { ok: true, input: { expr: w.input } } : w;
  },
  optimalName: 'Bottom-up true and false tables over ranges',
  approaches: [boolBrute, boolMemo],
  listing: `function solve({ expr }) {
  const n = expr.length;
  const T = [...expr].map(() => new Array(n).fill(0));
  const F = [...expr].map(() => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i -= 2) {
    T[i][i] = expr[i] === 'T' ? 1 : 0;
    F[i][i] = expr[i] === 'F' ? 1 : 0;
    for (let j = i + 2; j < n; j += 2) {
      for (let k = i + 1; k < j; k += 2) {
        const lt = T[i][k - 1], lf = F[i][k - 1], rt = T[k + 1][j], rf = F[k + 1][j];
        const yes = ${BOOL_LINE};
        T[i][j] += yes;
        F[i][j] += (lt + lf) * (rt + rf) - yes;
      }
    }
  }
  return T[0][n - 1];
}`,
  syntaxLines: [14, 15, 16, 18],
  notes: [
    boolHeader,
    N(2, 'Names the length of the expression n.', 'Operands sit at the even positions 0, 2, …, n − 1.', 'Reads expr.length once.', 'Writing expr.length each time works but is longer to read.', 'Naming a length that is used several times.'),
    N(3, 'Creates T: T[i][j] will count the groupings of i..j that are true.', 'Each range needs its true count, read later by longer ranges.', 'An n × n table of 0s, with a fresh row per character.', 'Array(n).fill(row) would share one row between all characters — a classic bug.', 'Tabulating an interval recurrence.'),
    N(4, 'Creates F: F[i][j] will count the groupings of i..j that are false.', 'Operators need both counts of each side, so false counts are kept too.', 'A second n × n table of 0s.', 'One table of pairs works too; two tables keep each read short.', 'Tabulating two linked interval recurrences.'),
    N(5, 'Visits the left operand i from the last one back to the first.', 'T[i][j] reads row k + 1 > i, so later rows must be finished first.', 'A loop that starts at n − 1 and steps back by 2, landing only on operands.', 'Looping over range lengths from short to long is the other common order.', 'Bottom-up interval DP.'),
    N(6, 'Sets the true count of the single operand at i.', 'A lone T is true in one way; a lone F in none.', 'A conditional expression on the character.', 'This is the recursion’s base case written into the table.', 'Seeding the diagonal of an interval table.'),
    N(7, 'Sets the false count of the single operand at i.', 'A lone F is false in one way; a lone T in none.', 'A conditional expression on the character.', 'This is the other half of the base case pair.', 'Seeding the diagonal of an interval table.'),
    N(8, 'Visits the right operand j from i + 2 to the end.', 'T[i][j] reads T[i][k − 1] with k − 1 < j, so shorter ranges on this row come first.', 'A loop that steps by 2, landing only on operands.', 'Starting at i + 2 skips the single operand, which is already set.', 'Bottom-up interval DP.'),
    boolLoop(9),
    N(10, 'Reads the four counts of the two sides from the tables.', 'Left is i..k − 1 and right is k + 1..j; both are already finished.', 'Four table reads into short names.', 'Writing the table reads inline would make the next line very long.', 'Reading finished sub-answers in an interval DP.'),
    boolYes(11, 'the count for this split'),
    N(12, 'Adds this split’s true groupings to T[i][j].', 'Different last operators give different groupings, so their counts add up.', 'A += on the table slot.', 'Summing into a local and storing once works too.', 'Summing counts over disjoint cases.'),
    N(13, 'Adds this split’s false groupings to F[i][j].', 'Every grouping of the split is either true or false, so false = all − true.', 'Total left × total right, minus the true count just found.', 'Writing a false rule per operator works too but repeats the case analysis.', 'Counting the complement instead of each case.'),
    N(17, 'Returns the true count for the whole expression.', 'The question asks how many groupings make the whole thing true.', 'Reads T[0][n − 1].', 'The original asks for the count modulo 1,000,000,007; Odyssey’s limits keep it far below that, so no modulus is applied.', 'The end of a bottom-up interval DP.'),
  ],
  complexity: { time: 'O(m³)', space: 'O(n²)', reason: 'About m²/2 ranges of operands, each trying up to m last operators with constant work; the two tables have n × n slots (n = 2m − 1 characters).' },
  run({ expr }, t) {
    const n = expr.length;
    const m = (n + 1) / 2;
    const table: (Pair | null)[][] = Array.from({ length: m }, () => new Array<Pair | null>(m).fill(null));
    const get = (i: number, j: number): Pair => table[i / 2]?.[j / 2] ?? [0, 0];
    const put = (i: number, j: number, v: Pair): void => {
      const row = table[i / 2];
      if (row !== undefined) row[j / 2] = v;
    };
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boolPic(expr, table, cur, deps);
    t.emit('n', 2, `n = ${S(n)}: "${expr}" has ${S(m)} operand(s) at the even positions.`, pic(null), [['n', n]]);
    t.emit('init', 3, 'T starts as a table of 0s: no true groupings are known yet.', pic(null), [['T', 'zeros']]);
    t.emit('init', 4, 'F starts as a table of 0s: no false groupings are known yet.', pic(null), [['F', 'zeros']]);
    for (let i = n - 1; i >= 0; i -= 2) {
      t.emit('loop', 5, `Left operand i = ${S(i)} (${expr[i] ?? ''}).`, pic(null), [['i', i]]);
      const isT = expr[i] === 'T';
      put(i, i, [isT ? 1 : 0, 0]);
      t.emit('base', 6, `T[${S(i)}][${S(i)}] = ${isT ? '1: a lone T is true' : '0: a lone F is never true'}.`, pic([i, i]), [['T[i][i]', isT ? 1 : 0]]);
      put(i, i, [isT ? 1 : 0, isT ? 0 : 1]);
      t.emit('base', 7, `F[${S(i)}][${S(i)}] = ${isT ? '0: a lone T is never false' : '1: a lone F is false'}.`, pic([i, i]), [['F[i][i]', isT ? 0 : 1]]);
      for (let j = i + 2; j < n; j += 2) {
        t.emit('loop', 8, `Range ${S(i)}..${S(j)}: "${expr.slice(i, j + 1)}".`, pic([i, j]), [['j', j]]);
        put(i, j, [0, 0]);
        for (let k = i + 1; k < j; k += 2) {
          const op = expr[k] ?? '&';
          t.emit('loop', 9, `Apply the ${op} at position ${S(k)} last: "${expr.slice(i, k)}" ${op} "${expr.slice(k + 1, j + 1)}".`, pic([i, j]), [['k', k]]);
          const [lt, lf] = get(i, k - 1);
          const [rt, rf] = get(k + 1, j);
          const deps: Pos[] = [[i, k - 1], [k + 1, j]];
          t.emit('read', 10, `Left "${expr.slice(i, k)}": ${S(lt)} true, ${S(lf)} false. Right "${expr.slice(k + 1, j + 1)}": ${S(rt)} true, ${S(rf)} false.`, pic([i, j], deps), [['lt', lt], ['lf', lf], ['rt', rt], ['rf', rf]]);
          const yes = trueWays(op, lt, lf, rt, rf);
          t.emit('yes', 11, `${op} is true when ${opRule(op)}: ${S(yes)} way(s).`, pic([i, j], deps), [['yes', yes]]);
          const [ct, cf] = get(i, j);
          put(i, j, [ct + yes, cf]);
          t.emit('T', 12, `T[${S(i)}][${S(j)}] = ${S(ct)} + ${S(yes)} = ${S(ct + yes)}.`, pic([i, j], deps), [['T[i][j]', ct + yes]]);
          const no = (lt + lf) * (rt + rf) - yes;
          put(i, j, [ct + yes, cf + no]);
          t.emit('F', 13, `F[${S(i)}][${S(j)}] = ${S(cf)} + (${S(lt + lf)} × ${S(rt + rf)} − ${S(yes)}) = ${S(cf + no)}.`, pic([i, j], deps), [['F[i][j]', cf + no]]);
        }
      }
    }
    const out = get(0, n - 1)[0];
    t.emit('done', 17, `T[0][${S(n - 1)}] = ${S(out)}: that many groupings make the whole expression true.`, pic([0, n - 1]), [['answer', out]]);
    return out;
  },
  oracle({ expr }) {
    // List the value of every full grouping explicitly and count the true ones.
    const values = (e: string): boolean[] => {
      if (e.length === 1) return [e === 'T'];
      const out: boolean[] = [];
      for (let k = 1; k < e.length; k += 2) {
        for (const a of values(e.slice(0, k))) {
          for (const b of values(e.slice(k + 1))) {
            const op = e[k];
            out.push(op === '&' ? a && b : op === '|' ? a || b : a !== b);
          }
        }
      }
      return out;
    };
    return values(expr).filter((v) => v).length;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'An expression is made of the values T (true) and F (false) joined by the operators & (and), | (or) and ^ (exclusive or). Brackets can be added in many ways so that every operator is applied to exactly two sides. In how many of these complete groupings does the whole expression come out true? (The original asks for the count modulo 1,000,000,007.)',
    inputFormat: 'One string of 1 to 9 characters: T or F, then operator and T or F, alternating — 1 to 5 operands.',
    outputFormat: 'One whole number: how many groupings make the expression true.',
    intuition: 'In any grouping, one operator is applied last; it splits the expression into a left part and a right part that are grouped on their own. If the number of true and false groupings of each side is known, the operator’s rule says how many combined groupings are true. So every range needs two counts, true and false, and each range is the same question again.',
    bruteForce: 'Recursion over a range of characters: try every operator as the last one, get [true, false] counts for both sides, and combine them. Correct, but the same ranges are re-solved many times — 3ᵐ calls.',
    optimal: 'Fill tables T[i][j] and F[i][j] for every range of operands with i going down and j going up: for each last operator k, add the true combinations of the sides to T and the rest to F. O(m³) time, O(m²) memory.',
    edgeCases: ['A single operand: T gives 1 and F gives 0, with no grouping needed.', 'An expression that can never be true, such as F&T: the answer is 0.', 'All groupings true, as in T&T&T&T: the answer is the total number of groupings (5 for four operands).'],
    mistakes: ['Counting only true groupings: | and ^ also need to know how many ways a side is false.', 'Stepping the split point by 1, so it lands on operands as well as operators.', 'Forgetting that a lone F still has one false grouping, which zeroes out every | and ^ count.', 'Taking the modulus after subtracting (all − yes) without adding the modulus back first, which can go negative.'],
    hints: ['In a fully bracketed expression, which operator is applied last?', 'To count true results of A ^ B, what do you need to know about A and B?', 'If you know how many groupings a side has in total and how many are true, how many are false?'],
    interview: 'Recognise interval DP like matrix-chain: f(i, j) returns [true, false] counts, the last operator k splits the range, and & / | / ^ each have a product rule. Walk recursion → memo → tables, give O(m³), and mention the modulus (and BigInt or careful multiplication in JavaScript for long expressions).',
  },
  examples: [
    { name: 'Four operands', raw: { expr: 'F|T^T&F' }, why: 'Of the 5 groupings, 2 come out true. The range T&F (positions 4..6) is needed both when | and when ^ is applied last, so the memo answers it the second time.' },
    { name: 'Never true', raw: { expr: 'F&T' }, why: 'There is only one grouping and F & T is false, so the answer is 0.' },
    { name: 'Always true', raw: { expr: 'T&T&T&T' }, why: 'Every one of the 5 groupings is true, so the answer is 5.' },
    { name: 'Single operand', raw: { expr: 'T' }, why: 'A lone T needs no grouping and is true in exactly one way.' },
  ],
  generate: (rand) => ({ expr: randomExpr(rand) }),
};

export const DP_HARD_2 = [palindromePartitioningII, partitionArrayMaxSum, minCostCutStick, booleanExpressionWays] as const;
