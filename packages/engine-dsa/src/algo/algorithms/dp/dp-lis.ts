import { err, intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at, type Cell } from './dp-1.js';

/**
 * DP on increasing subsequences, Odyssey Sheet positions 455–459 (printing the LIS, the largest
 * divisible subset, the longest string chain, the longest bitonic subsequence and the number of
 * longest increasing subsequences). Position 460, the longest common subsequence, upgrades the
 * older problem in ../lcs.ts. Every problem here asks, for each position, "what is the best chain
 * that ends here?" and builds it from the chains that end earlier. The brute force tries every
 * subsequence with a take-or-skip recursion, so the lists are kept short enough (6 values) for
 * its call tree — 127 calls at most — to stay watchable.
 */

const S = String;
const list = (a: ReadonlyArray<number | string>): string => `[${a.join(', ')}]`;
const lastWord = (x: number): string => (x === -Infinity ? '−∞' : S(x));

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

/** One row of a DP picture: a label and one value per position (null: not worked out yet). */
interface Row {
  readonly label: string;
  readonly vals: ReadonlyArray<Cell | string>;
}

/**
 * The input along the top and the DP rows under it, one column per position. `cur` is the column
 * being worked out, `deps` the columns of the first DP row it reads, and `picked` the columns
 * already chosen for the answer (drawn as settled in the top row).
 */
function seqPic(
  top: ReadonlyArray<number | string>,
  topLabel: string,
  rows: ReadonlyArray<Row>,
  cur: number | null,
  deps: ReadonlyArray<number> = [],
  picked: ReadonlyArray<number> = [],
  depsLabel = 'earlier answers read to compute it',
): Viz {
  const cells = [top.map(S), ...rows.map((r) => r.vals.map((v) => (v === null ? '' : S(v))))];
  const tones: Tone[][] = [
    top.map((_, c): Tone => (c === cur ? 'on' : picked.includes(c) ? 'done' : 'plain')),
    ...rows.map((r) => r.vals.map((v, c): Tone => (c === cur ? 'on' : v === null ? 'muted' : 'done'))),
  ];
  return gridViz(cells, {
    rowLabels: [topLabel, ...rows.map((r) => r.label)],
    colLabels: top.map((_, c) => S(c)),
    tones,
    current: cur === null ? null : [rows.length > 0 ? 1 : 0, cur],
    deps: deps.map((d) => [1, d] as const),
    depsLabel,
  });
}

// ───────────────────────────── 455 Print the longest increasing subsequence ─────────────────────────────

interface Arr {
  readonly arr: number[];
}

const MAX_LEN = 6;

const arrField = { name: 'arr', label: 'Numbers', hint: 'Whole numbers from −50 to 50, commas between. 1 to 6 numbers.' };

function parseArr(raw: Readonly<Record<string, string>>): Parsed<Arr> {
  const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_LEN, lo: -50, hi: 50 });
  return a.ok ? { ok: true, input: { arr: a.input } } : a;
}

/** Random lists, sometimes rising (the brute's worst case), falling, or full of repeats. */
function randomArr(rand: () => number): string {
  const n = randInt(rand, 1, MAX_LEN);
  const shape = rand();
  const spread = shape < 0.3 ? 4 : 50;
  let a = Array.from({ length: n }, () => randInt(rand, -spread, spread));
  if (shape > 0.85) a = [...a].sort((x, y) => x - y);
  else if (shape > 0.78) a = [...a].sort((x, y) => y - x);
  return a.join(', ');
}

const printHeader = N(
  1,
  'Declares solve, which takes the list of numbers.',
  'The longest increasing subsequence depends only on the values and their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any problem that picks a subsequence out of a list.',
);

