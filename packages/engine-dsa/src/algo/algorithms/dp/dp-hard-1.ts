import { err, intList, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at } from './dp-1.js';

/**
 * Harder DP problems of the Odyssey Sheet, positions 467–472: edit distance, wildcard matching,
 * word break and counting palindromic subsequences (DP on strings), then matrix chain
 * multiplication and burst balloons (partition DP). Each one climbs the usual ladder: plain
 * recursion with its call tree (brute), the same recursion with a memo table (better), then a
 * bottom-up table, with only the rows still needed where that saving exists (optimal). Inputs are
 * kept tiny so the plain recursion stays short enough to step through; each `limits` says where.
 */

const S = String;
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];
/** A table slot as the pictures show it: null is "not worked out yet". */
type Slot = string | null;

const tf = (b: boolean): string => (b ? 'T' : 'F');
const ch = (s: string, i: number): string => s.charAt(i);

/**
 * A two-dimensional DP table. `cur` is the slot being worked out, `deps` the slots it reads, and
 * rows before `forgotBelow` or after `forgotAbove` are drawn as forgotten (a rolling-row loop no
 * longer keeps them).
 */
function boardPic(
  rows: ReadonlyArray<string>,
  cols: ReadonlyArray<string>,
  table: ReadonlyArray<ReadonlyArray<Slot>>,
  cur: Pos | null,
  deps: ReadonlyArray<Pos> = [],
  depsLabel = 'smaller answers read to compute it',
  forgotBelow = -1,
  forgotAbove = Infinity,
): Viz {
  return gridViz(
    table.map((r) => r.map((v) => v ?? '')),
    {
      rowLabels: [...rows],
      colLabels: [...cols],
      tones: table.map((r, i) =>
        r.map((v, j): Tone => (cur !== null && cur[0] === i && cur[1] === j ? 'on' : v === null ? 'muted' : i < forgotBelow || i > forgotAbove ? 'off' : 'done')),
      ),
      current: cur,
      deps: [...deps],
      depsLabel,
    },
  );
}

const emptyBoard = (r: number, c: number): Slot[][] => Array.from({ length: r }, () => new Array<Slot>(c).fill(null));
const put = (table: Slot[][], i: number, j: number, v: string): void => {
  const row = table[i];
  if (row !== undefined) row[j] = v;
};
/** Prefix labels for a string: row/column 0 is the empty prefix, k is "up to letter k". */
const prefixLabels = (s: string): string[] => ['∅', ...s.split('').map((c, k) => `${S(k + 1)} ${c}`)];

const lowerWord = (raw: string | undefined, field: string, min: number, max: number): Parsed<string> =>
  word(raw, field, { min, max, alphabet: min === 0 ? /^[a-z]*$/ : /^[a-z]+$/, describe: 'lowercase letters a to z' });

const randWord = (rand: () => number, len: number, letters: string): string =>
  Array.from({ length: len }, () => letters.charAt(randInt(rand, 0, letters.length - 1))).join('');

// ───────────────────────────── 467 Edit distance ─────────────────────────────

interface Edit {
  readonly start: string;
  readonly target: string;
}

const editHeader = N(
  1,
  'Declares solve, which takes the start word and the target word.',
  'The fewest edits depend only on the two words and the order of their letters.',
  'The input object is destructured so both words can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any DP that compares two strings prefix by prefix.',
);

const editBaseNotes = (o: number): LineNote[] => [
  N(3 + o, 'Checks whether the start prefix has run out.', 'With no start letters left, the only way to reach the target prefix is to insert all of it.', 'A strict comparison of i, the start prefix length, with zero.', 'Checking i before j means ed(0, 0) lands here and correctly returns 0.', 'The base case of a two-string recursion that walks back to the empty prefix.'),
  N(4 + o, 'Returns j: one insertion for every target letter still needed.', 'An empty word becomes a j-letter word with exactly j insertions and no fewer.', 'An early return of the target prefix length.', 'No cheaper way exists: every missing letter must be created by some edit.', 'Base cases that cost one unit per leftover item.'),
  N(6 + o, 'Checks whether the target prefix has run out.', 'With no target letters left, every remaining start letter must go.', 'A strict comparison of j, the target prefix length, with zero.', 'This case cannot be folded into the line above because it returns i, not j.', 'The second base case of a recursion over two strings.'),
  N(7 + o, 'Returns i: one deletion for every start letter still left.', 'Turning an i-letter word into the empty word takes exactly i deletions.', 'An early return of the start prefix length.', 'Replacing letters cannot help here, because there is nothing to replace them with.', 'Base cases that cost one unit per leftover item.'),
];