const printBrute: Approach<Arr, number[]> = {
  key: 'brute',
  name: 'Try every increasing subsequence',
  idea: 'Walk along the list and, at every value, try taking it (only if it is larger than the last value taken) and then try leaving it out. Every increasing subsequence is reached once, in index order, and the first longest one found is kept. Correct, but the calls double with every value (127 calls for 6 rising values).',
  listing: `function solve({ arr }) {
  let best = [];
  const pick = (i, chosen, last) => {
    if (i === arr.length) {
      if (chosen.length > best.length) {
        best = chosen;
      }
      return;
    }
    if (arr[i] > last) {
      pick(i + 1, [...chosen, arr[i]], arr[i]);
    }
    pick(i + 1, chosen, last);
  };
  pick(0, [], -Infinity);
  return best;
}`,
  syntaxLines: [7, 9, 12, 14, 17],
  notes: [
    printHeader,
    N(2, 'Holds the longest increasing subsequence finished so far.', 'Every finished subsequence is compared against it, and the answer is whatever is left at the end.', 'Starts as an empty list, which any real subsequence beats.', 'Keeping only the best saves storing every subsequence ever found.', 'Exhaustive searches that keep a running best.'),
    N(3, 'Defines pick(i, chosen, last): decide about arr[i] given the values chosen so far.', 'Each value is either in the subsequence or not, so two choices per value cover every subsequence.', 'chosen is the subsequence built so far and last is its final value (−∞ when it is empty).', 'Passing last separately saves reading the end of chosen on every call.', 'Take-or-skip recursion over the positions of a list.'),
    N(4, 'Checks whether every value has been decided.', 'Once i passes the end, chosen is one complete increasing subsequence.', 'i === arr.length means there is no value left to decide about.', 'Stopping one value earlier would need its own take-or-skip rules.', 'The base case of a recursion that walks forward through a list.'),
    N(5, 'Compares the finished subsequence with the best one so far.', 'Only a strictly longer subsequence should replace the stored one.', 'A plain length comparison with >, never >=.', 'Using >= would keep the last tie found instead of the first, breaking the tie rule.', 'Keeping the first of several equally good answers.'),
    N(6, 'Remembers this subsequence as the new best.', 'It is longer than anything found before it.', 'Stores the array itself; it is never changed afterwards because every take builds a new array.', 'Copying is not needed: the take branch always creates a fresh list.', 'Updating a running best inside a search.'),
    N(8, 'Ends this call once the comparison is done.', 'A finished subsequence has nothing left to try.', 'A bare return; pick returns nothing because best is updated in place.', 'Returning the length instead is the next approach’s idea.', 'Leaf calls of an exhaustive search.'),
    N(10, 'Checks whether arr[i] can extend the subsequence built so far.', 'The subsequence must be strictly increasing, so arr[i] has to be above the last value taken.', 'Compares arr[i] with last; an empty subsequence has last = −∞, so anything may start it.', 'Checking here prunes branches early instead of filtering finished subsequences.', 'Recursions where a choice is only legal under a condition.'),
    N(11, 'Tries the branch that takes arr[i].', 'Taking comes before skipping so subsequences are met with the earliest indexes first.', 'Calls pick on the next index with a new list that ends in arr[i], and arr[i] as the new last value.', 'A new list per branch avoids having to undo a push after the call.', 'The "take it" branch of subset-style recursion.'),
    N(13, 'Tries the branch that leaves arr[i] out.', 'Leaving a value out is always allowed and keeps chosen and last unchanged.', 'Calls pick on the next index with the same chosen list and the same last value.', 'This second call is what doubles the work for each value.', 'The "skip it" branch of subset-style recursion.'),
    N(15, 'Starts the search at index 0 with nothing chosen.', 'Every subsequence begins with an empty choice before the first value.', 'last = −Infinity so the first value can always be taken.', 'Using a very small number instead of −Infinity would also work but hides the intent.', 'Kicking off an exhaustive take-or-skip search.'),
    N(16, 'Returns the longest increasing subsequence found first.', 'After the search, best holds the earliest-index subsequence of the greatest length.', 'A plain return of the running best.', 'Nothing more is needed: ties were settled by the order of the search.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(2ⁿ · n)', space: 'O(n²)', reason: 'Each value doubles the number of branches (127 calls for 6 rising values) and each take copies a list of up to n values; the call stack is n + 1 deep and each frame holds its own list.' },
  run({ arr }, t) {
    const n = arr.length;
    const calls = new CallTree();
    let best: number[] = [];
    t.emit('best', 2, 'best starts as the empty list: no subsequence has been finished yet.', calls.pic(), [['best', '[]']]);
    t.emit('define', 3, 'Define pick(i, chosen, last): decide whether arr[i] joins the increasing subsequence built so far.', calls.pic(), [['n', n]]);
    const go = (i: number, chosen: number[], last: number): void => {
      calls.enter(`pick(${S(i)}, ${list(chosen)})`);
      if (i === n) {
        t.emit('end', 4, `pick(${S(i)}) has passed the last value, so ${list(chosen)} is one finished increasing subsequence.`, calls.pic(), [['i', i], ['calls', calls.size]]);
        const longer = chosen.length > best.length;
        t.emit('compare', 5, `Length ${S(chosen.length)} against the best so far, ${list(best)} of length ${S(best.length)}: ${longer ? 'longer' : 'not longer'}.`, calls.pic(), [['length', chosen.length], ['best', best.length]]);
        if (longer) {
          best = chosen;
          calls.settle('new best');
          t.emit('keep', 6, `${list(chosen)} is the new best.`, calls.pic(), [['best', [...best]]]);
        } else {
          calls.settle('not longer');
          t.emit('return', 8, `${list(chosen)} is not longer than ${list(best)}, so this call simply ends.`, calls.pic(), [['best', [...best]]]);
        }
        calls.pop();
        return;
      }
      const v = at(arr, i);
      if (v > last) {
        t.emit('take', 11, `pick(${S(i)}): ${S(v)} > ${lastWord(last)}, so try taking ${S(v)} first.`, calls.pic(), [['i', i], ['arr[i]', v], ['calls', calls.size]]);
        go(i + 1, [...chosen, v], v);
      } else {
        t.emit('blocked', 10, `pick(${S(i)}): ${S(v)} is not above ${lastWord(last)}, so it cannot extend ${list(chosen)}.`, calls.pic(), [['i', i], ['arr[i]', v], ['calls', calls.size]]);
      }
      t.emit('skip', 13, `pick(${S(i)}): now try leaving ${S(v)} out.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      go(i + 1, chosen, last);
      calls.settle('both tried');
      calls.pop();
    };
    t.emit('start', 15, 'Start at index 0 with nothing chosen and last = −∞, so any value may begin the subsequence.', calls.pic(), [['i', 0]]);
    go(0, [], -Infinity);
    calls.finish(list(best));
    t.emit('answer', 16, `The longest increasing subsequence met first is ${list(best)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', [...best]]]);
    return best;
  },
};

export const printLis: AlgorithmDef<Arr, number[]> = {
  id: 'print-lis',
  title: 'Print the longest increasing subsequence',
  source: credit(1059, 'Print Longest Increasing Subsequence', 455, 'print-longest-increasing-subsequence'),
  family: 'dp',
  catalogueIds: ['t1059'],
  fields: [arrField],
  limits: '1 to 6 numbers, each from −50 to 50. (The original allows up to 1,000 numbers from −1,000,000 to 1,000,000; Odyssey stops at 6 so the try-everything recursion, which makes 127 calls for 6 rising numbers and doubles with each extra one, stays short enough to watch.)',
  parse: parseArr,
  optimalName: 'Length table with a parent link per index',
  approaches: [printBrute],
  listing: `function solve({ arr }) {
  const n = arr.length;
  const len = new Array(n).fill(1);
  const parent = arr.map((_, i) => i);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (arr[j] < arr[i] && len[j] + 1 > len[i]) {
        len[i] = len[j] + 1;
        parent[i] = j;
      }
    }
  }
  let end = 0;
  for (let i = 1; i < n; i++) {
    if (len[i] > len[end]) {
      end = i;
    }
  }
  const out = [arr[end]];
  while (parent[end] !== end) {
    end = parent[end];
    out.push(arr[end]);
  }
  return out.reverse();
}`,
  syntaxLines: [10, 11, 12, 17, 18, 23, 25],
  notes: [
    printHeader,
    N(2, 'Reads how many numbers there are.', 'It bounds every loop and sizes both tables.', 'A constant set once from arr.length.', 'Reading arr.length in each loop works too; a name keeps the loops short.', 'Any table-filling DP over a list.'),
    N(3, 'Creates len: len[i] is the length of the longest increasing subsequence that ends at index i.', 'A subsequence ending at i is some subsequence ending earlier with arr[i] added on.', 'Every slot starts at 1, because arr[i] alone is an increasing subsequence.', 'Starting at 0 would need a special case for values with nothing smaller before them.', 'The classic O(n²) LIS table.'),
    N(4, 'Creates parent: parent[i] is the index just before i in that best subsequence.', 'Lengths alone say how long the answer is; the links say which values it uses.', 'Each index starts as its own parent, which marks "nothing before me".', 'Using −1 for "no parent" works as well; pointing to itself keeps the array all valid indexes.', 'Rebuilding a DP answer, not just its value.'),
    N(5, 'Visits every index i as the possible end of a subsequence.', 'len[i] needs len[j] for every earlier j, so indexes are finished from left to right.', 'A counting loop from 0 to n − 1.', 'Going left to right means every len[j] with j < i is final when it is read.', 'Filling a one-dimensional DP in dependency order.'),
    N(6, 'Looks at every earlier index j as the value just before arr[i].', 'Any smaller earlier value could be the one arr[i] extends.', 'A counting loop from 0 up to i − 1, earliest first.', 'Trying j from the left means the first j to reach the best length is the one kept.', 'Quadratic DPs that compare each item with all earlier ones.'),
    N(7, 'Checks whether arr[i] can follow arr[j] and would make a longer subsequence.', 'Only a strictly smaller value may come before arr[i], and only a strict gain is worth taking.', 'arr[j] < arr[i] for "increasing", then len[j] + 1 > len[i] for "longer".', 'Using >= would move the link to a later j on ties and break the earliest-index rule.', 'Relaxing a DP value and recording where it came from.'),
    N(8, 'Records the longer length for index i.', 'The subsequence ending at j, plus arr[i], is longer than anything found for i so far.', 'len[i] becomes len[j] + 1.', 'Math.max would lose track of which j gave the new length.', 'Updating a DP cell from a better predecessor.'),
    N(9, 'Remembers j as the index just before i.', 'The links are followed backwards at the end to rebuild the subsequence.', 'parent[i] is set in the same branch as len[i], so the two always agree.', 'Storing whole subsequences per index would cost O(n²) memory.', 'Parent pointers for reconstructing an optimal path.'),
    N(13, 'Starts the search for where the longest subsequence ends.', 'The longest subsequence can end at any index, not only the last one.', 'Index 0 is the first candidate.', 'Starting from the first index is what lets the earliest end win a tie.', 'Arg-max scans over a DP table.'),
    N(14, 'Visits every other index as a possible end.', 'Each len[i] is a candidate length for the whole answer.', 'A counting loop from 1 to n − 1.', 'A single pass is enough; the table is already complete.', 'Arg-max scans over a DP table.'),
    N(15, 'Checks whether index i ends a strictly longer subsequence than end does.', 'A tie keeps the earlier end, which gives the subsequence that uses the earliest indexes.', 'A strict comparison of len[i] with len[end].', 'Using >= would pick the last end on ties.', 'Picking the first of several maximums.'),
    N(16, 'Moves end to index i.', 'i ends the longest increasing subsequence seen so far.', 'Stores the index, not the length, because the walk back starts from it.', 'Keeping both the index and the length would duplicate len[end].', 'Arg-max scans over a DP table.'),
    N(19, 'Starts the answer with the value at the end index.', 'The subsequence is rebuilt backwards, from its last value to its first.', 'A one-element list holding arr[end].', 'Building backwards and reversing once is simpler than inserting at the front each time.', 'Rebuilding a path from parent links.'),
    N(20, 'Keeps walking while the current index still has a parent.', 'An index that is its own parent is the first value of the subsequence.', 'Compares parent[end] with end itself.', 'A −1 marker would need the comparison parent[end] !== −1 instead.', 'Following links back to a root.'),
    N(21, 'Steps back to the index before end.', 'That index holds the previous value of the subsequence.', 'Reads the link stored when len[end] was set.', 'Nothing has to be searched again: the link was saved while filling the table.', 'Following parent pointers.'),
    N(22, 'Adds that earlier value to the answer.', 'Each step back adds the value one place earlier in the subsequence.', 'push puts it at the end of out, which is reversed at the very end.', 'unshift would give the right order directly but costs O(n) per call.', 'Rebuilding a path from parent links.'),
    N(24, 'Returns the subsequence in its original order.', 'It was collected from last value to first.', 'reverse flips out in place and returns it.', 'Reversing once at the end is O(n) in total.', 'The end of a path reconstruction.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair j < i is compared once to fill len and parent, then the answer is rebuilt in at most n steps; the two tables hold n values each.' },
  run({ arr }, t) {
    const n = arr.length;
    const len: Cell[] = new Array<Cell>(n).fill(null);
    const parent: Cell[] = new Array<Cell>(n).fill(null);
    const picked: number[] = [];
    const pic = (cur: number | null, deps: number[] = []) => seqPic(arr, 'arr', [{ label: 'len', vals: len }, { label: 'parent', vals: parent }], cur, deps, picked);
    t.emit('n', 2, `There are ${S(n)} numbers.`, pic(null), [['n', n]]);
    len.fill(1);
    t.emit('len', 3, 'len starts at 1 everywhere: each value on its own is an increasing subsequence of length 1.', pic(null), [['len', [...len]]]);
    for (let i = 0; i < n; i++) parent[i] = i;
    t.emit('parent', 4, 'parent[i] = i everywhere: no value has anything before it yet.', pic(null), [['parent', [...parent]]]);
    const L = (k: number): number => len[k] ?? 1;
    for (let i = 0; i < n; i++) {
      t.emit('i', 5, `Index ${S(i)} (value ${S(at(arr, i))}): find the longest subsequence that ends here.`, pic(i), [['i', i]]);
      for (let j = 0; j < i; j++) {
        t.emit('j', 6, `Could ${S(at(arr, j))} at index ${S(j)} come just before ${S(at(arr, i))}?`, pic(i, [j]), [['i', i], ['j', j]]);
        const smaller = at(arr, j) < at(arr, i);
        const gain = smaller && L(j) + 1 > L(i);
        t.emit('check', 7, !smaller ? `${S(at(arr, j))} is not below ${S(at(arr, i))}, so it cannot come before it.` : gain ? `${S(at(arr, j))} < ${S(at(arr, i))} and len[${S(j)}] + 1 = ${S(L(j) + 1)} beats len[${S(i)}] = ${S(L(i))}.` : `${S(at(arr, j))} < ${S(at(arr, i))}, but len[${S(j)}] + 1 = ${S(L(j) + 1)} does not beat len[${S(i)}] = ${S(L(i))}.`, pic(i, [j]), [['len[j]', L(j)], ['len[i]', L(i)]]);
        if (gain) {
          len[i] = L(j) + 1;
          t.emit('len', 8, `len[${S(i)}] = ${S(L(i))}.`, pic(i, [j]), [['len[i]', L(i)]]);
          parent[i] = j;
          t.emit('link', 9, `parent[${S(i)}] = ${S(j)}: in that subsequence ${S(at(arr, j))} comes just before ${S(at(arr, i))}.`, pic(i, [j]), [['parent[i]', j]]);
        }
      }
    }
    let end = 0;
    t.emit('end', 13, `Start the search for the longest end at index 0 (len ${S(L(0))}).`, pic(0), [['end', end]]);
    if (n > 1) t.emit('scan', 14, 'Check every later index for a strictly longer subsequence ending there.', pic(null), [['end', end]]);
    for (let i = 1; i < n; i++) {
      const longer = L(i) > L(end);
      t.emit('cmp', 15, `len[${S(i)}] = ${S(L(i))} against len[${S(end)}] = ${S(L(end))}: ${longer ? 'longer' : 'not longer, so the earlier end stays'}.`, pic(i, [end]), [['i', i], ['end', end]]);
      if (longer) {
        end = i;
        t.emit('move', 16, `end = ${S(i)}: the longest subsequence so far ends at value ${S(at(arr, i))}.`, pic(i), [['end', end]]);
      }
    }
    const out = [at(arr, end)];
    picked.push(end);
    t.emit('out', 19, `The longest subsequence has length ${S(L(end))} and ends at index ${S(end)}; start the answer with ${S(at(arr, end))}.`, pic(end), [['out', [...out]]]);
    for (;;) {
      const p = parent[end] ?? end;
      t.emit('while', 20, p !== end ? `parent[${S(end)}] = ${S(p)}, so there is a value before this one.` : `parent[${S(end)}] = ${S(end)}: this is the first value of the subsequence.`, pic(end), [['end', end]]);
      if (p === end) break;
      end = p;
      t.emit('back', 21, `Step back to index ${S(end)}.`, pic(end), [['end', end]]);
      out.push(at(arr, end));
      picked.push(end);
      t.emit('push', 22, `Add ${S(at(arr, end))}: collected backwards so far, ${list(out)}.`, pic(end), [['out', [...out]]]);
    }
    out.reverse();
    t.emit('answer', 24, `Reversed into its real order: ${list(out)}.`, pic(null), [['answer', [...out]]]);
    return out;
  },
  oracle({ arr }) {
    // From the right: from[i] = longest increasing run of picks starting at i. Then walk forward,
    // always taking the earliest index that can still start a long-enough rest.
    const n = arr.length;
    const from = new Array<number>(n).fill(1);
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) if (at(arr, j) > at(arr, i)) from[i] = Math.max(at(from, i), at(from, j) + 1);
    let need = Math.max(...from);
    let prev = -Infinity;
    const out: number[] = [];
    for (let i = 0; i < n && need > 0; i++) {
      if (at(from, i) === need && at(arr, i) > prev) {
        out.push(at(arr, i));
        prev = at(arr, i);
        need--;
      }
    }
    return out;
  },
  format: (o) => list(o),
  teaching: {
    statement: 'Given a list of whole numbers, return a longest subsequence whose values strictly increase (a subsequence keeps the original order but may skip values). When several longest ones exist, return the one that uses the earliest positions: compare their indexes from the front, and at the first place they differ, the one whose index is smaller wins.',
    inputFormat: 'A list of 1 to 6 whole numbers from −50 to 50.',
    outputFormat: 'The chosen subsequence, written as a list in its original order.',
    intuition: 'For each index, the longest increasing subsequence that ends there is one ending at a smaller earlier value, plus this one. Store that length and also which earlier index it came from; at the end, follow those links back from the best end to rebuild the values.',
    bruteForce: 'Take-or-skip recursion that builds every increasing subsequence, trying "take" first so the earliest indexes come first, and keeps the first longest one. It doubles with each value (127 calls for 6 rising values).',
    optimal: 'Fill len[i] and parent[i] for every i by checking all earlier j (strict comparisons so the earliest choice wins), pick the first index with the largest len, then follow parent links back and reverse. O(n²) time, O(n) memory.',
    edgeCases: ['A single number: the answer is that number alone.', 'A list that only falls or repeats: every subsequence has length 1, so the first value is returned.', 'Equal values never follow each other, because the increase must be strict.', 'Negative numbers behave exactly like positive ones.'],
    mistakes: ['Using <= or >= when relaxing, which moves the links to later indexes and breaks the tie rule.', 'Returning the values collected backwards without reversing them.', 'Starting the walk back from the last index instead of the index with the largest len.'],
    hints: ['What is the longest increasing subsequence that ends exactly at index i?', 'Besides the length, what must you remember to rebuild the values afterwards?', 'If two ends have the same length, which one gives the earliest indexes?'],
    interview: 'Present the O(n²) len table first, then add the parent array and the walk back. Be explicit about which answer is returned on ties and how strict comparisons guarantee it. Mention that the O(n log n) method finds the length faster but rebuilding a specific tie-broken answer needs extra care.',
  },
  examples: [
    { name: 'A tie on length', raw: { arr: '4, 9, 2, 7, 8' }, why: 'Both 4, 7, 8 and 2, 7, 8 have length 3; 4 sits at an earlier index than 2, so [4, 7, 8] is returned.' },
    { name: 'Negatives and a dip', raw: { arr: '-3, 10, -8, -1, 0, 12' }, why: '−3, −1, 0, 12 and −8, −1, 0, 12 both have length 4; the one starting at index 0 wins.' },
    { name: 'Only falling, with a repeat', raw: { arr: '30, 20, 20, 10' }, why: 'No value is above an earlier one, so every answer has length 1 and the first value, [30], is returned.' },
    { name: 'One number', raw: { arr: '7' }, why: 'The only subsequence is the number itself: [7].' },
  ],
  generate: (rand) => ({ arr: randomArr(rand) }),
};

// ───────────────────────────── 456 Largest divisible subset ─────────────────────────────

interface Nums {
  readonly nums: number[];
}

/** True when every pair in the list divides one way or the other. */
function divisibleSet(o: ReadonlyArray<number>): boolean {
  for (let x = 0; x < o.length; x++) {
    for (let y = x + 1; y < o.length; y++) {
      const p = at(o, x);
      const q = at(o, y);
      if (p % q !== 0 && q % p !== 0) return false;
    }
  }
  return true;
}

const divHeader = N(
  1,
  'Declares solve, which takes the list of positive whole numbers.',
  'The largest divisible subset depends only on which values are present.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Subset problems where every pair must satisfy a rule.',
);

const sortNote = N(2, 'Makes a sorted copy of the numbers, smallest first.', 'In a sorted divisible subset each value divides the next, so only neighbours need checking.', 'Copies with the spread operator, then sorts with a numeric comparison.', 'Sorting without a comparator would order 10 before 9, as text.', 'Turning a pairwise rule into a chain rule by sorting.');

const divBrute: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Try every divisible chain',
  idea: 'Sort the numbers, then walk along them and at every value try taking it (only if the last value taken divides it) and then try leaving it out. Because divisibility carries along a chain, a sorted list where each value divides the next is a divisible subset. Correct, but the calls double with each value (127 calls for 6 values that all divide each other).',
  listing: `function solve({ nums }) {
  const a = [...nums].sort((x, y) => x - y);
  let best = [];
  const pick = (i, chosen, last) => {
    if (i === a.length) {
      if (chosen.length > best.length) {
        best = chosen;
      }
      return;
    }
    if (a[i] % last === 0) {
      pick(i + 1, [...chosen, a[i]], a[i]);
    }
    pick(i + 1, chosen, last);
  };
  pick(0, [], 1);
  return best;
}`,
  syntaxLines: [8, 10, 13, 15, 18],
  notes: [
    divHeader,
    sortNote,
    N(3, 'Holds the largest divisible subset finished so far.', 'Every finished chain is compared against it, and the answer is whatever is left at the end.', 'Starts as an empty list, which any real chain beats.', 'Keeping only the best saves storing every chain ever found.', 'Exhaustive searches that keep a running best.'),
    N(4, 'Defines pick(i, chosen, last): decide about a[i] given the chain chosen so far.', 'Each value is either in the subset or not, so two choices per value cover every subset.', 'chosen is the chain built so far and last is its largest value (1 when it is empty).', 'Passing last separately saves reading the end of chosen on every call.', 'Take-or-skip recursion over the positions of a list.'),
    N(5, 'Checks whether every value has been decided.', 'Once i passes the end, chosen is one complete divisible chain.', 'i === a.length means there is no value left to decide about.', 'Stopping one value earlier would need its own take-or-skip rules.', 'The base case of a recursion that walks forward through a list.'),
    N(6, 'Compares the finished chain with the best one so far.', 'Only a strictly larger chain should replace the stored one.', 'A plain length comparison.', 'Any largest chain is accepted, so >= would also be correct; > keeps the first.', 'Keeping a running maximum.'),
    N(7, 'Remembers this chain as the new best.', 'It is larger than anything found before it.', 'Stores the array itself; it is never changed afterwards because every take builds a new array.', 'Copying is not needed: the take branch always creates a fresh list.', 'Updating a running best inside a search.'),
    N(9, 'Ends this call once the comparison is done.', 'A finished chain has nothing left to try.', 'A bare return; pick returns nothing because best is updated in place.', 'Returning the size instead is the table approach’s idea.', 'Leaf calls of an exhaustive search.'),
    N(11, 'Checks whether a[i] can join the chain.', 'In sorted order, a[i] fits only if the largest value taken so far divides it.', 'a[i] % last === 0; with nothing taken, last is 1 and divides everything.', 'Checking only the last value is enough because divisibility carries along the chain.', 'Recursions where a choice is only legal under a condition.'),
    N(12, 'Tries the branch that takes a[i].', 'Taking a[i] keeps the chain divisible and may lead to a larger subset.', 'Calls pick on the next index with a new list ending in a[i], and a[i] as the new last value.', 'A new list per branch avoids having to undo a push after the call.', 'The "take it" branch of subset-style recursion.'),
    N(14, 'Tries the branch that leaves a[i] out.', 'Leaving a value out is always allowed and keeps chosen and last unchanged.', 'Calls pick on the next index with the same chosen list and the same last value.', 'This second call is what doubles the work for each value.', 'The "skip it" branch of subset-style recursion.'),
    N(16, 'Starts the search at index 0 with nothing chosen.', 'Every subset begins with an empty choice before the first value.', 'last = 1 so the first value taken always passes the check.', 'Any positive number is a multiple of 1, so no special case is needed.', 'Kicking off an exhaustive take-or-skip search.'),
    N(17, 'Returns the largest divisible chain found.', 'After the search, best holds a subset of the greatest size.', 'A plain return of the running best.', 'Any largest subset is a correct answer, so no tie rule is needed.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(2ⁿ · n)', space: 'O(n²)', reason: 'Each value doubles the number of branches (127 calls for 6 values that all divide each other) and each take copies a list of up to n values; the call stack is n + 1 deep.' },
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    const n = a.length;
    const calls = new CallTree();
    t.emit('sort', 2, `Sorted: ${list(a)}. In this order each value of a divisible subset divides the next.`, calls.pic(), [['a', [...a]]]);
    let best: number[] = [];
    t.emit('best', 3, 'best starts as the empty list: no chain has been finished yet.', calls.pic(), [['best', '[]']]);
    t.emit('define', 4, 'Define pick(i, chosen, last): decide whether a[i] joins the divisible chain built so far.', calls.pic(), [['n', n]]);
    const go = (i: number, chosen: number[], last: number): void => {
      calls.enter(`pick(${S(i)}, ${list(chosen)})`);
      if (i === n) {
        t.emit('end', 5, `pick(${S(i)}) has passed the last value, so ${list(chosen)} is one finished divisible chain.`, calls.pic(), [['i', i], ['calls', calls.size]]);
        const larger = chosen.length > best.length;
        t.emit('compare', 6, `Size ${S(chosen.length)} against the best so far, ${list(best)} of size ${S(best.length)}: ${larger ? 'larger' : 'not larger'}.`, calls.pic(), [['size', chosen.length], ['best', best.length]]);
        if (larger) {
          best = chosen;
          calls.settle('new best');
          t.emit('keep', 7, `${list(chosen)} is the new best.`, calls.pic(), [['best', [...best]]]);
        } else {
          calls.settle('not larger');
          t.emit('return', 9, `${list(chosen)} is not larger than ${list(best)}, so this call simply ends.`, calls.pic(), [['best', [...best]]]);
        }
        calls.pop();
        return;
      }
      const v = at(a, i);
      if (v % last === 0) {
        t.emit('take', 12, `pick(${S(i)}): ${S(last)} divides ${S(v)}, so try taking ${S(v)} first.`, calls.pic(), [['i', i], ['a[i]', v], ['calls', calls.size]]);
        go(i + 1, [...chosen, v], v);
      } else {
        t.emit('blocked', 11, `pick(${S(i)}): ${S(last)} does not divide ${S(v)}, so ${S(v)} cannot join ${list(chosen)}.`, calls.pic(), [['i', i], ['a[i]', v], ['calls', calls.size]]);
      }
      t.emit('skip', 14, `pick(${S(i)}): now try leaving ${S(v)} out.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      go(i + 1, chosen, last);
      calls.settle('both tried');
      calls.pop();
    };
    t.emit('start', 16, 'Start at index 0 with nothing chosen and last = 1, which divides every number.', calls.pic(), [['i', 0]]);
    go(0, [], 1);
    calls.finish(list(best));
    t.emit('answer', 17, `A largest divisible subset is ${list(best)} (size ${S(best.length)}), found with ${S(calls.size)} calls.`, calls.pic(), [['answer', [...best]]]);
    return best;
  },
};

export const largestDivisibleSubset: AlgorithmDef<Nums, number[]> = {
  id: 'largest-divisible-subset',
  title: 'Largest divisible subset',
  source: credit(369, 'Largest Divisible Subset', 456, 'largest-divisible-subset'),
  family: 'dp',
  catalogueIds: ['t0369'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 100, commas between. 1 to 6 numbers.' }],
  limits: '1 to 6 numbers, each from 1 to 100. (The original allows up to 1,000 numbers up to 1,000,000; Odyssey stops at 6 so the try-everything recursion, which makes 127 calls when all 6 values divide each other, stays short enough to watch.) Any largest subset is accepted, so the answer is printed as a check — is it divisible, and how large is it — and two different correct subsets print the same line.',
  parse(raw) {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: 100 });
    return a.ok ? { ok: true, input: { nums: a.input } } : a;
  },
  optimalName: 'Sort, then a size table with parent links',
  approaches: [divBrute],
  listing: `function solve({ nums }) {
  const a = [...nums].sort((x, y) => x - y);
  const n = a.length;
  const size = new Array(n).fill(1);
  const parent = a.map((_, i) => i);
  let end = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (a[i] % a[j] === 0 && size[j] + 1 > size[i]) {
        size[i] = size[j] + 1;
        parent[i] = j;
      }
    }
    if (size[i] > size[end]) {
      end = i;
    }
  }
  const out = [a[end]];
  while (parent[end] !== end) {
    end = parent[end];
    out.push(a[end]);
  }
  return out.reverse();
}`,
  syntaxLines: [12, 13, 16, 17, 22, 24],
  notes: [
    divHeader,
    sortNote,
    N(3, 'Reads how many numbers there are.', 'It bounds every loop and sizes both tables.', 'A constant set once from a.length.', 'Reading a.length in each loop works too; a name keeps the loops short.', 'Any table-filling DP over a list.'),
    N(4, 'Creates size: size[i] is the largest divisible chain whose biggest value is a[i].', 'Such a chain is a chain ending at some a[j] that divides a[i], plus a[i] itself.', 'Every slot starts at 1, because a[i] alone is a divisible subset.', 'This is the LIS table with "divides" in place of "is smaller than".', 'LIS-style DP with a custom "can come before" rule.'),
    N(5, 'Creates parent: parent[i] is the index just before i in that best chain.', 'Sizes alone say how large the answer is; the links say which values it uses.', 'Each index starts as its own parent, which marks "nothing before me".', 'Using −1 for "no parent" works as well; pointing to itself keeps the array all valid indexes.', 'Rebuilding a DP answer, not just its value.'),
    N(6, 'Tracks the index where the largest chain found so far ends.', 'The best chain can end at any index, so it is tracked while the table fills.', 'Starts at index 0, whose chain has size 1.', 'A separate scan after the loops works as well; tracking it inline saves a pass.', 'Arg-max kept while filling a DP table.'),
    N(7, 'Visits every index i as the largest value of a chain.', 'size[i] needs size[j] for every smaller j, so indexes are finished from left to right.', 'A counting loop over the sorted values.', 'Left to right means every size[j] with j < i is final when it is read.', 'Filling a one-dimensional DP in dependency order.'),
    N(8, 'Looks at every earlier index j as the value just below a[i] in the chain.', 'Any earlier value that divides a[i] could sit right before it.', 'A counting loop from 0 up to i − 1.', 'Only earlier values can divide a[i], because the list is sorted.', 'Quadratic DPs that compare each item with all earlier ones.'),
    N(9, 'Checks whether a[j] divides a[i] and would make a larger chain.', 'If a[j] divides a[i], so does every value in the chain ending at a[j].', 'a[i] % a[j] === 0, then size[j] + 1 > size[i].', 'Checking only a[j] is enough: divisibility carries down the whole chain.', 'Relaxing a DP value and recording where it came from.'),
    N(10, 'Records the larger chain size for index i.', 'The chain ending at j, plus a[i], beats anything found for i so far.', 'size[i] becomes size[j] + 1.', 'Math.max would lose track of which j gave the new size.', 'Updating a DP cell from a better predecessor.'),
    N(11, 'Remembers j as the index just before i.', 'The links are followed backwards at the end to rebuild the subset.', 'parent[i] is set in the same branch as size[i], so the two always agree.', 'Storing whole chains per index would cost O(n²) memory.', 'Parent pointers for reconstructing an optimal path.'),
    N(14, 'Checks whether the chain ending at i is the largest so far.', 'The answer ends wherever the largest chain ends.', 'Compares size[i] with size[end] once size[i] is final.', 'Doing this inside the outer loop avoids a separate scan.', 'Arg-max kept while filling a DP table.'),
    N(15, 'Moves end to index i.', 'i now ends the largest divisible chain seen so far.', 'Stores the index, not the size, because the walk back starts from it.', 'Keeping the size too would duplicate size[end].', 'Arg-max kept while filling a DP table.'),
    N(18, 'Starts the answer with the value at the end index.', 'The subset is rebuilt from its largest value down to its smallest.', 'A one-element list holding a[end].', 'Building backwards and reversing once is simpler than inserting at the front.', 'Rebuilding a path from parent links.'),
    N(19, 'Keeps walking while the current index still has a parent.', 'An index that is its own parent holds the smallest value of the chain.', 'Compares parent[end] with end itself.', 'A −1 marker would need the comparison parent[end] !== −1 instead.', 'Following links back to a root.'),
    N(20, 'Steps back to the index before end.', 'That index holds the next smaller value of the chain.', 'Reads the link stored when size[end] was set.', 'Nothing has to be searched again: the link was saved while filling the table.', 'Following parent pointers.'),
    N(21, 'Adds that smaller value to the answer.', 'Each step back adds the next value down the chain.', 'push puts it at the end of out, which is reversed at the very end.', 'Any order is accepted, but ascending order reads more naturally.', 'Rebuilding a path from parent links.'),
    N(23, 'Returns the subset from smallest to largest.', 'It was collected from the largest value down.', 'reverse flips out in place and returns it.', 'Returning out unreversed would also be accepted; ascending is easier to check by eye.', 'The end of a path reconstruction.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting takes O(n log n) and every pair j < i is compared once to fill size and parent; the walk back takes at most n steps and the tables hold n values each.' },
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    const n = a.length;
    const size: Cell[] = new Array<Cell>(n).fill(null);
    const parent: Cell[] = new Array<Cell>(n).fill(null);
    const picked: number[] = [];
    const pic = (cur: number | null, deps: number[] = []) => seqPic(a, 'sorted', [{ label: 'size', vals: size }, { label: 'parent', vals: parent }], cur, deps, picked, 'smaller values that divide it');
    t.emit('sort', 2, `Sorted: ${list(a)}. In this order each value of a divisible subset divides the next.`, pic(null), [['a', [...a]]]);
    t.emit('n', 3, `There are ${S(n)} numbers.`, pic(null), [['n', n]]);
    size.fill(1);
    t.emit('size', 4, 'size starts at 1 everywhere: each value on its own is a divisible subset.', pic(null), [['size', [...size]]]);
    for (let i = 0; i < n; i++) parent[i] = i;
    t.emit('parent', 5, 'parent[i] = i everywhere: no value has anything below it yet.', pic(null), [['parent', [...parent]]]);
    const Z = (k: number): number => size[k] ?? 1;
    let end = 0;
    t.emit('end', 6, 'end = 0: so far the largest chain known is the one ending at index 0.', pic(null), [['end', end]]);
    for (let i = 0; i < n; i++) {
      t.emit('i', 7, `Index ${S(i)} (value ${S(at(a, i))}): find the largest chain whose biggest value is ${S(at(a, i))}.`, pic(i), [['i', i]]);
      for (let j = 0; j < i; j++) {
        t.emit('j', 8, `Could ${S(at(a, j))} sit just below ${S(at(a, i))} in the chain?`, pic(i, [j]), [['i', i], ['j', j]]);
        const divides = at(a, i) % at(a, j) === 0;
        const gain = divides && Z(j) + 1 > Z(i);
        t.emit('check', 9, !divides ? `${S(at(a, j))} does not divide ${S(at(a, i))}.` : gain ? `${S(at(a, j))} divides ${S(at(a, i))} and size[${S(j)}] + 1 = ${S(Z(j) + 1)} beats size[${S(i)}] = ${S(Z(i))}.` : `${S(at(a, j))} divides ${S(at(a, i))}, but size[${S(j)}] + 1 = ${S(Z(j) + 1)} does not beat size[${S(i)}] = ${S(Z(i))}.`, pic(i, [j]), [['size[j]', Z(j)], ['size[i]', Z(i)]]);
        if (gain) {
          size[i] = Z(j) + 1;
          t.emit('size', 10, `size[${S(i)}] = ${S(Z(i))}.`, pic(i, [j]), [['size[i]', Z(i)]]);
          parent[i] = j;
          t.emit('link', 11, `parent[${S(i)}] = ${S(j)}: ${S(at(a, j))} sits just below ${S(at(a, i))} in that chain.`, pic(i, [j]), [['parent[i]', j]]);
        }
      }
      const larger = Z(i) > Z(end);
      t.emit('cmp', 14, `size[${S(i)}] = ${S(Z(i))} against size[${S(end)}] = ${S(Z(end))}: ${larger ? 'larger' : 'not larger, so end stays'}.`, pic(i), [['end', end]]);
      if (larger) {
        end = i;
        t.emit('move', 15, `end = ${S(i)}: the largest chain so far tops out at ${S(at(a, i))}.`, pic(i), [['end', end]]);
      }
    }
    const out = [at(a, end)];
    picked.push(end);
    t.emit('out', 18, `The largest chain has size ${S(Z(end))} and ends at index ${S(end)}; start the answer with ${S(at(a, end))}.`, pic(end), [['out', [...out]]]);
    for (;;) {
      const p = parent[end] ?? end;
      t.emit('while', 19, p !== end ? `parent[${S(end)}] = ${S(p)}, so there is a smaller value in the chain.` : `parent[${S(end)}] = ${S(end)}: this is the smallest value of the chain.`, pic(end), [['end', end]]);
      if (p === end) break;
      end = p;
      t.emit('back', 20, `Step back to index ${S(end)}.`, pic(end), [['end', end]]);
      out.push(at(a, end));
      picked.push(end);
      t.emit('push', 21, `Add ${S(at(a, end))}: collected from the top so far, ${list(out)}.`, pic(end), [['out', [...out]]]);
    }
    out.reverse();
    t.emit('answer', 23, `Smallest first: ${list(out)}, a divisible subset of size ${S(out.length)}.`, pic(null), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums }) {
    // Every subset by bitmask; keep the first largest one in which every pair divides.
    let best: number[] = [];
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const pick = nums.filter((_, k) => (mask & (1 << k)) !== 0);
      if (pick.length > best.length && divisibleSet(pick)) best = pick;
    }
    return best;
  },
  format: (o) => (o.length > 0 && divisibleSet(o) ? `A divisible subset of size ${S(o.length)}` : `Not a divisible subset: ${list(o)}`),
  teaching: {
    statement: 'Given a list of positive whole numbers, pick as many of them as possible so that for every pair you picked, one divides the other exactly. Return the picked numbers in any order; when several largest picks exist, any one of them is accepted.',
    inputFormat: 'A list of 1 to 6 whole numbers from 1 to 100.',
    outputFormat: 'One largest divisible subset. Since any such subset is correct, Odyssey prints a check instead: that it is divisible, and its size.',
    intuition: 'Sort first. In a sorted divisible subset each value divides the next, and if a divides b and b divides c then a divides c, so the pairwise rule becomes a chain rule — exactly the longest increasing subsequence with "divides" in place of "is smaller than".',
    bruteForce: 'Sort, then take-or-skip recursion that builds every chain where each value divides the next, keeping the largest. It doubles with each value (127 calls for 6 values that all divide each other).',
    optimal: 'Sort, then for every i check every earlier j: if a[j] divides a[i], size[i] may become size[j] + 1, with parent[i] = j. Follow the parent links back from the largest size. O(n²) time, O(n) memory.',
    edgeCases: ['A single number: it is a divisible subset of size 1 on its own.', 'No value divides any other (for example primes): the answer has size 1.', 'A 1 in the list divides everything, so it can join any chain.', 'Repeated values divide each other, so both copies may be taken.'],
    mistakes: ['Forgetting to sort, so a value that divides a[i] may appear after it and be missed.', 'Checking only that the new value divides the previous one in the wrong direction (a[j] % a[i]).', 'Sorting with the default comparator, which sorts numbers as text.'],
    hints: ['After sorting, which pairs in a divisible subset really need checking?', 'If a divides b and b divides c, what do you know about a and c?', 'Which classic subsequence problem has the same shape once you sort?'],
    interview: 'Show why sorting turns the pairwise rule into a chain rule (transitivity), then reuse the LIS table with parent links. State that any largest subset is valid, and give O(n log n) for the sort plus O(n²) for the table.',
  },
  examples: [
    { name: 'Two chains compete', raw: { nums: '3, 5, 6, 10, 20, 9' }, why: '5, 10, 20 (size 3) beats 3, 6 and 3, 9 (size 2 each).' },
    { name: 'A long chain, unsorted', raw: { nums: '16, 2, 5, 8, 1' }, why: 'After sorting, 1, 2, 8, 16 each divide the next: size 4. 5 joins only with 1.' },
    { name: 'Nothing divides', raw: { nums: '7, 11, 13, 4' }, why: 'No value divides another, so every answer has size 1.' },
    { name: 'One number', raw: { nums: '9' }, why: 'A single value is a divisible subset of size 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    if (rand() < 0.25) {
      // A chain of doublings or triplings, shuffled: the brute force's worst case.
      let v = randInt(rand, 1, 3);
      const out: number[] = [];
      for (let k = 0; k < n && v <= 100; k++) {
        out.push(v);
        v *= randInt(rand, 2, 3);
      }
      return { nums: out.sort(() => rand() - 0.5).join(', ') };
    }
    const hi = rand() < 0.5 ? 12 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
};

// ───────────────────────────── 457 Longest string chain ─────────────────────────────

interface Words {
  readonly words: string[];
}

const MAX_WORDS = 7;

/** 1 to 7 words of 1 to 4 lowercase letters, separated by commas or spaces. */
function parseWords(raw: Readonly<Record<string, string>>): Parsed<Words> {
  const parts = (raw['words'] ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('words', 'Enter at least one word.');
  if (parts.length > MAX_WORDS) return err('words', `${S(parts.length)} words is over the limit of ${S(MAX_WORDS)}.`);
  const bad = parts.find((p) => !/^[a-z]{1,4}$/.test(p));
  if (bad !== undefined) return err('words', `"${bad}" is not 1 to 4 lowercase letters.`);
  return { ok: true, input: { words: parts } };
}

/** True when deleting exactly one letter of b leaves a. */
const isPred = (a: string, b: string): boolean => a.length + 1 === b.length && [...b].some((_, k) => b.slice(0, k) + b.slice(k + 1) === a);

const chainHeader = N(
  1,
  'Declares solve, which takes the list of words.',
  'The longest chain depends only on which words are available.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Chain and path problems over a set of words.',
);

const predNote = (line: number): LineNote =>
  N(line, 'Defines isPred(a, b): true when b is a with exactly one letter inserted somewhere.', 'That is the only way one word may follow another in a chain.', 'Checks that b is one letter longer, then tries deleting each letter of b to see whether a is left.', 'A two-pointer subsequence check is faster for long words; deleting each letter is easier to read for short ones.', 'Edit-by-one checks between strings.');

const sortWordsNote = (line: number): LineNote =>
  N(line, 'Makes a copy of the words sorted from shortest to longest.', 'A word’s predecessors are always one letter shorter, so they must be handled first.', 'Copies with the spread operator and sorts by length only.', 'Sorting alphabetically would not put predecessors first.', 'Ordering items so that every dependency comes earlier.');

const chainBrute: Approach<Words, number> = {
  key: 'brute',
  name: 'Plain recursion down the chain',
  idea: 'chain(i) is the longest chain that ends with word i: 1, or 1 more than chain(j) for any word j that is word i minus one letter. Trying every word as the end is correct, but nothing is remembered, so chains that share a middle are walked again and again, and every call scans the whole list.',
  listing: `function solve({ words }) {
  const isPred = (a, b) => a.length + 1 === b.length && [...b].some((_, k) => b.slice(0, k) + b.slice(k + 1) === a);
  const chain = (i) => {
    let best = 1;
    for (let j = 0; j < words.length; j++) {
      if (isPred(words[j], words[i])) {
        best = Math.max(best, 1 + chain(j));
      }
    }
    return best;
  };
  let ans = 0;
  for (let i = 0; i < words.length; i++) {
    ans = Math.max(ans, chain(i));
  }
  return ans;
}`,
  syntaxLines: [8, 9, 11, 15, 17],
  notes: [
    chainHeader,
    predNote(2),
    N(3, 'Defines chain(i): the longest chain whose last word is words[i].', 'The chain ending at a word is a chain ending at one of its predecessors, plus the word.', 'An arrow function that calls itself by name and reads words from the outer scope.', 'Defining it on the last word (not the first) means only shorter words are ever visited.', 'Top-down recursion over a "comes before" relation.'),
    N(4, 'Starts with a chain of just this word.', 'A word on its own is always a chain of length 1.', 'best = 1 before any predecessor is tried.', 'Starting at 0 would need adding the word itself later.', 'Base values for "longest path ending here" recursions.'),
    N(5, 'Visits every word as a possible predecessor.', 'Any word in the list might be words[i] minus one letter.', 'A counting loop over all indexes.', 'Scanning everything is simple but slow; sorting and a map avoid it later.', 'Brute-force search for neighbours.'),
    N(6, 'Checks whether words[j] can come just before words[i].', 'Only a predecessor can extend into words[i].', 'Calls isPred with the shorter candidate first.', 'Swapping the arguments would test the opposite direction.', 'Edges of an implicit graph checked on the fly.'),
    N(7, 'Extends the best chain through words[j].', 'The chain ending at words[j], plus words[i], is one more word long.', 'Recursively finds chain(j), adds 1, and keeps the larger with Math.max.', 'Nothing is stored, so chain(j) is worked out again every time it is reached.', 'Longest-path recurrences on a DAG.'),
    N(10, 'Returns the longest chain ending at words[i].', 'The caller builds its own answer from it.', 'A plain return of the running best.', 'Storing it here is exactly the memo that this version lacks.', 'The end of a recursive call that combines its children.'),
    N(12, 'Holds the longest chain found over all end words.', 'The chain may end at any word, not only at the longest one.', 'Starts at 0; the first chain(i) raises it to at least 1.', 'Starting at 1 also works since there is always one word.', 'Running maximum over several starting points.'),
    N(13, 'Tries every word as the last word of the chain.', 'The best chain may end at any of them.', 'A counting loop over all indexes.', 'Only the longest words could be skipped, but checking all keeps it simple.', 'Taking the best over every possible end.'),
    N(14, 'Keeps the larger of the best so far and the chain ending at words[i].', 'The overall answer is the longest of all these chains.', 'Math.max with a fresh recursive call.', 'Every call here starts its own recursion from scratch.', 'Running maximum over several starting points.'),
    N(16, 'Returns the longest chain.', 'It is the best over every possible last word.', 'A plain return of ans.', 'Nothing else is needed: only the length is asked for.', 'The end of a max-over-starts search.'),
  ],
  complexity: { time: 'O(nᴸ⁺¹)', space: 'O(L)', reason: 'Every call scans all n words and may recurse into many predecessors, each again with no memory of earlier answers, down chains at most L words long (L = longest word length); shared middles are recomputed. The stack is at most L calls deep.' },
  run({ words }, t) {
    const n = words.length;
    const calls = new CallTree();
    const W = (k: number): string => words[k] ?? '';
    t.emit('pred', 2, 'isPred(a, b) is true when deleting one letter of b leaves a.', calls.pic(), [['words', n]]);
    t.emit('define', 3, 'Define chain(i): the longest chain whose last word is words[i].', calls.pic(), [['words', n]]);
    const go = (i: number): number => {
      calls.enter(`chain("${W(i)}")`);
      let best = 1;
      t.emit('call', 4, `chain("${W(i)}") is called; on its own the word is a chain of length 1.`, calls.pic(), [['i', i], ['best', best], ['calls', calls.size]]);
      t.emit('scan', 5, `Look through all ${S(n)} words for ones that are "${W(i)}" minus one letter.`, calls.pic(), [['i', i]]);
      for (let j = 0; j < n; j++) {
        const ok = isPred(W(j), W(i));
        t.emit('check', 6, ok ? `"${W(j)}" is "${W(i)}" minus one letter, so it can come just before it.` : `"${W(j)}" cannot come just before "${W(i)}".`, calls.pic(), [['i', i], ['j', j]]);
        if (ok) {
          const sub = go(j);
          const before = best;
          best = Math.max(best, 1 + sub);
          t.emit('extend', 7, `Through "${W(j)}": 1 + chain("${W(j)}") = ${S(1 + sub)}; the better of ${S(before)} and ${S(1 + sub)} is ${S(best)}.`, calls.pic(), [['i', i], ['best', best]]);
        }
      }
      calls.settle(S(best));
      t.emit('return', 10, `chain("${W(i)}") returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    let ans = 0;
    t.emit('ans', 12, 'ans = 0 until the first chain has been measured.', calls.pic(), [['ans', ans]]);
    t.emit('loop', 13, 'Try every word as the last word of the chain.', calls.pic(), [['ans', ans]]);
    for (let i = 0; i < n; i++) {
      const c = go(i);
      const before = ans;
      ans = Math.max(ans, c);
      t.emit('max', 14, `The longest chain ending at "${W(i)}" has ${S(c)} word(s); ans = max(${S(before)}, ${S(c)}) = ${S(ans)}.`, calls.pic(), [['ans', ans], ['calls', calls.size]]);
    }
    calls.finish(S(ans));
    t.emit('answer', 16, `The longest chain has ${S(ans)} word(s), found with ${S(calls.size)} calls.`, calls.pic(), [['answer', ans]]);
    return ans;
  },
};

const chainTable: Approach<Words, number> = {
  key: 'better',
  name: 'Sort by length, then compare every pair',
  idea: 'Sort the words by length so that every predecessor comes before the words it can lead to, then fill dp[i] — the longest chain ending at word i — from the dp of every earlier word that is a predecessor. Each chain length is now worked out once, but every pair of words is still compared: O(n² · L).',
  listing: `function solve({ words }) {
  const w = [...words].sort((a, b) => a.length - b.length);
  const isPred = (a, b) => a.length + 1 === b.length && [...b].some((_, k) => b.slice(0, k) + b.slice(k + 1) === a);
  const dp = new Array(w.length).fill(1);
  let ans = 1;
  for (let i = 0; i < w.length; i++) {
    for (let j = 0; j < i; j++) {
      if (isPred(w[j], w[i])) {
        dp[i] = Math.max(dp[i], dp[j] + 1);
      }
    }
    ans = Math.max(ans, dp[i]);
  }
  return ans;
}`,
  syntaxLines: [10, 11, 13, 15],
  notes: [
    chainHeader,
    sortWordsNote(2),
    predNote(3),
    N(4, 'Creates dp: dp[i] is the longest chain that ends with w[i].', 'It is the recursion’s chain(i), written down once instead of recomputed.', 'Every slot starts at 1, because a word on its own is a chain.', 'A memo on the recursion would store the same values in a different order.', 'LIS-style tables with a custom "can come before" rule.'),
    N(5, 'Holds the longest chain found so far.', 'The answer may end at any word.', 'Starts at 1: there is always at least one word.', 'Scanning dp after the loops would give the same value.', 'Running maximum kept while filling a table.'),
    N(6, 'Visits each word as the last word of a chain, shortest first.', 'Every predecessor of w[i] is shorter, so its dp is already final.', 'A counting loop over the sorted words.', 'Without the sort, a predecessor might be reached after the word that needs it.', 'Filling a DP in dependency order.'),
    N(7, 'Looks at every earlier word as a possible predecessor.', 'Only earlier (shorter or equal-length) words can come before w[i].', 'A counting loop from 0 up to i − 1.', 'Comparing with every earlier word is what makes this O(n²).', 'Quadratic DPs that compare each item with all earlier ones.'),
    N(8, 'Checks whether w[j] is w[i] minus one letter.', 'Only then can the chain ending at w[j] be extended by w[i].', 'Calls isPred with the shorter word first.', 'Equal-length words fail the length test at once.', 'Edges of an implicit graph checked on the fly.'),
    N(9, 'Extends the chain through w[j] if that is longer.', 'The chain ending at w[j], plus w[i], is dp[j] + 1 words long.', 'Math.max keeps the longer of the old dp[i] and dp[j] + 1.', 'dp[j] is final because j < i in the sorted order.', 'Relaxing a DP cell from a predecessor.'),
    N(12, 'Updates the longest chain seen so far.', 'dp[i] is final once all earlier words have been tried.', 'Math.max of ans and dp[i].', 'Doing it here saves a separate pass over dp.', 'Running maximum kept while filling a table.'),
    N(14, 'Returns the longest chain.', 'ans is the largest dp value over all words.', 'A plain return of the running maximum.', 'Only the length is asked for, so no links are kept.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n² · L)', space: 'O(n)', reason: 'Every pair of words is compared once, and each comparison deletes up to L letters of a word of length L (plus the O(n log n) sort); dp holds one value per word.' },
  run({ words }, t) {
    const w = [...words].sort((a, b) => a.length - b.length);
    const n = w.length;
    const W = (k: number): string => w[k] ?? '';
    const dp: Cell[] = new Array<Cell>(n).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => seqPic(w, 'word', [{ label: 'dp', vals: dp }], cur, deps, [], 'shorter words read to compute it');
    t.emit('sort', 2, `Sorted by length: ${w.join(', ')}. Predecessors now come first.`, pic(null), [['words', n]]);
    t.emit('pred', 3, 'isPred(a, b) is true when deleting one letter of b leaves a.', pic(null), [['words', n]]);
    dp.fill(1);
    t.emit('dp', 4, 'dp starts at 1 everywhere: every word is a chain of length 1 on its own.', pic(null), [['dp', [...dp]]]);
    let ans = 1;
    t.emit('ans', 5, 'ans = 1: one word alone is always a chain.', pic(null), [['ans', ans]]);
    const D = (k: number): number => dp[k] ?? 1;
    for (let i = 0; i < n; i++) {
      t.emit('i', 6, `"${W(i)}": find the longest chain that ends with it.`, pic(i), [['i', i]]);
      for (let j = 0; j < i; j++) {
        t.emit('j', 7, `Could "${W(j)}" come just before "${W(i)}"?`, pic(i, [j]), [['i', i], ['j', j]]);
        const ok = isPred(W(j), W(i));
        t.emit('check', 8, ok ? `Yes: deleting one letter of "${W(i)}" leaves "${W(j)}".` : `No: "${W(j)}" is not "${W(i)}" minus one letter.`, pic(i, [j]), [['i', i], ['j', j]]);
        if (ok) {
          const before = D(i);
          dp[i] = Math.max(before, D(j) + 1);
          t.emit('extend', 9, `dp[${S(i)}] = max(${S(before)}, dp[${S(j)}] + 1 = ${S(D(j) + 1)}) = ${S(D(i))}.`, pic(i, [j]), [['dp[i]', D(i)]]);
        }
      }
      const before = ans;
      ans = Math.max(ans, D(i));
      t.emit('max', 12, `dp[${S(i)}] = ${S(D(i))} is final; ans = max(${S(before)}, ${S(D(i))}) = ${S(ans)}.`, pic(i), [['ans', ans]]);
    }
    t.emit('answer', 14, `The longest chain has ${S(ans)} word(s).`, pic(null), [['answer', ans]]);
    return ans;
  },
};

export const longestStringChain: AlgorithmDef<Words, number> = {
  id: 'longest-string-chain',
  title: 'Longest string chain',
  source: credit(306, 'Longest String Chain', 457, 'longest-string-chain'),
  family: 'dp',
  catalogueIds: ['t0306'],
  fields: [{ name: 'words', label: 'Words', hint: '1 to 7 words of 1 to 4 lowercase letters, commas or spaces between.' }],
  limits: '1 to 7 words, each 1 to 4 lowercase letters. (The original allows up to 1,000 words of up to 16 letters; Odyssey stops at 7 short words so the plain recursion, which scans every word in every call, stays short enough to watch.)',
  parse: parseWords,
  optimalName: 'Sort by length and look up each word minus one letter',
  approaches: [chainBrute, chainTable],
  listing: `function solve({ words }) {
  const w = [...words].sort((a, b) => a.length - b.length);
  const best = new Map();
  let ans = 0;
  for (const word of w) {
    let len = 1;
    for (let k = 0; k < word.length; k++) {
      const prev = word.slice(0, k) + word.slice(k + 1);
      if (best.has(prev)) {
        len = Math.max(len, best.get(prev) + 1);
      }
    }
    best.set(word, len);
    ans = Math.max(ans, len);
  }
  return ans;
}`,
  syntaxLines: [11, 12, 15, 17],
  notes: [
    chainHeader,
    sortWordsNote(2),
    N(3, 'Creates a map from each word seen so far to the longest chain ending with it.', 'A predecessor can then be found by its spelling in O(1) instead of by comparing with every word.', 'A Map with words as keys and chain lengths as values.', 'A plain object works too; a Map avoids clashes with names like "constructor".', 'DP tables keyed by strings instead of indexes.'),
    N(4, 'Holds the longest chain found so far.', 'The answer may end at any word.', 'Starts at 0; the first word raises it to 1.', 'Starting at 1 also works because there is always one word.', 'Running maximum kept while filling a table.'),
    N(5, 'Visits the words from shortest to longest.', 'All predecessors of a word are shorter, so they are already in the map.', 'A for…of loop over the sorted copy.', 'Visiting in input order could look up a predecessor before it is stored.', 'Filling a DP in dependency order.'),
    N(6, 'Starts with a chain of just this word.', 'A word on its own is always a chain of length 1.', 'len = 1 before any predecessor is looked up.', 'Starting at 0 would need adding the word itself later.', 'Base values for "longest path ending here".'),
    N(7, 'Tries deleting each letter of the word in turn.', 'Every predecessor is the word with exactly one letter removed.', 'A counting loop over the letter positions.', 'There are only L such words, far fewer than all n words.', 'Generating neighbours instead of searching for them.'),
    N(8, 'Builds the word with letter k removed.', 'That is one candidate predecessor.', 'Joins the part before k and the part after k.', 'Two slices are clearer than splicing an array of letters.', 'Edit-by-one candidates for strings.'),
    N(9, 'Checks whether that candidate is one of the words.', 'Only real words can be links in the chain.', 'best.has looks it up in O(1) on average.', 'Equal candidates from two positions (as in "aab") are just looked up twice.', 'Hash look-ups that replace pairwise comparisons.'),
    N(10, 'Extends the chain through the predecessor if that is longer.', 'Its chain, plus this word, is one word longer.', 'Math.max of len and the stored length plus 1.', 'The stored length is final because shorter words were all finished first.', 'Relaxing a DP value from a neighbour.'),
    N(13, 'Stores the longest chain ending with this word.', 'Longer words will look this word up as their predecessor.', 'best.set with the word as the key.', 'A repeated word simply stores the same length again.', 'Filling a hash-keyed DP table.'),
    N(14, 'Updates the longest chain seen so far.', 'len is final for this word.', 'Math.max of ans and len.', 'Doing it here saves a pass over the map.', 'Running maximum kept while filling a table.'),
    N(16, 'Returns the longest chain.', 'ans is the largest stored length.', 'A plain return of the running maximum.', 'Only the length is asked for.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n log n + n · L²)', space: 'O(n · L)', reason: 'After the sort, each of the n words builds L shorter words of length up to L and looks each up in the map; the map holds every word as a key.' },
  run({ words }, t) {
    const w = [...words].sort((a, b) => a.length - b.length);
    const n = w.length;
    const shown: Cell[] = new Array<Cell>(n).fill(null);
    const best = new Map<string, number>();
    const pic = (cur: number | null, deps: number[] = []) => seqPic(w, 'word', [{ label: 'in map', vals: shown }], cur, deps, [], 'predecessor found in the map');
    t.emit('sort', 2, `Sorted by length: ${w.join(', ')}. Predecessors now come first.`, pic(null), [['words', n]]);
    t.emit('map', 3, 'The map is empty: no word has a chain length yet.', pic(null), [['map', '{}']]);
    let ans = 0;
    t.emit('ans', 4, 'ans = 0 until the first word is stored.', pic(null), [['ans', ans]]);
    for (let i = 0; i < n; i++) {
      const word = w[i] ?? '';
      t.emit('word', 5, `Next word: "${word}".`, pic(i), [['word', word]]);
      let len = 1;
      t.emit('len', 6, `On its own, "${word}" is a chain of length 1.`, pic(i), [['len', len]]);
      for (let k = 0; k < word.length; k++) {
        t.emit('k', 7, `Delete letter ${S(k)} ("${word[k] ?? ''}") of "${word}".`, pic(i), [['k', k]]);
        const prev = word.slice(0, k) + word.slice(k + 1);
        t.emit('prev', 8, `That leaves "${prev}"${prev === '' ? ' (the empty word)' : ''}.`, pic(i), [['prev', prev]]);
        const found = best.get(prev);
        const from = found === undefined ? -1 : w.indexOf(prev);
        t.emit('has', 9, found === undefined ? `"${prev}" is not in the map, so it is not a word of the list.` : `"${prev}" is in the map with chain length ${S(found)}.`, pic(i, from >= 0 ? [from] : []), [['prev', prev]]);
        if (found !== undefined) {
          const before = len;
          len = Math.max(len, found + 1);
          t.emit('extend', 10, `len = max(${S(before)}, ${S(found)} + 1) = ${S(len)}.`, pic(i, [from]), [['len', len]]);
        }
      }
      best.set(word, len);
      for (let c = 0; c < n; c++) if (w[c] === word) shown[c] = len;
      t.emit('set', 13, `Store "${word}" → ${S(len)} in the map.`, pic(i), [['len', len]]);
      const before = ans;
      ans = Math.max(ans, len);
      t.emit('max', 14, `ans = max(${S(before)}, ${S(len)}) = ${S(ans)}.`, pic(i), [['ans', ans]]);
    }
    t.emit('answer', 16, `The longest chain has ${S(ans)} word(s).`, pic(null), [['answer', ans]]);
    return ans;
  },
  oracle({ words }) {
    // Every subset of the words, sorted by length: a chain if each word is the next minus one letter.
    const sub = (a: string, b: string): boolean => {
      let k = 0;
      for (const ch of b) if (k < a.length && a[k] === ch) k++;
      return k === a.length;
    };
    let best = 0;
    for (let mask = 1; mask < 1 << words.length; mask++) {
      const pick = words.filter((_, k) => (mask & (1 << k)) !== 0).sort((a, b) => a.length - b.length);
      let ok = true;
      for (let k = 1; k < pick.length && ok; k++) {
        const a = pick[k - 1] ?? '';
        const b = pick[k] ?? '';
        ok = a.length + 1 === b.length && sub(a, b);
      }
      if (ok) best = Math.max(best, pick.length);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Word a can come just before word b when inserting exactly one letter into a, anywhere, gives b. A chain is a list of words where each one can come just before the next. Given a list of words, how many words does the longest chain you can build from them have? A single word counts as a chain of length 1.',
    inputFormat: 'A list of 1 to 7 words, each 1 to 4 lowercase letters.',
    outputFormat: 'One whole number: the number of words in the longest chain.',
    intuition: 'A chain ending at a word is a chain ending at that word minus one letter, plus the word. So the best chain ending at each word can be built from shorter words — the longest increasing subsequence idea with "is one letter shorter and fits inside" as the rule, and word length as the order.',
    bruteForce: 'Recursion that, for each word, scans every other word for predecessors and recurses into them without remembering anything. Chains with a shared middle are walked many times.',
    optimal: 'Sort by length, then for each word delete each letter in turn and look the result up in a map of chain lengths; store 1 + the best found. O(n log n + n · L²) time.',
    edgeCases: ['A single word: the answer is 1.', 'No word fits inside another: the answer is 1.', 'Two words of the same length can never be next to each other.', 'A repeated word adds nothing: a word cannot follow a copy of itself.'],
    mistakes: ['Not sorting by length, so a predecessor is looked up before its chain length is known.', 'Treating any one-letter difference as a link, including a changed letter rather than an inserted one.', 'Returning the chain ending at the longest word instead of the best over all words.'],
    hints: ['Which words can possibly come just before a word of length L?', 'If you know the best chain ending at every shorter word, how do you get it for this one?', 'Instead of comparing with every word, can you build the candidates directly?'],
    interview: 'Point out the LIS shape first, then improve the pair check: sort by length and, for each word, generate its L one-letter deletions and look them up in a hash map. Give O(n log n + n · L²) and note that the length sort is what makes a single pass correct.',
  },
  examples: [
    { name: 'Growing a word', raw: { words: 'lion, o, ion, xyz, on' }, why: 'o → on → ion → lion inserts one letter each time: 4 words. xyz joins nothing.' },
    { name: 'Two ways in', raw: { words: 'e, me, em, eme, mez' }, why: 'eme can follow me or em, and mez follows me: e → me → eme, e → em → eme and e → me → mez all have 3 words.' },
    { name: 'No links', raw: { words: 'cat, dog, ab' }, why: 'ab does not fit inside cat or dog, and cat and dog have the same length: 1.' },
    { name: 'A repeated word', raw: { words: 'ab, ab, abc' }, why: 'Either ab leads to abc, but ab cannot follow ab: 2 words.' },
    { name: 'One word', raw: { words: 'q' }, why: 'A single word is a chain of length 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const letter = () => letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    const out: string[] = [];
    if (rand() < 0.5) {
      // Grow words one inserted letter at a time, so real chains appear.
      let cur = letter();
      out.push(cur);
      while (out.length < n) {
        if (cur.length === 4 || rand() < 0.3) cur = letter();
        else {
          const at2 = randInt(rand, 0, cur.length);
          cur = cur.slice(0, at2) + letter() + cur.slice(at2);
        }
        out.push(cur);
      }
      return { words: out.sort(() => rand() - 0.5).join(', ') };
    }
    for (let k = 0; k < n; k++) out.push(Array.from({ length: randInt(rand, 1, 4) }, letter).join(''));
    return { words: out.join(', ') };
  },
};

// ───────────────────────────── 458 Longest bitonic subsequence ─────────────────────────────

const bitHeader = N(
  1,
  'Declares solve, which takes the list of numbers.',
  'The longest rise-then-fall subsequence depends only on the values and their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Subsequence problems with a shape rule.',
);

const combineNotes = (line: number): LineNote[] => [
  N(line, 'Holds the longest bitonic length found so far.', 'The peak can be at any index, so every index is tried.', 'Starts at 0; the first index raises it to at least 1.', 'Starting at 1 also works because there is always one value.', 'Running maximum over every possible meeting point.'),
  N(line + 1, 'Tries every index as the peak.', 'A bitonic subsequence rises up to its peak and falls after it.', 'A counting loop over all indexes.', 'The peak may also be the first or last value, covering pure falls and pure rises.', 'Combining a left-to-right and a right-to-left DP at each index.'),
  N(line + 2, 'Joins the rise ending at i with the fall starting at i.', 'inc[i] counts the peak once and dec[i] counts it again, so 1 is taken off.', 'Math.max of best and inc[i] + dec[i] − 1.', 'Forgetting the − 1 counts the peak twice.', 'Combining a prefix answer and a suffix answer.'),
];

const bitBrute: Approach<Arr, number> = {
  key: 'brute',
  name: 'Try every rise-then-fall subsequence',
  idea: 'Walk along the list remembering the last value taken and whether the fall has begun. At each value, try leaving it out, taking it as part of the rise (only before the fall, and only if it is higher), or taking it as part of the fall (only if it is lower). Correct, but the calls double with each value (127 calls for 6 rising values).',
  listing: `function solve({ arr }) {
  const best = (i, last, down) => {
    if (i === arr.length) {
      return 0;
    }
    const skip = best(i + 1, last, down);
    const up = !down && arr[i] > last ? 1 + best(i + 1, arr[i], false) : 0;
    const fall = arr[i] < last ? 1 + best(i + 1, arr[i], true) : 0;
    return Math.max(skip, up, fall);
  };
  return best(0, -Infinity, false);
}`,
  syntaxLines: [5, 10, 12],
  notes: [
    bitHeader,
    N(2, 'Defines best(i, last, down): the longest bitonic tail that can still be added from index i on.', 'What may be taken next depends only on the last value taken and whether the fall has begun.', 'last is the last value taken (−∞ at the start) and down is true once a value lower than the one before was taken.', 'Building the subsequence itself is not needed; only its length is asked for.', 'Take-or-skip recursion with a small state.'),
    N(3, 'Checks whether every value has been decided.', 'After the last value nothing more can be added.', 'i === arr.length means there is no value left.', 'Stopping one value earlier would need its own rules.', 'The base case of a recursion that walks forward through a list.'),
    N(4, 'Returns 0 when no values are left.', 'No more values means nothing more can be added to the length.', 'An early return that ends this call at once.', 'Any other value would add length that does not exist.', 'Base cases that anchor a longest-subsequence recursion.'),
    N(6, 'Measures the option of leaving arr[i] out.', 'Skipping a value is always allowed and leaves the state unchanged.', 'One recursive call on i + 1 with the same last and down.', 'Working it out first gives a value the other options are compared with.', 'The "skip it" branch of subset-style recursion.'),
    N(7, 'Measures taking arr[i] as part of the rise.', 'Before the fall begins, a higher value may extend the rise.', 'Only when down is false and arr[i] > last; otherwise this option is 0.', 'A conditional expression keeps the three options on three short lines.', 'Choices that are legal only in one phase.'),
    N(8, 'Measures taking arr[i] as part of the fall.', 'A lower value may start the fall, or continue it if it has begun.', 'Only when arr[i] < last; the call sets down to true from then on.', 'Strict < means equal values can never sit next to each other.', 'Switching phase inside a recursion.'),
    N(9, 'Returns the best of the three options.', 'The longest subsequence takes whichever choice leads furthest.', 'Math.max of skip, up and fall.', 'Options that were not allowed are 0, which never wins over skip.', 'Combining the branches of a choice recursion.'),
    N(11, 'Starts at index 0 with nothing taken and the fall not begun.', 'At the start any value may begin the rise.', 'last = −Infinity so the first value taken always counts as rising.', 'A pure fall is a rise of one value followed by a fall, so this start covers it.', 'Kicking off a take-or-skip recursion.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'At every index at most two branches go on (skip, plus rise or fall), so the call tree has up to 2ⁿ⁺¹ − 1 calls (127 for 6 values); the call stack is n + 1 deep.' },
  run({ arr }, t) {
    const n = arr.length;
    const calls = new CallTree();
    t.emit('define', 2, 'Define best(i, last, down): the longest bitonic tail that can still be added from index i on.', calls.pic(), [['n', n]]);
    const go = (i: number, last: number, down: boolean): number => {
      calls.enter(`best(${S(i)}, ${lastWord(last)}, ${down ? 'down' : 'up'})`);
      if (i === n) {
        t.emit('end', 3, `best(${S(i)}, …) has passed the last value.`, calls.pic(), [['i', i], ['calls', calls.size]]);
        calls.settle('0');
        t.emit('base', 4, 'No values are left, so nothing more can be added: 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const v = at(arr, i);
      const skip = go(i + 1, last, down);
      t.emit('skip', 6, `Leaving ${S(v)} out: ${S(skip)} more value(s) can still be added.`, calls.pic(), [['i', i], ['skip', skip], ['calls', calls.size]]);
      const canUp = !down && v > last;
      const up = canUp ? 1 + go(i + 1, v, false) : 0;
      t.emit('up', 7, canUp ? `Taking ${S(v)} as part of the rise: 1 + ${S(up - 1)} = ${S(up)}.` : down ? `The fall has begun, so ${S(v)} cannot rise again: up = 0.` : `${S(v)} is not above ${lastWord(last)}, so it cannot rise: up = 0.`, calls.pic(), [['up', up]]);
      const canFall = v < last;
      const fall = canFall ? 1 + go(i + 1, v, true) : 0;
      t.emit('fall', 8, canFall ? `Taking ${S(v)} as part of the fall: 1 + ${S(fall - 1)} = ${S(fall)}.` : `${S(v)} is not below ${lastWord(last)}, so it cannot fall: fall = 0.`, calls.pic(), [['fall', fall]]);
      const out = Math.max(skip, up, fall);
      calls.settle(S(out));
      t.emit('return', 9, `best(${S(i)}, ${lastWord(last)}, ${down ? 'down' : 'up'}) returns max(${S(skip)}, ${S(up)}, ${S(fall)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      calls.pop();
      return out;
    };
    const out = go(0, -Infinity, false);
    calls.finish(S(out));
    t.emit('answer', 11, `The longest bitonic subsequence has ${S(out)} value(s), found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const bitTable: Approach<Arr, number> = {
  key: 'better',
  name: 'Rise table from the left, fall table from the right',
  idea: 'inc[i] is the longest strictly rising subsequence that ends at i, filled left to right; dec[i] is the longest strictly falling subsequence that starts at i, filled right to left. Every bitonic subsequence has a peak, so the answer is the best inc[i] + dec[i] − 1. Each table compares every pair once: O(n²).',
  listing: `function solve({ arr }) {
  const n = arr.length;
  const inc = new Array(n).fill(1);
  const dec = new Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (arr[j] < arr[i]) {
        inc[i] = Math.max(inc[i], inc[j] + 1);
      }
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = n - 1; j > i; j--) {
      if (arr[j] < arr[i]) {
        dec[i] = Math.max(dec[i], dec[j] + 1);
      }
    }
  }
  let best = 0;
  for (let i = 0; i < n; i++) {
    best = Math.max(best, inc[i] + dec[i] - 1);
  }
  return best;
}`,
  syntaxLines: [9, 10, 11, 16, 17, 18, 22, 24],
  notes: [
    bitHeader,
    N(2, 'Reads how many numbers there are.', 'It bounds every loop and sizes both tables.', 'A constant set once from arr.length.', 'Reading arr.length in each loop works too; a name keeps the loops short.', 'Any table-filling DP over a list.'),
    N(3, 'Creates inc: inc[i] is the longest strictly rising subsequence that ends at i.', 'It is the rising half of a bitonic subsequence whose peak is at i.', 'Every slot starts at 1, because arr[i] alone is rising.', 'This is exactly the classic LIS table.', 'Prefix DPs that end at each index.'),
    N(4, 'Creates dec: dec[i] is the longest strictly falling subsequence that starts at i.', 'It is the falling half of a bitonic subsequence whose peak is at i.', 'Every slot starts at 1, because arr[i] alone is falling.', 'It is the LIS table run from the right end.', 'Suffix DPs that start at each index.'),
    N(5, 'Visits every index i, left to right.', 'inc[i] needs inc[j] for every earlier j.', 'A counting loop from 0 to n − 1.', 'Left to right means every inc[j] is final when it is read.', 'Filling a DP in dependency order.'),
    N(6, 'Looks at every earlier index j.', 'Any smaller earlier value could come just before arr[i] in the rise.', 'A counting loop from 0 up to i − 1.', 'Comparing with all earlier values is what makes this O(n²).', 'Quadratic DPs that compare each item with all earlier ones.'),
    N(7, 'Checks whether arr[j] is strictly below arr[i].', 'Only a lower value can come just before arr[i] in a strict rise.', 'A strict < comparison.', 'Using <= would let equal values sit side by side.', 'The "can come before" test of LIS.'),
    N(8, 'Extends the rise ending at j by arr[i] if that is longer.', 'The rise ending at j, plus arr[i], has inc[j] + 1 values.', 'Math.max keeps the longer of the two.', 'Only the length is needed, so no parent links are kept.', 'Relaxing a DP cell from a predecessor.'),
    N(12, 'Visits every index i, right to left.', 'dec[i] needs dec[j] for every later j.', 'A counting loop from n − 1 down to 0.', 'Right to left means every dec[j] is final when it is read.', 'Filling a suffix DP in dependency order.'),
    N(13, 'Looks at every later index j.', 'Any smaller later value could come just after arr[i] in the fall.', 'A counting loop from n − 1 down to i + 1.', 'Mirrors the inc loop so the two halves read alike.', 'Quadratic suffix DPs.'),
    N(14, 'Checks whether arr[j] is strictly below arr[i].', 'Only a lower later value can follow arr[i] in a strict fall.', 'A strict < comparison, with j after i this time.', 'Using <= would let equal values sit side by side.', 'The "can come after" test of a falling run.'),
    N(15, 'Extends the fall starting at j by arr[i] if that is longer.', 'arr[i] followed by the fall starting at j has dec[j] + 1 values.', 'Math.max keeps the longer of the two.', 'Only the length is needed, so no links are kept.', 'Relaxing a suffix DP cell.'),
    ...combineNotes(19),
    N(23, 'Returns the longest bitonic length.', 'best holds the largest join over every possible peak.', 'A plain return of the running maximum.', 'Only the length is asked for, not the values.', 'The end of a prefix-plus-suffix DP.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each table compares every pair of indexes once (n(n − 1)/2 pairs each), and the final join is one pass; the two tables hold n values each.' },
  run({ arr }, t) {
    const n = arr.length;
    const inc: Cell[] = new Array<Cell>(n).fill(null);
    const dec: Cell[] = new Array<Cell>(n).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => seqPic(arr, 'arr', [{ label: 'inc', vals: inc }, { label: 'dec', vals: dec }], cur, deps, [], 'other indexes compared with it');
    const I = (k: number): number => inc[k] ?? 1;
    const D = (k: number): number => dec[k] ?? 1;
    t.emit('n', 2, `There are ${S(n)} numbers.`, pic(null), [['n', n]]);
    inc.fill(1);
    t.emit('inc', 3, 'inc starts at 1 everywhere: each value alone is a rise.', pic(null), [['inc', [...inc]]]);
    dec.fill(1);
    t.emit('dec', 4, 'dec starts at 1 everywhere: each value alone is a fall.', pic(null), [['dec', [...dec]]]);
    for (let i = 0; i < n; i++) {
      t.emit('i', 5, `Rise ending at index ${S(i)} (value ${S(at(arr, i))}).`, pic(i), [['i', i]]);
      for (let j = 0; j < i; j++) {
        t.emit('j', 6, `Compare with ${S(at(arr, j))} at index ${S(j)}.`, pic(i, [j]), [['i', i], ['j', j]]);
        const lower = at(arr, j) < at(arr, i);
        t.emit('check', 7, lower ? `${S(at(arr, j))} < ${S(at(arr, i))}, so ${S(at(arr, i))} can extend the rise ending at index ${S(j)}.` : `${S(at(arr, j))} is not below ${S(at(arr, i))}.`, pic(i, [j]), [['i', i], ['j', j]]);
        if (lower) {
          const before = I(i);
          inc[i] = Math.max(before, I(j) + 1);
          t.emit('inc', 8, `inc[${S(i)}] = max(${S(before)}, ${S(I(j))} + 1) = ${S(I(i))}.`, pic(i, [j]), [['inc[i]', I(i)]]);
        }
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      t.emit('i', 12, `Fall starting at index ${S(i)} (value ${S(at(arr, i))}).`, pic(i), [['i', i]]);
      for (let j = n - 1; j > i; j--) {
        t.emit('j', 13, `Compare with ${S(at(arr, j))} at index ${S(j)}.`, pic(i, [j]), [['i', i], ['j', j]]);
        const lower = at(arr, j) < at(arr, i);
        t.emit('check', 14, lower ? `${S(at(arr, j))} < ${S(at(arr, i))}, so the fall starting at index ${S(j)} can follow ${S(at(arr, i))}.` : `${S(at(arr, j))} is not below ${S(at(arr, i))}.`, pic(i, [j]), [['i', i], ['j', j]]);
        if (lower) {
          const before = D(i);
          dec[i] = Math.max(before, D(j) + 1);
          t.emit('dec', 15, `dec[${S(i)}] = max(${S(before)}, ${S(D(j))} + 1) = ${S(D(i))}.`, pic(i, [j]), [['dec[i]', D(i)]]);
        }
      }
    }
    let best = 0;
    t.emit('best', 19, 'best = 0 until the first peak has been tried.', pic(null), [['best', best]]);
    t.emit('peaks', 20, 'Try every index as the peak.', pic(null), [['best', best]]);
    for (let i = 0; i < n; i++) {
      const here = I(i) + D(i) - 1;
      const before = best;
      best = Math.max(best, here);
      t.emit('join', 21, `Peak at ${S(at(arr, i))}: ${S(I(i))} + ${S(D(i))} − 1 = ${S(here)}; best = max(${S(before)}, ${S(here)}) = ${S(best)}.`, pic(i), [['best', best]]);
    }
    t.emit('answer', 23, `The longest bitonic subsequence has ${S(best)} value(s).`, pic(null), [['answer', best]]);
    return best;
  },
};

export const longestBitonic: AlgorithmDef<Arr, number> = {
  id: 'longest-bitonic',
  title: 'Longest bitonic subsequence',
  source: credit(685, 'Longest Bitonic Subsequence', 458, 'longest-bitonic-subsequence'),
  family: 'dp',
  catalogueIds: ['t0685'],
  fields: [arrField],
  limits: '1 to 6 numbers, each from −50 to 50. (The original allows up to 1,000 numbers from −1,000,000 to 1,000,000; Odyssey stops at 6 so the try-everything recursion, which makes 127 calls for 6 rising numbers and doubles with each extra one, stays short enough to watch.)',
  parse: parseArr,
  optimalName: 'Binary-search rise lengths from both ends',
  approaches: [bitBrute, bitTable],
  listing: `function solve({ arr }) {
  const lisEnding = (a) => {
    const tails = [];
    return a.map((x) => {
      let lo = 0;
      let hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (tails[mid] < x) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      tails[lo] = x;
      return lo + 1;
    });
  };
  const inc = lisEnding(arr);
  const dec = lisEnding([...arr].reverse()).reverse();
  let best = 0;
  for (let i = 0; i < arr.length; i++) {
    best = Math.max(best, inc[i] + dec[i] - 1);
  }
  return best;
}`,
  syntaxLines: [11, 13, 14, 17, 18, 24, 26],
  notes: [
    bitHeader,
    N(2, 'Defines lisEnding(a): for each position, the length of the longest strictly rising subsequence ending there.', 'The same rise lengths are needed twice: once left to right, once on the reversed list for the fall.', 'A helper that returns one length per value of a.', 'Writing the loop twice would work but repeats the trickiest code.', 'Reusing one LIS routine for prefix and suffix answers.'),
    N(3, 'Creates tails: tails[k] is the smallest value that ends a rise of length k + 1 seen so far.', 'A smaller ending value leaves more room for later values to extend the rise.', 'Starts empty; it only ever grows by one or has a value lowered.', 'Keeping whole subsequences would be far slower; the smallest ends are all that matter.', 'Patience-sorting style LIS in O(n log n).'),
    N(4, 'Visits each value x and returns its rise length.', 'One length is needed per position.', 'a.map collects the value returned for each x into a new array.', 'A for loop with push would do the same; map keeps the one-to-one link clear.', 'Turning a per-item computation into an array.'),
    N(5, 'Sets the low end of the binary search.', 'The slot for x is somewhere between 0 and tails.length.', 'lo = 0, the shortest possible rise.', 'Searching by hand keeps the strict rule visible; a library lower bound would hide it.', 'Binary search for the first slot that is not smaller.'),
    N(6, 'Sets the high end of the binary search.', 'x might be larger than every tail, which means a brand-new longest rise.', 'hi = tails.length, one past the last slot.', 'An exclusive upper end makes the loop condition lo < hi.', 'Half-open binary search bounds.'),
    N(7, 'Keeps halving while the range is not empty.', 'Each step throws away half of the remaining slots.', 'Runs while lo < hi.', 'A linear scan would find the same slot in O(n) instead of O(log n).', 'Binary search loops.'),
    N(8, 'Picks the middle slot.', 'Comparing with the middle halves the range.', 'Adds lo and hi and halves with a right shift.', 'Math.floor((lo + hi) / 2) gives the same result.', 'Binary search midpoints.'),
    N(9, 'Checks whether the middle tail is strictly below x.', 'If it is, x can extend that rise, so x belongs further right.', 'A strict < comparison with tails[mid].', 'Using <= would let equal values count as rising.', 'Lower-bound searches for strict sequences.'),
    N(10, 'Moves the low end past the middle.', 'Every slot up to mid holds a smaller tail, so x goes after them.', 'lo becomes mid + 1, one past the middle.', 'lo = mid could loop forever when lo and hi are next to each other.', 'Binary search updates.'),
    N(12, 'Moves the high end down to the middle.', 'tails[mid] is not below x, so x could replace it or something earlier.', 'hi = mid keeps mid as a candidate.', 'hi = mid − 1 would skip a slot that may be the answer.', 'Binary search updates.'),
    N(15, 'Puts x in its slot.', 'x now ends a rise of length lo + 1 with the smallest ending value known.', 'Writes over tails[lo], or appends when lo equals tails.length.', 'Replacing a larger tail never makes any rise shorter, only easier to extend.', 'The update step of patience-sorting LIS.'),
    N(16, 'Returns the rise length that ends at x.', 'x sits in slot lo, so the longest rise ending at it has lo + 1 values.', 'map stores this length at x’s position.', 'tails.length would give the best so far, not the one ending at x.', 'Per-position LIS lengths in O(n log n).'),
    N(19, 'Gets the rise lengths ending at every index.', 'They are the rising halves for each possible peak.', 'Runs lisEnding on the list as it is.', 'This is the same inc table as before, found faster.', 'Prefix answers of a bitonic DP.'),
    N(20, 'Gets the fall lengths starting at every index.', 'A fall read from the right is a rise, so the same helper works on the reversed list.', 'Reverses a copy, runs lisEnding, then reverses the result back into place.', 'Reversing a copy keeps arr unchanged for the next loop.', 'Turning a suffix DP into a prefix DP by reversing.'),
    ...combineNotes(21),
    N(25, 'Returns the longest bitonic length.', 'best holds the largest join over every possible peak.', 'A plain return of the running maximum.', 'Only the length is asked for, not the values.', 'The end of a prefix-plus-suffix DP.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the two passes does one binary search over tails per value, and the join is one pass; tails, inc and dec hold at most n values each.' },
  run({ arr }, t) {
    const n = arr.length;
    const inc: Cell[] = new Array<Cell>(n).fill(null);
    const dec: Cell[] = new Array<Cell>(n).fill(null);
    let tails: number[] = [];
    let probe: number | null = null;
    const pic = (cur: number | null) => {
      const tRow: Cell[] = Array.from({ length: n }, (_, k) => tails[k] ?? null);
      return seqPic(arr, 'arr', [{ label: 'tails', vals: tRow }, { label: 'inc', vals: inc }, { label: 'dec', vals: dec }], cur, probe === null ? [] : [probe], [], 'tails slot being compared');
    };
    const I = (k: number): number => inc[k] ?? 1;
    const D = (k: number): number => dec[k] ?? 1;
    t.emit('define', 2, 'Define lisEnding(a): the longest strictly rising subsequence ending at each position of a.', pic(null), [['n', n]]);
    const pass = (rev: boolean): void => {
      tails = [];
      t.emit('tails', 3, rev ? 'Second pass, on the reversed list: tails starts empty again.' : 'First pass, on the list as given: tails starts empty.', pic(null), [['tails', '[]']]);
      for (let k = 0; k < n; k++) {
        const col = rev ? n - 1 - k : k;
        const x = at(arr, col);
        t.emit('x', 4, `Next value: ${S(x)} (index ${S(col)} of the original list).`, pic(col), [['x', x]]);
        let lo = 0;
        t.emit('lo', 5, 'lo = 0: the search starts at the first slot.', pic(col), [['lo', lo]]);
        let hi = tails.length;
        t.emit('hi', 6, `hi = ${S(hi)}, the number of tails so far.`, pic(col), [['lo', lo], ['hi', hi]]);
        for (;;) {
          t.emit('while', 7, lo < hi ? `Slots ${S(lo)} to ${S(hi - 1)} are still possible.` : `lo = hi = ${S(lo)}: the slot for ${S(x)} is found.`, pic(col), [['lo', lo], ['hi', hi]]);
          if (lo >= hi) break;
          const mid = (lo + hi) >> 1;
          probe = mid;
          t.emit('mid', 8, `mid = ${S(mid)}, where tails holds ${S(at(tails, mid))}.`, pic(col), [['mid', mid]]);
          const below = at(tails, mid) < x;
          t.emit('cmp', 9, below ? `${S(at(tails, mid))} < ${S(x)}: ${S(x)} can extend that rise, so look right.` : `${S(at(tails, mid))} is not below ${S(x)}: the slot is at mid or to its left.`, pic(col), [['mid', mid]]);
          if (below) {
            lo = mid + 1;
            t.emit('lo', 10, `lo = ${S(lo)}: every slot before it holds a smaller tail.`, pic(col), [['lo', lo], ['hi', hi]]);
          } else {
            hi = mid;
            t.emit('hi', 12, `hi = ${S(hi)}: the slot is no further right than this.`, pic(col), [['lo', lo], ['hi', hi]]);
          }
        }
        probe = null;
        const grew = lo === tails.length;
        tails[lo] = x;
        t.emit('put', 15, grew ? `Append ${S(x)} as tails[${S(lo)}]: a rise one value longer than any before.` : `tails[${S(lo)}] = ${S(x)}: a rise of length ${S(lo + 1)} can now end lower.`, pic(col), [['tails', [...tails]]]);
        if (rev) dec[col] = lo + 1;
        else inc[col] = lo + 1;
        t.emit('len', 16, rev ? `The longest fall starting at index ${S(col)} has ${S(lo + 1)} value(s).` : `The longest rise ending at index ${S(col)} has ${S(lo + 1)} value(s).`, pic(col), [[rev ? 'dec' : 'inc', lo + 1]]);
      }
    };
    pass(false);
    t.emit('inc', 19, `inc = ${list(inc.map((v) => v ?? 0))}: rise lengths ending at each index.`, pic(null), [['inc', [...inc]]]);
    pass(true);
    t.emit('dec', 20, `dec = ${list(dec.map((v) => v ?? 0))}: fall lengths starting at each index.`, pic(null), [['dec', [...dec]]]);
    let best = 0;
    t.emit('best', 21, 'best = 0 until the first peak has been tried.', pic(null), [['best', best]]);
    t.emit('peaks', 22, 'Try every index as the peak.', pic(null), [['best', best]]);
    for (let i = 0; i < n; i++) {
      const here = I(i) + D(i) - 1;
      const before = best;
      best = Math.max(best, here);
      t.emit('join', 23, `Peak at ${S(at(arr, i))}: ${S(I(i))} + ${S(D(i))} − 1 = ${S(here)}; best = max(${S(before)}, ${S(here)}) = ${S(best)}.`, pic(i), [['best', best]]);
    }
    t.emit('answer', 25, `The longest bitonic subsequence has ${S(best)} value(s).`, pic(null), [['answer', best]]);
    return best;
  },
  oracle({ arr }) {
    // Every subsequence by bitmask: rising (strictly) then falling (strictly), either part may be empty.
    const shaped = (s: ReadonlyArray<number>): boolean => {
      let k = 1;
      while (k < s.length && at(s, k) > at(s, k - 1)) k++;
      while (k < s.length && at(s, k) < at(s, k - 1)) k++;
      return k >= s.length;
    };
    let best = 0;
    for (let mask = 1; mask < 1 << arr.length; mask++) {
      const s = arr.filter((_, k) => (mask & (1 << k)) !== 0);
      if (s.length > best && shaped(s)) best = s.length;
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A sequence is bitonic when it strictly rises and then strictly falls; either part may be missing, so a sequence that only rises, or only falls, also counts. Given a list of whole numbers, how long is the longest bitonic subsequence (values kept in their original order, some may be skipped)?',
    inputFormat: 'A list of 1 to 6 whole numbers from −50 to 50.',
    outputFormat: 'One whole number: the length of the longest bitonic subsequence.',
    intuition: 'Every bitonic subsequence has a highest point, its peak. To its left is a strictly rising subsequence ending at the peak; to its right a strictly falling one starting there. So work out, for every index, the longest rise ending there and the longest fall starting there, and join them.',
    bruteForce: 'Take-or-skip recursion that remembers the last value taken and whether the fall has started, trying skip, rise and fall at every value. It doubles with each value (127 calls for 6 rising values).',
    optimal: 'Compute rise lengths ending at each index with the binary-search LIS (tails array), and fall lengths by running the same routine on the reversed list. The answer is the largest inc[i] + dec[i] − 1. O(n log n) time.',
    edgeCases: ['A single number is bitonic on its own: the answer is 1.', 'A list that only rises (or only falls) is bitonic as a whole.', 'Equal values never sit next to each other, because both the rise and the fall are strict.', 'Negative numbers behave exactly like positive ones.'],
    mistakes: ['Adding inc[i] and dec[i] without subtracting 1, so the peak is counted twice.', 'Requiring both a rise and a fall, which rejects sequences that only rise or only fall.', 'Using <= in the comparisons, which lets equal neighbours in.'],
    hints: ['Every bitonic subsequence has one highest value. What does it look like on each side?', 'You already know how to find the longest rise ending at each index.', 'How can the same routine find the longest fall starting at each index?'],
    interview: 'Frame it as LIS from the left plus LIS from the right, joined at a peak. Give the O(n²) tables, then upgrade each to the O(n log n) tails method, being careful that strictness needs a lower-bound search. Mention the − 1 for the shared peak.',
  },
  examples: [
    { name: 'Rise then fall', raw: { arr: '1, 4, 9, 6, 2, 8' }, why: '1, 4, 9 rises and 9, 6, 2 falls: 1, 4, 9, 6, 2 has 5 values.' },
    { name: 'A valley first', raw: { arr: '7, 2, 3, 8, 1' }, why: 'The 7 cannot be used before 2: 2, 3, 8, 1 rises then falls, 4 values.' },
    { name: 'Only rising', raw: { arr: '-5, -2, 0, 3' }, why: 'A pure rise counts as bitonic, so the whole list, 4 values, is the answer.' },
    { name: 'Falling with repeats', raw: { arr: '9, 9, 5, 5, 1' }, why: 'Equal values cannot sit side by side: 9, 5, 1 is the longest, 3 values.' },
    { name: 'One number', raw: { arr: '0' }, why: 'A single value is bitonic: 1.' },
  ],
  generate: (rand) => ({ arr: randomArr(rand) }),
};

// ───────────────────────────── 459 Number of longest increasing subsequences ─────────────────────────────

interface CountIn {
  readonly nums: number[];
}

const countHeader = N(
  1,
  'Declares solve, which takes the list of numbers.',
  'How many longest increasing subsequences there are depends only on the values and their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting versions of subsequence problems.',
);

const countBrute: Approach<CountIn, number> = {
  key: 'brute',
  name: 'List every increasing subsequence and count the longest',
  idea: 'Walk along the list and at every value try taking it (only if it is above the last value taken) and then try leaving it out. Each finished subsequence is compared with the longest length seen so far: longer resets the count, equal adds one. Correct, but the calls double with every value (127 calls for 6 rising values).',
  listing: `function solve({ nums }) {
  let bestLen = 0;
  let count = 0;
  const pick = (i, last, len) => {
    if (i === nums.length) {
      if (len > bestLen) {
        [bestLen, count] = [len, 0];
      }
      count += len === bestLen ? 1 : 0;
      return;
    }
    if (nums[i] > last) {
      pick(i + 1, nums[i], len + 1);
    }
    pick(i + 1, last, len);
  };
  pick(0, -Infinity, 0);
  return count;
}`,
  syntaxLines: [8, 11, 14, 16, 19],
  notes: [
    countHeader,
    N(2, 'Holds the longest length finished so far.', 'Only subsequences of the greatest length are counted.', 'Starts at 0, which the first real subsequence beats.', 'Finding the length first in a separate search would double the work.', 'Running maximum inside an exhaustive search.'),
    N(3, 'Holds how many subsequences of length bestLen have been found.', 'The answer is this count once every subsequence has been seen.', 'Starts at 0 and grows by one per longest subsequence.', 'Collecting every subsequence in a list and counting later would waste memory.', 'Counting the best answers while searching.'),
    N(4, 'Defines pick(i, last, len): decide about nums[i], given the last value taken and the length so far.', 'Each value is either in the subsequence or not, so two choices per value cover every subsequence.', 'last is −∞ while nothing is taken; len counts the values taken.', 'Only the length matters for counting, so the values themselves are not kept.', 'Take-or-skip recursion over the positions of a list.'),
    N(5, 'Checks whether every value has been decided.', 'Once i passes the end, one increasing subsequence is complete.', 'i === nums.length means there is no value left.', 'Stopping one value earlier would need its own rules.', 'The base case of a recursion that walks forward through a list.'),
    N(6, 'Checks whether this subsequence is longer than any before.', 'A new longest length makes all earlier counted ones too short.', 'A strict > comparison of len with bestLen.', 'An equal length is handled on the next line, not here.', 'Running maximum with a reset.'),
    N(7, 'Records the new length and resets the count.', 'The subsequences counted so far are now too short to matter.', 'A destructuring assignment sets both at once; the next line then counts this one.', 'Setting count to 1 here and skipping the next line works too, but needs an else.', 'Resetting a tally when the record changes.'),
    N(9, 'Counts this subsequence if it has the longest length.', 'Every subsequence of the longest length adds one to the answer.', 'Adds 1 when len equals bestLen, otherwise 0.', 'A conditional expression keeps the leaf to one counting line.', 'Tallying answers that tie with the best.'),
    N(10, 'Ends this call once the subsequence has been counted or ignored.', 'A finished subsequence has nothing left to try.', 'A bare return; pick returns nothing because the totals live outside it.', 'Returning (length, count) pairs is the table approach’s idea.', 'Leaf calls of an exhaustive search.'),
    N(12, 'Checks whether nums[i] can extend the subsequence.', 'The subsequence must strictly increase.', 'Compares nums[i] with last; −∞ lets any value start a subsequence.', 'Checking here prunes branches early instead of filtering finished subsequences.', 'Recursions where a choice is only legal under a condition.'),
    N(13, 'Tries the branch that takes nums[i].', 'Taking it may lead to a longer subsequence.', 'Calls pick on the next index with nums[i] as the new last value and len + 1.', 'Passing numbers keeps every call independent: nothing to undo afterwards.', 'The "take it" branch of subset-style recursion.'),
    N(15, 'Tries the branch that leaves nums[i] out.', 'Leaving a value out is always allowed.', 'Calls pick on the next index with last and len unchanged.', 'This second call is what doubles the work for each value.', 'The "skip it" branch of subset-style recursion.'),
    N(17, 'Starts the search at index 0 with nothing taken.', 'Every subsequence begins with an empty choice.', 'last = −Infinity and len = 0.', 'The empty subsequence is also reached, but it is never the longest because there is at least one value.', 'Kicking off an exhaustive take-or-skip search.'),
    N(18, 'Returns how many longest increasing subsequences there are.', 'After the search, count holds the tally for the final bestLen.', 'A plain return of the running count.', 'bestLen itself is not asked for, only how many reach it.', 'The end of an exhaustive counting search.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each value doubles the number of branches (127 calls for 6 rising values); the call stack is n + 1 deep and each call keeps only two numbers.' },
  run({ nums }, t) {
    const n = nums.length;
    const calls = new CallTree();
    let bestLen = 0;
    t.emit('bestLen', 2, 'bestLen = 0: no subsequence has been finished yet.', calls.pic(), [['bestLen', bestLen]]);
    let count = 0;
    t.emit('count', 3, 'count = 0: nothing has been counted yet.', calls.pic(), [['count', count]]);
    t.emit('define', 4, 'Define pick(i, last, len): decide whether nums[i] joins the increasing subsequence.', calls.pic(), [['n', n]]);
    const go = (i: number, last: number, len: number): void => {
      calls.enter(`pick(${S(i)}, ${lastWord(last)}, ${S(len)})`);
      if (i === n) {
        t.emit('end', 5, `pick(${S(i)}) has passed the last value: one increasing subsequence of length ${S(len)} is complete.`, calls.pic(), [['len', len], ['calls', calls.size]]);
        const longer = len > bestLen;
        t.emit('cmp', 6, `Length ${S(len)} against bestLen ${S(bestLen)}: ${longer ? 'a new longest length' : 'not longer'}.`, calls.pic(), [['len', len], ['bestLen', bestLen]]);
        if (longer) {
          bestLen = len;
          count = 0;
          t.emit('reset', 7, `bestLen = ${S(len)} and count resets to 0: the shorter ones no longer matter.`, calls.pic(), [['bestLen', bestLen], ['count', count]]);
        }
        const add = len === bestLen ? 1 : 0;
        count += add;
        calls.settle(add === 1 ? 'counted' : 'too short');
        t.emit('tally', 9, add === 1 ? `Length ${S(len)} is the longest, so count = ${S(count)}.` : `Length ${S(len)} is shorter than ${S(bestLen)}, so it is not counted (count stays ${S(count)}).`, calls.pic(), [['count', count]]);
        t.emit('return', 10, `pick(${S(i)}, ${lastWord(last)}, ${S(len)}) is done.`, calls.pic(), [['count', count]]);
        calls.pop();
        return;
      }
      const v = at(nums, i);
      if (v > last) {
        t.emit('take', 13, `pick(${S(i)}): ${S(v)} > ${lastWord(last)}, so try taking ${S(v)} first.`, calls.pic(), [['i', i], ['calls', calls.size]]);
        go(i + 1, v, len + 1);
      } else {
        t.emit('blocked', 12, `pick(${S(i)}): ${S(v)} is not above ${lastWord(last)}, so it cannot be taken here.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      }
      t.emit('skip', 15, `pick(${S(i)}): now try leaving ${S(v)} out.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      go(i + 1, last, len);
      calls.settle('both tried');
      calls.pop();
    };
    t.emit('start', 17, 'Start at index 0 with nothing taken: last = −∞, len = 0.', calls.pic(), [['i', 0]]);
    go(0, -Infinity, 0);
    calls.finish(S(count));
    t.emit('answer', 18, `${S(count)} increasing subsequence(s) have the longest length, ${S(bestLen)}; ${S(calls.size)} calls were made.`, calls.pic(), [['answer', count]]);
    return count;
  },
};

export const countLis: AlgorithmDef<CountIn, number> = {
  id: 'count-lis',
  title: 'Number of longest increasing subsequences',
  source: credit(362, 'Number of Longest Increasing Subsequences', 459, 'number-of-longest-increasing-subsequences'),
  family: 'dp',
  catalogueIds: ['t0362'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from −50 to 50, commas between. 1 to 6 numbers.' }],
  limits: '1 to 6 numbers, each from −50 to 50. (The original allows up to 1,000 numbers from −1,000,000 to 1,000,000; Odyssey stops at 6 so the try-everything recursion, which makes 127 calls for 6 rising numbers and doubles with each extra one, stays short enough to watch.)',
  parse(raw) {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: -50, hi: 50 });
    return a.ok ? { ok: true, input: { nums: a.input } } : a;
  },
  optimalName: 'Length and count tables',
  approaches: [countBrute],
  listing: `function solve({ nums }) {
  const n = nums.length;
  const len = new Array(n).fill(1);
  const cnt = new Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) {
        if (len[j] + 1 > len[i]) {
          len[i] = len[j] + 1;
          cnt[i] = cnt[j];
        } else if (len[j] + 1 === len[i]) {
          cnt[i] += cnt[j];
        }
      }
    }
  }
  const best = Math.max(...len);
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (len[i] === best) {
      total += cnt[i];
    }
  }
  return total;
}`,
  syntaxLines: [13, 14, 15, 16, 22, 23, 25],
  notes: [
    countHeader,
    N(2, 'Reads how many numbers there are.', 'It bounds every loop and sizes both tables.', 'A constant set once from nums.length.', 'Reading nums.length in each loop works too; a name keeps the loops short.', 'Any table-filling DP over a list.'),
    N(3, 'Creates len: len[i] is the length of the longest increasing subsequence ending at i.', 'Counting the longest ones first needs to know how long "longest" is at each end.', 'Every slot starts at 1, because nums[i] alone is increasing.', 'This is the classic LIS table, unchanged.', 'The O(n²) LIS table.'),
    N(4, 'Creates cnt: cnt[i] is how many increasing subsequences of length len[i] end at i.', 'The final answer adds these up over the ends of greatest length.', 'Every slot starts at 1: nums[i] alone is one such subsequence.', 'Starting at 0 would lose the single-value subsequences.', 'Counting optimal answers alongside their value.'),
    N(5, 'Visits every index i as the end of a subsequence.', 'len[i] and cnt[i] need the values of every earlier index.', 'A counting loop from 0 to n − 1.', 'Left to right means every earlier entry is final when it is read.', 'Filling a DP in dependency order.'),
    N(6, 'Looks at every earlier index j.', 'Any smaller earlier value could come just before nums[i].', 'A counting loop from 0 up to i − 1.', 'Comparing with all earlier values is what makes this O(n²).', 'Quadratic DPs that compare each item with all earlier ones.'),
    N(7, 'Checks whether nums[j] is strictly below nums[i].', 'Only then can a subsequence ending at j be extended by nums[i].', 'A strict < comparison.', 'Using <= would count subsequences with equal neighbours.', 'The "can come before" test of LIS.'),
    N(8, 'Checks whether going through j gives a longer subsequence than known for i.', 'A longer length makes every way counted so far too short.', 'Compares len[j] + 1 with len[i].', 'This must be tested before the equal case, which only adds ways.', 'Updating a best value together with its count.'),
    N(9, 'Records the longer length for index i.', 'The subsequences through j, plus nums[i], are longer than anything before.', 'len[i] becomes len[j] + 1.', 'Math.max alone would not say whether the count should reset.', 'Updating a DP value from a better predecessor.'),
    N(10, 'Takes over the count from j.', 'Every longest subsequence ending at j becomes one ending at i, and there are no others of that length yet.', 'cnt[i] is replaced, not added to.', 'Adding here would keep counting the shorter ways found earlier.', 'Resetting a tally when the record changes.'),
    N(11, 'Checks whether going through j ties the best length for i.', 'A tie means more ways to reach the same length.', 'Compares len[j] + 1 with len[i] for equality.', 'Ignoring ties is the most common bug in this problem.', 'Counting several equally good routes.'),
    N(12, 'Adds j’s ways to i’s ways.', 'Each longest subsequence ending at j, plus nums[i], is a new way of the same length.', 'cnt[i] += cnt[j].', 'Adding 1 instead of cnt[j] would undercount when j itself had several ways.', 'Summing path counts in a DAG.'),
    N(17, 'Finds the longest length over every end.', 'Only subsequences of this length are counted.', 'Math.max over the spread len array.', 'A loop with a running maximum does the same.', 'Taking the overall maximum of a DP table.'),
    N(18, 'Starts the total count at 0.', 'Several ends may reach the longest length, and their ways add up.', 'A running sum that the loop below adds to.', 'Each subsequence has exactly one end, so nothing is counted twice.', 'Summing over every possible end.'),
    N(19, 'Visits every index as a possible end.', 'Longest subsequences may end at different places.', 'A counting loop over all indexes.', 'Only indexes with len[i] === best are added.', 'Summing over every possible end.'),
    N(20, 'Checks whether a longest subsequence ends at i.', 'Ends with shorter subsequences do not count.', 'Compares len[i] with best.', 'A strict equality, since nothing can be longer than best.', 'Filtering a DP table by its best value.'),
    N(21, 'Adds the number of longest subsequences ending at i.', 'They are all different from the ones ending elsewhere.', 'total += cnt[i].', 'Adding 1 instead would count ends, not subsequences.', 'Summing counts over the ends.'),
    N(24, 'Returns how many longest increasing subsequences there are.', 'total adds up every end that reaches the longest length.', 'A plain return of the running sum.', 'The length itself is not asked for, only how many reach it.', 'The end of a counting DP.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair j < i is compared once while filling len and cnt, then two passes find the best length and add up its counts; the two tables hold n values each.' },
  run({ nums }, t) {
    const n = nums.length;
    const len: Cell[] = new Array<Cell>(n).fill(null);
    const cnt: Cell[] = new Array<Cell>(n).fill(null);
    const chosen: number[] = [];
    const pic = (cur: number | null, deps: number[] = []) => seqPic(nums, 'nums', [{ label: 'len', vals: len }, { label: 'cnt', vals: cnt }], cur, deps, chosen);
    const L = (k: number): number => len[k] ?? 1;
    const C = (k: number): number => cnt[k] ?? 1;
    t.emit('n', 2, `There are ${S(n)} numbers.`, pic(null), [['n', n]]);
    len.fill(1);
    t.emit('len', 3, 'len starts at 1 everywhere: each value alone is an increasing subsequence.', pic(null), [['len', [...len]]]);
    cnt.fill(1);
    t.emit('cnt', 4, 'cnt starts at 1 everywhere: one way to make each single-value subsequence.', pic(null), [['cnt', [...cnt]]]);
    for (let i = 0; i < n; i++) {
      t.emit('i', 5, `Index ${S(i)} (value ${S(at(nums, i))}): longest length and number of ways ending here.`, pic(i), [['i', i]]);
      for (let j = 0; j < i; j++) {
        t.emit('j', 6, `Could ${S(at(nums, j))} at index ${S(j)} come just before ${S(at(nums, i))}?`, pic(i, [j]), [['i', i], ['j', j]]);
        const lower = at(nums, j) < at(nums, i);
        t.emit('check', 7, lower ? `${S(at(nums, j))} < ${S(at(nums, i))}, so subsequences ending at index ${S(j)} can be extended.` : `${S(at(nums, j))} is not below ${S(at(nums, i))}.`, pic(i, [j]), [['i', i], ['j', j]]);
        if (!lower) continue;
        const through = L(j) + 1;
        const longer = through > L(i);
        t.emit('longer', 8, longer ? `Through index ${S(j)}: length ${S(through)}, longer than len[${S(i)}] = ${S(L(i))}.` : `Through index ${S(j)}: length ${S(through)}, not longer than len[${S(i)}] = ${S(L(i))}.`, pic(i, [j]), [['len[j] + 1', through], ['len[i]', L(i)]]);
        if (longer) {
          len[i] = through;
          t.emit('len', 9, `len[${S(i)}] = ${S(through)}.`, pic(i, [j]), [['len[i]', through]]);
          cnt[i] = C(j);
          t.emit('cnt', 10, `cnt[${S(i)}] = cnt[${S(j)}] = ${S(C(j))}: the shorter ways are dropped.`, pic(i, [j]), [['cnt[i]', C(i)]]);
        } else {
          const tie = through === L(i);
          t.emit('tie?', 11, tie ? `Length ${S(through)} ties len[${S(i)}]: more ways of the same length.` : `Length ${S(through)} is shorter than len[${S(i)}] = ${S(L(i))}, so it adds nothing.`, pic(i, [j]), [['len[i]', L(i)]]);
          if (tie) {
            const before = C(i);
            cnt[i] = before + C(j);
            t.emit('add', 12, `cnt[${S(i)}] = ${S(before)} + ${S(C(j))} = ${S(C(i))}.`, pic(i, [j]), [['cnt[i]', C(i)]]);
          }
        }
      }
    }
    const best = Math.max(...len.map((v) => v ?? 1));
    t.emit('best', 17, `The longest length anywhere is ${S(best)}.`, pic(null), [['best', best]]);
    let total = 0;
    t.emit('total', 18, 'total = 0: now add the ways of every end that reaches it.', pic(null), [['total', total]]);
    for (let i = 0; i < n; i++) {
      t.emit('i', 19, `Index ${S(i)} as an end.`, pic(i), [['i', i]]);
      const hit = L(i) === best;
      t.emit('hit?', 20, hit ? `len[${S(i)}] = ${S(best)}: longest subsequences end here.` : `len[${S(i)}] = ${S(L(i))} is shorter than ${S(best)}.`, pic(i), [['len[i]', L(i)]]);
      if (hit) {
        total += C(i);
        chosen.push(i);
        t.emit('add', 21, `total += cnt[${S(i)}] = ${S(C(i))}, so total = ${S(total)}.`, pic(i), [['total', total]]);
      }
    }
    t.emit('answer', 24, `${S(total)} increasing subsequence(s) have the longest length, ${S(best)}.`, pic(null), [['answer', total]]);
    return total;
  },
  oracle({ nums }) {
    // Every subsequence by bitmask: keep the longest strictly increasing length and how many reach it.
    let bestLen = 0;
    let ways = 0;
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const s = nums.filter((_, k) => (mask & (1 << k)) !== 0);
      if (!s.every((v, k) => k === 0 || v > at(s, k - 1))) continue;
      if (s.length > bestLen) {
        bestLen = s.length;
        ways = 0;
      }
      if (s.length === bestLen) ways++;
    }
    return ways;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, find the length of its longest strictly increasing subsequence, then return how many different subsequences have that length. Two subsequences are different when they use a different set of positions, even if their values are the same.',
    inputFormat: 'A list of 1 to 6 whole numbers from −50 to 50.',
    outputFormat: 'One whole number: how many longest increasing subsequences there are.',
    intuition: 'Next to the usual len[i] (longest increasing subsequence ending at i), keep cnt[i]: how many of that length end at i. A strictly longer route through j replaces the count; a route that ties adds its ways.',
    bruteForce: 'Take-or-skip recursion that reaches every increasing subsequence, tracking the longest length seen and how many reached it. It doubles with each value (127 calls for 6 rising values).',
    optimal: 'Fill len and cnt with the O(n²) LIS loop: on a longer route set cnt[i] = cnt[j], on a tie add cnt[j]. Then add cnt[i] over every i whose len[i] is the overall best. O(n²) time, O(n) memory.',
    edgeCases: ['A single number: one subsequence of length 1, so the answer is 1.', 'All values equal: every value alone is a longest subsequence, so the answer is n.', 'A falling list: every value alone is a longest subsequence, so the answer is n.', 'Negative numbers behave exactly like positive ones.'],
    mistakes: ['Adding 1 instead of cnt[j] on a tie, which undercounts when j can itself be reached several ways.', 'Adding cnt[j] even when the route is longer, instead of replacing the count.', 'Returning cnt of only one end instead of adding over every end with the best length.'],
    hints: ['Start from the len table of the longest increasing subsequence.', 'When extending through j gives the same length that i already has, what happens to the number of ways?', 'Several ends can reach the longest length. How do you combine them?'],
    interview: 'Build on the O(n²) LIS: introduce cnt, state the replace-on-longer and add-on-tie rules, then sum over the best ends. Mention that an O(n log n) version exists with a segment tree or Fenwick tree storing (length, count) pairs, but O(n²) is the expected answer.',
  },
  examples: [
    { name: 'Two ways to the top', raw: { nums: '2, 6, 4, 7' }, why: '2, 6, 7 and 2, 4, 7 both have the longest length, 3: the answer is 2.' },
    { name: 'Branching twice', raw: { nums: '1, 3, 2, 5, 4, 6' }, why: 'Pick 3 or 2, then 5 or 4, then 6: 2 × 2 = 4 subsequences of length 4.' },
    { name: 'All equal', raw: { nums: '5, 5, 5' }, why: 'Equal values cannot follow each other, so each 5 alone is a longest subsequence: 3.' },
    { name: 'Falling', raw: { nums: '9, 4, -2' }, why: 'Nothing rises, so every value alone counts: 3.' },
    { name: 'One number', raw: { nums: '-7' }, why: 'The only subsequence is the value itself: 1.' },
  ],
  generate: (rand) => ({ nums: randomArr(rand) }),
};