const editBrute: Approach<Edit, number> = {
  key: 'brute',
  name: 'Plain recursion on the last letters',
  idea: 'Compare the last letter of each prefix. If they match, they cost nothing and both are dropped. If not, the last edit was an insert, a delete or a replace, so try all three and keep the cheapest. Correct, but the same pair of prefixes is reached by many paths, so the calls grow like 3^(m+n) in the worst case (94 calls for two 3-letter words with no letters in common).',
  listing: `function solve({ start, target }) {
  const ed = (i, j) => {
    if (i === 0) {
      return j;
    }
    if (j === 0) {
      return i;
    }
    if (start[i - 1] === target[j - 1]) {
      return ed(i - 1, j - 1);
    }
    const ins = ed(i, j - 1);
    const del = ed(i - 1, j);
    const rep = ed(i - 1, j - 1);
    return 1 + Math.min(ins, del, rep);
  };
  return ed(start.length, target.length);
}`,
  syntaxLines: [5, 8, 11, 16, 18],
  notes: [
    editHeader,
    N(2, 'Defines ed(i, j): the fewest edits turning the first i start letters into the first j target letters.', 'The whole answer is ed for both full words, and each value is built from shorter prefixes.', 'An arrow function that calls itself by name and reads both words from the outer scope.', 'Prefix lengths (not last indexes) make the empty prefix simply 0, with no −1 checks.', 'Top-down recursion over two strings at once.'),
    ...editBaseNotes(0),
    N(9, 'Checks whether the last letters of the two prefixes are the same.', 'A matching pair can be kept as it is, so it never needs an edit.', 'Compares start[i − 1] with target[j − 1], the last letter of each prefix.', 'Always keeping a matching pair is safe: no edit sequence does better by touching it.', 'Two-string DPs where equal characters are a free move.'),
    N(10, 'Drops both matching letters and solves the shorter prefixes.', 'The match costs nothing, so the answer is whatever the rest costs.', 'One recursive call on (i − 1, j − 1), returned as it is.', 'Trying the three edits here too would be correct but wasted work.', 'The free diagonal move of a string DP.'),
    N(12, 'Prices ending with an insert of the target letter.', 'Inserting target[j − 1] at the end satisfies the last target letter but leaves all i start letters.', 'Recursively finds ed(i, j − 1); the 1 for the insert is added on line 15.', 'Naming the three options keeps the final min readable.', 'Splitting a cost by the last operation performed.'),
    N(13, 'Prices ending with a delete of the start letter.', 'Deleting start[i − 1] removes it, leaving i − 1 start letters to match all j target letters.', 'Recursively finds ed(i − 1, j).', 'Its call tree overlaps heavily with the insert option above, which is the waste the memo removes.', 'Splitting a cost by the last operation performed.'),
    N(14, 'Prices ending with a replace of the start letter by the target letter.', 'After the replace the last letters match, so both are dropped.', 'Recursively finds ed(i − 1, j − 1).', 'This is the same call as the free match, but here it costs one edit.', 'Splitting a cost by the last operation performed.'),
    N(15, 'Returns one edit plus the cheapest of the three options.', 'Exactly one operation was spent on the last letters, whichever it was.', 'Math.min over the three prices, plus 1.', 'Adding the 1 once here, instead of in each option, keeps the three lines symmetric.', 'Minimum-cost recurrences with three choices.'),
    N(17, 'Starts the recursion on the two full words and returns its answer.', 'Turning all of start into all of target is what the question asks.', 'One call; the helper makes every other call it needs.', 'Working from the front of the words is the same idea read the other way.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(3^(m+n))', space: 'O(m + n)', reason: 'A mismatch makes three calls, so the call tree grows exponentially (94 calls for two 3-letter words with no common letters); the call stack is at most m + n deep.' },
  run({ start, target }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define ed(i, j): the fewest edits turning the first i letters of "${start}" into the first j letters of "${target}".`, calls.pic(), [['start', start], ['target', target]]);
    const name = (i: number, j: number): string => `ed(${S(i)}, ${S(j)})`;
    const go = (i: number, j: number): number => {
      calls.enter(name(i, j));
      t.emit('call', 3, i === 0 ? `${name(i, j)} is called: the start prefix is empty.` : `${name(i, j)} is called: "${start.slice(0, i)}" against "${target.slice(0, j)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i === 0) {
        calls.settle(S(j));
        t.emit('base', 4, `No start letters left, so insert the ${S(j)} target letter(s): ${name(i, j)} = ${S(j)}.`, calls.pic(), [['returns', j]]);
        calls.pop();
        return j;
      }
      t.emit('j0?', 6, j === 0 ? `The target prefix is empty, but ${S(i)} start letter(s) remain.` : `Both prefixes still have letters, so look at their last letters.`, calls.pic(), [['j', j]]);
      if (j === 0) {
        calls.settle(S(i));
        t.emit('base', 7, `Delete the ${S(i)} remaining start letter(s): ${name(i, j)} = ${S(i)}.`, calls.pic(), [['returns', i]]);
        calls.pop();
        return i;
      }
      const a = ch(start, i - 1);
      const b = ch(target, j - 1);
      t.emit('same?', 9, a === b ? `The last letters are both "${a}", so they can be kept for free.` : `The last letters differ ("${a}" and "${b}"), so one edit is needed here.`, calls.pic(), [['start[i−1]', a], ['target[j−1]', b]]);
      if (a === b) {
        const v = go(i - 1, j - 1);
        calls.settle(S(v));
        t.emit('match', 10, `Keep the "${a}" pair: ${name(i, j)} = ${name(i - 1, j - 1)} = ${S(v)}.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const ins = go(i, j - 1);
      t.emit('ins', 12, `Insert "${b}" at the end: the rest costs ${name(i, j - 1)} = ${S(ins)}.`, calls.pic(), [['ins', ins]]);
      const del = go(i - 1, j);
      t.emit('del', 13, `Delete "${a}": the rest costs ${name(i - 1, j)} = ${S(del)}.`, calls.pic(), [['ins', ins], ['del', del]]);
      const rep = go(i - 1, j - 1);
      t.emit('rep', 14, `Replace "${a}" with "${b}": the rest costs ${name(i - 1, j - 1)} = ${S(rep)}.`, calls.pic(), [['ins', ins], ['del', del], ['rep', rep]]);
      const out = 1 + Math.min(ins, del, rep);
      calls.settle(S(out));
      t.emit('return', 15, `${name(i, j)} = 1 + min(${S(ins)}, ${S(del)}, ${S(rep)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      calls.pop();
      return out;
    };
    const out = go(start.length, target.length);
    calls.finish(S(out));
    t.emit('answer', 17, `"${start}" becomes "${target}" with ${S(out)} edit(s) at the least, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const editMemo: Approach<Edit, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but each ed(i, j) is written into an (m + 1) × (n + 1) memo the first time it is found and read back after that. Every pair of prefixes is solved once, so the work drops to O(m·n), while the memo and the call stack take O(m·n) and O(m + n) memory.',
  listing: `function solve({ start, target }) {
  const memo = Array.from({ length: start.length + 1 }, () => new Array(target.length + 1).fill(-1));
  const ed = (i, j) => {
    if (i === 0) {
      return j;
    }
    if (j === 0) {
      return i;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    if (start[i - 1] === target[j - 1]) {
      memo[i][j] = ed(i - 1, j - 1);
    } else {
      memo[i][j] = 1 + Math.min(ed(i, j - 1), ed(i - 1, j), ed(i - 1, j - 1));
    }
    return memo[i][j];
  };
  return ed(start.length, target.length);
}`,
  syntaxLines: [6, 9, 12, 15, 17, 19, 21],
  notes: [
    editHeader,
    N(2, 'Creates the memo: one row per start prefix and one column per target prefix, all −1.', 'Remembered answers do not have to be recomputed by later calls.', 'Array.from builds m + 1 separate rows, each filled with −1 meaning "not worked out yet".', 'new Array(m + 1).fill(row) would share one row between all of them, a classic bug.', 'Memoisation of a recursion with two arguments.'),
    N(3, 'Defines ed(i, j), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    ...editBaseNotes(1),
    N(10, 'Checks whether ed(i, j) has already been worked out.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 marker; a real answer is never negative.', 'A Map keyed by "i,j" would read the same way but costs a string per call.', 'The cache look-up that comes before any real work.'),
    N(11, 'Returns the stored answer for this pair of prefixes.', 'This is the step that turns exponential work into m·n work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(13, 'Checks whether the last letters of the two prefixes are the same.', 'A matching pair is kept for free, so only the shorter prefixes matter.', 'Compares start[i − 1] with target[j − 1].', 'The same test as the plain recursion; only the memo around it is new.', 'Two-string DPs where equal characters are a free move.'),
    N(14, 'Stores the cost of the shorter prefixes as this answer.', 'Keeping the matching pair adds no edit.', 'One recursive call on (i − 1, j − 1), written straight into the memo.', 'Storing before returning is what lets later calls reuse it.', 'The free diagonal move of a string DP.'),
    N(16, 'Stores one edit plus the cheapest of insert, delete and replace.', 'Exactly one operation is spent on the last letters, so the cheapest follow-up wins.', 'Three recursive calls inside Math.min; many of them are now memo hits.', 'Writing the three calls inline keeps the memo version short; the brute names them.', 'Minimum-cost recurrences with three choices.'),
    N(18, 'Returns the answer now stored for (i, j).', 'The caller builds its own answer from this one.', 'Reads the slot that one of the two lines above just filled.', 'Returning the slot keeps both branches ending in one place.', 'The end of a memoised recursive call.'),
    N(20, 'Starts the recursion on the two full words and returns its answer.', 'Turning all of start into all of target is what the question asks.', 'One call; the helper fills the memo on the way back up.', 'A loop over the table (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each of the m·n prefix pairs is worked out once with constant work besides its calls; the memo holds (m + 1)(n + 1) slots and the stack is at most m + n deep.' },
  run({ start, target }, t) {
    const m = start.length;
    const n = target.length;
    const memo = emptyBoard(m + 1, n + 1);
    const rows = prefixLabels(start);
    const cols = prefixLabels(target);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(rows, cols, memo, cur, deps);
    const name = (i: number, j: number): string => `ed(${S(i)}, ${S(j)})`;
    t.emit('memo', 2, `The memo has ${S(m + 1)} rows (start prefixes) and ${S(n + 1)} columns (target prefixes), every slot −1.`, pic(null), [['rows', m + 1], ['cols', n + 1]]);
    t.emit('define', 3, 'Define ed(i, j), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const here: Pos = [i, j];
      t.emit('call', 4, i === 0 ? `${name(i, j)} is called: the start prefix is empty.` : `${name(i, j)} is called: "${start.slice(0, i)}" against "${target.slice(0, j)}".`, pic(here), [['i', i], ['j', j]]);
      if (i === 0) {
        t.emit('base', 5, `Insert the ${S(j)} target letter(s): ${name(i, j)} = ${S(j)}.`, pic(here), [['returns', j]]);
        return j;
      }
      t.emit('j0?', 7, j === 0 ? `The target prefix is empty, but ${S(i)} start letter(s) remain.` : 'Both prefixes still have letters.', pic(here), [['j', j]]);
      if (j === 0) {
        t.emit('base', 8, `Delete the ${S(i)} remaining start letter(s): ${name(i, j)} = ${S(i)}.`, pic(here), [['returns', i]]);
        return i;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 10, known === null ? `${name(i, j)} is not in the memo yet, so work it out.` : `${name(i, j)} is already in the memo: ${known}.`, pic(here), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 11, `Return the stored ${known} without any further calls.`, pic(here), [['returns', known]]);
        return Number(known);
      }
      const a = ch(start, i - 1);
      const b = ch(target, j - 1);
      t.emit('same?', 13, a === b ? `The last letters are both "${a}", so they are kept for free.` : `The last letters differ ("${a}" and "${b}"), so one edit is needed.`, pic(here), [['start[i−1]', a], ['target[j−1]', b]]);
      let out: number;
      if (a === b) {
        out = go(i - 1, j - 1);
        put(memo, i, j, S(out));
        t.emit('match', 14, `memo[${S(i)}][${S(j)}] = ${name(i - 1, j - 1)} = ${S(out)}.`, pic(here, [[i - 1, j - 1]]), [['memo', out]]);
      } else {
        const ins = go(i, j - 1);
        const del = go(i - 1, j);
        const rep = go(i - 1, j - 1);
        out = 1 + Math.min(ins, del, rep);
        put(memo, i, j, S(out));
        t.emit('edit', 16, `memo[${S(i)}][${S(j)}] = 1 + min(insert ${S(ins)}, delete ${S(del)}, replace ${S(rep)}) = ${S(out)}.`, pic(here, [[i, j - 1], [i - 1, j], [i - 1, j - 1]]), [['memo', out]]);
      }
      t.emit('return', 18, `${name(i, j)} returns ${S(out)}.`, pic(here), [['returns', out]]);
      return out;
    };
    const out = go(m, n);
    t.emit('answer', 20, `"${start}" becomes "${target}" with ${S(out)} edit(s) at the least.`, pic(null), [['answer', out]]);
    return out;
  },
};

export const editDistance: AlgorithmDef<Edit, number> = {
  id: 'edit-distance',
  title: 'Edit distance: fewest inserts, deletes and replaces',
  source: credit(66, 'Edit distance', 467, 'edit-distance'),
  family: 'dp',
  catalogueIds: ['t0066'],
  fields: [
    { name: 'start', label: 'Start word', hint: '1 to 4 lowercase letters.' },
    { name: 'target', label: 'Target word', hint: '1 to 4 lowercase letters; both words together at most 6.' },
  ],
  limits: 'Each word 1 to 4 lowercase letters, at most 6 letters in all. (The original allows 1,000 letters in each word; Odyssey stops here so the plain recursion, which makes 94 calls for two 3-letter words with nothing in common, stays short enough to watch.)',
  parse(raw): Parsed<Edit> {
    const a = lowerWord(raw['start'], 'start', 1, 4);
    if (!a.ok) return a;
    const b = lowerWord(raw['target'], 'target', 1, 4);
    if (!b.ok) return b;
    if (a.input.length + b.input.length > 6) return err('target', `The two words have ${S(a.input.length + b.input.length)} letters together; the limit is 6.`);
    return { ok: true, input: { start: a.input, target: b.input } };
  },
  optimalName: 'Bottom-up table with two rolling rows',
  approaches: [editBrute, editMemo],
  listing: `function solve({ start, target }) {
  const n = target.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= start.length; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      if (start[i - 1] === target[j - 1]) {
        cur[j] = prev[j - 1];
      } else {
        cur[j] = 1 + Math.min(cur[j - 1], prev[j], prev[j - 1]);
      }
    }
    prev = cur;
  }
  return prev[n];
}`,
  syntaxLines: [9, 11, 12, 14, 16],
  notes: [
    editHeader,
    N(2, 'Keeps the target length, the width of every table row.', 'Each row holds one answer per target prefix, 0 to n.', 'A const read from target.length.', 'Reading target.length everywhere works too; a name makes the loops shorter.', 'Sizing the rows of a two-string DP table.'),
    N(3, 'Builds row 0: turning the empty start prefix into j target letters costs j inserts.', 'Every later row is built from the row above, so the first row must be known outright.', 'Array.from with the index as the value gives 0, 1, …, n.', 'This row is exactly the "i === 0 → j" base case of the recursion, laid out in full.', 'Seeding the first row of a bottom-up table.'),
    N(4, 'Visits the start prefixes of length 1 to m in order.', 'Row i needs row i − 1 to be finished already.', 'A counting loop over the start word.', 'Going top to bottom is what lets the loop replace the recursion.', 'Bottom-up DP over the rows of a table.'),
    N(5, 'Starts the new row with cur[0] = i.', 'Turning i start letters into the empty target prefix takes i deletes.', 'An array literal holding only column 0; the inner loop appends the rest.', 'This is the "j === 0 → i" base case of the recursion.', 'Seeding the first column of each row.'),
    N(6, 'Visits the target prefixes of length 1 to n.', 'cur[j] reads cur[j − 1], so the columns must go left to right.', 'A counting loop over the target word.', 'Swapping the two loops also works if the rolling rows are swapped too.', 'Filling a DP row from left to right.'),
    N(7, 'Checks whether the last letters of the two prefixes match.', 'A matching pair costs nothing and is simply kept.', 'Compares start[i − 1] with target[j − 1].', 'The same test as the recursion, now inside two loops.', 'Two-string DPs where equal characters are a free move.'),
    N(8, 'Copies the answer from the diagonal: the prefixes without the matching letters.', 'Keeping the pair adds no edit, so the cost is that of the shorter prefixes.', 'prev[j − 1] is the slot up and to the left in the full table.', 'Taking the min with the three edits too would give the same number, but slower to read.', 'The free diagonal move of a string DP.'),
    N(10, 'Stores one edit plus the cheapest of insert (left), delete (up) and replace (diagonal).', 'Exactly one operation is spent on the last letters, so the cheapest follow-up wins.', 'cur[j − 1] is this row, prev[j] and prev[j − 1] are the row above.', 'Only two rows are ever read, which is why the full table is not needed.', 'Minimum-cost recurrences with three neighbouring cells.'),
    N(13, 'Makes the finished row the "row above" for the next start prefix.', 'Row i + 1 reads only row i, so older rows can be forgotten.', 'Rebinds prev to the array just built; the old array is dropped.', 'Copying values into prev would work but is slower than swapping the reference.', 'Rolling rows: keeping only the last row of a table.'),
    N(15, 'Returns the bottom-right answer: all of start into all of target.', 'After the loop prev is row m, and its last slot covers both full words.', 'A plain read of prev[n].', 'With a full table this would be dp[m][n], the same number.', 'Reading the final answer from a DP table.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(n)', reason: 'Every one of the m·n cells is filled once with constant work, and only two rows of n + 1 values are kept instead of the whole table.' },
  run({ start, target }, t) {
    const m = start.length;
    const n = target.length;
    const table = emptyBoard(m + 1, n + 1);
    const rows = prefixLabels(start);
    const cols = prefixLabels(target);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos>, i: number) => boardPic(rows, cols, table, cur, deps, 'cells read to compute it', i - 1);
    t.emit('n', 2, `n = ${S(n)}: every row has ${S(n + 1)} slots, one per target prefix.`, pic(null, [], 0), [['n', n]]);
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    prev.forEach((v, j) => put(table, 0, j, S(v)));
    t.emit('row0', 3, `Row 0 = ${prev.join(', ')}: from the empty start prefix, j target letters need j inserts.`, pic(null, [], 0), [['prev', prev.join(',')]]);
    for (let i = 1; i <= m; i++) {
      t.emit('row', 4, `Row ${S(i)}: the start prefix "${start.slice(0, i)}".`, pic(null, [], i), [['i', i]]);
      const cur = [i];
      put(table, i, 0, S(i));
      t.emit('col0', 5, `cur[0] = ${S(i)}: deleting all ${S(i)} letter(s) of "${start.slice(0, i)}" leaves the empty prefix.`, pic([i, 0], [], i), [['cur[0]', i]]);
      for (let j = 1; j <= n; j++) {
        t.emit('col', 6, `Column ${S(j)}: "${start.slice(0, i)}" against "${target.slice(0, j)}".`, pic([i, j], [], i), [['i', i], ['j', j]]);
        const a = ch(start, i - 1);
        const b = ch(target, j - 1);
        t.emit('same?', 7, a === b ? `Both last letters are "${a}", so the pair is kept for free.` : `"${a}" and "${b}" differ, so one edit is needed.`, pic([i, j], [], i), [['start[i−1]', a], ['target[j−1]', b]]);
        if (a === b) {
          cur[j] = at(prev, j - 1);
          put(table, i, j, S(cur[j]));
          t.emit('match', 8, `cur[${S(j)}] = prev[${S(j - 1)}] = ${S(at(cur, j))} (the diagonal).`, pic([i, j], [[i - 1, j - 1]], i), [['cur[j]', at(cur, j)]]);
        } else {
          const v = 1 + Math.min(at(cur, j - 1), at(prev, j), at(prev, j - 1));
          cur[j] = v;
          put(table, i, j, S(v));
          t.emit('edit', 10, `cur[${S(j)}] = 1 + min(insert ${S(at(cur, j - 1))}, delete ${S(at(prev, j))}, replace ${S(at(prev, j - 1))}) = ${S(v)}.`, pic([i, j], [[i, j - 1], [i - 1, j], [i - 1, j - 1]], i), [['cur[j]', v]]);
        }
      }
      prev = cur;
      t.emit('roll', 13, `Row ${S(i)} is done (${prev.join(', ')}); it becomes prev and older rows are no longer needed.`, pic(null, [], i + 1), [['prev', prev.join(',')]]);
    }
    const out = at(prev, n);
    t.emit('answer', 15, `prev[${S(n)}] = ${S(out)}: "${start}" becomes "${target}" with ${S(out)} edit(s) at the least.`, pic([m, n], [], m), [['answer', out]]);
    return out;
  },
  oracle({ start, target }) {
    // Suffix form: d[i][j] = edits turning start.slice(i) into target.slice(j), filled from the back.
    const m = start.length;
    const n = target.length;
    const d: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === m ? n - j : j === n ? m - i : 0)));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        const row = d[i] ?? [];
        const down = d[i + 1] ?? [];
        row[j] = start[i] === target[j] ? at(down, j + 1) : 1 + Math.min(at(row, j + 1), at(down, j), at(down, j + 1));
      }
    }
    return at(d[0] ?? [], 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a start word and a target word, change the start word into the target using three operations: insert one letter anywhere, delete one letter, or replace one letter with another. Each operation counts as one edit. What is the smallest number of edits needed?',
    inputFormat: 'Two words of lowercase letters: start (1 to 4 letters) and target (1 to 4 letters), at most 6 letters together.',
    outputFormat: 'One whole number: the fewest edits that turn start into target.',
    intuition: 'Look only at the last letter of each word. If they match, keep them and solve the shorter words. If not, the final edit must have been inserting the target letter, deleting the start letter, or replacing one with the other, and each of those leaves a smaller pair of prefixes. The answer is one plus the cheapest of the three.',
    bruteForce: 'Recursion that tries insert, delete and replace on every mismatch: correct, but the same pair of prefixes is solved again and again, so the calls grow like 3^(m+n) (94 calls for "abc" against "xyz").',
    optimal: 'Fill a table of prefix pairs row by row: row 0 is 0, 1, …, n; each cell is the diagonal on a match, otherwise 1 + the minimum of its left, upper and diagonal neighbours. Only the previous row is ever read, so two rows suffice: O(m·n) time and O(n) memory.',
    edgeCases: ['Identical words: every letter matches, so the answer is 0.', 'One word is a prefix of the other: only inserts (or deletes) of the extra letters are needed.', 'No letters in common: the answer is the longer length, replacing what lines up and inserting or deleting the rest.'],
    mistakes: ['Using last indexes instead of prefix lengths, then reading start[−1] at the empty prefix.', 'Mixing up which neighbour is insert and which is delete; the min hides it on many inputs but not all.', 'Building the memo with new Array(m + 1).fill(new Array(n + 1)), so every row is the same array.', 'Adding 1 even when the last letters match.'],
    hints: ['What can happen to the last letter of the start word?', 'If the last letters are equal, does any edit need to touch them?', 'Which earlier cells of the table does one cell read, and which rows are they in?'],
    interview: 'Define ed(i, j) over prefix lengths, give the two base cases and the three-way recurrence, then go from recursion to memo to table to two rows. Be ready to say which neighbour means insert and which means delete, and to rebuild the actual edits by walking back through a full table.',
  },
  examples: [
    { name: 'Swapped ends', raw: { start: 'tap', target: 'pat' }, why: 'The middle "a" matches but the outer letters are swapped; two replaces are needed, so the answer is 2.' },
    { name: 'Same word', raw: { start: 'ox', target: 'ox' }, why: 'Every letter matches, so no edit is needed and the answer is 0.' },
    { name: 'Grow a word', raw: { start: 'k', target: 'kiwi' }, why: 'The "k" is kept and three letters are inserted, so the answer is 3.' },
    { name: 'Shrink a word', raw: { start: 'stop', target: 'up' }, why: 'Only the "p" lines up; delete "s" and "t", then replace "o" with "u", so the answer is 3.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, Math.min(4, 6 - m));
    const start = randWord(rand, m, 'abcd');
    const target = rand() < 0.15 ? start.slice(0, n) : randWord(rand, n, 'abcd');
    return { start, target };
  },
};

// ───────────────────────────── 468 Wildcard matching ─────────────────────────────

interface Wild {
  readonly str: string;
  readonly pat: string;
}

const wildHeader = N(
  1,
  'Declares solve, which takes the text and the wildcard pattern.',
  'Whether the pattern covers the whole text depends only on these two strings.',
  'The input object is destructured so both strings can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any DP that matches a pattern against a text prefix by prefix.',
);

const wildBrute: Approach<Wild, boolean> = {
  key: 'brute',
  name: 'Plain recursion on the last pattern character',
  idea: 'Look at the last pattern character. A letter or "?" must cover the last text letter, so both are dropped. A "*" either covers nothing (drop it) or covers the last text letter and stays for more. Trying both star choices is correct, but the same pair of prefixes is reached along many routes, so the calls grow exponentially (100 calls for "abbb" against "b***").',
  listing: `function solve({ str, pat }) {
  const match = (i, j) => {
    if (j === 0) {
      return i === 0;
    }
    if (pat[j - 1] === '*') {
      return match(i, j - 1) || (i > 0 && match(i - 1, j));
    }
    if (i === 0) {
      return false;
    }
    if (pat[j - 1] === '?' || pat[j - 1] === str[i - 1]) {
      return match(i - 1, j - 1);
    }
    return false;
  };
  return match(str.length, pat.length);
}`,
  syntaxLines: [5, 8, 11, 14, 16, 18],
  notes: [
    wildHeader,
    N(2, 'Defines match(i, j): can the first j pattern characters cover exactly the first i text letters?', 'The whole answer is match for both full strings, built from shorter prefixes.', 'An arrow function that calls itself by name and reads both strings from outside.', 'Prefix lengths make the empty prefix simply 0, with no −1 index checks.', 'Top-down recursion over a text and a pattern at once.'),
    N(3, 'Checks whether the pattern prefix is empty.', 'An empty pattern is the point where the recursion must stop.', 'A strict comparison of j with zero.', 'An empty text is not a stopping point on its own, because stars can still cover nothing.', 'The base case of a pattern-matching recursion.'),
    N(4, 'Returns true only when the text prefix is empty too.', 'An empty pattern covers the empty text and nothing else.', 'Returns the boolean i === 0 directly.', 'An if with two returns says the same thing in four lines.', 'Base cases that compare two exhausted inputs.'),
    N(6, 'Checks whether the last pattern character is a star.', 'A star may cover any number of letters, so it needs its own two-way choice.', 'Compares pat[j − 1] with the "*" character.', 'Handling the star first means the lines below only deal with single-letter characters.', 'Wildcards that may stand for an empty or longer piece.'),
    N(7, 'Lets the star cover nothing, or cover the last text letter and stay.', 'Those two choices together describe every length of text a star can cover.', 'match(i, j − 1) drops the star; match(i − 1, j) uses it once more, only when a letter is left; || stops at the first success.', 'Trying every length k = 0..i in a loop also works but repeats far more work.', 'Recursions where one choice keeps the same item for another use.'),
    N(9, 'Checks whether the text has run out while a letter or "?" remains.', 'Those characters each need exactly one letter, and there is none left.', 'A strict comparison of i with zero.', 'This check must come after the star case, since a star may cover nothing.', 'Guarding a read of str[i − 1] that would be out of range.'),
    N(10, 'Returns false: a letter or "?" cannot match an empty text.', 'No sequence of choices can bring a missing letter back.', 'An early return of false.', 'There is no cheaper or partial answer to give back here.', 'Dead-end base cases of a matching recursion.'),
    N(12, 'Checks whether the last pattern character covers the last text letter.', 'A "?" covers any one letter; any other letter must be the same letter.', 'Two comparisons joined by ||.', 'Testing "?" first reads naturally; the order does not change the result.', 'Single-character matching inside a string DP.'),
    N(13, 'Drops both covered characters and checks the shorter prefixes.', 'One letter is now matched, so only the rest has to match.', 'One recursive call on (i − 1, j − 1), returned as it is.', 'No other choice exists for a single-letter character.', 'The diagonal move of a string DP.'),
    N(15, 'Returns false: the last letters differ.', 'A plain letter can only cover the same letter.', 'The fall-through return when no case above matched.', 'Putting it last avoids an else after every return.', 'Default-false returns in matching recursions.'),
    N(17, 'Starts the recursion on the whole text and the whole pattern.', 'The pattern has to cover the entire text, not just part of it.', 'One call; the helper makes every other call it needs.', 'Working from the front of both strings is the same idea read the other way.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(2^(m+n))', space: 'O(m + n)', reason: 'Every star splits into two calls, so the call tree grows exponentially when a match keeps failing (100 calls for "abbb" against "b***"); the stack is at most m + n deep.' },
  run({ str, pat }, t) {
    const calls = new CallTree();
    const name = (i: number, j: number): string => `m(${S(i)}, ${S(j)})`;
    t.emit('define', 2, `Define match(i, j): can the first j characters of "${pat}" cover exactly the first i letters of "${str}"?`, calls.pic(), [['str', str], ['pat', pat]]);
    const go = (i: number, j: number): boolean => {
      calls.enter(name(i, j));
      t.emit('call', 3, j === 0 ? `${name(i, j)} is called: the pattern prefix is empty.` : `${name(i, j)} is called: "${pat.slice(0, j)}" against "${str.slice(0, i)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      const done = (v: boolean, line: number, why: string): boolean => {
        calls.settle(S(v));
        t.emit('return', line, why, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      };
      if (j === 0) return done(i === 0, 4, i === 0 ? 'Empty pattern and empty text: they match, so return true.' : `An empty pattern cannot cover ${S(i)} letter(s), so return false.`);
      const p = ch(pat, j - 1);
      t.emit('star?', 6, p === '*' ? `The last pattern character is "*": it may cover nothing or the last letter.` : `The last pattern character is "${p}", which covers exactly one letter.`, calls.pic(), [['pat[j−1]', p]]);
      if (p === '*') {
        const a = go(i, j - 1);
        if (a || i === 0) return done(a, 7, a ? `Letting the star cover nothing works: ${name(i, j - 1)} is true.` : `The star can only cover nothing here (no letters left), and ${name(i, j - 1)} is false.`);
        const b = go(i - 1, j);
        return done(b, 7, `Covering nothing failed, so the star takes "${ch(str, i - 1)}": ${name(i - 1, j)} is ${S(b)}.`);
      }
      t.emit('i0?', 9, i === 0 ? `"${p}" needs a letter but the text prefix is empty.` : `There is a text letter "${ch(str, i - 1)}" for "${p}" to cover.`, calls.pic(), [['i', i]]);
      if (i === 0) return done(false, 10, `"${p}" cannot match an empty text, so return false.`);
      const c = ch(str, i - 1);
      const fits = p === '?' || p === c;
      t.emit('fits?', 12, fits ? `"${p}" covers "${c}", so drop both and check the rest.` : `"${p}" does not cover "${c}".`, calls.pic(), [['pat[j−1]', p], ['str[i−1]', c]]);
      if (fits) {
        const v = go(i - 1, j - 1);
        return done(v, 13, `${name(i, j)} = ${name(i - 1, j - 1)} = ${S(v)}.`);
      }
      return done(false, 15, `The letters differ, so ${name(i, j)} is false.`);
    };
    const out = go(str.length, pat.length);
    calls.finish(S(out));
    t.emit('answer', 17, `"${pat}" ${out ? 'matches' : 'does not match'} the whole of "${str}" (${S(calls.size)} calls).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const wildMemo: Approach<Wild, boolean> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with each match(i, j) stored in an (m + 1) × (n + 1) memo the first time it is found. Every pair of prefixes is settled once, so the work drops to O(m·n), at the cost of the memo and the call stack.',
  listing: `function solve({ str, pat }) {
  const memo = Array.from({ length: str.length + 1 }, () => new Array(pat.length + 1).fill(null));
  const match = (i, j) => {
    if (j === 0) {
      return i === 0;
    }
    if (memo[i][j] !== null) {
      return memo[i][j];
    }
    let ok = false;
    if (pat[j - 1] === '*') {
      ok = match(i, j - 1) || (i > 0 && match(i - 1, j));
    } else if (i > 0 && (pat[j - 1] === '?' || pat[j - 1] === str[i - 1])) {
      ok = match(i - 1, j - 1);
    }
    memo[i][j] = ok;
    return ok;
  };
  return match(str.length, pat.length);
}`,
  syntaxLines: [6, 9, 15, 18, 20],
  notes: [
    wildHeader,
    N(2, 'Creates the memo: one row per text prefix and one column per pattern prefix, all null.', 'Remembered answers do not have to be recomputed by later calls.', 'Array.from builds m + 1 separate rows, each filled with null meaning "not settled yet".', 'null is used because both true and false are real answers that must be stored.', 'Memoisation of a boolean recursion with two arguments.'),
    N(3, 'Defines match(i, j), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether the pattern prefix is empty.', 'An empty pattern is where the recursion stops.', 'A strict comparison of j with zero.', 'This case is cheap, so it is answered before the memo is even read.', 'The base case of a pattern-matching recursion.'),
    N(5, 'Returns true only when the text prefix is empty too.', 'An empty pattern covers the empty text and nothing else.', 'Returns the boolean i === 0 directly.', 'Storing these in the memo would add nothing: they cost one comparison.', 'Base cases that compare two exhausted inputs.'),
    N(7, 'Checks whether match(i, j) has already been settled.', 'A stored answer, true or false, can be returned at once.', 'Compares the slot with null, the "not settled" marker.', 'Testing the slot for truthiness would wrongly treat a stored false as missing.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored answer for this pair of prefixes.', 'This is the step that turns exponential work into m·n work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Starts the answer for (i, j) as false.', 'Only a successful case below can turn it into true.', 'A let that the branches below may overwrite.', 'A single variable lets every branch end at the one store on line 16.', 'Collecting a branch result before caching it.'),
    N(11, 'Checks whether the last pattern character is a star.', 'A star needs the two-way choice; everything else covers exactly one letter.', 'Compares pat[j − 1] with "*".', 'The same split as the plain recursion; only the memo is new.', 'Wildcards that may stand for an empty or longer piece.'),
    N(12, 'Lets the star cover nothing, or cover the last text letter and stay.', 'Those two choices describe every length of text a star can cover.', 'match(i, j − 1) || match(i − 1, j), the second only when a letter is left; many of these are now memo hits.', 'Looping over every length the star might cover would be slower and harder to read.', 'Recursions where one choice keeps the same item for another use.'),
    N(13, 'Checks that a letter is left and that the pattern character covers it.', 'A letter or "?" covers exactly one letter, and only a matching one.', 'i > 0 guards the read of str[i − 1]; then "?" or an equal letter.', 'Folding the "text ran out" case into this test keeps ok at false for it, with no extra return.', 'Single-character matching inside a string DP.'),
    N(14, 'Drops both covered characters and checks the shorter prefixes.', 'One letter is matched, so only the rest has to match.', 'One recursive call on (i − 1, j − 1).', 'No other choice exists for a single-letter character.', 'The diagonal move of a string DP.'),
    N(16, 'Stores the settled answer for (i, j).', 'Any later call for the same prefixes gets it for free.', 'Writes ok into the slot, replacing null.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(17, 'Returns the answer for (i, j).', 'The caller builds its own answer from this one.', 'A plain return of the value just stored.', 'Returning memo[i][j] would be the same value.', 'The end of a memoised recursive call.'),
    N(19, 'Starts the recursion on the whole text and the whole pattern.', 'The pattern has to cover the entire text.', 'One call; the helper fills the memo on the way back up.', 'A loop over the table (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(m·n)', reason: 'Each of the (m + 1)(n + 1) prefix pairs is settled once with constant work besides its calls; the memo holds them all and the stack is at most m + n deep.' },
  run({ str, pat }, t) {
    const m = str.length;
    const n = pat.length;
    const memo = emptyBoard(m + 1, n + 1);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(prefixLabels(str), prefixLabels(pat), memo, cur, deps);
    const name = (i: number, j: number): string => `m(${S(i)}, ${S(j)})`;
    t.emit('memo', 2, `The memo has ${S(m + 1)} rows (text prefixes) and ${S(n + 1)} columns (pattern prefixes), every slot null.`, pic(null), [['rows', m + 1], ['cols', n + 1]]);
    t.emit('define', 3, 'Define match(i, j), which reads and fills the memo (T = true, F = false).', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): boolean => {
      const here: Pos = [i, j];
      t.emit('call', 4, j === 0 ? `${name(i, j)} is called: the pattern prefix is empty.` : `${name(i, j)} is called: "${pat.slice(0, j)}" against "${str.slice(0, i)}".`, pic(here), [['i', i], ['j', j]]);
      if (j === 0) {
        t.emit('base', 5, i === 0 ? 'Empty pattern and empty text: return true.' : `An empty pattern cannot cover ${S(i)} letter(s): return false.`, pic(here), [['returns', i === 0]]);
        return i === 0;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 7, known === null ? `${name(i, j)} is not in the memo yet, so work it out.` : `${name(i, j)} is already in the memo: ${known}.`, pic(here), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${known === 'T' ? 'true' : 'false'} without any further calls.`, pic(here), [['returns', known === 'T']]);
        return known === 'T';
      }
      let ok = false;
      t.emit('ok', 10, `ok = false until a case below proves ${name(i, j)} true.`, pic(here), [['ok', ok]]);
      const p = ch(pat, j - 1);
      t.emit('star?', 11, p === '*' ? 'The last pattern character is "*".' : `The last pattern character is "${p}", not a star.`, pic(here), [['pat[j−1]', p]]);
      if (p === '*') {
        const a = go(i, j - 1);
        ok = a || (i > 0 && go(i - 1, j));
        t.emit('star', 12, a ? `The star covers nothing: ${name(i, j - 1)} is true, so ok = true.` : i === 0 ? `No letter left for the star and ${name(i, j - 1)} is false, so ok = false.` : `Covering nothing failed; the star takes "${ch(str, i - 1)}": ${name(i - 1, j)} gives ok = ${S(ok)}.`, pic(here, a || i === 0 ? [[i, j - 1]] : [[i, j - 1], [i - 1, j]]), [['ok', ok]]);
      } else {
        const c = i > 0 ? ch(str, i - 1) : '';
        const fits = i > 0 && (p === '?' || p === c);
        t.emit('fits?', 13, i === 0 ? `"${p}" needs a letter but the text prefix is empty; ok stays false.` : fits ? `"${p}" covers "${c}", so check the shorter prefixes.` : `"${p}" does not cover "${c}"; ok stays false.`, pic(here), [['fits', fits]]);
        if (fits) {
          ok = go(i - 1, j - 1);
          t.emit('diag', 14, `ok = ${name(i - 1, j - 1)} = ${S(ok)}.`, pic(here, [[i - 1, j - 1]]), [['ok', ok]]);
        }
      }
      put(memo, i, j, tf(ok));
      t.emit('store', 16, `Store ${name(i, j)} = ${S(ok)} in the memo.`, pic(here), [['memo', ok]]);
      t.emit('return', 17, `${name(i, j)} returns ${S(ok)}.`, pic(here), [['returns', ok]]);
      return ok;
    };
    const out = go(m, n);
    t.emit('answer', 19, `"${pat}" ${out ? 'matches' : 'does not match'} the whole of "${str}".`, pic(null), [['answer', out]]);
    return out;
  },
};

export const wildcardMatching: AlgorithmDef<Wild, boolean> = {
  id: 'wildcard-matching',
  title: 'Wildcard matching with ? and *',
  source: credit(293, 'Wildcard matching', 468, 'wildcard-matching'),
  family: 'dp',
  catalogueIds: ['t0293'],
  fields: [
    { name: 'str', label: 'Text', hint: '0 to 4 lowercase letters (may be empty).' },
    { name: 'pat', label: 'Pattern', hint: '0 to 4 characters: lowercase letters, ? and * (may be empty).' },
  ],
  limits: 'Text 0 to 4 lowercase letters; pattern 0 to 4 characters from a to z, ? and *. (The original allows 200 characters in each; Odyssey stops at 4 so the plain recursion, which makes 100 calls for "abbb" against "b***", stays short enough to watch.)',
  parse(raw): Parsed<Wild> {
    const s = lowerWord(raw['str'], 'str', 0, 4);
    if (!s.ok) return s;
    const p = word(raw['pat'], 'pat', { min: 0, max: 4, alphabet: /^[a-z?*]*$/, describe: 'lowercase letters, ? and *' });
    if (!p.ok) return p;
    return { ok: true, input: { str: s.input, pat: p.input } };
  },
  optimalName: 'Bottom-up table with two rolling rows',
  approaches: [wildBrute, wildMemo],
  listing: `function solve({ str, pat }) {
  const n = pat.length;
  let prev = [true];
  for (let j = 1; j <= n; j++) {
    prev[j] = prev[j - 1] && pat[j - 1] === '*';
  }
  for (let i = 1; i <= str.length; i++) {
    const cur = [false];
    for (let j = 1; j <= n; j++) {
      if (pat[j - 1] === '*') {
        cur[j] = cur[j - 1] || prev[j];
      } else if (pat[j - 1] === '?' || pat[j - 1] === str[i - 1]) {
        cur[j] = prev[j - 1];
      } else {
        cur[j] = false;
      }
    }
    prev = cur;
  }
  return prev[n];
}`,
  syntaxLines: [6, 14, 16, 17, 19, 21],
  notes: [
    wildHeader,
    N(2, 'Keeps the pattern length, the width of every table row.', 'Each row holds one answer per pattern prefix, 0 to n.', 'A const read from pat.length.', 'Reading pat.length everywhere works too; a name keeps the loops short.', 'Sizing the rows of a two-string DP table.'),
    N(3, 'Starts row 0 with true: the empty pattern covers the empty text.', 'Row 0 (the empty text) is built first because every other row reads it.', 'An array literal holding only column 0; the loop below fills the rest.', 'This is the "j === 0 and i === 0" base case of the recursion.', 'Seeding the first cell of a bottom-up table.'),
    N(4, 'Visits the pattern prefixes of length 1 to n for the empty text.', 'Each slot of row 0 depends on the slot to its left.', 'A counting loop over the pattern.', 'Leaving these slots undefined would make the later || read undefined instead of false.', 'Filling the first row of a DP table.'),
    N(5, 'Marks a pattern prefix as matching the empty text only if it is all stars.', 'A letter or "?" needs a letter; only stars can cover nothing.', 'The slot to the left must be true and this character must be "*".', 'Stopping at the first non-star and leaving the rest false would also work.', 'Base rows where only "empty-able" items keep a match alive.'),
    N(7, 'Visits the text prefixes of length 1 to m in order.', 'Row i needs row i − 1 to be finished already.', 'A counting loop over the text.', 'Going top to bottom is what lets the loop replace the recursion.', 'Bottom-up DP over the rows of a table.'),
    N(8, 'Starts the new row with false: an empty pattern cannot cover i ≥ 1 letters.', 'Column 0 is the "j === 0" base case for a non-empty text.', 'An array literal holding only column 0.', 'The inner loop appends every other column in order.', 'Seeding the first column of each row.'),
    N(9, 'Visits the pattern prefixes of length 1 to n.', 'cur[j] may read cur[j − 1], so the columns go left to right.', 'A counting loop over the pattern.', 'Running j backwards would read a cur slot that does not exist yet.', 'Filling a DP row from left to right.'),
    N(10, 'Checks whether the last pattern character is a star.', 'A star has the two-way choice; other characters cover exactly one letter.', 'Compares pat[j − 1] with "*".', 'The same split as the recursion, now inside two loops.', 'Wildcards that may stand for an empty or longer piece.'),
    N(11, 'Lets the star cover nothing (left) or cover this letter and stay (up).', 'Those two cells are match(i, j − 1) and match(i − 1, j) from the recursion.', 'cur[j − 1] is this row, prev[j] is the row above; || joins the two choices.', 'Only two rows are ever read, which is why the full table is not needed.', 'Recurrences where one choice keeps the same item for another use.'),
    N(12, 'Otherwise checks whether the pattern character covers the text letter.', 'A "?" covers any letter; another letter must be the same letter.', 'An else-if with two comparisons joined by ||.', 'i is at least 1 inside this loop, so str[i − 1] is always a real letter.', 'Single-character matching inside a string DP.'),
    N(13, 'Copies the answer from the diagonal: both prefixes without this pair.', 'One letter is matched, so only the rest has to match.', 'prev[j − 1] is the slot up and to the left in the full table.', 'No other choice exists for a single-letter character.', 'The diagonal move of a string DP.'),
    N(15, 'Marks the cell false: the letters differ.', 'A plain letter can only cover the same letter.', 'An explicit assignment so the slot holds false, not undefined.', 'Leaving it undefined happens to behave like false, but reads as a mistake.', 'Default-false cells in matching tables.'),
    N(18, 'Makes the finished row the "row above" for the next text prefix.', 'Row i + 1 reads only row i, so older rows can be forgotten.', 'Rebinds prev to the array just built.', 'Copying values would work but is slower than swapping the reference.', 'Rolling rows: keeping only the last row of a table.'),
    N(20, 'Returns the bottom-right answer: the whole pattern against the whole text.', 'After the loop prev is row m; with an empty text it is still row 0.', 'A plain read of prev[n].', 'With a full table this would be dp[m][n], the same value.', 'Reading the final answer from a DP table.'),
  ],
  complexity: { time: 'O(m·n)', space: 'O(n)', reason: 'Every one of the m·n cells is filled once with constant work, and only two rows of n + 1 values are kept instead of the whole table.' },
  run({ str, pat }, t) {
    const m = str.length;
    const n = pat.length;
    const table = emptyBoard(m + 1, n + 1);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos>, i: number) => boardPic(prefixLabels(str), prefixLabels(pat), table, cur, deps, 'cells read to compute it', i - 1);
    t.emit('n', 2, `n = ${S(n)}: every row has ${S(n + 1)} slots, one per pattern prefix (T = true, F = false).`, pic(null, [], 0), [['n', n]]);
    let prev: boolean[] = [true];
    put(table, 0, 0, 'T');
    t.emit('row0', 3, 'prev[0] = true: the empty pattern covers the empty text.', pic([0, 0], [], 0), [['prev[0]', true]]);
    for (let j = 1; j <= n; j++) {
      t.emit('col', 4, `Row 0, column ${S(j)}: can "${pat.slice(0, j)}" cover the empty text?`, pic([0, j], [], 0), [['j', j]]);
      const v = (prev[j - 1] ?? false) && ch(pat, j - 1) === '*';
      prev[j] = v;
      put(table, 0, j, tf(v));
      t.emit('row0', 5, v ? `"${pat.slice(0, j)}" is all stars, so it can cover nothing: true.` : `"${pat.slice(0, j)}" has a letter or "?", which needs a letter: false.`, pic([0, j], [[0, j - 1]], 0), [['prev[j]', v]]);
    }
    for (let i = 1; i <= m; i++) {
      t.emit('row', 7, `Row ${S(i)}: the text prefix "${str.slice(0, i)}".`, pic(null, [], i), [['i', i]]);
      const cur: boolean[] = [false];
      put(table, i, 0, 'F');
      t.emit('col0', 8, `cur[0] = false: an empty pattern cannot cover "${str.slice(0, i)}".`, pic([i, 0], [], i), [['cur[0]', false]]);
      for (let j = 1; j <= n; j++) {
        t.emit('col', 9, `Column ${S(j)}: "${pat.slice(0, j)}" against "${str.slice(0, i)}".`, pic([i, j], [], i), [['i', i], ['j', j]]);
        const p = ch(pat, j - 1);
        const c = ch(str, i - 1);
        t.emit('star?', 10, p === '*' ? 'The pattern character is "*".' : `The pattern character is "${p}", not a star.`, pic([i, j], [], i), [['pat[j−1]', p]]);
        let v: boolean;
        if (p === '*') {
          v = (cur[j - 1] ?? false) || (prev[j] ?? false);
          put(table, i, j, tf(v));
          t.emit('star', 11, `cur[${S(j)}] = cover nothing (${S(cur[j - 1] ?? false)}) || take "${c}" and stay (${S(prev[j] ?? false)}) = ${S(v)}.`, pic([i, j], [[i, j - 1], [i - 1, j]], i), [['cur[j]', v]]);
        } else {
          const fits = p === '?' || p === c;
          t.emit('fits?', 12, fits ? `"${p}" covers "${c}".` : `"${p}" does not cover "${c}".`, pic([i, j], [], i), [['fits', fits]]);
          if (fits) {
            v = prev[j - 1] ?? false;
            put(table, i, j, tf(v));
            t.emit('diag', 13, `cur[${S(j)}] = prev[${S(j - 1)}] = ${S(v)} (the diagonal).`, pic([i, j], [[i - 1, j - 1]], i), [['cur[j]', v]]);
          } else {
            v = false;
            put(table, i, j, 'F');
            t.emit('miss', 15, `cur[${S(j)}] = false: "${p}" and "${c}" are different letters.`, pic([i, j], [], i), [['cur[j]', v]]);
          }
        }
        cur[j] = v;
      }
      prev = cur;
      t.emit('roll', 18, `Row ${S(i)} is done; it becomes prev and older rows are no longer needed.`, pic(null, [], i + 1), [['prev', prev.map(tf).join('')]]);
    }
    const out = prev[n] ?? false;
    t.emit('answer', 20, `prev[${S(n)}] = ${S(out)}: "${pat}" ${out ? 'matches' : 'does not match'} the whole of "${str}".`, pic([m, n], [], m), [['answer', out]]);
    return out;
  },
  oracle({ str, pat }) {
    // Translate the pattern into an anchored regular expression: ? is one letter, * is any run.
    const re = new RegExp(`^${pat.replace(/\?/g, '.').replace(/\*/g, '.*')}$`);
    return re.test(str);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A pattern may contain lowercase letters, "?" and "*". A letter covers that same letter, "?" covers any single letter, and "*" covers any run of letters, including none. Does the pattern cover the whole text, from its first letter to its last?',
    inputFormat: 'The text: 0 to 4 lowercase letters. The pattern: 0 to 4 characters, each a lowercase letter, ? or *.',
    outputFormat: 'true if the pattern covers the entire text, otherwise false.',
    intuition: 'Look at the last pattern character. A letter or "?" must cover the last text letter, so both are dropped. A star either covers nothing, so it is dropped, or covers the last text letter and stays to cover more. Those choices on smaller prefixes decide the whole match.',
    bruteForce: 'Recursion that tries both star choices everywhere: correct, but a failing match revisits the same prefixes many times (100 calls for "abbb" against "b***").',
    optimal: 'Fill a table of (text prefix, pattern prefix) answers row by row. Row 0 is true only while the pattern is all stars; a star cell is left || up, a matching letter cell copies the diagonal, anything else is false. Only the previous row is read, so two rows suffice: O(m·n) time and O(n) memory.',
    edgeCases: ['Empty text and empty pattern: they match.', 'Empty text with a pattern of only stars: it matches, because each star can cover nothing.', 'A non-empty text with an empty pattern: no match.', 'A star that must cover several letters, or none at all.'],
    mistakes: ['Treating "*" like the regex star that repeats the previous character; here it stands alone for any run.', 'Forgetting that row 0 needs filling: an all-star pattern matches the empty text.', 'Testing a memo slot for truthiness, so a stored false is recomputed every time.', 'Matching only part of the text: the pattern must cover all of it.'],
    hints: ['What can the last pattern character cover if it is a letter, a "?", or a "*"?', 'A star covering k letters is the same as covering one letter and then k − 1 more. What does that suggest?', 'Which empty-text cases can be true?'],
    interview: 'Define match(i, j) over prefix lengths, give the base cases (both empty; empty pattern; empty text with stars), and the star recurrence left || up. Then move from recursion to memo to table to two rows. Mention the greedy two-pointer solution with backtracking to the last star as a follow-up that uses O(1) memory.',
  },
  examples: [
    { name: 'Star in the middle', raw: { str: 'bead', pat: 'b?*d' }, why: '"b" and "d" match the ends, "?" takes "e" and the star takes "a", so the answer is true.' },
    { name: 'Stars that cannot help', raw: { str: 'abba', pat: 'b**' }, why: 'The pattern must start with "b" but the text starts with "a", so every star choice fails: false. The recursion revisits several prefix pairs on the way.' },
    { name: 'Only stars, empty text', raw: { str: '', pat: '**' }, why: 'Both stars cover nothing, so the empty text matches: true.' },
    { name: 'Letter after a star', raw: { str: '', pat: '*a' }, why: 'The "a" needs a letter and the text is empty, so the answer is false.' },
    { name: 'Empty pattern', raw: { str: 'ab', pat: '' }, why: 'An empty pattern covers only the empty text, so the answer is false.' },
  ],
  generate(rand) {
    const str = randWord(rand, randInt(rand, 0, 4), 'ab');
    const pat = randWord(rand, randInt(rand, 0, 4), 'ab?**');
    return { str, pat };
  },
};

// ───────────────────────────── 469 Word break ─────────────────────────────

interface Break {
  readonly s: string;
  readonly wordDict: string[];
}

const breakHeader = N(
  1,
  'Declares solve, which takes the string and the list of dictionary words.',
  'Whether the string splits into dictionary words depends only on these two inputs.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any DP that cuts a string into pieces drawn from a fixed set.',
);

const dictNote = N(
  2,
  'Puts the dictionary words into a Set.',
  'Every cut asks "is this piece a word?", so the check must be fast.',
  'new Set(wordDict) answers has(piece) in constant time on average.',
  'wordDict.includes(piece) gives the same answers but scans the whole list each time.',
  'Turning a list into a Set before many membership tests.',
);

/** The string over its positions, with one DP row (`label`) under it. */
function breakPic(s: string, label: string, row: ReadonlyArray<Slot>, cur: number | null, deps: ReadonlyArray<number> = [], piece: readonly [number, number] | null = null): Viz {
  const letters: Slot[] = row.map((_, k) => (k < s.length ? ch(s, k) : '·'));
  const pieceCells: Pos[] = [];
  if (piece !== null) for (let k = piece[0]; k < piece[1]; k++) pieceCells.push([0, k]);
  return boardPic(['s', label], row.map((_, k) => S(k)), [letters, [...row]], cur === null ? null : [1, cur], [...pieceCells, ...deps.map((d) => [1, d] as const)], 'piece tested and answers read');
}

const breakBrute: Approach<Break, boolean> = {
  key: 'brute',
  name: 'Plain recursion over the first word',
  idea: 'The string can be split if some dictionary word is a prefix of it and the rest can be split too. Trying every prefix and recursing on the rest is correct, but a failing tail is tried again every time a different set of cuts reaches it, so the calls double with each letter (60 calls for "aaaaaab" with the words a, aa, aaa, aaaa).',
  listing: `function solve({ s, wordDict }) {
  const dict = new Set(wordDict);
  const can = (start) => {
    if (start === s.length) {
      return true;
    }
    for (let end = start + 1; end <= s.length; end++) {
      if (dict.has(s.slice(start, end)) && can(end)) {
        return true;
      }
    }
    return false;
  };
  return can(0);
}`,
  syntaxLines: [6, 10, 11, 13, 15],
  notes: [
    breakHeader,
    dictNote,
    N(3, 'Defines can(start): can the part of s from index start onward be split into words?', 'The whole answer is can(0), and each tail is decided through shorter tails.', 'An arrow function that calls itself by name and reads s and dict from outside.', 'Working on prefixes instead (can the first k letters be split?) is the mirror image.', 'Top-down recursion over the positions of a string.'),
    N(4, 'Checks whether nothing is left to split.', 'Reaching the end means every letter has been covered by a word.', 'A strict comparison of start with the string length.', 'The empty tail is the natural place for the recursion to stop.', 'The base case of a recursion that consumes a string.'),
    N(5, 'Returns true: the empty tail needs no words.', 'All the cuts made so far were dictionary words, so this split works.', 'An early return of true.', 'Returning false here would make every split fail.', 'Success base cases of a search.'),
    N(7, 'Tries every possible end for the next word.', 'The next word starts at start and could be any length up to the rest of the string.', 'end runs from start + 1 to s.length; s.slice(start, end) is the candidate word.', 'Limiting end to the longest dictionary word would save time on big inputs.', 'Trying every choice of the next piece.'),
    N(8, 'Checks the piece is a word and, if so, whether the rest can be split.', 'Both must hold for this cut to lead to a full split.', 'dict.has tests the piece; && only recurses when the piece is a word.', 'Testing the piece first avoids recursing on tails that cannot be reached.', 'Pruning a search with a cheap test before the costly one.'),
    N(9, 'Returns true as soon as one cut works.', 'One valid split is enough to answer yes.', 'An early return from inside the loop.', 'Collecting all splits would answer a different question (how many, or which).', 'Early exit in an existence search.'),
    N(12, 'Returns false: no word starting here leads to a full split.', 'Every possible next word was tried and none worked.', 'The fall-through return after the loop.', 'Nothing is stored, so another path reaching this start repeats all the work.', 'The failure case of an existence search.'),
    N(14, 'Starts the recursion at the first letter and returns its answer.', 'The whole string has to be split, from index 0 to the end.', 'One call; the helper makes every other call it needs.', 'A forward loop over positions (the optimal approach) avoids recursion entirely.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(2ⁿ · n)', space: 'O(n)', reason: 'A failing tail can be reached through every subset of earlier cuts, so the calls double with each letter, and each call slices up to n pieces; the stack is at most n deep.' },
  run({ s, wordDict }, t) {
    const n = s.length;
    const calls = new CallTree();
    t.emit('dict', 2, `dict = {${wordDict.join(', ')}}: a Set for fast "is this a word?" checks.`, calls.pic(), [['words', wordDict.length]]);
    t.emit('define', 3, `Define can(start): can "${s}" from index start onward be split into words?`, calls.pic(), [['s', s]]);
    const go = (start: number): boolean => {
      calls.enter(`can(${S(start)})`);
      t.emit('call', 4, start === n ? `can(${S(start)}) is called: nothing is left to split.` : `can(${S(start)}) is called: split "${s.slice(start)}".`, calls.pic(), [['start', start], ['calls', calls.size]]);
      if (start === n) {
        calls.settle('true');
        t.emit('base', 5, 'Every letter is covered by a word, so return true.', calls.pic(), [['returns', true]]);
        calls.pop();
        return true;
      }
      t.emit('loop', 7, `Try every next word starting at index ${S(start)}, ending at ${S(start + 1)} to ${S(n)}.`, calls.pic(), [['start', start]]);
      for (let end = start + 1; end <= n; end++) {
        const piece = s.slice(start, end);
        const isWord = wordDict.includes(piece);
        const rest = isWord ? go(end) : false;
        t.emit('try', 8, !isWord ? `"${piece}" is not a word, so skip it.` : rest ? `"${piece}" is a word and can(${S(end)}) is true.` : `"${piece}" is a word, but can(${S(end)}) is false.`, calls.pic(), [['end', end], ['piece', piece]]);
        if (rest) {
          calls.settle('true');
          t.emit('yes', 9, `can(${S(start)}) returns true: "${piece}" then the rest works.`, calls.pic(), [['returns', true]]);
          calls.pop();
          return true;
        }
      }
      calls.settle('false');
      t.emit('no', 12, `No word starting at index ${S(start)} leads to a full split: can(${S(start)}) is false.`, calls.pic(), [['returns', false]]);
      calls.pop();
      return false;
    };
    const out = go(0);
    calls.finish(S(out));
    t.emit('answer', 14, `"${s}" ${out ? 'can' : 'cannot'} be split into dictionary words (${S(calls.size)} calls).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const breakMemo: Approach<Break, boolean> = {
  key: 'better',
  name: 'Recursion with a memo per start index',
  idea: 'The same recursion, with each can(start) stored the first time it is settled. A failing tail is then explored once and every later path that reaches it gets the stored false at once, so the work drops to O(n²) slices.',
  listing: `function solve({ s, wordDict }) {
  const dict = new Set(wordDict);
  const memo = new Array(s.length).fill(null);
  const can = (start) => {
    if (start === s.length) {
      return true;
    }
    if (memo[start] !== null) {
      return memo[start];
    }
    for (let end = start + 1; end <= s.length; end++) {
      if (dict.has(s.slice(start, end)) && can(end)) {
        memo[start] = true;
        return true;
      }
    }
    memo[start] = false;
    return false;
  };
  return can(0);
}`,
  syntaxLines: [7, 10, 15, 16, 19, 21],
  notes: [
    breakHeader,
    dictNote,
    N(3, 'Creates the memo: one slot per start index, null meaning "not settled yet".', 'Remembered answers do not have to be recomputed by later calls.', 'new Array(n).fill(null) gives n empty slots.', 'null is used because both true and false are real answers that must be stored.', 'Memoisation of a boolean recursion with one argument.'),
    N(4, 'Defines can(start), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(5, 'Checks whether nothing is left to split.', 'Reaching the end means every letter has been covered by a word.', 'A strict comparison of start with the string length.', 'The memo has no slot for this index, so it is answered before the memo is read.', 'The base case of a recursion that consumes a string.'),
    N(6, 'Returns true: the empty tail needs no words.', 'All the cuts made so far were dictionary words.', 'An early return of true.', 'Returning false here would make every split fail.', 'Success base cases of a search.'),
    N(8, 'Checks whether can(start) has already been settled.', 'A stored answer can be returned without any more slicing.', 'Compares the slot with null, the "not settled" marker.', 'Testing the slot for truthiness would wrongly treat a stored false as missing.', 'The cache look-up that comes before any real work.'),
    N(9, 'Returns the stored answer for this start index.', 'This is the step that stops a failing tail being explored again and again.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(11, 'Tries every possible end for the next word.', 'The next word could be any length up to the rest of the string.', 'end runs from start + 1 to s.length.', 'The same loop as the plain recursion; only the memo around it is new.', 'Trying every choice of the next piece.'),
    N(12, 'Checks the piece is a word and, if so, whether the rest can be split.', 'Both must hold for this cut to lead to a full split.', 'dict.has tests the piece; && only recurses when it is a word, often hitting the memo.', 'Testing the piece first avoids recursing on tails that cannot be reached.', 'Pruning a search with a cheap test before the costly one.'),
    N(13, 'Stores true for this start index.', 'Any later call for the same tail gets the answer for free.', 'Writes true into the slot before returning.', 'In this problem a true answer ends the whole search, but storing it keeps the pattern uniform.', 'Filling a cache as answers are found.'),
    N(14, 'Returns true as soon as one cut works.', 'One valid split is enough to answer yes.', 'An early return from inside the loop.', 'Collecting all splits would answer a different question.', 'Early exit in an existence search.'),
    N(17, 'Stores false for this start index.', 'This is the entry that saves the most work: other paths reach failing tails often.', 'Writes false into the slot once every end has been tried.', 'Without it, the next path to this index would retry every word again.', 'Caching failures, not only successes.'),
    N(18, 'Returns false: no word starting here leads to a full split.', 'Every possible next word was tried and none worked.', 'The fall-through return after the loop.', 'Returning memo[start] would be the same value.', 'The failure case of an existence search.'),
    N(20, 'Starts the recursion at the first letter and returns its answer.', 'The whole string has to be split, from index 0 to the end.', 'One call; the helper fills the memo on the way back up.', 'A forward loop over positions (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Each of the n start indexes is settled once by trying up to n ends, and each slice costs up to n letters; the memo and the stack each hold at most n entries.' },
  run({ s, wordDict }, t) {
    const n = s.length;
    const memo: Slot[] = new Array<Slot>(n).fill(null);
    const pic = (cur: number | null, piece: readonly [number, number] | null = null, deps: ReadonlyArray<number> = []) => breakPic(s, 'memo', memo, cur, deps, piece);
    t.emit('dict', 2, `dict = {${wordDict.join(', ')}}: a Set for fast "is this a word?" checks.`, pic(null), [['words', wordDict.length]]);
    t.emit('memo', 3, `The memo has ${S(n)} empty slot(s), one per start index (T = true, F = false).`, pic(null), [['slots', n]]);
    t.emit('define', 4, 'Define can(start), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (start: number): boolean => {
      const here = start < n ? start : null;
      t.emit('call', 5, start === n ? `can(${S(start)}) is called: nothing is left to split.` : `can(${S(start)}) is called: split "${s.slice(start)}".`, pic(here), [['start', start]]);
      if (start === n) {
        t.emit('base', 6, 'Every letter is covered by a word, so return true.', pic(null), [['returns', true]]);
        return true;
      }
      const known = memo[start] ?? null;
      t.emit('memo?', 8, known === null ? `can(${S(start)}) is not in the memo yet, so work it out.` : `can(${S(start)}) is already in the memo: ${known}.`, pic(here), [['start', start]]);
      if (known !== null) {
        t.emit('hit', 9, `Return the stored ${known === 'T' ? 'true' : 'false'} without trying any words.`, pic(here), [['returns', known === 'T']]);
        return known === 'T';
      }
      for (let end = start + 1; end <= n; end++) {
        const piece = s.slice(start, end);
        t.emit('loop', 11, `Next word candidate: "${piece}" (indexes ${S(start)} to ${S(end - 1)}).`, pic(here, [start, end]), [['end', end], ['piece', piece]]);
        const isWord = wordDict.includes(piece);
        const rest = isWord ? go(end) : false;
        t.emit('try', 12, !isWord ? `"${piece}" is not a word, so skip it.` : rest ? `"${piece}" is a word and can(${S(end)}) is true.` : `"${piece}" is a word, but can(${S(end)}) is false.`, pic(here, [start, end], isWord && end < n ? [end] : []), [['piece', piece], ['rest', rest]]);
        if (rest) {
          memo[start] = 'T';
          t.emit('storeT', 13, `memo[${S(start)}] = true.`, pic(here), [['memo', true]]);
          t.emit('yes', 14, `can(${S(start)}) returns true: "${piece}" then the rest works.`, pic(here), [['returns', true]]);
          return true;
        }
      }
      memo[start] = 'F';
      t.emit('storeF', 17, `memo[${S(start)}] = false: no word starting here leads to a full split.`, pic(here), [['memo', false]]);
      t.emit('no', 18, `can(${S(start)}) returns false.`, pic(here), [['returns', false]]);
      return false;
    };
    const out = go(0);
    t.emit('answer', 20, `"${s}" ${out ? 'can' : 'cannot'} be split into dictionary words.`, pic(null), [['answer', out]]);
    return out;
  },
};

export const wordBreak: AlgorithmDef<Break, boolean> = {
  id: 'word-break',
  title: 'Word break: split a string into dictionary words',
  source: credit(41, 'Word Break', 469, 'word-break'),
  family: 'dp',
  catalogueIds: ['t0041'],
  fields: [
    { name: 's', label: 'String', hint: '1 to 7 lowercase letters.' },
    { name: 'wordDict', label: 'Dictionary words', hint: '1 to 5 different words of 1 to 4 lowercase letters, commas between.' },
  ],
  limits: 'String of 1 to 7 lowercase letters; 1 to 5 different dictionary words of 1 to 4 letters. (The original allows a 300-letter string and 1,000 words of up to 20 letters; Odyssey stops at 7 letters so the plain recursion, which makes 60 calls for "aaaaaab" with the words a, aa, aaa, aaaa, stays short enough to watch.)',
  parse(raw): Parsed<Break> {
    const s = lowerWord(raw['s'], 's', 1, 7);
    if (!s.ok) return s;
    const parts = (raw['wordDict'] ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length === 0) return err('wordDict', 'Enter at least one word.');
    if (parts.length > 5) return err('wordDict', `${S(parts.length)} words is over the limit of 5.`);
    for (const p of parts) {
      if (!/^[a-z]{1,4}$/.test(p)) return err('wordDict', `"${p}" must be 1 to 4 lowercase letters.`);
    }
    if (new Set(parts).size !== parts.length) return err('wordDict', 'Each dictionary word may appear only once.');
    return { ok: true, input: { s: s.input, wordDict: parts } };
  },
  optimalName: 'Bottom-up over prefix lengths',
  approaches: [breakBrute, breakMemo],
  listing: `function solve({ s, wordDict }) {
  const dict = new Set(wordDict);
  const ok = new Array(s.length + 1).fill(false);
  ok[0] = true;
  for (let end = 1; end <= s.length; end++) {
    for (let start = 0; start < end; start++) {
      if (ok[start] && dict.has(s.slice(start, end))) {
        ok[end] = true;
        break;
      }
    }
  }
  return ok[s.length];
}`,
  syntaxLines: [10, 11, 12, 14],
  notes: [
    breakHeader,
    dictNote,
    N(3, 'Creates ok: ok[k] will say whether the first k letters can be split into words.', 'Each prefix is decided from shorter prefixes, so their answers must be kept.', 'new Array(n + 1).fill(false): one slot per prefix length 0 to n.', 'A memo over start indexes (the better approach) is the same idea read from the other end.', 'Bottom-up DP over the prefixes of a string.'),
    N(4, 'Marks the empty prefix as splittable.', 'Zero letters need zero words; every real split builds on this.', 'A plain assignment to slot 0.', 'Without it no prefix could ever become true.', 'Seeding the first cell of a bottom-up table.'),
    N(5, 'Visits the prefixes of length 1 to n in order.', 'Prefix end reads only shorter prefixes, which are finished by then.', 'A counting loop over the end of the prefix.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up DP over the positions of a string.'),
    N(6, 'Tries every place the last word of this prefix could start.', 'The last word is s.slice(start, end) for some start before end.', 'A counting loop from 0 up to end − 1.', 'Starting from end − 1 and going left finds short last words first; either order is correct.', 'Trying every choice of the last piece.'),
    N(7, 'Checks the part before the last word splits and the last word is in the dictionary.', 'Both must hold for the prefix to split with this last word.', 'ok[start] is read first because it is cheaper than slicing and looking up.', 'Swapping the two tests gives the same answer with more slicing.', 'Combining a stored answer with a fresh check.'),
    N(8, 'Marks prefix end as splittable.', 'One working last word is enough.', 'A plain assignment to slot end.', 'Counting every working start would answer "how many ways" instead.', 'Recording a yes in an existence DP.'),
    N(9, 'Stops trying other starts for this prefix.', 'The answer for this prefix cannot change once it is true.', 'break leaves only the inner loop.', 'Carrying on would be correct but wasted work.', 'Early exit in an existence check.'),
    N(13, 'Returns whether the whole string can be split.', 'The whole string is the prefix of length n.', 'A plain read of the last slot.', 'Nothing else is left to compute.', 'Reading the final answer from a DP table.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Two nested loops try about n²/2 (start, end) pairs and each slice costs up to n letters; the table holds n + 1 booleans.' },
  run({ s, wordDict }, t) {
    const n = s.length;
    const row: Slot[] = new Array<Slot>(n + 1).fill(null);
    const pic = (cur: number | null, piece: readonly [number, number] | null = null, deps: ReadonlyArray<number> = []) => breakPic(s, 'ok', row, cur, deps, piece);
    t.emit('dict', 2, `dict = {${wordDict.join(', ')}}: a Set for fast "is this a word?" checks.`, pic(null), [['words', wordDict.length]]);
    const ok: boolean[] = new Array<boolean>(n + 1).fill(false);
    t.emit('table', 3, `ok has ${S(n + 1)} slots, one per prefix length 0 to ${S(n)}, all false (T = true, F = false).`, pic(null), [['slots', n + 1]]);
    ok[0] = true;
    row[0] = 'T';
    t.emit('seed', 4, 'ok[0] = true: the empty prefix needs no words.', pic(0), [['ok[0]', true]]);
    for (let end = 1; end <= n; end++) {
      t.emit('end', 5, `Prefix "${s.slice(0, end)}" (length ${S(end)}): where could its last word start?`, pic(end), [['end', end]]);
      for (let start = 0; start < end; start++) {
        t.emit('start', 6, `Last word candidate "${s.slice(start, end)}", starting at index ${S(start)}.`, pic(end, [start, end]), [['start', start]]);
        const piece = s.slice(start, end);
        const hit = (ok[start] ?? false) && wordDict.includes(piece);
        t.emit('test', 7, !(ok[start] ?? false) ? `ok[${S(start)}] is false: "${s.slice(0, start)}" cannot be split, so skip.` : hit ? `ok[${S(start)}] is true and "${piece}" is a word.` : `ok[${S(start)}] is true but "${piece}" is not a word.`, pic(end, [start, end], [start]), [['ok[start]', ok[start] ?? false], ['piece', piece]]);
        if (hit) {
          ok[end] = true;
          row[end] = 'T';
          t.emit('mark', 8, `ok[${S(end)}] = true: "${s.slice(0, start)}" splits, then "${piece}".`, pic(end, [start, end], [start]), [['ok[end]', true]]);
          t.emit('break', 9, `Prefix length ${S(end)} is settled, so stop trying other starts.`, pic(end), [['end', end]]);
          break;
        }
      }
      if (!(ok[end] ?? false)) row[end] = 'F';
    }
    const out = ok[n] ?? false;
    t.emit('answer', 13, `ok[${S(n)}] = ${S(out)}: "${s}" ${out ? 'can' : 'cannot'} be split into dictionary words.`, pic(n), [['answer', out]]);
    return out;
  },
  oracle({ s, wordDict }) {
    // Try every way of placing cuts between letters (one bit per gap) and check every piece.
    const gaps = s.length - 1;
    for (let mask = 0; mask < 1 << gaps; mask++) {
      let from = 0;
      let good = true;
      for (let g = 0; g <= gaps && good; g++) {
        if (g === gaps || (mask >> g) & 1) {
          good = wordDict.includes(s.slice(from, g + 1));
          from = g + 1;
        }
      }
      if (good) return true;
    }
    return false;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string and a list of different dictionary words, decide whether the string can be cut into pieces so that every piece is a dictionary word. A word may be used any number of times, and every letter must belong to exactly one piece.',
    inputFormat: 'A string of 1 to 7 lowercase letters, and 1 to 5 different dictionary words of 1 to 4 lowercase letters each.',
    outputFormat: 'true if such a split exists, otherwise false.',
    intuition: 'Some word has to come first. If a dictionary word is a prefix of the string, the question repeats on what is left. So "can the tail from index i be split?" depends only on i, and those answers can be shared by every path of cuts that reaches i.',
    bruteForce: 'Recursion that tries every dictionary word at the front and recurses on the rest: correct, but a failing tail is retried through every combination of earlier cuts, so the calls double with each letter (60 calls for "aaaaaab" with a, aa, aaa, aaaa).',
    optimal: 'Fill ok[0..n] from left to right: ok[0] is true, and ok[end] is true when some ok[start] is true and s.slice(start, end) is a word. O(n²) pairs, each with an O(n) slice, and O(n) memory.',
    edgeCases: ['The whole string is one dictionary word: true at once.', 'A word reused several times, like "nono" from "no".', 'Every prefix is a word but the last letter is not covered: false after trying many cuts.', 'A one-letter string: it splits only if that letter is itself a word.'],
    mistakes: ['Greedily taking the longest (or shortest) word at each step, which can paint you into a corner.', 'Testing a memo slot for truthiness, so a stored false is recomputed every time.', 'Forgetting ok[0] = true, so no prefix ever becomes true.', 'Off-by-one slices: s.slice(start, end) excludes index end.'],
    hints: ['Which word comes first? What is left after it?', 'Once you know whether the tail starting at index i can be split, does it matter how you reached i?', 'Turn it around: when can the first k letters be split?'],
    interview: 'Give the recurrence over start index (or prefix length), point out why greedy fails with a small example of your own, then go from recursion to memo to the table. Mention bounding end by the longest word and using a trie when the dictionary is large.',
  },
  examples: [
    { name: 'Backtrack needed', raw: { s: 'sunhat', wordDict: 'su, nha, sun, hat' }, why: '"su" + "nha" leaves "t", which is no word; "sun" + "hat" works, so the answer is true.' },
    { name: 'Last letter stranded', raw: { s: 'aaab', wordDict: 'a, aa' }, why: 'Every split of the "a"s works, but "b" is never covered, so the answer is false; the memo stops the repeated tails.' },
    { name: 'Reused word', raw: { s: 'nono', wordDict: 'no' }, why: 'The single word "no" is used twice, so the answer is true.' },
    { name: 'One letter', raw: { s: 'x', wordDict: 'y, x' }, why: 'The string is itself a dictionary word, so the answer is true.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, 5);
    const words = new Set<string>();
    while (words.size < count) words.add(randWord(rand, randInt(rand, 1, 3), 'ab'));
    const list = [...words];
    let s = '';
    if (rand() < 0.5) {
      while (s.length < 7) {
        const w = list[randInt(rand, 0, list.length - 1)] ?? 'a';
        if (s.length + w.length > 7) break;
        s += w;
      }
      if (s === '') s = 'a';
      if (rand() < 0.4 && s.length < 7) s += 'b';
    } else {
      s = randWord(rand, randInt(rand, 1, 7), 'ab');
    }
    return { s, wordDict: list.join(', ') };
  },
};

// ───────────────────────────── 470 Count palindromic subsequences ─────────────────────────────

interface Pal {
  readonly s: string;
}

const palHeader = N(
  1,
  'Declares solve, which takes the string whose palindromic subsequences are counted.',
  'The count depends only on the letters of s and their order.',
  'The input object is destructured so the string can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Interval DP over the substrings of one string.',
);

const palMatchNote = (line: number, how: string): LineNote =>
  N(line, 'Counts the palindromes of s[i..j] when its two end letters are equal.', 'Inclusion–exclusion gives left + right − middle; the equal ends then add every middle palindrome again (wrapped by the pair) plus the pair alone, so the middle cancels and 1 remains.', how, 'Writing + count(middle) + 1 − count(middle) would be the same number with an extra call.', 'Counting subsequences of an interval by its two ends.');
const palMissNote = (line: number, how: string): LineNote =>
  N(line, 'Counts the palindromes of s[i..j] when its two end letters differ.', 'No palindrome can use both ends, so it lies in s[i+1..j] or s[i..j−1]; those two overlap in s[i+1..j−1], which is subtracted once.', how, 'Adding the two sides without the subtraction would count the middle twice.', 'Inclusion–exclusion over two overlapping intervals.');

const palBrute: Approach<Pal, number> = {
  key: 'brute',
  name: 'Plain recursion on the two ends',
  idea: 'Count the palindromes inside s[i..j] from the counts of the slightly shorter intervals: drop the left end, drop the right end, and correct for what both of those contain. Correct, but each call makes two or three more on overlapping intervals, so the calls grow exponentially (61 calls for five different letters).',
  listing: `function solve({ s }) {
  const count = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (i === j) {
      return 1;
    }
    if (s[i] === s[j]) {
      return count(i + 1, j) + count(i, j - 1) + 1;
    }
    return count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1);
  };
  return count(0, s.length - 1);
}`,
  syntaxLines: [5, 8, 11, 13, 15],
  notes: [
    palHeader,
    N(2, 'Defines count(i, j): the palindromic subsequences inside s[i..j], counted by position.', 'The answer is count over the whole string, and each interval is built from shorter ones.', 'An arrow function that calls itself by name and reads s from the outer scope.', 'Counting by chosen positions means two equal-looking picks from different places both count.', 'Top-down interval recursion.'),
    N(3, 'Checks whether the interval is empty.', 'The "middle" of two neighbouring letters is empty, and it must count as nothing.', 'i > j means no letters lie between the two ends.', 'Treating this as a real interval would need a special case in every formula.', 'The base case of an interval recursion.'),
    N(4, 'Returns 0: an empty interval holds no non-empty subsequence.', 'Only non-empty palindromes are counted.', 'An early return of zero.', 'Returning 1 here would quietly count the empty subsequence.', 'Base cases that anchor a counting recursion.'),
    N(6, 'Checks whether the interval is a single letter.', 'One letter has exactly one non-empty subsequence, itself, and it is a palindrome.', 'A strict comparison of the two ends.', 'The general formula would give 1 too, but only by reading two empty intervals.', 'The second base case of an interval recursion.'),
    N(7, 'Returns 1 for a single letter.', 'That letter alone reads the same both ways.', 'An early return of one.', 'No other value makes sense for a one-letter interval.', 'Base cases that anchor a counting recursion.'),
    N(9, 'Checks whether the two end letters are equal.', 'Equal ends can wrap around any inner palindrome to make a new one.', 'Compares s[i] with s[j].', 'Both cases share the left + right part; only the correction differs.', 'Interval DPs that branch on the end characters.'),
    palMatchNote(10, 'Two recursive calls, added, plus 1.'),
    palMissNote(12, 'Three recursive calls: left + right − middle.'),
    N(14, 'Counts over the whole string and returns it.', 'The question covers every palindromic subsequence of s.', 'One call on the interval 0..n − 1.', 'Building up from short intervals (the optimal approach) avoids recursion entirely.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(3ⁿ)', space: 'O(n)', reason: 'A call on unequal ends makes three calls on intervals one or two letters shorter, so the call tree grows exponentially (61 calls for 5 different letters); the stack is at most n deep.' },
  run({ s }, t) {
    const calls = new CallTree();
    const name = (i: number, j: number): string => `c(${S(i)}, ${S(j)})`;
    t.emit('define', 2, `Define count(i, j): the palindromic subsequences inside "${s}" from index i to j.`, calls.pic(), [['s', s]]);
    const go = (i: number, j: number): number => {
      calls.enter(name(i, j));
      t.emit('call', 3, i > j ? `${name(i, j)} is called: the interval is empty.` : `${name(i, j)} is called: the letters "${s.slice(i, j + 1)}".`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      const done = (v: number, line: number, why: string): number => {
        calls.settle(S(v));
        t.emit('return', line, why, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      };
      if (i > j) return done(0, 4, 'An empty interval holds no palindrome: return 0.');
      t.emit('one?', 6, i === j ? `Only the letter "${ch(s, i)}" is left.` : 'The interval has two or more letters.', calls.pic(), [['i', i], ['j', j]]);
      if (i === j) return done(1, 7, `"${ch(s, i)}" alone is a palindrome: return 1.`);
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('ends?', 9, a === b ? `Both ends are "${a}", so they can wrap the palindromes in between.` : `The ends "${a}" and "${b}" differ, so no palindrome uses both.`, calls.pic(), [['s[i]', a], ['s[j]', b]]);
      const right = go(i + 1, j);
      const left = go(i, j - 1);
      if (a === b) return done(right + left + 1, 10, `${name(i + 1, j)} + ${name(i, j - 1)} + 1 = ${S(right)} + ${S(left)} + 1 = ${S(right + left + 1)}.`);
      const mid = go(i + 1, j - 1);
      return done(right + left - mid, 12, `${name(i + 1, j)} + ${name(i, j - 1)} − ${name(i + 1, j - 1)} = ${S(right)} + ${S(left)} − ${S(mid)} = ${S(right + left - mid)}.`);
    };
    const out = go(0, s.length - 1);
    calls.finish(S(out));
    t.emit('answer', 14, `"${s}" has ${S(out)} palindromic subsequence(s), counted by position (${S(calls.size)} calls).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const palMemo: Approach<Pal, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with each count(i, j) stored in an n × n memo the first time it is found. There are only n² intervals, each worked out once, so the work drops to O(n²).',
  listing: `function solve({ s }) {
  const memo = Array.from({ length: s.length }, () => new Array(s.length).fill(-1));
  const count = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (i === j) {
      return 1;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    if (s[i] === s[j]) {
      memo[i][j] = count(i + 1, j) + count(i, j - 1) + 1;
    } else {
      memo[i][j] = count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1);
    }
    return memo[i][j];
  };
  return count(0, s.length - 1);
}`,
  syntaxLines: [6, 9, 12, 15, 17, 19, 21],
  notes: [
    palHeader,
    N(2, 'Creates the memo: one slot per interval (i, j), all −1.', 'Remembered counts do not have to be recomputed by later calls.', 'Array.from builds n separate rows, each filled with −1 meaning "not worked out yet".', 'A real count is never negative, so −1 cannot be mistaken for an answer.', 'Memoisation of an interval recursion.'),
    N(3, 'Defines count(i, j), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether the interval is empty.', 'The middle of two neighbouring letters is empty and counts as nothing.', 'i > j means no letters lie between the two ends.', 'This must come before the memo read, since memo[i][j] with i > j is never filled.', 'The base case of an interval recursion.'),
    N(5, 'Returns 0: an empty interval holds no non-empty subsequence.', 'Only non-empty palindromes are counted.', 'An early return of zero.', 'Returning 1 here would quietly count the empty subsequence.', 'Base cases that anchor a counting recursion.'),
    N(7, 'Checks whether the interval is a single letter.', 'One letter is exactly one palindrome.', 'A strict comparison of the two ends.', 'Answering it here keeps the diagonal of the memo free of trivial entries.', 'The second base case of an interval recursion.'),
    N(8, 'Returns 1 for a single letter.', 'That letter alone reads the same both ways.', 'An early return of one.', 'No other value makes sense for a one-letter interval.', 'Base cases that anchor a counting recursion.'),
    N(10, 'Checks whether count(i, j) has already been worked out.', 'A stored count can be returned without any more calls.', 'Compares the slot with the −1 marker.', 'A Map keyed by "i,j" would read the same way but costs a string per call.', 'The cache look-up that comes before any real work.'),
    N(11, 'Returns the stored count for this interval.', 'This is the step that turns exponential work into n² work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(13, 'Checks whether the two end letters are equal.', 'Equal ends can wrap around any inner palindrome to make a new one.', 'Compares s[i] with s[j].', 'The same split as the plain recursion; only the memo is new.', 'Interval DPs that branch on the end characters.'),
    palMatchNote(14, 'Two recursive calls, added, plus 1, written straight into the memo.'),
    palMissNote(16, 'Three recursive calls, left + right − middle, written into the memo; most are hits now.'),
    N(18, 'Returns the count now stored for (i, j).', 'The caller builds its own count from this one.', 'Reads the slot that one of the two branches just filled.', 'Returning the slot keeps both branches ending in one place.', 'The end of a memoised recursive call.'),
    N(20, 'Counts over the whole string and returns it.', 'The question covers every palindromic subsequence of s.', 'One call on the interval 0..n − 1.', 'A loop over the table (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n(n − 1)/2 intervals longer than one letter is worked out once with constant work; the memo holds n² slots and the stack is at most n deep.' },
  run({ s }, t) {
    const n = s.length;
    const memo = emptyBoard(n, n);
    const labels = s.split('').map((c, k) => `${S(k)} ${c}`);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(labels, labels, memo, cur, deps.filter(([a, b]) => a <= b));
    const name = (i: number, j: number): string => `c(${S(i)}, ${S(j)})`;
    t.emit('memo', 2, `The memo has ${S(n)} × ${S(n)} slots, row i and column j for the interval i..j, every slot −1.`, pic(null), [['n', n]]);
    t.emit('define', 3, 'Define count(i, j), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const here: Pos | null = i <= j ? [i, j] : null;
      t.emit('call', 4, i > j ? `${name(i, j)} is called: the interval is empty.` : `${name(i, j)} is called: the letters "${s.slice(i, j + 1)}".`, pic(here), [['i', i], ['j', j]]);
      if (i > j) {
        t.emit('base', 5, 'An empty interval holds no palindrome: return 0.', pic(null), [['returns', 0]]);
        return 0;
      }
      t.emit('one?', 7, i === j ? `Only the letter "${ch(s, i)}" is left.` : 'The interval has two or more letters.', pic(here), [['i', i], ['j', j]]);
      if (i === j) {
        t.emit('base', 8, `"${ch(s, i)}" alone is a palindrome: return 1.`, pic(here), [['returns', 1]]);
        return 1;
      }
      const known = memo[i]?.[j] ?? null;
      t.emit('memo?', 10, known === null ? `${name(i, j)} is not in the memo yet, so work it out.` : `${name(i, j)} is already in the memo: ${known}.`, pic(here), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 11, `Return the stored ${known} without any further calls.`, pic(here), [['returns', known]]);
        return Number(known);
      }
      const a = ch(s, i);
      const b = ch(s, j);
      t.emit('ends?', 13, a === b ? `Both ends are "${a}".` : `The ends "${a}" and "${b}" differ.`, pic(here), [['s[i]', a], ['s[j]', b]]);
      const right = go(i + 1, j);
      const left = go(i, j - 1);
      let out: number;
      if (a === b) {
        out = right + left + 1;
        put(memo, i, j, S(out));
        t.emit('match', 14, `memo[${S(i)}][${S(j)}] = ${S(right)} + ${S(left)} + 1 = ${S(out)}.`, pic(here, [[i + 1, j], [i, j - 1]]), [['memo', out]]);
      } else {
        const mid = go(i + 1, j - 1);
        out = right + left - mid;
        put(memo, i, j, S(out));
        t.emit('miss', 16, `memo[${S(i)}][${S(j)}] = ${S(right)} + ${S(left)} − ${S(mid)} = ${S(out)}.`, pic(here, [[i + 1, j], [i, j - 1], [i + 1, j - 1]]), [['memo', out]]);
      }
      t.emit('return', 18, `${name(i, j)} returns ${S(out)}.`, pic(here), [['returns', out]]);
      return out;
    };
    const out = go(0, n - 1);
    t.emit('answer', 20, `"${s}" has ${S(out)} palindromic subsequence(s), counted by position.`, pic(null), [['answer', out]]);
    return out;
  },
};

export const countPalindromicSubsequences: AlgorithmDef<Pal, number> = {
  id: 'count-palindromic-subsequences',
  title: 'Count palindromic subsequences',
  source: credit(311, 'Count Palindromic Subsequences', 470, 'count-palindromic-subsequences'),
  family: 'dp',
  catalogueIds: ['t0311'],
  fields: [{ name: 's', label: 'String', hint: '1 to 5 lowercase letters.' }],
  limits: '1 to 5 lowercase letters. (The original allows 30 letters, small enough that the count needs no modulus; Odyssey stops at 5 so the plain recursion, which makes 61 calls for five different letters, stays short enough to watch.)',
  parse(raw): Parsed<Pal> {
    const w = lowerWord(raw['s'], 's', 1, 5);
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Bottom-up intervals with two rolling rows',
  approaches: [palBrute, palMemo],
  listing: `function solve({ s }) {
  const n = s.length;
  let below = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const row = new Array(n).fill(0);
    row[i] = 1;
    for (let j = i + 1; j < n; j++) {
      if (s[i] === s[j]) {
        row[j] = below[j] + row[j - 1] + 1;
      } else {
        row[j] = below[j] + row[j - 1] - below[j - 1];
      }
    }
    below = row;
  }
  return below[n - 1];
}`,
  syntaxLines: [10, 12, 13, 15, 17],
  notes: [
    palHeader,
    N(2, 'Keeps the length of the string, the size of every table row.', 'Row i holds count(i, j) for every end j from 0 to n − 1.', 'A const read from s.length.', 'Reading s.length everywhere works too; a name keeps the loops short.', 'Sizing the rows of an interval DP table.'),
    N(3, 'Starts the "row below" (row i + 1) as all zeros.', 'The first row built, i = n − 1, never reads it, and zeros stand for empty intervals.', 'new Array(n).fill(0).', 'A full n × n table would keep every row; only the one below is ever read.', 'Seeding a rolling-row DP.'),
    N(4, 'Visits the start index i from the last letter back to the first.', 'count(i, j) reads row i + 1, so that row must be finished first.', 'A counting loop that runs downwards.', 'Looping by interval length instead also works, but then whole rows cannot be dropped.', 'Interval DP filled from the bottom row up.'),
    N(5, 'Creates row i, all zeros.', 'Slots with j < i are empty intervals and must read as 0.', 'new Array(n).fill(0) for the new row.', 'Reusing one array in place would overwrite values row i still needs from below.', 'Building one fresh row of a rolling table.'),
    N(6, 'Sets count(i, i) = 1: a single letter is one palindrome.', 'Every longer interval in this row starts from this slot.', 'A plain assignment on the diagonal.', 'This is the "i === j" base case of the recursion.', 'Seeding the diagonal of an interval table.'),
    N(7, 'Visits the end index j from i + 1 to the last letter.', 'row[j] reads row[j − 1], so the ends go left to right.', 'A counting loop starting just after i.', 'Starting at i + 1 skips the diagonal already set on the line above.', 'Filling one row of an interval DP.'),
    N(8, 'Checks whether the two end letters are equal.', 'Equal ends can wrap around any inner palindrome to make a new one.', 'Compares s[i] with s[j].', 'The same split as the recursion, now inside two loops.', 'Interval DPs that branch on the end characters.'),
    palMatchNote(9, 'below[j] is count(i + 1, j); row[j − 1] is count(i, j − 1).'),
    palMissNote(11, 'below[j], row[j − 1] and below[j − 1] are the right, left and middle intervals.'),
    N(14, 'Makes the finished row the "row below" for the next start index.', 'Row i − 1 reads only row i, so older rows can be forgotten.', 'Rebinds below to the array just built.', 'Copying values would work but is slower than swapping the reference.', 'Rolling rows: keeping only the last row of a table.'),
    N(16, 'Returns count(0, n − 1): the whole string.', 'After the loop below is row 0, whose last slot covers every letter.', 'A plain read of below[n − 1].', 'With a full table this would be dp[0][n − 1], the same number.', 'Reading the final answer from an interval table.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n(n − 1)/2 intervals is filled once with constant work, and only two rows of n counts are kept instead of the whole table.' },
  run({ s }, t) {
    const n = s.length;
    const table = emptyBoard(n, n);
    const labels = s.split('').map((c, k) => `${S(k)} ${c}`);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos>, i: number) => boardPic(labels, labels, table, cur, deps.filter(([a, b]) => a <= b), 'intervals read to compute it', i, i + 1);
    t.emit('n', 2, `n = ${S(n)}: row i will hold count(i, j) for every end j.`, pic(null, [], 0), [['n', n]]);
    let below: number[] = new Array<number>(n).fill(0);
    t.emit('below', 3, 'below starts as all zeros; the last row never reads it.', pic(null, [], 0), [['below', below.join(',')]]);
    for (let i = n - 1; i >= 0; i--) {
      t.emit('row', 4, `Row ${S(i)}: intervals that start at "${ch(s, i)}" (index ${S(i)}).`, pic(null, [], i), [['i', i]]);
      const row: number[] = new Array<number>(n).fill(0);
      t.emit('new', 5, `row starts as ${S(n)} zero(s); slots before index ${S(i)} are empty intervals.`, pic(null, [], i), [['row', row.join(',')]]);
      row[i] = 1;
      put(table, i, i, '1');
      t.emit('diag', 6, `row[${S(i)}] = 1: "${ch(s, i)}" alone is one palindrome.`, pic([i, i], [], i), [['row[i]', 1]]);
      for (let j = i + 1; j < n; j++) {
        t.emit('col', 7, `Interval ${S(i)}..${S(j)}: the letters "${s.slice(i, j + 1)}".`, pic([i, j], [], i), [['i', i], ['j', j]]);
        const a = ch(s, i);
        const b = ch(s, j);
        t.emit('ends?', 8, a === b ? `Both ends are "${a}".` : `The ends "${a}" and "${b}" differ.`, pic([i, j], [], i), [['s[i]', a], ['s[j]', b]]);
        const r = at(below, j);
        const l = at(row, j - 1);
        if (a === b) {
          row[j] = r + l + 1;
          put(table, i, j, S(at(row, j)));
          t.emit('match', 9, `row[${S(j)}] = below[${S(j)}] + row[${S(j - 1)}] + 1 = ${S(r)} + ${S(l)} + 1 = ${S(at(row, j))}.`, pic([i, j], [[i + 1, j], [i, j - 1]], i), [['row[j]', at(row, j)]]);
        } else {
          const m = at(below, j - 1);
          row[j] = r + l - m;
          put(table, i, j, S(at(row, j)));
          t.emit('miss', 11, `row[${S(j)}] = below[${S(j)}] + row[${S(j - 1)}] − below[${S(j - 1)}] = ${S(r)} + ${S(l)} − ${S(m)} = ${S(at(row, j))}.`, pic([i, j], [[i + 1, j], [i, j - 1], [i + 1, j - 1]], i), [['row[j]', at(row, j)]]);
        }
      }
      below = row;
      t.emit('roll', 14, `Row ${S(i)} is done (${below.join(', ')}); it becomes below and older rows are no longer needed.`, pic(null, [], i), [['below', below.join(',')]]);
    }
    const out = at(below, n - 1);
    t.emit('answer', 16, `below[${S(n - 1)}] = ${S(out)}: "${s}" has ${S(out)} palindromic subsequence(s), counted by position.`, pic([0, n - 1], [], 0), [['answer', out]]);
    return out;
  },
  oracle({ s }) {
    // List every non-empty choice of positions (one bit each) and test the letters picked.
    let total = 0;
    for (let mask = 1; mask < 1 << s.length; mask++) {
      const picked = s.split('').filter((_, k) => (mask >> k) & 1);
      if (picked.join('') === [...picked].reverse().join('')) total++;
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A subsequence keeps some letters of a string in their original order, possibly with gaps. Count the non-empty subsequences of s that read the same forwards and backwards. Subsequences are told apart by the positions chosen, so two picks that spell the same word from different places both count.',
    inputFormat: 'One string of 1 to 5 lowercase letters.',
    outputFormat: 'One whole number: the number of palindromic subsequences, counted by position.',
    intuition: 'Look at the two ends of an interval. Every palindrome inside it either avoids the left end, avoids the right end, or uses both. Counting the first two groups double-counts the palindromes that avoid both ends, and the third group exists only when the two end letters are equal: then each inner palindrome, plus the empty middle, can be wrapped by the pair.',
    bruteForce: 'Recursion on count(i, j) from the three shorter intervals: correct, but the same intervals are recounted many times, so the calls grow exponentially (61 calls for five different letters). Listing all 2ⁿ subsequences directly is equally slow.',
    optimal: 'Fill the interval table from the last row up: the diagonal is 1, equal ends give right + left + 1, different ends give right + left − middle. Each row reads only the row below, so two rows suffice: O(n²) time and O(n) memory.',
    edgeCases: ['A single letter: exactly 1.', 'All letters the same: every non-empty choice is a palindrome, so the answer is 2ⁿ − 1.', 'All letters different: only the single letters count, so the answer is n.'],
    mistakes: ['Counting distinct palindromes instead of position choices ("zz" picked from different places counts each time here).', 'Forgetting to subtract the middle interval when the ends differ.', 'Adding the middle count again when the ends match, instead of just 1.', 'Filling rows top-down, so row i + 1 is not ready when row i reads it.'],
    hints: ['Split the palindromes inside s[i..j] by whether they use s[i], s[j], both or neither.', 'Which group is counted twice when you add "without the left end" and "without the right end"?', 'When the ends match, how many new palindromes does the pair create?'],
    interview: 'State count(i, j) and the two cases with the inclusion–exclusion reasoning, then go from recursion to memo to the interval table and two rows. Clarify early whether subsequences are counted by position or as distinct strings, and whether a modulus is needed; this version counts by position with no modulus.',
  },
  examples: [
    { name: 'Mixed letters', raw: { s: 'rarer' }, why: 'Five single letters, three "rr" pairs and five three-letter picks (rar twice, rer twice, rrr) add up to 13; "rarer" itself is not a palindrome.' },
    { name: 'All different', raw: { s: 'xyz' }, why: 'No two letters match, so only the three single letters are palindromes: 3.' },
    { name: 'All the same', raw: { s: 'zzzz' }, why: 'Every one of the 2⁴ − 1 = 15 non-empty choices of positions spells a palindrome, so the answer is 15 even though only 4 distinct words appear.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The only subsequence is "q" itself, so the answer is 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    return { s: rand() < 0.1 ? 'a'.repeat(n) : randWord(rand, n, 'abc') };
  },
};

// ───────────────────────────── 471 Matrix chain multiplication ─────────────────────────────

interface Dims {
  readonly nums: number[];
}

const mcmHeader = N(
  1,
  'Declares solve, which takes the list of matrix dimensions.',
  'Matrix i has nums[i − 1] rows and nums[i] columns, so this one list describes the whole chain.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Partition DP over a chain of items.',
);

const mcmBaseNotes = (o: number): LineNote[] => [
  N(3 + o, 'Checks whether the chain is a single matrix.', 'One matrix needs no multiplying at all.', 'A strict comparison of the first and last matrix numbers.', 'Stopping at i === j is enough because k always splits into two non-empty parts.', 'The base case of a partition recursion.'),
  N(4 + o, 'Returns 0 for a single matrix.', 'No multiplications are needed to "multiply" one matrix.', 'An early return of zero.', 'No other value makes sense for a chain of length one.', 'Base cases that anchor a minimum-cost recursion.'),
];

const mcmSplitNote = (line: number, how: string, choice: string): LineNote =>
  N(line, 'Prices splitting the chain after matrix k and keeps the cheapest split so far.', 'The last multiplication joins the product of i..k with the product of k + 1..j; that join costs nums[i − 1] · nums[k] · nums[j].', how, choice, 'Partition DPs that try every split point.');

const mcmBrute: Approach<Dims, number> = {
  key: 'brute',
  name: 'Plain recursion over the last split',
  idea: 'The final multiplication joins some left part of the chain with the right part. Try every split point, solve both sides the same way and add the cost of the join. Correct, but the same sub-chains are solved again and again, so the calls triple with every extra matrix (81 calls for 5 matrices).',
  listing: `function solve({ nums }) {
  const cost = (i, j) => {
    if (i === j) {
      return 0;
    }
    let best = Infinity;
    for (let k = i; k < j; k++) {
      const here = cost(i, k) + cost(k + 1, j) + nums[i - 1] * nums[k] * nums[j];
      best = Math.min(best, here);
    }
    return best;
  };
  return cost(1, nums.length - 1);
}`,
  syntaxLines: [5, 10, 12, 14],
  notes: [
    mcmHeader,
    N(2, 'Defines cost(i, j): the fewest scalar multiplications to multiply matrices i to j.', 'The answer is cost over the whole chain, and each chain is built from shorter ones.', 'An arrow function that calls itself by name and reads nums from the outer scope.', 'Numbering matrices from 1 lets matrix i use nums[i − 1] and nums[i] with no shifting.', 'Top-down partition recursion.'),
    ...mcmBaseNotes(0),
    N(6, 'Starts the best cost for this chain at Infinity.', 'Any real split is cheaper, so the first one tried replaces it.', 'A let that the loop below keeps lowering.', 'Starting from the first split instead would need that split priced separately.', 'Seeding a running minimum.'),
    N(7, 'Tries every place k to split the chain i..j.', 'The last multiplication could join i..k with k + 1..j for any k from i to j − 1.', 'A counting loop; both parts are never empty.', 'Letting k reach j would leave an empty right part.', 'Trying every split point of an interval.'),
    N(8, 'Prices one split: both sides, plus the join of the two results.', 'The left result is nums[i − 1] × nums[k] and the right is nums[k] × nums[j], so joining them costs the product of the three.', 'Two recursive calls plus one product.', 'Naming the price makes the min on the next line easy to read.', 'Partition DPs that try every split point.'),
    N(9, 'Keeps the cheaper of the best so far and this split.', 'Only the cheapest way to multiply i..j matters to the caller.', 'Math.min of the two.', 'Recording the best k too would let you print the brackets afterwards.', 'Minimum-cost recurrences with many choices.'),
    N(11, 'Returns the cheapest cost for matrices i to j.', 'The caller builds its own price from this one.', 'A plain return of the running minimum.', 'Nothing is stored, so the same sub-chain will be solved again.', 'The end of a recursive call that combines its children.'),
    N(13, 'Starts the recursion on the whole chain, matrices 1 to n − 1.', 'n numbers describe n − 1 matrices, and all of them must be multiplied.', 'One call; the helper makes every other call it needs.', 'Building up from short chains (the optimal approach) avoids recursion entirely.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(3ⁿ)', space: 'O(n)', reason: 'Each chain tries every split and recurses into both sides, so the calls roughly triple with each extra matrix (81 calls for 5 matrices); the stack is at most n deep.' },
  run({ nums }, t) {
    const calls = new CallTree();
    const name = (i: number, j: number): string => `cost(${S(i)}, ${S(j)})`;
    t.emit('define', 2, `Define cost(i, j): the fewest scalar multiplications to multiply matrices i to j of the ${S(nums.length - 1)}-matrix chain.`, calls.pic(), [['matrices', nums.length - 1]]);
    const go = (i: number, j: number): number => {
      calls.enter(name(i, j));
      t.emit('call', 3, i === j ? `${name(i, j)} is called: a single matrix (${S(at(nums, i - 1))}×${S(at(nums, i))}).` : `${name(i, j)} is called: matrices ${S(i)} to ${S(j)}.`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i === j) {
        calls.settle('0');
        t.emit('base', 4, 'One matrix needs no multiplying: return 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let best = Infinity;
      t.emit('best', 6, 'best = ∞ until the first split is priced.', calls.pic(), [['best', '∞']]);
      for (let k = i; k < j; k++) {
        t.emit('split', 7, `Split after matrix ${S(k)}: (${S(i)}..${S(k)}) × (${S(k + 1)}..${S(j)}).`, calls.pic(), [['k', k]]);
        const l = go(i, k);
        const r = go(k + 1, j);
        const join = at(nums, i - 1) * at(nums, k) * at(nums, j);
        const here = l + r + join;
        t.emit('price', 8, `here = ${S(l)} + ${S(r)} + ${S(at(nums, i - 1))}·${S(at(nums, k))}·${S(at(nums, j))} = ${S(here)}.`, calls.pic(), [['k', k], ['here', here]]);
        const before = best;
        best = Math.min(best, here);
        t.emit('min', 9, `best = min(${before === Infinity ? '∞' : S(before)}, ${S(here)}) = ${S(best)}.`, calls.pic(), [['best', best]]);
      }
      calls.settle(S(best));
      t.emit('return', 11, `${name(i, j)} returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const out = go(1, nums.length - 1);
    calls.finish(S(out));
    t.emit('answer', 13, `The whole chain needs ${S(out)} scalar multiplications at the least (${S(calls.size)} calls).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

/** Row/column labels for matrices 1..m: "A1 4×2". */
const matrixLabels = (nums: ReadonlyArray<number>): string[] => nums.slice(1).map((c, k) => `A${S(k + 1)} ${S(at(nums, k))}×${S(c)}`);

const mcmMemo: Approach<Dims, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with each cost(i, j) stored the first time it is found. There are only about n²/2 sub-chains, each solved once by trying up to n splits, so the work drops to O(n³).',
  listing: `function solve({ nums }) {
  const memo = Array.from({ length: nums.length }, () => new Array(nums.length).fill(-1));
  const cost = (i, j) => {
    if (i === j) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    let best = Infinity;
    for (let k = i; k < j; k++) {
      best = Math.min(best, cost(i, k) + cost(k + 1, j) + nums[i - 1] * nums[k] * nums[j]);
    }
    memo[i][j] = best;
    return best;
  };
  return cost(1, nums.length - 1);
}`,
  syntaxLines: [6, 9, 13, 16, 18],
  notes: [
    mcmHeader,
    N(2, 'Creates the memo: one slot per sub-chain (i, j), all −1.', 'Remembered costs do not have to be recomputed by later calls.', 'Array.from builds n separate rows, each filled with −1 meaning "not worked out yet".', 'Row and column 0 are never used, which keeps matrix numbers and indexes the same.', 'Memoisation of a partition recursion.'),
    N(3, 'Defines cost(i, j), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    ...mcmBaseNotes(1),
    N(7, 'Checks whether cost(i, j) has already been worked out.', 'A stored cost can be returned without trying any splits.', 'Compares the slot with the −1 marker; a real cost is never negative.', 'A Map keyed by "i,j" would read the same way but costs a string per call.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored cost for this sub-chain.', 'This is the step that turns exponential work into polynomial work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Starts the best cost for this chain at Infinity.', 'Any real split is cheaper, so the first one tried replaces it.', 'A let that the loop below keeps lowering.', 'The same seed as the plain recursion.', 'Seeding a running minimum.'),
    N(11, 'Tries every place k to split the chain i..j.', 'The last multiplication could join i..k with k + 1..j for any k from i to j − 1.', 'A counting loop; both parts are never empty.', 'The same loop as the plain recursion; only the memo around it is new.', 'Trying every split point of an interval.'),
    mcmSplitNote(12, 'Two recursive calls (often memo hits now) plus one product, folded into Math.min.', 'Writing it in one line is fine here; the brute names the price for clarity.'),
    N(14, 'Stores the cheapest cost for matrices i to j.', 'Any later call for the same sub-chain gets it for free.', 'Writes best into the slot, replacing −1.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(15, 'Returns the cheapest cost for matrices i to j.', 'The caller builds its own price from this one.', 'A plain return of the value just stored.', 'Returning memo[i][j] would be the same number.', 'The end of a memoised recursive call.'),
    N(17, 'Starts the recursion on the whole chain, matrices 1 to n − 1.', 'All the matrices must be multiplied together.', 'One call; the helper fills the memo on the way back up.', 'A loop over the table (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'About n²/2 sub-chains are each solved once by trying up to n splits; the memo holds n² slots and the stack is at most n deep.' },
  run({ nums }, t) {
    const m = nums.length - 1;
    const memo = emptyBoard(m, m);
    const labels = matrixLabels(nums);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(labels, labels, memo, cur, deps);
    const name = (i: number, j: number): string => `cost(${S(i)}, ${S(j)})`;
    t.emit('memo', 2, `The memo has a slot for every sub-chain of the ${S(m)} matrices, all −1.`, pic(null), [['matrices', m]]);
    t.emit('define', 3, 'Define cost(i, j), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const here: Pos = [i - 1, j - 1];
      t.emit('call', 4, i === j ? `${name(i, j)} is called: a single matrix.` : `${name(i, j)} is called: matrices ${S(i)} to ${S(j)}.`, pic(here), [['i', i], ['j', j]]);
      if (i === j) {
        t.emit('base', 5, 'One matrix needs no multiplying: return 0.', pic(here), [['returns', 0]]);
        return 0;
      }
      const known = memo[i - 1]?.[j - 1] ?? null;
      t.emit('memo?', 7, known === null ? `${name(i, j)} is not in the memo yet, so work it out.` : `${name(i, j)} is already in the memo: ${known}.`, pic(here), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${known} without trying any splits.`, pic(here), [['returns', known]]);
        return Number(known);
      }
      let best = Infinity;
      t.emit('best', 10, 'best = ∞ until the first split is priced.', pic(here), [['best', '∞']]);
      for (let k = i; k < j; k++) {
        t.emit('split', 11, `Split after matrix ${S(k)}: (${S(i)}..${S(k)}) × (${S(k + 1)}..${S(j)}).`, pic(here), [['k', k]]);
        const l = go(i, k);
        const r = go(k + 1, j);
        const here2 = l + r + at(nums, i - 1) * at(nums, k) * at(nums, j);
        const before = best;
        best = Math.min(best, here2);
        t.emit('min', 12, `${S(l)} + ${S(r)} + ${S(at(nums, i - 1))}·${S(at(nums, k))}·${S(at(nums, j))} = ${S(here2)}; best = min(${before === Infinity ? '∞' : S(before)}, ${S(here2)}) = ${S(best)}.`, pic(here, [[i - 1, k - 1], [k, j - 1]]), [['k', k], ['best', best]]);
      }
      put(memo, i - 1, j - 1, S(best));
      t.emit('store', 14, `Store ${name(i, j)} = ${S(best)} in the memo.`, pic(here), [['memo', best]]);
      t.emit('return', 15, `${name(i, j)} returns ${S(best)}.`, pic(here), [['returns', best]]);
      return best;
    };
    const out = go(1, m);
    t.emit('answer', 17, `The whole chain needs ${S(out)} scalar multiplications at the least.`, pic(null), [['answer', out]]);
    return out;
  },
};

export const matrixChain: AlgorithmDef<Dims, number> = {
  id: 'matrix-chain',
  title: 'Matrix chain multiplication: cheapest bracketing',
  source: credit(197, 'Matrix chain multiplication', 471, 'matrix-chain-multiplication'),
  family: 'dp',
  catalogueIds: ['t0197'],
  fields: [{ name: 'nums', label: 'Dimensions', hint: '2 to 6 whole numbers from 1 to 20, commas between. Matrix i is nums[i − 1] × nums[i].' }],
  limits: '2 to 6 dimensions (1 to 5 matrices), each from 1 to 20. (The original allows 100 dimensions up to 100; Odyssey stops at 6 so the plain recursion, which makes 81 calls for 5 matrices, stays short enough to watch.)',
  parse(raw): Parsed<Dims> {
    const d = intList(raw['nums'], 'nums', { min: 2, max: 6, lo: 1, hi: 20 });
    return d.ok ? { ok: true, input: { nums: d.input } } : d;
  },
  optimalName: 'Bottom-up interval table',
  approaches: [mcmBrute, mcmMemo],
  listing: `function solve({ nums }) {
  const n = nums.length;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = n - 2; i >= 1; i--) {
    for (let j = i + 1; j < n; j++) {
      let best = Infinity;
      for (let k = i; k < j; k++) {
        best = Math.min(best, dp[i][k] + dp[k + 1][j] + nums[i - 1] * nums[k] * nums[j]);
      }
      dp[i][j] = best;
    }
  }
  return dp[1][n - 1];
}`,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    mcmHeader,
    N(2, 'Keeps the number of dimensions; the chain has n − 1 matrices.', 'Both the table size and the loop bounds come from it.', 'A const read from nums.length.', 'Reading nums.length everywhere works too; a name keeps the loops short.', 'Sizing an interval DP table.'),
    N(3, 'Creates dp: dp[i][j] will be the cheapest cost for matrices i to j, all 0.', 'Each sub-chain is built from shorter ones, so their costs must be kept.', 'Array.from builds n separate rows of zeros.', 'The zeros already cover single matrices (dp[i][i] = 0), the base case.', 'Bottom-up interval DP tables.'),
    N(4, 'Visits the first matrix i from the second-to-last back to 1.', 'dp[i][j] reads dp[k + 1][j] with k + 1 > i, so lower rows must be finished first.', 'A counting loop that runs downwards.', 'Looping over chain length instead (2, 3, …) is the other common order and works too.', 'Interval DP filled from the bottom row up.'),
    N(5, 'Visits the last matrix j from i + 1 to the end of the chain.', 'dp[i][j] reads dp[i][k] with k < j, so the row is filled left to right.', 'A counting loop starting just after i.', 'j = i is skipped because a single matrix already costs 0.', 'Filling one row of an interval DP.'),
    N(6, 'Starts the best cost for matrices i..j at Infinity.', 'Any real split is cheaper, so the first one tried replaces it.', 'A let that the loop below keeps lowering.', 'Seeding with the first split would need that split priced separately.', 'Seeding a running minimum.'),
    N(7, 'Tries every place k to split the chain i..j.', 'The last multiplication could join i..k with k + 1..j for any k from i to j − 1.', 'A counting loop; both parts are never empty.', 'The same loop as the recursion, reading the table instead of calling.', 'Trying every split point of an interval.'),
    mcmSplitNote(8, 'dp[i][k] is in this row to the left, dp[k + 1][j] in a lower row, both already final.', 'Storing the k that wins in a second table would let you print the brackets.'),
    N(10, 'Stores the cheapest cost for matrices i to j.', 'Longer chains above and to the right will read it.', 'A plain assignment into the table.', 'Keeping the whole table is needed: a split can read any lower row, not just the next one.', 'Recording an interval answer in a DP table.'),
    N(13, 'Returns the cost for the whole chain, matrices 1 to n − 1.', 'That interval is filled last, in row 1.', 'A plain read of dp[1][n − 1]; for a single matrix it is still 0.', 'Nothing else is left to compute.', 'Reading the final answer from an interval table.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'About n²/2 intervals are filled, each by trying up to n splits; the whole table is kept because a split can read any lower row.' },
  run({ nums }, t) {
    const n = nums.length;
    const m = n - 1;
    const table = emptyBoard(m, m);
    for (let i = 0; i < m; i++) put(table, i, i, '0');
    const labels = matrixLabels(nums);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(labels, labels, table, cur, deps, 'shorter chains read to compute it');
    t.emit('n', 2, `n = ${S(n)}: the chain has ${S(m)} matri${m === 1 ? 'x' : 'ces'}.`, pic(null), [['n', n]]);
    const dp: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    t.emit('table', 3, 'dp starts at 0 everywhere; the diagonal (single matrices) really is 0.', pic(null), [['dp', 'zeros']]);
    const cell = (i: number, j: number): number => at(dp[i] ?? [], j);
    for (let i = n - 2; i >= 1; i--) {
      t.emit('row', 4, `Row ${S(i)}: chains that start at matrix ${S(i)}.`, pic(null), [['i', i]]);
      for (let j = i + 1; j < n; j++) {
        t.emit('col', 5, `Chain ${S(i)}..${S(j)}: matrices ${S(i)} to ${S(j)}.`, pic([i - 1, j - 1]), [['i', i], ['j', j]]);
        let best = Infinity;
        t.emit('best', 6, 'best = ∞ until the first split is priced.', pic([i - 1, j - 1]), [['best', '∞']]);
        for (let k = i; k < j; k++) {
          t.emit('split', 7, `Split after matrix ${S(k)}: (${S(i)}..${S(k)}) × (${S(k + 1)}..${S(j)}).`, pic([i - 1, j - 1], [[i - 1, k - 1], [k, j - 1]]), [['k', k]]);
          const price = cell(i, k) + cell(k + 1, j) + at(nums, i - 1) * at(nums, k) * at(nums, j);
          const before = best;
          best = Math.min(best, price);
          t.emit('min', 8, `${S(cell(i, k))} + ${S(cell(k + 1, j))} + ${S(at(nums, i - 1))}·${S(at(nums, k))}·${S(at(nums, j))} = ${S(price)}; best = min(${before === Infinity ? '∞' : S(before)}, ${S(price)}) = ${S(best)}.`, pic([i - 1, j - 1], [[i - 1, k - 1], [k, j - 1]]), [['k', k], ['best', best]]);
        }
        const row = dp[i];
        if (row !== undefined) row[j] = best;
        put(table, i - 1, j - 1, S(best));
        t.emit('store', 10, `dp[${S(i)}][${S(j)}] = ${S(best)}.`, pic([i - 1, j - 1]), [['dp[i][j]', best]]);
      }
    }
    const out = cell(1, n - 1);
    t.emit('answer', 13, `dp[1][${S(n - 1)}] = ${S(out)}: the whole chain needs ${S(out)} scalar multiplications at the least.`, pic([0, m - 1]), [['answer', out]]);
    return out;
  },
  oracle({ nums }) {
    // Try every order of joining two neighbouring matrices, on the list of shapes itself.
    const shapes = nums.slice(1).map((c, k): [number, number] => [at(nums, k), c]);
    const best = (list: [number, number][]): number => {
      if (list.length <= 1) return 0;
      let low = Infinity;
      for (let p = 0; p + 1 < list.length; p++) {
        const [r, mid] = list[p] ?? [0, 0];
        const c = (list[p + 1] ?? [0, 0])[1];
        const merged: [number, number] = [r, c];
        low = Math.min(low, r * mid * c + best([...list.slice(0, p), merged, ...list.slice(p + 2)]));
      }
      return low;
    };
    return best(shapes);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A chain of matrices is to be multiplied together; matrix i has nums[i − 1] rows and nums[i] columns, so neighbours always fit. Multiplying a p × q matrix by a q × r matrix takes p · q · r scalar multiplications. The order of the matrices is fixed, but the brackets may be placed freely. What is the fewest scalar multiplications the whole product can take?',
    inputFormat: 'A list of 2 to 6 whole numbers from 1 to 20: the dimensions. n numbers describe n − 1 matrices.',
    outputFormat: 'One whole number: the least total number of scalar multiplications.',
    intuition: 'Whatever the brackets, the very last multiplication joins the product of matrices i..k with the product of k + 1..j for some k. The two sides are smaller chains of the same problem, and the join costs nums[i − 1] · nums[k] · nums[j]. So try every k and keep the cheapest.',
    bruteForce: 'Recursion over every last split: correct, but the same sub-chains are solved again and again, so the calls roughly triple with each extra matrix (81 calls for 5 matrices).',
    optimal: 'Fill dp[i][j] for longer and longer chains, from the bottom row up: dp[i][i] = 0, and dp[i][j] is the cheapest of dp[i][k] + dp[k + 1][j] + nums[i − 1] · nums[k] · nums[j]. O(n³) time and O(n²) memory.',
    edgeCases: ['A single matrix (two numbers): nothing to multiply, so the answer is 0.', 'Two matrices: only one way to multiply them, nums[0] · nums[1] · nums[2].', 'Chains where the obvious left-to-right order is far from the best.'],
    mistakes: ['Splitting at k = j, which leaves an empty right side.', 'Using nums[k − 1] instead of nums[k] for the shared dimension of the join.', 'Filling the table row by row from the top, so the lower rows a split reads are not ready.', 'Treating n numbers as n matrices instead of n − 1.'],
    hints: ['Which multiplication happens last?', 'If the last join is between i..k and k + 1..j, what are the shapes of the two results?', 'In what order must the intervals be filled so every read is already final?'],
    interview: 'Define cost(i, j), give the split recurrence and the join cost, then go from recursion to memo to the interval table. Mention storing the best k to print the brackets, and that this "try every split of an interval" pattern also solves burst balloons, cutting a stick and palindrome partitioning.',
  },
  examples: [
    { name: 'Order matters', raw: { nums: '6, 2, 9, 1, 8' }, why: 'Multiplying 2×9 by 9×1 first (18), then 6×2 by the result (12), then by 1×8 (48) costs 78, much less than going left to right.' },
    { name: 'Three matrices', raw: { nums: '4, 2, 5, 3' }, why: '(A1·A2)·A3 costs 40 + 60 = 100, but A1·(A2·A3) costs 30 + 24 = 54, so the answer is 54.' },
    { name: 'Two matrices', raw: { nums: '2, 6, 2' }, why: 'Only one multiplication is possible: 2 · 6 · 2 = 24.' },
    { name: 'One matrix', raw: { nums: '7, 3' }, why: 'A single 7×3 matrix needs no multiplying, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 6);
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, 20)).join(', ') };
  },
};

// ───────────────────────────── 472 Burst balloons ─────────────────────────────

interface Balloons {
  readonly nums: number[];
}

const burstHeader = N(
  1,
  'Declares solve, which takes the numbers painted on the balloons, left to right.',
  'The most coins depend only on these numbers and their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Partition DP where the choice is the last item removed.',
);

const padNote = N(
  2,
  'Pads the row with a 1 at each end.',
  'A balloon at the edge has an imaginary neighbour worth 1, and the pads let every formula read a[i − 1] and a[j + 1] safely.',
  'A new array: 1, then the balloons, then 1.',
  'Checking the edges inside every formula would work but repeats the same special case.',
  'Sentinels that remove edge cases from an interval DP.',
);

const burstPickNote = (line: number, how: string, choice: string): LineNote =>
  N(line, 'Prices bursting balloon k last among i..j and keeps the best so far.', 'When k goes last, its neighbours are a[i − 1] and a[j + 1], which sit outside the range; the two sides were cleared earlier and on their own.', how, choice, 'Partition DPs that choose the last item, not the first.');

const burstBrute: Approach<Balloons, number> = {
  key: 'brute',
  name: 'Plain recursion over the last balloon',
  idea: 'Choosing which balloon to burst first changes everyone\'s neighbours, but choosing which balloon in a range bursts last does not: its neighbours are fixed, and the two sides become independent smaller problems. Trying every last balloon is correct, but the same ranges are solved again and again (81 calls for 4 balloons).',
  listing: `function solve({ nums }) {
  const a = [1, ...nums, 1];
  const best = (i, j) => {
    if (i > j) {
      return 0;
    }
    let most = 0;
    for (let k = i; k <= j; k++) {
      const coins = a[i - 1] * a[k] * a[j + 1] + best(i, k - 1) + best(k + 1, j);
      most = Math.max(most, coins);
    }
    return most;
  };
  return best(1, nums.length);
}`,
  syntaxLines: [6, 11, 13, 15],
  notes: [
    burstHeader,
    padNote,
    N(3, 'Defines best(i, j): the most coins from bursting balloons i to j while i − 1 and j + 1 still stand.', 'The whole answer is best over every balloon, and each range is built from smaller ones.', 'An arrow function that calls itself by name and reads a from the outer scope.', 'Defining the range by its fixed outside neighbours is what makes the two sides independent.', 'Top-down partition recursion.'),
    N(4, 'Checks whether the range is empty.', 'An empty side is left when the last balloon is at the edge of its range.', 'i > j means no balloons lie in the range.', 'A one-balloon range needs no special case: the loop handles it.', 'The base case of an interval recursion.'),
    N(5, 'Returns 0: there is nothing to burst.', 'No balloons, no coins.', 'An early return of zero.', 'No other value makes sense for an empty range.', 'Base cases that anchor a maximum-gain recursion.'),
    N(7, 'Starts the best total for this range at 0.', 'Every real choice earns a positive amount, so the first one replaces it.', 'A let that the loop below keeps raising.', 'Starting at −Infinity would also work; 0 is safe because coins are never negative.', 'Seeding a running maximum.'),
    N(8, 'Tries every balloon k as the last one burst in i..j.', 'One of them has to go last, and each choice splits the range in two.', 'A counting loop from i to j inclusive.', 'Choosing the first balloon instead would leave the two sides still touching each other.', 'Trying every last move of an interval.'),
    N(9, 'Prices bursting k last: its coins plus the best of each side.', 'When k goes last its neighbours are a[i − 1] and a[j + 1]; the sides i..k − 1 and k + 1..j were cleared before, each on its own.', 'One product plus two recursive calls.', 'Naming the total makes the max on the next line easy to read.', 'Partition DPs that choose the last item, not the first.'),
    N(10, 'Keeps the larger of the best so far and this choice.', 'Only the most coins for the range matter to the caller.', 'Math.max of the two.', 'Recording the best k too would let you replay the burst order.', 'Maximum-gain recurrences with many choices.'),
    N(12, 'Returns the most coins for balloons i to j.', 'The caller builds its own total from this one.', 'A plain return of the running maximum.', 'Nothing is stored, so the same range will be solved again.', 'The end of a recursive call that combines its children.'),
    N(14, 'Starts the recursion on all the balloons, 1 to n in the padded row.', 'Every balloon must be burst, with the two pads as the outside neighbours.', 'One call; the helper makes every other call it needs.', 'Building up from short ranges (the optimal approach) avoids recursion entirely.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(3ⁿ)', space: 'O(n)', reason: 'Each range tries every last balloon and recurses into both sides, so the calls roughly triple with each extra balloon (81 calls for 4 balloons); the stack is at most n deep.' },
  run({ nums }, t) {
    const a = [1, ...nums, 1];
    const calls = new CallTree();
    const name = (i: number, j: number): string => `best(${S(i)}, ${S(j)})`;
    t.emit('pad', 2, `a = [${a.join(', ')}]: the balloons with a 1 added at each end.`, calls.pic(), [['a', a.join(',')]]);
    t.emit('define', 3, 'Define best(i, j): the most coins from balloons i to j while their outside neighbours stand.', calls.pic(), [['balloons', nums.length]]);
    const go = (i: number, j: number): number => {
      calls.enter(name(i, j));
      t.emit('call', 4, i > j ? `${name(i, j)} is called: the range is empty.` : `${name(i, j)} is called: balloons ${a.slice(i, j + 1).join(', ')} between ${S(at(a, i - 1))} and ${S(at(a, j + 1))}.`, calls.pic(), [['i', i], ['j', j], ['calls', calls.size]]);
      if (i > j) {
        calls.settle('0');
        t.emit('base', 5, 'No balloons in this range: return 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let most = 0;
      t.emit('most', 7, 'most = 0 until the first choice of last balloon is priced.', calls.pic(), [['most', 0]]);
      for (let k = i; k <= j; k++) {
        t.emit('pick', 8, `Try balloon ${S(k)} (worth ${S(at(a, k))}) as the last one burst in ${S(i)}..${S(j)}.`, calls.pic(), [['k', k]]);
        const gain = at(a, i - 1) * at(a, k) * at(a, j + 1);
        const l = go(i, k - 1);
        const r = go(k + 1, j);
        const coins = gain + l + r;
        t.emit('price', 9, `coins = ${S(at(a, i - 1))}·${S(at(a, k))}·${S(at(a, j + 1))} + ${S(l)} + ${S(r)} = ${S(coins)}.`, calls.pic(), [['k', k], ['coins', coins]]);
        const before = most;
        most = Math.max(most, coins);
        t.emit('max', 10, `most = max(${S(before)}, ${S(coins)}) = ${S(most)}.`, calls.pic(), [['most', most]]);
      }
      calls.settle(S(most));
      t.emit('return', 12, `${name(i, j)} returns ${S(most)}.`, calls.pic(), [['returns', most]]);
      calls.pop();
      return most;
    };
    const out = go(1, nums.length);
    calls.finish(S(out));
    t.emit('answer', 14, `Bursting every balloon in the best order earns ${S(out)} coins (${S(calls.size)} calls).`, calls.pic(), [['answer', out]]);
    return out;
  },
};

/** Row/column labels for balloons 1..n: "2 (5)" is balloon 2, worth 5. */
const balloonLabels = (nums: ReadonlyArray<number>): string[] => nums.map((v, k) => `${S(k + 1)} (${S(v)})`);

const burstMemo: Approach<Balloons, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with each best(i, j) stored the first time it is found. There are about n²/2 ranges, each solved once by trying up to n last balloons, so the work drops to O(n³).',
  listing: `function solve({ nums }) {
  const a = [1, ...nums, 1];
  const memo = Array.from({ length: a.length }, () => new Array(a.length).fill(-1));
  const best = (i, j) => {
    if (i > j) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    let most = 0;
    for (let k = i; k <= j; k++) {
      most = Math.max(most, a[i - 1] * a[k] * a[j + 1] + best(i, k - 1) + best(k + 1, j));
    }
    memo[i][j] = most;
    return most;
  };
  return best(1, nums.length);
}`,
  syntaxLines: [7, 10, 14, 17, 19],
  notes: [
    burstHeader,
    padNote,
    N(3, 'Creates the memo: one slot per range (i, j) of the padded row, all −1.', 'Remembered totals do not have to be recomputed by later calls.', 'Array.from builds separate rows, each filled with −1 meaning "not worked out yet".', 'A real total is never negative, so −1 cannot be mistaken for an answer.', 'Memoisation of a partition recursion.'),
    N(4, 'Defines best(i, j), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(5, 'Checks whether the range is empty.', 'An empty side is left when the last balloon is at the edge of its range.', 'i > j means no balloons lie in the range.', 'Answering it before the memo read keeps empty ranges out of the table.', 'The base case of an interval recursion.'),
    N(6, 'Returns 0: there is nothing to burst.', 'No balloons, no coins.', 'An early return of zero.', 'No other value makes sense for an empty range.', 'Base cases that anchor a maximum-gain recursion.'),
    N(8, 'Checks whether best(i, j) has already been worked out.', 'A stored total can be returned without trying any balloons.', 'Compares the slot with the −1 marker.', 'A Map keyed by "i,j" would read the same way but costs a string per call.', 'The cache look-up that comes before any real work.'),
    N(9, 'Returns the stored total for this range.', 'This is the step that turns exponential work into polynomial work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(11, 'Starts the best total for this range at 0.', 'Every real choice earns a positive amount, so the first one replaces it.', 'A let that the loop below keeps raising.', 'The same seed as the plain recursion.', 'Seeding a running maximum.'),
    N(12, 'Tries every balloon k as the last one burst in i..j.', 'One of them has to go last, and each choice splits the range in two.', 'A counting loop from i to j inclusive.', 'The same loop as the plain recursion; only the memo around it is new.', 'Trying every last move of an interval.'),
    burstPickNote(13, 'One product plus two recursive calls (often memo hits now), folded into Math.max.', 'Writing it in one line is fine here; the brute names the total for clarity.'),
    N(15, 'Stores the most coins for balloons i to j.', 'Any later call for the same range gets it for free.', 'Writes most into the slot, replacing −1.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(16, 'Returns the most coins for balloons i to j.', 'The caller builds its own total from this one.', 'A plain return of the value just stored.', 'Returning memo[i][j] would be the same number.', 'The end of a memoised recursive call.'),
    N(18, 'Starts the recursion on all the balloons, 1 to n in the padded row.', 'Every balloon must be burst, with the pads as the outside neighbours.', 'One call; the helper fills the memo on the way back up.', 'A loop over the table (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'About n²/2 ranges are each solved once by trying up to n last balloons; the memo holds (n + 2)² slots and the stack is at most n deep.' },
  run({ nums }, t) {
    const n = nums.length;
    const a = [1, ...nums, 1];
    const memo = emptyBoard(n, n);
    const labels = balloonLabels(nums);
    const ok = (p: Pos): boolean => p[0] <= p[1];
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(labels, labels, memo, cur, deps.filter(ok));
    const name = (i: number, j: number): string => `best(${S(i)}, ${S(j)})`;
    t.emit('pad', 2, `a = [${a.join(', ')}]: the balloons with a 1 added at each end.`, pic(null), [['a', a.join(',')]]);
    t.emit('memo', 3, `The memo has a slot for every range of the ${S(n)} balloon(s), all −1.`, pic(null), [['balloons', n]]);
    t.emit('define', 4, 'Define best(i, j), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number, j: number): number => {
      const here: Pos | null = i <= j ? [i - 1, j - 1] : null;
      t.emit('call', 5, i > j ? `${name(i, j)} is called: the range is empty.` : `${name(i, j)} is called: balloons ${S(i)} to ${S(j)} between ${S(at(a, i - 1))} and ${S(at(a, j + 1))}.`, pic(here), [['i', i], ['j', j]]);
      if (i > j) {
        t.emit('base', 6, 'No balloons in this range: return 0.', pic(null), [['returns', 0]]);
        return 0;
      }
      const known = memo[i - 1]?.[j - 1] ?? null;
      t.emit('memo?', 8, known === null ? `${name(i, j)} is not in the memo yet, so work it out.` : `${name(i, j)} is already in the memo: ${known}.`, pic(here), [['i', i], ['j', j]]);
      if (known !== null) {
        t.emit('hit', 9, `Return the stored ${known} without trying any balloons.`, pic(here), [['returns', known]]);
        return Number(known);
      }
      let most = 0;
      t.emit('most', 11, 'most = 0 until the first choice of last balloon is priced.', pic(here), [['most', 0]]);
      for (let k = i; k <= j; k++) {
        t.emit('pick', 12, `Try balloon ${S(k)} (worth ${S(at(a, k))}) as the last one burst in ${S(i)}..${S(j)}.`, pic(here), [['k', k]]);
        const gain = at(a, i - 1) * at(a, k) * at(a, j + 1);
        const l = go(i, k - 1);
        const r = go(k + 1, j);
        const before = most;
        most = Math.max(most, gain + l + r);
        t.emit('max', 13, `${S(at(a, i - 1))}·${S(at(a, k))}·${S(at(a, j + 1))} + ${S(l)} + ${S(r)} = ${S(gain + l + r)}; most = max(${S(before)}, ${S(gain + l + r)}) = ${S(most)}.`, pic(here, [[i - 1, k - 2], [k, j - 1]]), [['k', k], ['most', most]]);
      }
      put(memo, i - 1, j - 1, S(most));
      t.emit('store', 15, `Store ${name(i, j)} = ${S(most)} in the memo.`, pic(here), [['memo', most]]);
      t.emit('return', 16, `${name(i, j)} returns ${S(most)}.`, pic(here), [['returns', most]]);
      return most;
    };
    const out = go(1, n);
    t.emit('answer', 18, `Bursting every balloon in the best order earns ${S(out)} coins.`, pic(null), [['answer', out]]);
    return out;
  },
};

export const burstBalloons: AlgorithmDef<Balloons, number> = {
  id: 'burst-balloons',
  title: 'Burst balloons: most coins',
  source: credit(73, 'Burst balloons', 472, 'burst-balloons'),
  family: 'dp',
  catalogueIds: ['t0073'],
  fields: [{ name: 'nums', label: 'Balloons', hint: '1 to 4 whole numbers from 1 to 20, commas between.' }],
  limits: '1 to 4 balloons, each worth 1 to 20. (The original allows 300 balloons worth up to 100; Odyssey stops at 4 so the plain recursion, which makes 81 calls for 4 balloons, stays short enough to watch.)',
  parse(raw): Parsed<Balloons> {
    const d = intList(raw['nums'], 'nums', { min: 1, max: 4, lo: 1, hi: 20 });
    return d.ok ? { ok: true, input: { nums: d.input } } : d;
  },
  optimalName: 'Bottom-up interval table',
  approaches: [burstBrute, burstMemo],
  listing: `function solve({ nums }) {
  const n = nums.length;
  const a = [1, ...nums, 1];
  const dp = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(0));
  for (let i = n; i >= 1; i--) {
    for (let j = i; j <= n; j++) {
      for (let k = i; k <= j; k++) {
        dp[i][j] = Math.max(dp[i][j], a[i - 1] * a[k] * a[j + 1] + dp[i][k - 1] + dp[k + 1][j]);
      }
    }
  }
  return dp[1][n];
}`,
  syntaxLines: [9, 10, 11, 13],
  notes: [
    burstHeader,
    N(2, 'Keeps the number of balloons.', 'The table size and the loop bounds come from it.', 'A const read from nums.length.', 'Reading nums.length everywhere works too; a name keeps the loops short.', 'Sizing an interval DP table.'),
    { ...padNote, line: 3 },
    N(4, 'Creates dp: dp[i][j] will be the most coins from balloons i to j, all 0.', 'Each range is built from smaller ones, so their totals must be kept.', 'Array.from builds n + 2 rows of zeros, so dp[i][i − 1] and dp[j + 1][j] exist and read 0.', 'The extra row and column stand for empty ranges and remove any bounds checks.', 'Bottom-up interval DP tables with padding.'),
    N(5, 'Visits the first balloon i from the last back to 1.', 'dp[i][j] reads dp[k + 1][j] with k + 1 > i, so lower rows must be finished first.', 'A counting loop that runs downwards.', 'Looping over range length instead is the other common order and works too.', 'Interval DP filled from the bottom row up.'),
    N(6, 'Visits the last balloon j from i to n.', 'dp[i][j] reads dp[i][k − 1] with k − 1 < j, so the row is filled left to right.', 'A counting loop starting at i, so single balloons are included.', 'Starting at i (not i + 1) matters: a one-balloon range earns coins too.', 'Filling one row of an interval DP.'),
    N(7, 'Tries every balloon k as the last one burst in i..j.', 'One of them has to go last, and each choice splits the range in two.', 'A counting loop from i to j inclusive.', 'The same loop as the recursion, reading the table instead of calling.', 'Trying every last move of an interval.'),
    burstPickNote(8, 'dp[i][k − 1] is in this row to the left, dp[k + 1][j] in a lower row; both are final.', 'Taking the max straight into dp[i][j] saves a separate best variable.'),
    N(12, 'Returns the most coins for all the balloons, 1 to n.', 'That range is filled last, in row 1.', 'A plain read of dp[1][n].', 'Nothing else is left to compute.', 'Reading the final answer from an interval table.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'About n²/2 ranges are filled, each by trying up to n last balloons; the whole table is kept because a choice can read any lower row.' },
  run({ nums }, t) {
    const n = nums.length;
    const table = emptyBoard(n, n);
    const labels = balloonLabels(nums);
    const ok = (p: Pos): boolean => p[0] <= p[1];
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => boardPic(labels, labels, table, cur, deps.filter(ok), 'smaller ranges read to compute it');
    t.emit('n', 2, `n = ${S(n)} balloon(s).`, pic(null), [['n', n]]);
    const a = [1, ...nums, 1];
    t.emit('pad', 3, `a = [${a.join(', ')}]: the balloons with a 1 added at each end.`, pic(null), [['a', a.join(',')]]);
    const dp: number[][] = Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(0));
    t.emit('table', 4, `dp has ${S(n + 2)} × ${S(n + 2)} slots, all 0; the extra edges stand for empty ranges.`, pic(null), [['dp', 'zeros']]);
    const cell = (i: number, j: number): number => at(dp[i] ?? [], j);
    for (let i = n; i >= 1; i--) {
      t.emit('row', 5, `Row ${S(i)}: ranges that start at balloon ${S(i)}.`, pic(null), [['i', i]]);
      for (let j = i; j <= n; j++) {
        t.emit('col', 6, `Range ${S(i)}..${S(j)}: balloons ${a.slice(i, j + 1).join(', ')} between ${S(at(a, i - 1))} and ${S(at(a, j + 1))}.`, pic([i - 1, j - 1]), [['i', i], ['j', j]]);
        for (let k = i; k <= j; k++) {
          t.emit('pick', 7, `Try balloon ${S(k)} (worth ${S(at(a, k))}) as the last one burst in ${S(i)}..${S(j)}.`, pic([i - 1, j - 1], [[i - 1, k - 2], [k, j - 1]]), [['k', k]]);
          const coins = at(a, i - 1) * at(a, k) * at(a, j + 1) + cell(i, k - 1) + cell(k + 1, j);
          const before = cell(i, j);
          const v = Math.max(before, coins);
          const row = dp[i];
          if (row !== undefined) row[j] = v;
          put(table, i - 1, j - 1, S(v));
          t.emit('max', 8, `${S(at(a, i - 1))}·${S(at(a, k))}·${S(at(a, j + 1))} + ${S(cell(i, k - 1))} + ${S(cell(k + 1, j))} = ${S(coins)}; dp[${S(i)}][${S(j)}] = max(${S(before)}, ${S(coins)}) = ${S(v)}.`, pic([i - 1, j - 1], [[i - 1, k - 2], [k, j - 1]]), [['k', k], ['dp[i][j]', v]]);
        }
      }
    }
    const out = cell(1, n);
    t.emit('answer', 12, `dp[1][${S(n)}] = ${S(out)}: the best burst order earns ${S(out)} coins.`, pic([0, n - 1]), [['answer', out]]);
    return out;
  },
  oracle({ nums }) {
    // Try every order of bursting, removing each balloon from a live list and paying its neighbours.
    const play = (live: ReadonlyArray<number>): number => {
      let most = 0;
      for (let p = 0; p < live.length; p++) {
        const gain = (live[p - 1] ?? 1) * at(live, p) * (live[p + 1] ?? 1);
        most = Math.max(most, gain + play([...live.slice(0, p), ...live.slice(p + 1)]));
      }
      return most;
    };
    return play(nums);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Balloons stand in a row, each with a number painted on it. Bursting a balloon earns (left neighbour) × (its own number) × (right neighbour) coins, where the neighbours are the nearest balloons still standing, and a missing neighbour past either end counts as 1. Burst every balloon in whatever order you like. What is the most coins you can earn?',
    inputFormat: 'A list of 1 to 4 whole numbers from 1 to 20: the balloons, left to right.',
    outputFormat: 'One whole number: the most coins over all burst orders.',
    intuition: 'Thinking about the first balloon burst is a trap: it changes the neighbours of everything else. Think about the last balloon k burst in a range instead. Until then k stands, so the balloons on its left never touch those on its right: the two sides are independent smaller problems, and k itself finally earns a[i − 1] · a[k] · a[j + 1].',
    bruteForce: 'Recursion over every last balloon of every range: correct, but the same ranges are solved again and again, so the calls roughly triple with each balloon (81 calls for 4 balloons). Trying all n! burst orders directly is slower still.',
    optimal: 'Pad the row with a 1 at each end and fill dp[i][j] from the bottom row up: dp[i][j] is the best over k of a[i − 1] · a[k] · a[j + 1] + dp[i][k − 1] + dp[k + 1][j]. O(n³) time and O(n²) memory.',
    edgeCases: ['A single balloon: it earns 1 · x · 1 = x.', 'Two equal balloons x, x: the first earns x·x and the second x, whichever goes first.', 'Small numbers between big ones are worth bursting early, so the big ones become neighbours.'],
    mistakes: ['Choosing the first balloon to burst, which leaves the two sides still linked.', 'Using nums[k − 1] and nums[k + 1] as neighbours instead of the range edges a[i − 1] and a[j + 1].', 'Starting j at i + 1, which skips the one-balloon ranges.', 'Forgetting the padding 1s, so the edge balloons read outside the array.'],
    hints: ['If balloon k is the last one burst between i and j, who are its neighbours at that moment?', 'Once k is fixed as last, can anything on its left affect anything on its right?', 'Add a 1 at each end so every range has two real outside neighbours.'],
    interview: 'Explain why "last balloon" makes the subproblems independent while "first balloon" does not; that insight is what the interviewer is looking for. Then give the recurrence with the padded array and go from recursion to memo to the interval table, noting the O(n³) time.',
  },
  examples: [
    { name: 'Three balloons', raw: { nums: '2, 5, 3' }, why: 'Bursting 5 first earns 2·5·3 = 30, then 2 earns 1·2·3 = 6 and 3 earns 3: 39 in all, the most possible.' },
    { name: 'Small one first', raw: { nums: '4, 1, 6, 2' }, why: 'Burst 1 (4·1·6 = 24), then 6 (4·6·2 = 48), then 2 (8), then 4 (4): 84 coins.' },
    { name: 'One balloon', raw: { nums: '7' }, why: 'Both neighbours are the imaginary 1s, so it earns 1·7·1 = 7.' },
    { name: 'Twin balloons', raw: { nums: '3, 3' }, why: 'The first one burst earns 1·3·3 = 9 and the second earns 3, so the answer is 12 either way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, 20)).join(', ') };
  },
};
