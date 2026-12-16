import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { tufCredit, tufPage } from '../sources.js';
import { xArticle } from '../rest-a/x-articles.js';

/**
 * Binary search on answers and the binary-search FAQs (Odyssey Sheet positions 147–152): the kth
 * missing positive number, painter's partition, aggressive cows, book allocation, a peak element
 * and the median of two sorted lists. Each brute version tries every candidate answer (or merges
 * the lists); each optimal version halves a range of candidates instead.
 */

const S = String;
type Vars = Array<[string, unknown]>;

/** Only the marks that point at a real cell. */
function marksIn(n: number, m: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(m)) if (v >= 0 && v < n) out[k] = v;
  return out;
}

const range0 = (n: number) => Array.from({ length: n }, (_, k) => k);

/** A list of whole numbers in non-decreasing (or, with `strict`, increasing) order. */
function orderedList(raw: string | undefined, field: string, opts: { min: number; max: number; lo: number; hi: number }, strict: boolean): Parsed<number[]> {
  const r = intList(raw, field, opts);
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, i) => i > 0 && (strict ? v <= (r.input[i - 1] ?? v) : v < (r.input[i - 1] ?? v)));
  if (bad > 0) {
    return err(field, `The list must be ${strict ? 'strictly increasing' : 'sorted (non-decreasing)'}; ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}.`);
  }
  return r;
}

/** A sorted list for the generators: n values starting near `lo`, rising by up to `step`. */
function risingList(rand: () => number, n: number, lo: number, step: number, minStep: number): number[] {
  const out: number[] = [];
  let cur = lo;
  for (let k = 0; k < n; k++) {
    out.push(cur);
    cur += randInt(rand, minStep, step);
  }
  return out;
}

/**
 * The greedy packing check shared by Painter's Partition and Book Allocation: walk the items in
 * order, adding each to the current group while the group stays within `cap`, and open a new
 * group otherwise. Returns how many groups were needed. Emits the listing's loop lines.
 */
interface PackLines {
  readonly loop: number;
  readonly test: number;
  readonly bump: number;
  readonly reset: number;
  readonly add: number;
}

function packTrace(vals: ReadonlyArray<number>, cap: number, t: Tracer, L: PackLines, noun: string, counter: string, head: () => Vars): number {
  let count = 1;
  let load = 0;
  let start = 0;
  const pic = (i: number): Viz => arrayViz(vals, { marks: { i }, highlight: [i], range: [start, i] });
  const vars = (): Vars => [...head(), [counter, count], ['load', load]];
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i] ?? 0;
    t.emit('item', L.loop, `Next item: ${S(v)} at index ${S(i)}.`, pic(i), vars());
    const over = load + v > cap;
    t.emit(
      'fits',
      L.test,
      over ? `${S(load)} + ${S(v)} = ${S(load + v)} is over the limit ${S(cap)}.` : `${S(load)} + ${S(v)} = ${S(load + v)} stays within the limit ${S(cap)}.`,
      pic(i),
      vars(),
    );
    if (over) {
      count++;
      start = i;
      t.emit('next', L.bump, `It goes to a new ${noun}: ${counter} = ${S(count)}.`, pic(i), vars());
      load = v;
      t.emit('reset', L.reset, `The new ${noun} starts with ${S(v)}, so load = ${S(v)}.`, pic(i), vars());
    } else {
      load += v;
      t.emit('add', L.add, `It joins the current ${noun}: load = ${S(load)}.`, pic(i), vars());
    }
  }
  return count;
}

/**
 * Oracle helper, independent of every listing: the smallest possible largest part when `vals`
 * is cut into exactly `groups` non-empty contiguous parts, found by trying every set of cuts.
 */
function bestExactSplit(vals: ReadonlyArray<number>, groups: number): number {
  const go = (from: number, g: number): number => {
    if (g === 1) return vals.slice(from).reduce((s, x) => s + x, 0);
    let best = Infinity;
    let run = 0;
    for (let end = from; end <= vals.length - g; end++) {
      run += vals[end] ?? 0;
      best = Math.min(best, Math.max(run, go(end + 1, g - 1)));
    }
    return best;
  };
  return go(0, groups);
}

// ─────────────────────────────────────────────────────────────────────────────
// 147. Kth missing positive number
// ─────────────────────────────────────────────────────────────────────────────

export interface KthMissingIn {
  readonly arr: number[];
  readonly k: number;
}

const kthBrute: Approach<KthMissingIn, number> = {
  key: 'brute',
  name: 'Count up from 1',
  idea: 'Walk the positive numbers 1, 2, 3, … with a pointer into the list: a number the list holds is skipped, any other is missing and counted, and the kth one counted is the answer. Simple, but it visits every number up to the answer.',
  listing: `function solve({ arr, k }) {
  let missing = 0;
  let i = 0;
  for (let x = 1; ; x++) {
    if (i < arr.length && arr[i] === x) {
      i++;
    } else {
      missing++;
      if (missing === k) {
        return x;
      }
    }
  }
}`,
  syntaxLines: [7, 11, 12, 13, 14],
  notes: [
    N(1, 'Declares solve over the increasing list and the count k.', 'The playground and the tests call solve with the parsed list and k.', 'The list is only read, never changed, through the pointer i.', 'This version visits every number up to the answer; the optimal one jumps.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Starts the count of missing numbers at zero.', 'No positive number has been looked at yet, so none is known to be missing.', 'A plain counter that grows by one per missing number.', 'Collecting the missing numbers in a list would work but costs memory.', 'Counting items that fail a membership test.'),
    N(3, 'Points i at the first list value.', 'The list is increasing, so its values are met in order while counting up.', 'i only moves forward, one step each time the list value is matched.', 'A Set of the values would also answer "is x in the list" at the cost of memory.', 'Merging a counter with a sorted list (two pointers).'),
    N(4, 'Tries every positive number x, from 1 upwards.', 'The kth missing number is somewhere on this walk and the walk meets it in order.', 'The loop has no stop test; the return inside ends it.', 'An upper bound of arr.length + k would also work as a stop test.', 'Scanning candidates in increasing order until one qualifies.'),
    N(5, 'Asks whether x is the next value in the list.', 'A number the list holds is not missing.', 'The i < arr.length guard stops reading past the end of the list.', 'Searching the whole list for x each time would be slower and is not needed.', 'Two-pointer membership tests on sorted data.'),
    N(6, 'Moves the pointer past the matched value.', 'That value has been used; the next one to match is the following list value.', 'i++ moves exactly one position because the values are distinct.', 'With repeats allowed this would need a loop; the input rules them out.', 'Advancing one pointer of a merge.'),
    N(8, 'Counts x as one more missing number.', 'x is not in the list, so it is one of the numbers being counted.', 'missing grows by one.', 'Pushing x into a list would let the learner see them all, at a memory cost.', 'Counting the gaps in a sorted sequence.'),
    N(9, 'Asks whether this is the kth missing number.', 'The kth one counted is exactly the number asked for.', 'Strict equality between the count and k.', 'Checking >= would give the same result here, since the count grows by one.', 'Stopping a count at a target.'),
    N(10, 'Returns x as the answer.', 'It is the kth positive number that the list does not hold.', 'The return also ends the endless loop.', 'Continuing the walk would only find later missing numbers.', 'Early exit once the target is reached.'),
  ],
  complexity: { time: 'O(n + k)', space: 'O(1)', reason: 'The walk visits every number up to the answer, which is at most arr.length + k; only three counters are kept.' },
  run({ arr, k }, t) {
    const n = arr.length;
    let missing = 0;
    let i = 0;
    const pic = (): Viz => arrayViz(arr, { marks: marksIn(n, { i }), settled: range0(i) });
    t.emit('missing', 2, 'missing = 0: no missing number has been counted yet.', pic(), [['missing', missing]]);
    t.emit('pointer', 3, 'i = 0: the next list value to match is the first one.', pic(), [['missing', missing], ['i', i]]);
    for (let x = 1; ; x++) {
      const vars = (): Vars => [['x', x], ['i', i], ['missing', missing]];
      t.emit('try', 4, `Try the number x = ${S(x)}.`, pic(), vars());
      const held = i < n && arr[i] === x;
      t.emit('held', 5, held ? `arr[${S(i)}] = ${S(x)}: the list holds ${S(x)}, so it is not missing.` : `${S(x)} is not the next list value, so it is missing.`, arrayViz(arr, { marks: marksIn(n, { i }), highlight: i < n ? [i] : [], settled: range0(i) }), vars());
      if (held) {
        i++;
        t.emit('skip', 6, `i = ${S(i)}: move past the matched value.`, pic(), vars());
      } else {
        missing++;
        t.emit('count', 8, `missing = ${S(missing)}: ${S(x)} is missing number ${S(missing)}.`, pic(), vars());
        const done = missing === k;
        t.emit('target', 9, done ? `${S(missing)} equals k = ${S(k)}: this is the one asked for.` : `${S(missing)} is not yet k = ${S(k)}; keep counting.`, pic(), vars());
        if (done) {
          t.emit('return', 10, `Return ${S(x)}, the ${S(k)}th missing positive number.`, pic(), [['answer', x]]);
          return x;
        }
      }
    }
  },
};

export const kthMissingPositive: AlgorithmDef<KthMissingIn, number> = {
  id: 'kth-missing-positive',
  title: 'Kth missing positive number',
  source: credit(367, 'Kth Missing Positive Number', 147, 'kth-missing-positive-number'),
  family: 'search-sort',
  catalogueIds: ['t0367'],
  optimalName: 'Binary search on how many are missing before each index',
  approaches: [kthBrute],
  fields: [
    { name: 'arr', label: 'Increasing numbers', hint: 'Distinct positive whole numbers in increasing order, commas between. Up to 10.' },
    { name: 'k', label: 'k', hint: 'Which missing number to find: 1 for the first, 2 for the second, and so on (1 to 20).' },
  ],
  limits: '1–10 strictly increasing numbers from 1 to 40; k from 1 to 20. (The original allows 1000 numbers up to 2000 and k up to 1000; these limits keep every step visible.)',
  parse(raw) {
    const arr = orderedList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 40 }, true);
    if (!arr.ok) return arr;
    const k = intValue(raw['k'], 'k', 1, 20);
    if (!k.ok) return k;
    return { ok: true, input: { arr: arr.input, k: k.input } };
  },
  listing: `function solve({ arr, k }) {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const missing = arr[mid] - (mid + 1);
    if (missing < k) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return lo + k;
}`,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    N(1, 'Declares solve over the increasing list and the count k.', 'The playground and the tests call solve with the parsed list and k.', 'The list is only read; the answer is a single number.', 'Returning the number itself, not an index, matches the expected output.', 'Finding gaps in sorted ids, such as the next free ticket or seat number.'),
    N(2, 'Sets the left edge of the search window to index 0.', 'Any number of list values could sit below the answer, from none to all.', 'The window [lo, hi] is inclusive at both ends.', 'An inclusive window pairs with the lo <= hi loop test below.', 'Every bounded binary search over indices.'),
    N(3, 'Sets the right edge of the window to the last index.', 'At first every index is still a candidate boundary.', 'arr.length - 1 is the last valid index.', 'A half-open window ending at arr.length also works, with lo < hi.', 'Every bounded binary search over indices, with line 2.'),
    N(4, 'Loops while the window still holds an index.', 'When lo passes hi, lo is exactly the count of list values below the answer.', 'lo === hi still leaves one index to test, so the test is <=.', 'Using < would skip the last index and can give an answer one too small.', 'Inclusive-window binary search for a boundary.'),
    N(5, 'Picks the middle index of the window.', 'Testing the middle rules out half the window either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(6, 'Works out how many positive numbers are missing before arr[mid].', 'With no gaps, arr[mid] would be mid + 1; anything above that is a gap.', 'arr[mid] - (mid + 1) counts the numbers from 1 to arr[mid] that the list skips.', 'Counting the gaps one by one is the brute force this line replaces.', 'Turning a sorted list into a running count, such as free slots before a booking.'),
    N(7, 'Asks whether fewer than k numbers are missing before arr[mid].', 'If so, the kth missing number comes after arr[mid]; if not, it comes before.', 'The missing counts never decrease from left to right, so one test splits the window.', 'Testing <= k instead would point at the wrong side when exactly k are missing.', 'Binary search on a monotone count.'),
    N(8, 'Moves the left edge past mid.', 'arr[mid] and every value before it sit below the answer.', 'lo = mid + 1 shrinks the window by at least one index.', 'lo = mid could stop the window from shrinking and loop forever.', 'Discarding a prefix in binary search.'),
    N(10, 'Moves the right edge before mid.', 'At least k numbers are missing before arr[mid], so the answer is below arr[mid].', 'hi = mid - 1 shrinks the window by at least one index.', 'The mirror image of line 8; without the - 1 the loop may never end.', 'Discarding a suffix in binary search.'),
    N(13, 'Returns lo + k as the answer.', 'lo list values sit below the answer, and k numbers are missing up to it, so it is the (lo + k)th positive number.', 'One addition turns the boundary into the value.', 'Reading arr[hi] and adding the remaining gap gives the same number with more cases.', 'Converting a boundary index into the value asked for.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop iteration halves the window [lo, hi], so about log₂ n iterations run; four numbers of state.' },
  run({ arr, k }, t) {
    const n = arr.length;
    let lo = 0;
    let hi = n - 1;
    const pic = (mid?: number): Viz =>
      arrayViz(arr, {
        marks: marksIn(n, mid === undefined ? { lo, hi } : { lo, mid, hi }),
        range: lo <= hi ? [lo, hi] : null,
        highlight: mid === undefined ? [] : [mid],
      });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 2, 'lo = 0: the window starts at the first index.', arrayViz(arr, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(hi)}: the window ends at the last index.`, pic(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 4, go ? `Indices ${S(lo)} to ${S(hi)} are still undecided.` : `lo (${S(lo)}) has passed hi (${S(hi)}): ${S(lo)} list value(s) sit below the answer.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 5, `mid = ${S(mid)}, where arr[mid] = ${S(arr[mid])}.`, pic(mid), vars(mid));
      const missing = (arr[mid] ?? 0) - (mid + 1);
      t.emit('count', 6, `${S(arr[mid])} − ${S(mid + 1)} = ${S(missing)} number(s) are missing before ${S(arr[mid])}.`, pic(mid), [...vars(mid), ['missing', missing]]);
      const less = missing < k;
      t.emit('test', 7, less ? `${S(missing)} < k = ${S(k)}: the answer lies after ${S(arr[mid])}.` : `${S(missing)} ≥ k = ${S(k)}: the answer lies before ${S(arr[mid])}.`, pic(mid), [...vars(mid), ['missing', missing]]);
      if (less) {
        lo = mid + 1;
        t.emit('right', 8, `lo = ${S(lo)}: indices up to ${S(mid)} are below the answer.`, pic(), vars());
      } else {
        hi = mid - 1;
        t.emit('left', 10, `hi = ${S(hi)}: indices from ${S(mid)} on are above the answer.`, pic(), vars());
      }
    }
    t.emit('return', 13, `Return lo + k = ${S(lo)} + ${S(k)} = ${S(lo + k)}.`, arrayViz(arr, { settled: range0(lo) }), [['answer', lo + k]]);
    return lo + k;
  },
  oracle({ arr, k }) {
    // Independent: list every positive number up to a safe bound and keep the ones not in arr.
    const held = new Set(arr);
    const bound = (arr[arr.length - 1] ?? 0) + k;
    const gaps = Array.from({ length: bound }, (_, j) => j + 1).filter((v) => !held.has(v));
    return gaps[k - 1] ?? -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a strictly increasing list of positive whole numbers and a number k. Among the positive whole numbers 1, 2, 3, … that do not appear in the list, report the kth one.',
    inputFormat: 'A strictly increasing list of positive whole numbers, and a positive whole number k.',
    outputFormat: 'One number: the kth positive whole number missing from the list.',
    intuition: 'At index i a gap-free list would hold i + 1, so arr[i] − (i + 1) numbers are missing before arr[i]. That count only grows from left to right, which is exactly what binary search needs.',
    bruteForce: 'Count up from 1 with a pointer into the list, counting every number the list skips, until the count reaches k. O(n + k).',
    optimal: 'Binary search for how many list values have fewer than k gaps before them; if that is lo, the answer is lo + k. O(log n).',
    edgeCases: ['The answer is below the first value (k is smaller than arr[0]): lo ends at 0 and the answer is k.', 'The answer is past the last value: lo ends at n and the answer is n + k.', 'The list starts 1, 2, 3, … with no gap at the front.', 'A one-number list.'],
    mistakes: ['Returning an index or the missing count instead of the missing number itself.', 'Using arr[mid] − mid instead of arr[mid] − (mid + 1), which is off by one.', 'Reading arr[hi] after the loop without handling hi = −1.'],
    hints: ['If nothing were missing, what would arr[i] be?', 'Once you know how many list values sit below the answer, how far past k is it?'],
    interview: 'Start with the counting walk, then point out that the gap count before each index is non-decreasing and binary search for where it reaches k. Explain why the answer is lo + k.',
  },
  examples: [
    { name: 'Gaps on both sides', raw: { arr: '3, 4, 8, 9', k: '4' }, why: 'Missing numbers are 1, 2, 5, 6, … so the 4th is 6; the search goes both left and right.' },
    { name: 'No gap at the front', raw: { arr: '1, 2, 3', k: '2' }, why: 'Every list value is present from 1, so the answer lies past the end: 5.' },
    { name: 'Answer before the list', raw: { arr: '5', k: '1' }, why: 'The smallest case: the first missing number is 1, before every list value.' },
    { name: 'Answer past the end', raw: { arr: '2, 5, 6, 10', k: '7' }, why: 'Missing: 1, 3, 4, 7, 8, 9, 11, so the 7th is 11, after the last value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const vals = risingList(rand, n, randInt(rand, 1, 5), rand() < 0.3 ? 1 : 4, 1).filter((v) => v <= 40);
    const arr = vals.length > 0 ? vals : [1];
    return { arr: arr.join(', '), k: S(randInt(rand, 1, 20)) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 148. Painter's partition
// ─────────────────────────────────────────────────────────────────────────────

export interface PaintersIn {
  readonly boards: number[];
  readonly painters: number;
  readonly time: number;
}

const paintersBrute: Approach<PaintersIn, number> = {
  key: 'brute',
  name: 'Try every limit from the longest board up',
  idea: 'Try each possible limit on the length one painter may cover, starting at the longest board, and greedily check whether that many painters suffice. The first limit that works is the answer, but the limits are tried one at a time.',
  listing: `function solve({ boards, painters, time }) {
  let cap = Math.max(...boards);
  while (true) {
    let used = 1;
    let load = 0;
    for (const b of boards) {
      if (load + b > cap) {
        used++;
        load = b;
      } else {
        load += b;
      }
    }
    if (used <= painters) {
      return (cap * time) % 10000003;
    }
    cap++;
  }
}`,
  syntaxLines: [10, 12, 13, 16, 18, 19],
  notes: [
    N(1, 'Declares solve over the board lengths, the painter count and the time per unit.', 'The playground and the tests call solve with all three values in one object.', 'The boards are only read, in their given order.', 'This version tries limits one by one; the optimal one halves the range of limits.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Starts the limit at the longest board.', 'A board cannot be split, so some painter must cover at least the longest board.', 'Math.max with the spread list reads every board once.', 'Starting at 1 would also work but wastes rounds that can never succeed.', 'Lower bounds for "minimise the maximum" problems.'),
    N(3, 'Repeats until a limit works.', 'The limit equal to the total length always works, so the loop always ends.', 'while (true) relies on the return inside to stop.', 'A for loop up to the total length would state the bound but never reach it.', 'Searching candidates upwards until one passes.'),
    N(4, 'Starts the count of painters needed at one.', 'The first board always goes to the first painter.', 'used grows each time a board does not fit the current painter.', 'Starting at zero would need a special case for the first board.', 'Greedy packing into bins of a fixed size.'),
    N(5, 'Starts the current painter\'s length at zero.', 'Nothing has been given to the first painter yet.', 'load is the total length of the current painter\'s boards.', 'Keeping every painter\'s list of boards would show more but costs memory.', 'Running totals in greedy packing.'),
    N(6, 'Visits each board in order.', 'Each painter must take a run of neighbouring boards, so order matters.', 'for...of reads the boards left to right.', 'An index loop would also work; for...of is shorter.', 'Packing items that must stay in sequence.'),
    N(7, 'Asks whether this board would push the current painter over the limit.', 'If it would, the board must go to the next painter instead.', 'load + b > cap compares the new total with the limit.', 'Using >= would forbid a painter from reaching exactly the limit.', 'Fit checks in greedy packing.'),
    N(8, 'Counts one more painter.', 'The board did not fit, so a new painter takes over from here.', 'used++ adds one.', 'Stopping early once used exceeds painters would save work; this keeps it plain.', 'Opening a new bin in greedy packing.'),
    N(9, 'Gives the new painter this board.', 'The new painter starts with exactly this board\'s length.', 'load = b replaces the old total.', 'Setting load to 0 and then adding b would do the same in two steps.', 'Starting a new running total.'),
    N(11, 'Adds the board to the current painter.', 'It fits, and giving it to the same painter never makes things worse.', 'load += b grows the running total.', 'Opening a new painter for it would waste a painter.', 'Greedy packing: fill the current bin first.'),
    N(14, 'Asks whether the painters available are enough at this limit.', 'Greedy packing uses the fewest painters possible for this limit.', 'Spare painters can stay idle, so fewer than painters is fine.', 'Requiring exactly painters would wrongly reject small inputs.', 'Feasibility checks in binary-search-on-answer problems.'),
    N(15, 'Returns the time for the smallest working limit.', 'This is the first limit that works, so no smaller one does.', 'The length is multiplied by the time per unit and reduced modulo 10000003, as the original asks.', 'The modulo never changes the answer within these limits, but keeps the code faithful.', 'Converting a length bound into a time.'),
    N(17, 'Moves on to the next larger limit.', 'This limit needed too many painters, so a larger one must be tried.', 'cap++ raises the limit by one.', 'Doubling the limit would skip candidates; binary search halves instead.', 'Linear search over candidate answers.'),
  ],
  complexity: { time: 'O(n × (sum − max))', space: 'O(1)', reason: 'Up to sum − max + 1 limits are tried and each check walks all n boards once; only counters are kept.' },
  run({ boards, painters, time }, t) {
    let cap = Math.max(...boards);
    t.emit('cap', 2, `cap = ${S(cap)}: no limit below the longest board can work.`, arrayViz(boards), [['cap', cap]]);
    for (;;) {
      t.emit('round', 3, `Try the limit cap = ${S(cap)}.`, arrayViz(boards), [['cap', cap]]);
      t.emit('used', 4, 'used = 1: the first painter starts on the first board.', arrayViz(boards), [['cap', cap], ['used', 1]]);
      t.emit('load', 5, 'load = 0: the first painter has no boards yet.', arrayViz(boards), [['cap', cap], ['used', 1], ['load', 0]]);
      const used = packTrace(boards, cap, t, { loop: 6, test: 7, bump: 8, reset: 9, add: 11 }, 'painter', 'used', () => [['cap', cap]]);
      const ok = used <= painters;
      t.emit('enough', 14, ok ? `${S(used)} painter(s) needed, ${S(painters)} available: the limit works.` : `${S(used)} painters needed but only ${S(painters)} available.`, arrayViz(boards), [['cap', cap], ['used', used]]);
      if (ok) {
        const ans = (cap * time) % 10000003;
        t.emit('return', 15, `Return ${S(cap)} × ${S(time)} = ${S(ans)} units of time.`, arrayViz(boards), [['answer', ans]]);
        return ans;
      }
      cap++;
      t.emit('next', 17, `cap = ${S(cap)}: try a slightly larger limit.`, arrayViz(boards), [['cap', cap]]);
    }
  },
};

export const paintersPartition: AlgorithmDef<PaintersIn, number> = {
  id: 'painters-partition',
  title: "Painter's partition",
  source: credit(1049, "Painter's Partition", 148, 'painters-partition'),
  family: 'search-sort',
  catalogueIds: ['t1049'],
  optimalName: 'Binary search on the largest length one painter covers',
  approaches: [paintersBrute],
  fields: [
    { name: 'boards', label: 'Board lengths', hint: 'Positive whole numbers from 1 to 15, commas between, in wall order. Up to 6.' },
    { name: 'painters', label: 'Painters', hint: 'How many painters are available (1 to 6).' },
    { name: 'time', label: 'Time per unit', hint: 'How long one painter takes for one unit of length (1 to 10).' },
  ],
  limits: '1–6 boards of length 1 to 15; 1–6 painters; time per unit 1 to 10. (The original allows 10^5 boards up to 10^6 long and reports the time modulo 10000003; these limits keep every step visible and below the modulus.)',
  parse(raw) {
    const boards = intList(raw['boards'], 'boards', { min: 1, max: 6, lo: 1, hi: 15 });
    if (!boards.ok) return boards;
    const painters = intValue(raw['painters'], 'painters', 1, 6);
    if (!painters.ok) return painters;
    const time = intValue(raw['time'], 'time', 1, 10);
    if (!time.ok) return time;
    return { ok: true, input: { boards: boards.input, painters: painters.input, time: time.input } };
  },
  listing: `function solve({ boards, painters, time }) {
  let lo = Math.max(...boards);
  let hi = boards.reduce((s, b) => s + b, 0);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let used = 1;
    let load = 0;
    for (const b of boards) {
      if (load + b > mid) {
        used++;
        load = b;
      } else {
        load += b;
      }
    }
    if (used <= painters) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return (lo * time) % 10000003;
}`,
  syntaxLines: [12, 14, 15, 18, 20, 21, 23],
  notes: [
    N(1, 'Declares solve over the board lengths, the painter count and the time per unit.', 'The playground and the tests call solve with all three values in one object.', 'The boards are only read; the answer is one number of time units.', 'Searching over lengths and multiplying by the time at the end keeps the search small.', 'Splitting ordered work among workers, such as jobs on machines or chapters among editors.'),
    N(2, 'Sets the smallest limit worth trying: the longest board.', 'A board cannot be split, so no smaller limit can ever work.', 'Math.max with the spread list reads every board once.', 'Starting at 1 also works but adds useless rounds to the search.', 'Lower bounds in "minimise the maximum" searches.'),
    N(3, 'Sets the largest limit needed: the total length.', 'With that limit one painter can do everything, so it always works.', 'reduce adds the lengths from a starting total of 0.', 'Any larger bound also works but adds rounds.', 'Upper bounds in "minimise the maximum" searches.'),
    N(4, 'Loops until the window holds a single limit.', 'lo is always a candidate and hi always works; when they meet, that is the smallest working limit.', 'lo < hi stops when the two edges meet.', 'An inclusive lo <= hi loop with an answer variable also works.', 'Binary search for the first value that passes a test.'),
    N(5, 'Picks the middle limit of the window.', 'Testing the middle rules out half the remaining limits.', 'lo + floor((hi - lo) / 2) rounds down, so hi = mid always shrinks the window.', 'Rounding up here with hi = mid could loop forever.', 'Every divide-in-half search over a range of answers.'),
    N(6, 'Starts the count of painters needed at one.', 'The first board always goes to the first painter.', 'used grows each time a board does not fit the current painter.', 'Starting at zero would need a special case for the first board.', 'Greedy packing into bins of a fixed size.'),
    N(7, 'Starts the current painter\'s length at zero.', 'Nothing has been given to the first painter yet.', 'load is the total length of the current painter\'s boards.', 'Keeping each painter\'s list of boards would show more but costs memory.', 'Running totals in greedy packing.'),
    N(8, 'Visits each board in order.', 'Each painter must take a run of neighbouring boards, so order matters.', 'for...of reads the boards left to right.', 'An index loop would also work; for...of is shorter.', 'Packing items that must stay in sequence.'),
    N(9, 'Asks whether this board would push the current painter over mid.', 'If it would, the board must go to the next painter instead.', 'load + b > mid compares the new total with the limit being tested.', 'Using >= would forbid a painter from reaching exactly the limit.', 'Fit checks in greedy packing.'),
    N(10, 'Counts one more painter.', 'The board did not fit, so a new painter takes over from here.', 'used++ adds one.', 'Stopping early once used exceeds painters would save work; this keeps it plain.', 'Opening a new bin in greedy packing.'),
    N(11, 'Gives the new painter this board.', 'The new painter starts with exactly this board\'s length.', 'load = b replaces the old total.', 'Setting load to 0 and then adding b would do the same in two steps.', 'Starting a new running total.'),
    N(13, 'Adds the board to the current painter.', 'It fits, and giving it to the same painter never makes things worse.', 'load += b grows the running total.', 'Opening a new painter for it would waste a painter.', 'Greedy packing: fill the current bin first.'),
    N(16, 'Asks whether the painters available are enough at limit mid.', 'If mid works, every larger limit works too; if not, no smaller one does.', 'Spare painters can stay idle, so fewer than painters is fine.', 'This monotone yes/no answer is what makes binary search valid here.', 'Feasibility tests in binary-search-on-answer problems.'),
    N(17, 'Keeps mid as the best limit so far by moving hi down to it.', 'mid works, so the answer is mid or something smaller.', 'hi = mid, not mid - 1, because mid itself may be the answer.', 'An answer variable with hi = mid - 1 is the other common style.', 'Searching for the first passing value.'),
    N(19, 'Moves lo past mid.', 'mid needed too many painters, so every limit up to mid fails.', 'lo = mid + 1 shrinks the window by at least one.', 'lo = mid could stop the window from shrinking and loop forever.', 'Discarding failing candidates in binary search.'),
    N(22, 'Returns the time for the smallest working limit.', 'lo and hi have met at the smallest length limit that works.', 'The length is multiplied by the time per unit and reduced modulo 10000003, as the original asks.', 'The modulo never changes the answer within these limits, but keeps the code faithful.', 'Converting a length bound into a time.'),
  ],
  complexity: { time: 'O(n × log(sum))', space: 'O(1)', reason: 'The window of limits halves each round, so about log₂(sum − max) rounds run, and each round walks all n boards once.' },
  run({ boards, painters, time }, t) {
    let lo = Math.max(...boards);
    let hi = boards.reduce((s, b) => s + b, 0);
    const vars = (): Vars => [['lo', lo], ['hi', hi]];
    t.emit('lo', 2, `lo = ${S(lo)}: no limit below the longest board can work.`, arrayViz(boards), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(hi)}: with the total length as the limit one painter does everything.`, arrayViz(boards), vars());
    for (;;) {
      const go = lo < hi;
      t.emit('window', 4, go ? `Limits ${S(lo)} to ${S(hi)} are still possible.` : `lo = hi = ${S(lo)}: only one limit is left.`, arrayViz(boards), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const mv = (): Vars => [...vars(), ['mid', mid]];
      t.emit('mid', 5, `Test the middle limit mid = ${S(mid)}.`, arrayViz(boards), mv());
      t.emit('used', 6, 'used = 1: the first painter starts on the first board.', arrayViz(boards), [...mv(), ['used', 1]]);
      t.emit('load', 7, 'load = 0: the first painter has no boards yet.', arrayViz(boards), [...mv(), ['used', 1], ['load', 0]]);
      const used = packTrace(boards, mid, t, { loop: 8, test: 9, bump: 10, reset: 11, add: 13 }, 'painter', 'used', mv);
      const ok = used <= painters;
      t.emit('enough', 16, ok ? `${S(used)} painter(s) needed, ${S(painters)} available: mid = ${S(mid)} works.` : `${S(used)} painters needed but only ${S(painters)} available: mid = ${S(mid)} is too small.`, arrayViz(boards), [...mv(), ['used', used]]);
      if (ok) {
        hi = mid;
        t.emit('down', 17, `hi = ${S(hi)}: the answer is ${S(mid)} or smaller.`, arrayViz(boards), vars());
      } else {
        lo = mid + 1;
        t.emit('up', 19, `lo = ${S(lo)}: every limit up to ${S(mid)} fails.`, arrayViz(boards), vars());
      }
    }
    const ans = (lo * time) % 10000003;
    t.emit('return', 22, `Return ${S(lo)} × ${S(time)} = ${S(ans)} units of time.`, arrayViz(boards), [['answer', ans]]);
    return ans;
  },
  oracle({ boards, painters, time }) {
    // Independent: try every way to cut the boards into 1 … painters runs and keep the best.
    let best = Infinity;
    for (let g = 1; g <= Math.min(painters, boards.length); g++) best = Math.min(best, bestExactSplit(boards, g));
    return (best * time) % 10000003;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A row of boards with given lengths must be painted. Each of the available painters paints a run of neighbouring boards (a board is never shared), every painter works at the same speed of a fixed time per unit of length, and they all work at once. Report the least time in which all boards can be painted. The original reports this time modulo 10000003.',
    inputFormat: 'The board lengths in wall order, the number of painters, and the time one painter needs per unit of length.',
    outputFormat: 'One number: the least total time, i.e. the time per unit times the smallest possible largest length one painter covers (modulo 10000003).',
    intuition: 'Fix a limit L on the length one painter may cover. Greedily handing boards to the current painter until the next would exceed L uses the fewest painters for that L. Larger limits never need more painters, so the smallest working L can be binary searched.',
    bruteForce: 'Try every limit from the longest board upwards and greedily count the painters each needs; the first that fits is the answer. O(n × (sum − max)).',
    optimal: 'Binary search the limit between the longest board and the total length, with the same greedy check. O(n log sum).',
    edgeCases: ['More painters than boards: some painters stay idle and the answer is the longest board times the time per unit.', 'One painter: the answer is the total length times the time per unit.', 'A single board.'],
    mistakes: ['Starting the search at 0 or 1 instead of the longest board, so a limit smaller than a board looks feasible.', 'Forgetting to multiply by the time per unit, or multiplying inside the search.', 'Requiring exactly the given number of painters instead of at most that many.'],
    hints: ['If every painter may cover at most L units, how many painters does a greedy left-to-right split need?', 'If a limit L works, does L + 1 also work?'],
    interview: 'Name the pattern: "minimise the largest part" is binary search on the answer with a greedy feasibility check. State the bounds (max, sum), the monotonicity, and the O(n log sum) cost.',
  },
  examples: [
    { name: 'Two painters', raw: { boards: '6, 3, 8, 5', painters: '2', time: '2' }, why: 'The best split is 6 + 3 and 8 + 5, so the longest share is 13 and the time 26.' },
    { name: 'More painters than boards', raw: { boards: '4, 9, 2', painters: '5', time: '3' }, why: 'Spare painters stay idle; the longest board (9) decides: 27.' },
    { name: 'One painter', raw: { boards: '2, 4, 6, 8, 3', painters: '1', time: '1' }, why: 'A single painter paints everything: the total length, 23.' },
    { name: 'Single board', raw: { boards: '7', painters: '1', time: '10' }, why: 'The smallest case: 7 units at 10 each.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const boards = Array.from({ length: n }, () => randInt(rand, 1, 15));
    return { boards: boards.join(', '), painters: S(randInt(rand, 1, 6)), time: S(randInt(rand, 1, 10)) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 149. Aggressive cows
// ─────────────────────────────────────────────────────────────────────────────

export interface CowsIn {
  readonly stalls: number[];
  readonly cows: number;
}

/** The sorted stalls with the stalls given a cow so far settled and the stall under test marked. */
function cowsPic(s: ReadonlyArray<number>, placed: ReadonlyArray<number>, i?: number): Viz {
  return arrayViz(s, { settled: [...placed], marks: i === undefined ? {} : { i }, highlight: i === undefined ? [] : [i] });
}

function placeTrace(s: ReadonlyArray<number>, gap: number, t: Tracer, L: { loop: number; test: number; count: number; last: number }, gapName: string, head: () => Vars): number {
  let placed = 1;
  let last = s[0] ?? 0;
  const at = [0];
  const vars = (i: number): Vars => [...head(), ['i', i], ['placed', placed], ['last', last]];
  for (let i = 1; i < s.length; i++) {
    const v = s[i] ?? 0;
    t.emit('stall', L.loop, `Look at the stall at position ${S(v)} (index ${S(i)}).`, cowsPic(s, at, i), vars(i));
    const far = v - last >= gap;
    t.emit('gap', L.test, far ? `${S(v)} − ${S(last)} = ${S(v - last)} ≥ ${gapName} = ${S(gap)}: far enough.` : `${S(v)} − ${S(last)} = ${S(v - last)} < ${gapName} = ${S(gap)}: too close.`, cowsPic(s, at, i), vars(i));
    if (far) {
      placed++;
      at.push(i);
      t.emit('place', L.count, `Put a cow here: ${S(placed)} cow(s) placed.`, cowsPic(s, at, i), vars(i));
      last = v;
      t.emit('last', L.last, `last = ${S(v)}: the next cow is measured from here.`, cowsPic(s, at, i), vars(i));
    }
  }
  return placed;
}

const cowsBrute: Approach<CowsIn, number> = {
  key: 'brute',
  name: 'Try every distance from 1 up',
  idea: 'Sort the stalls, then try each distance d = 1, 2, 3, … and greedily place cows at least d apart; stop at the first distance where the cows no longer fit. Correct, but it tests the distances one at a time.',
  listing: `function solve({ stalls, cows }) {
  const s = stalls.slice().sort((a, b) => a - b);
  let best = 0;
  for (let d = 1; d <= s[s.length - 1] - s[0]; d++) {
    let placed = 1;
    let last = s[0];
    for (let i = 1; i < s.length; i++) {
      if (s[i] - last >= d) {
        placed++;
        last = s[i];
      }
    }
    if (placed < cows) {
      break;
    }
    best = d;
  }
  return best;
}`,
  syntaxLines: [11, 12, 15, 17, 19],
  notes: [
    N(1, 'Declares solve over the stall positions and the number of cows.', 'The playground and the tests call solve with the parsed positions and count.', 'The positions are copied before sorting, so the input is left alone.', 'This version tests every distance; the optimal one halves the range of distances.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Sorts a copy of the stall positions.', 'The greedy placement walks the stalls from left to right along the line.', 'The comparator a - b sorts numbers by value, not as text.', 'Without a comparator, sort would put 10 before 9.', 'Preparing positions for a left-to-right sweep.'),
    N(3, 'Starts the best distance at zero.', 'Zero always works: cows may share a position when stalls repeat.', 'best is raised each time a larger distance works.', 'Starting at 1 would be wrong when every stall is at the same place.', 'A safe default for a maximised answer.'),
    N(4, 'Tries every distance from 1 up to the full span of the stalls.', 'No two cows can be further apart than the first and last stall.', 's[s.length - 1] - s[0] is the span of the sorted positions.', 'Binary search over the same range is the optimal approach.', 'Linear search over candidate answers.'),
    N(5, 'Puts the first cow in the first stall.', 'Using the leftmost stall leaves the most room for the others.', 'placed counts the cows placed so far.', 'Starting anywhere else can only lose room on the right.', 'Greedy placement from one end.'),
    N(6, 'Remembers where the last cow stands.', 'The next cow must be at least d from it.', 'last holds a position, not an index.', 'Keeping a list of all placed positions would show more, at a memory cost.', 'Tracking the previous choice in a greedy sweep.'),
    N(7, 'Walks the remaining stalls left to right.', 'Each stall is a chance to place the next cow.', 'i starts at 1 because stall 0 already has a cow.', 'A for...of loop over s.slice(1) would also work, with a copy.', 'Greedy sweeps over sorted positions.'),
    N(8, 'Asks whether this stall is at least d from the last cow.', 'Only then may a cow stand here.', 's[i] - last is the gap from the last cow.', 'Using > d would demand a gap larger than d and undercount.', 'Distance checks in greedy placement.'),
    N(9, 'Places one more cow.', 'Taking the earliest stall that is far enough leaves the most room later.', 'placed++ adds one.', 'Stopping once placed reaches cows would save work; this keeps it plain.', 'Greedy choice: take the first option that fits.'),
    N(10, 'Moves the last-cow position to this stall.', 'Later cows are measured from the newest cow.', 'A plain assignment of the position.', 'Measuring from the first cow would allow cows that are too close.', 'Updating the previous choice in a greedy sweep.'),
    N(13, 'Asks whether fewer cows fit than are needed.', 'If d already fails, every larger distance fails too.', 'placed < cows means some cow had no stall.', 'Continuing to larger d would waste work; break is safe.', 'Stopping a linear search at the first failure.'),
    N(14, 'Stops trying larger distances.', 'Larger distances only make placement harder.', 'break leaves the for loop at once.', 'A return best here would work as well.', 'Early exit from a monotone search.'),
    N(16, 'Records d as the best distance so far.', 'All the cows fit with d between neighbours.', 'A plain assignment; later d values are larger.', 'Math.max is unnecessary because d only grows.', 'Keeping the latest passing candidate.'),
    N(18, 'Returns the largest distance that worked.', 'It is the largest possible smallest gap between two cows.', 'best is 0 when no positive distance works.', 'Returning d instead would be one too large after the break.', 'The end of a linear search over answers.'),
  ],
  complexity: { time: 'O(n log n + n × span)', space: 'O(n)', reason: 'Sorting costs n log n; then up to span distances are tried, each walking the n stalls once. The sorted copy takes n slots.' },
  run({ stalls, cows }, t) {
    const s = stalls.slice().sort((a, b) => a - b);
    const span = (s[s.length - 1] ?? 0) - (s[0] ?? 0);
    let best = 0;
    t.emit('sort', 2, `Sorted stalls: ${s.join(', ')}.`, arrayViz(s), [['s', [...s]]]);
    t.emit('best', 3, 'best = 0: zero distance always works.', arrayViz(s), [['best', best]]);
    for (let d = 1; ; d++) {
      const go = d <= span;
      t.emit('try', 4, go ? `Try distance d = ${S(d)} (the span is ${S(span)}).` : `d = ${S(d)} is beyond the span ${S(span)}: stop.`, arrayViz(s), [['d', d], ['best', best]]);
      if (!go) break;
      const head = (): Vars => [['d', d], ['best', best]];
      t.emit('first', 5, 'placed = 1: the first cow goes in the first stall.', cowsPic(s, [0]), [...head(), ['placed', 1]]);
      t.emit('last', 6, `last = ${S(s[0])}: measure the next cow from the first stall.`, cowsPic(s, [0]), [...head(), ['placed', 1], ['last', s[0]]]);
      const placed = placeTrace(s, d, t, { loop: 7, test: 8, count: 9, last: 10 }, 'd', head);
      const short = placed < cows;
      t.emit('enough', 13, short ? `Only ${S(placed)} cow(s) fit but ${S(cows)} are needed.` : `${S(placed)} cows fit, at least the ${S(cows)} needed.`, arrayViz(s), [...head(), ['placed', placed]]);
      if (short) {
        t.emit('stop', 14, `Distance ${S(d)} fails, so every larger distance fails too.`, arrayViz(s), head());
        break;
      }
      best = d;
      t.emit('record', 16, `best = ${S(d)}: this distance works.`, arrayViz(s), head());
    }
    t.emit('return', 18, `Return ${S(best)}, the largest distance that worked.`, arrayViz(s), [['answer', best]]);
    return best;
  },
};

export const aggressiveCows: AlgorithmDef<CowsIn, number> = {
  id: 'aggressive-cows',
  title: 'Aggressive cows',
  source: tufCredit(139, 'Aggressive Cows', 149, [tufPage('aggressive-cows', 'Aggressive Cows'), xArticle('x031')]),
  family: 'search-sort',
  catalogueIds: ['t0139', 'x031'],
  optimalName: 'Binary search on the smallest gap',
  approaches: [cowsBrute],
  fields: [
    { name: 'stalls', label: 'Stall positions', hint: 'Whole numbers from 0 to 30, any order, repeats allowed, commas between. 2 to 8.' },
    { name: 'cows', label: 'Cows', hint: 'How many cows to place: at least 2 and at most the number of stalls.' },
  ],
  limits: '2–8 stall positions from 0 to 30 (repeats allowed); 2 cows up to one per stall. (The original allows 10^5 stalls up to 10^9; these limits keep every step visible.)',
  parse(raw) {
    const stalls = intList(raw['stalls'], 'stalls', { min: 2, max: 8, lo: 0, hi: 30 });
    if (!stalls.ok) return stalls;
    const cows = intValue(raw['cows'], 'cows', 2, 8);
    if (!cows.ok) return cows;
    if (cows.input > stalls.input.length) return err('cows', `${S(cows.input)} cows need at least ${S(cows.input)} stalls; only ${S(stalls.input.length)} are given.`);
    return { ok: true, input: { stalls: stalls.input, cows: cows.input } };
  },
  listing: `function solve({ stalls, cows }) {
  const s = stalls.slice().sort((a, b) => a - b);
  let lo = 1;
  let hi = s[s.length - 1] - s[0];
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let placed = 1;
    let last = s[0];
    for (let i = 1; i < s.length; i++) {
      if (s[i] - last >= mid) {
        placed++;
        last = s[i];
      }
    }
    if (placed >= cows) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return hi;
}`,
  syntaxLines: [13, 14, 17, 19, 20, 22],
  notes: [
    N(1, 'Declares solve over the stall positions and the number of cows.', 'The playground and the tests call solve with the parsed positions and count.', 'The positions are copied before sorting, so the input is left alone.', 'Returning the distance itself matches the expected output.', 'Spreading things apart: shops along a road, servers across racks, routers in a building.'),
    N(2, 'Sorts a copy of the stall positions.', 'The greedy placement walks the stalls from left to right along the line.', 'The comparator a - b sorts numbers by value, not as text.', 'Without a comparator, sort would put 10 before 9.', 'Preparing positions for a left-to-right sweep.'),
    N(3, 'Sets the smallest positive distance to test.', 'Distance 0 always works, so the search only needs to look at 1 and up.', 'lo is the left edge of an inclusive window of distances.', 'Starting at 0 also works but tests a distance that is always fine.', 'Lower bounds for "maximise the minimum" searches.'),
    N(4, 'Sets the largest distance worth testing: the span of the stalls.', 'No two cows can be further apart than the first and last stall.', 'The span is the last sorted position minus the first.', 'Any larger bound also works but adds rounds.', 'Upper bounds for "maximise the minimum" searches.'),
    N(5, 'Loops while untested distances remain.', 'When lo passes hi, hi is the largest distance that works.', 'lo === hi still leaves one distance to test, so the test is <=.', 'A lo < hi loop with rounding up is the other common style.', 'Inclusive-window binary search on an answer.'),
    N(6, 'Picks the middle distance of the window.', 'Testing the middle rules out half the remaining distances.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search over a range of answers.'),
    N(7, 'Puts the first cow in the first stall.', 'Using the leftmost stall leaves the most room for the others.', 'placed counts the cows placed so far.', 'Starting anywhere else can only lose room on the right.', 'Greedy placement from one end.'),
    N(8, 'Remembers where the last cow stands.', 'The next cow must be at least mid from it.', 'last holds a position, not an index.', 'Keeping a list of all placed positions would show more, at a memory cost.', 'Tracking the previous choice in a greedy sweep.'),
    N(9, 'Walks the remaining stalls left to right.', 'Each stall is a chance to place the next cow.', 'i starts at 1 because stall 0 already has a cow.', 'A for...of loop over s.slice(1) would also work, with a copy.', 'Greedy sweeps over sorted positions.'),
    N(10, 'Asks whether this stall is at least mid from the last cow.', 'Only then may a cow stand here.', 's[i] - last is the gap from the last cow.', 'Using > mid would demand a gap larger than mid and undercount.', 'Distance checks in greedy placement.'),
    N(11, 'Places one more cow.', 'Taking the earliest stall that is far enough leaves the most room later.', 'placed++ adds one.', 'Stopping once placed reaches cows would save work; this keeps it plain.', 'Greedy choice: take the first option that fits.'),
    N(12, 'Moves the last-cow position to this stall.', 'Later cows are measured from the newest cow.', 'A plain assignment of the position.', 'Measuring from the first cow would allow cows that are too close.', 'Updating the previous choice in a greedy sweep.'),
    N(15, 'Asks whether all the cows fit with gaps of at least mid.', 'If mid works every smaller distance works; if not, no larger one does.', 'placed >= cows: extra room for more cows is fine.', 'This monotone yes/no answer is what makes binary search valid here.', 'Feasibility tests in binary-search-on-answer problems.'),
    N(16, 'Moves lo past mid to look for a larger distance.', 'mid works, so the answer is mid or larger.', 'lo = mid + 1; hi will end on the last distance that worked.', 'Keeping a separate answer variable is the other common style.', 'Searching for the last passing value.'),
    N(18, 'Moves hi below mid.', 'mid fails, so every distance from mid up fails.', 'hi = mid - 1 shrinks the window by at least one.', 'The mirror image of line 16; without the - 1 the loop may never end.', 'Discarding failing candidates in binary search.'),
    N(21, 'Returns hi, the largest distance that worked.', 'The loop ends with hi on the last passing distance and lo on the first failing one.', 'hi is 0 when every stall is at the same position.', 'Returning lo would be one too large.', 'The end of a search for the last passing value.'),
  ],
  complexity: { time: 'O(n log n + n log span)', space: 'O(n)', reason: 'Sorting costs n log n; the window of distances halves each round, about log₂ span rounds, each walking the n stalls. The sorted copy takes n slots.' },
  run({ stalls, cows }, t) {
    const s = stalls.slice().sort((a, b) => a - b);
    let lo = 1;
    let hi = (s[s.length - 1] ?? 0) - (s[0] ?? 0);
    const vars = (): Vars => [['lo', lo], ['hi', hi]];
    t.emit('sort', 2, `Sorted stalls: ${s.join(', ')}.`, arrayViz(s), [['s', [...s]]]);
    t.emit('lo', 3, 'lo = 1: the smallest positive distance to test.', arrayViz(s), [['lo', lo]]);
    t.emit('hi', 4, `hi = ${S(s[s.length - 1])} − ${S(s[0])} = ${S(hi)}: no gap can be wider than the span.`, arrayViz(s), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `Distances ${S(lo)} to ${S(hi)} are still untested.` : `lo (${S(lo)}) has passed hi (${S(hi)}): ${S(hi)} is the largest distance that works.`, arrayViz(s), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const mv = (): Vars => [...vars(), ['mid', mid]];
      t.emit('mid', 6, `Test the middle distance mid = ${S(mid)}.`, arrayViz(s), mv());
      t.emit('first', 7, 'placed = 1: the first cow goes in the first stall.', cowsPic(s, [0]), [...mv(), ['placed', 1]]);
      t.emit('last', 8, `last = ${S(s[0])}: measure the next cow from the first stall.`, cowsPic(s, [0]), [...mv(), ['placed', 1], ['last', s[0]]]);
      const placed = placeTrace(s, mid, t, { loop: 9, test: 10, count: 11, last: 12 }, 'mid', mv);
      const ok = placed >= cows;
      t.emit('enough', 15, ok ? `${S(placed)} cows fit, at least the ${S(cows)} needed: mid = ${S(mid)} works.` : `Only ${S(placed)} cow(s) fit but ${S(cows)} are needed: mid = ${S(mid)} is too wide.`, arrayViz(s), [...mv(), ['placed', placed]]);
      if (ok) {
        lo = mid + 1;
        t.emit('up', 16, `lo = ${S(lo)}: look for a wider gap.`, arrayViz(s), vars());
      } else {
        hi = mid - 1;
        t.emit('down', 18, `hi = ${S(hi)}: every gap from ${S(mid)} up fails.`, arrayViz(s), vars());
      }
    }
    t.emit('return', 21, `Return hi = ${S(hi)}, the largest smallest gap.`, arrayViz(s), [['answer', hi]]);
    return hi;
  },
  oracle({ stalls, cows }) {
    // Independent: try every set of exactly `cows` stalls and keep the best smallest gap.
    const s = stalls.slice().sort((a, b) => a - b);
    const n = s.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      const pick = s.filter((_, j) => (mask >> j) & 1);
      if (pick.length !== cows) continue;
      let gap = Infinity;
      for (let j = 1; j < pick.length; j++) gap = Math.min(gap, (pick[j] ?? 0) - (pick[j - 1] ?? 0));
      best = Math.max(best, gap);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Stalls stand at given positions along a line (in any order, possibly sharing a position). Place the given number of cows, one per stall, so that the smallest distance between any two cows is as large as possible, and report that distance.',
    inputFormat: 'The stall positions as whole numbers, and the number of cows (at least 2, at most the number of stalls).',
    outputFormat: 'One number: the largest possible smallest distance between two cows.',
    intuition: 'Fix a distance d. Walking the sorted stalls and placing a cow at every stall at least d from the previous cow fits the most cows possible for that d. Smaller distances never fit fewer cows, so the largest working d can be binary searched.',
    bruteForce: 'Sort, then test d = 1, 2, 3, … with the greedy placement and stop at the first failure. O(n log n + n × span).',
    optimal: 'Sort, then binary search d between 1 and the span with the same greedy check. O(n log n + n log span).',
    edgeCases: ['Every stall at the same position: the answer is 0.', 'Exactly two cows: the answer is the span (last minus first stall).', 'As many cows as stalls: the answer is the smallest gap between neighbouring sorted stalls.', 'Unsorted input: the stalls must be sorted first.'],
    mistakes: ['Forgetting to sort the stalls before the greedy sweep.', 'Returning lo instead of hi at the end, which is one too large.', 'Measuring each new cow from the first cow instead of the last one placed.'],
    hints: ['If every two cows must be at least d apart, how would you place them greedily?', 'If d works, does d − 1 also work?'],
    interview: 'Name the pattern: "maximise the minimum" is binary search on the answer with a greedy check. State the search bounds, why the check is monotone, and that sorting dominates the cost.',
  },
  examples: [
    { name: 'Three cows', raw: { stalls: '6, 0, 13, 3, 9', cows: '3' }, why: 'Sorted 0, 3, 6, 9, 13: cows at 0, 6 and 13 give a smallest gap of 6; distance 7 fails.' },
    { name: 'Two cows', raw: { stalls: '7, 2, 15', cows: '2' }, why: 'Two cows go at the two ends: the span, 13.' },
    { name: 'Shared position', raw: { stalls: '4, 4, 4', cows: '2' }, why: 'All stalls coincide, so the best smallest gap is 0 and no distance is tested.' },
    { name: 'One cow per stall', raw: { stalls: '20, 0, 7, 5', cows: '4' }, why: 'Every stall is used, so the answer is the closest pair of neighbours: 7 − 5 = 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const top = rand() < 0.25 ? 4 : 30;
    const stalls = Array.from({ length: n }, () => randInt(rand, 0, top));
    return { stalls: stalls.join(', '), cows: S(randInt(rand, 2, n)) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 150. Book allocation
// ─────────────────────────────────────────────────────────────────────────────

export interface BooksIn {
  readonly pages: number[];
  readonly students: number;
}

const booksBrute: Approach<BooksIn, number> = {
  key: 'brute',
  name: 'Try every page limit from the largest book up',
  idea: 'Try each possible limit on the pages one student may read, starting at the largest book, and greedily count how many students that limit needs. The first limit that needs no more students than are given is the answer, but limits are tried one at a time.',
  listing: `function solve({ pages, students }) {
  if (students > pages.length) {
    return -1;
  }
  for (let cap = Math.max(...pages); ; cap++) {
    let count = 1;
    let load = 0;
    for (const p of pages) {
      if (load + p > cap) {
        count++;
        load = p;
      } else {
        load += p;
      }
    }
    if (count <= students) {
      return cap;
    }
  }
}`,
  syntaxLines: [4, 12, 14, 15, 18, 19, 20],
  notes: [
    N(1, 'Declares solve over the page counts and the number of students.', 'The playground and the tests call solve with the parsed list and count.', 'The books are only read, in their given order.', 'This version tries limits one by one; the optimal one halves the range of limits.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Asks whether there are more students than books.', 'Every student must get at least one book, which is then impossible.', 'A plain comparison with the number of books.', 'Letting the search run would return a limit that leaves some student empty-handed.', 'Rejecting impossible inputs before searching.'),
    N(3, 'Returns -1 for an impossible allocation.', 'The expected output uses -1 to mean "cannot be done".', 'The return ends the function before any search.', 'Throwing an error would also signal it, but the output format asks for -1.', 'Sentinel answers for impossible cases.'),
    N(5, 'Tries every page limit from the largest book upwards.', 'A book cannot be split, so some student reads at least the largest book; the total always works.', 'The loop has no stop test; the return inside ends it once a limit works.', 'Binary search over the same range is the optimal approach.', 'Linear search over candidate answers.'),
    N(6, 'Starts the count of students needed at one.', 'The first book always goes to the first student.', 'count grows each time a book does not fit the current student.', 'Starting at zero would need a special case for the first book.', 'Greedy packing into bins of a fixed size.'),
    N(7, 'Starts the current student\'s page total at zero.', 'Nothing has been given to the first student yet.', 'load is the total pages of the current student\'s books.', 'Keeping each student\'s list of books would show more but costs memory.', 'Running totals in greedy packing.'),
    N(8, 'Visits each book in order.', 'Each student must take a run of neighbouring books, so order matters.', 'for...of reads the books left to right.', 'An index loop would also work; for...of is shorter.', 'Packing items that must stay in sequence.'),
    N(9, 'Asks whether this book would push the current student over the limit.', 'If it would, the book must go to the next student instead.', 'load + p > cap compares the new total with the limit.', 'Using >= would forbid a student from reaching exactly the limit.', 'Fit checks in greedy packing.'),
    N(10, 'Counts one more student.', 'The book did not fit, so a new student takes over from here.', 'count++ adds one.', 'Stopping early once count exceeds students would save work; this keeps it plain.', 'Opening a new bin in greedy packing.'),
    N(11, 'Gives the new student this book.', 'The new student starts with exactly this book\'s pages.', 'load = p replaces the old total.', 'Setting load to 0 and then adding p would do the same in two steps.', 'Starting a new running total.'),
    N(13, 'Adds the book to the current student.', 'It fits, and giving it to the same student never makes things worse.', 'load += p grows the running total.', 'Opening a new student for it would waste a student.', 'Greedy packing: fill the current bin first.'),
    N(16, 'Asks whether the students given are enough at this limit.', 'Greedy packing uses the fewest students for this limit; with enough books, extra students can split a run further.', 'count <= students, since a larger allocation can always be split more finely.', 'Requiring count === students would miss limits where splitting is still possible.', 'Feasibility checks in binary-search-on-answer problems.'),
    N(17, 'Returns the first limit that works.', 'Every smaller limit was tried and needed too many students.', 'The return ends the endless loop.', 'Continuing would only find larger working limits.', 'Early exit at the first passing candidate.'),
  ],
  complexity: { time: 'O(n × (sum − max))', space: 'O(1)', reason: 'Up to sum − max + 1 limits are tried and each check walks all n books once; only counters are kept.' },
  run({ pages, students }, t) {
    const n = pages.length;
    const tooMany = students > n;
    t.emit('check', 2, tooMany ? `${S(students)} students but only ${S(n)} book(s): someone would get none.` : `${S(students)} student(s) and ${S(n)} book(s): an allocation exists.`, arrayViz(pages), [['students', students], ['books', n]]);
    if (tooMany) {
      t.emit('impossible', 3, 'Return -1: the books cannot be shared out with one or more each.', arrayViz(pages), [['answer', -1]]);
      return -1;
    }
    for (let cap = Math.max(...pages); ; cap++) {
      t.emit('try', 5, `Try the page limit cap = ${S(cap)}.`, arrayViz(pages), [['cap', cap]]);
      t.emit('count', 6, 'count = 1: the first student starts on the first book.', arrayViz(pages), [['cap', cap], ['count', 1]]);
      t.emit('load', 7, 'load = 0: the first student has no pages yet.', arrayViz(pages), [['cap', cap], ['count', 1], ['load', 0]]);
      const count = packTrace(pages, cap, t, { loop: 8, test: 9, bump: 10, reset: 11, add: 13 }, 'student', 'count', () => [['cap', cap]]);
      const ok = count <= students;
      t.emit('enough', 16, ok ? `${S(count)} student(s) needed, ${S(students)} given: the limit works.` : `${S(count)} students needed but only ${S(students)} given.`, arrayViz(pages), [['cap', cap], ['count', count]]);
      if (ok) {
        t.emit('return', 17, `Return ${S(cap)}: the smallest limit that works.`, arrayViz(pages), [['answer', cap]]);
        return cap;
      }
    }
  },
};

export const bookAllocation: AlgorithmDef<BooksIn, number> = {
  id: 'book-allocation',
  title: 'Book allocation',
  source: credit(154, 'Book Allocation Problem', 150, 'book-allocation-problem'),
  family: 'search-sort',
  catalogueIds: ['t0154'],
  optimalName: 'Binary search on the most pages one student reads',
  approaches: [booksBrute],
  fields: [
    { name: 'pages', label: 'Pages per book', hint: 'Positive whole numbers from 1 to 12, commas between, in shelf order. Up to 7.' },
    { name: 'students', label: 'Students', hint: 'How many students share the books (1 to 8). More students than books gives -1.' },
  ],
  limits: '1–7 books of 1 to 12 pages; 1–8 students. (The original allows 10^4 books up to 10^5 pages; these limits keep every step visible.)',
  parse(raw) {
    const pages = intList(raw['pages'], 'pages', { min: 1, max: 7, lo: 1, hi: 12 });
    if (!pages.ok) return pages;
    const students = intValue(raw['students'], 'students', 1, 8);
    if (!students.ok) return students;
    return { ok: true, input: { pages: pages.input, students: students.input } };
  },
  listing: `function solve({ pages, students }) {
  if (students > pages.length) {
    return -1;
  }
  let lo = Math.max(...pages);
  let hi = pages.reduce((s, p) => s + p, 0);
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let count = 1;
    let load = 0;
    for (const p of pages) {
      if (load + p > mid) {
        count++;
        load = p;
      } else {
        load += p;
      }
    }
    if (count <= students) {
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
  syntaxLines: [4, 15, 17, 18, 21, 23, 24, 26],
  notes: [
    N(1, 'Declares solve over the page counts and the number of students.', 'The playground and the tests call solve with the parsed list and count.', 'The books are only read; the answer is one page count, or -1.', 'Searching over page limits instead of over ways to cut keeps the work small.', 'Splitting ordered work fairly: chapters among reviewers, tasks among sprints.'),
    N(2, 'Asks whether there are more students than books.', 'Every student must get at least one book, which is then impossible.', 'A plain comparison with the number of books.', 'Letting the search run would return a limit that leaves some student empty-handed.', 'Rejecting impossible inputs before searching.'),
    N(3, 'Returns -1 for an impossible allocation.', 'The expected output uses -1 to mean "cannot be done".', 'The return ends the function before any search.', 'Throwing an error would also signal it, but the output format asks for -1.', 'Sentinel answers for impossible cases.'),
    N(5, 'Sets the smallest limit worth testing: the largest book.', 'A book cannot be split, so no smaller limit can work.', 'Math.max with the spread list reads every book once.', 'Starting at 1 also works but adds useless rounds to the search.', 'Lower bounds in "minimise the maximum" searches.'),
    N(6, 'Sets the largest limit needed: all the pages together.', 'With that limit one student could read everything, so it always works.', 'reduce adds the pages from a starting total of 0.', 'Any larger bound also works but adds rounds.', 'Upper bounds in "minimise the maximum" searches.'),
    N(7, 'Loops while untested limits remain.', 'When lo passes hi, lo is the smallest limit that works.', 'lo === hi still leaves one limit to test, so the test is <=.', 'The lo < hi style with hi = mid (used in Painter\'s Partition) also works.', 'Inclusive-window binary search on an answer.'),
    N(8, 'Picks the middle limit of the window.', 'Testing the middle rules out half the remaining limits.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search over a range of answers.'),
    N(9, 'Starts the count of students needed at one.', 'The first book always goes to the first student.', 'count grows each time a book does not fit the current student.', 'Starting at zero would need a special case for the first book.', 'Greedy packing into bins of a fixed size.'),
    N(10, 'Starts the current student\'s page total at zero.', 'Nothing has been given to the first student yet.', 'load is the total pages of the current student\'s books.', 'Keeping each student\'s list of books would show more but costs memory.', 'Running totals in greedy packing.'),
    N(11, 'Visits each book in order.', 'Each student must take a run of neighbouring books, so order matters.', 'for...of reads the books left to right.', 'An index loop would also work; for...of is shorter.', 'Packing items that must stay in sequence.'),
    N(12, 'Asks whether this book would push the current student over mid.', 'If it would, the book must go to the next student instead.', 'load + p > mid compares the new total with the limit being tested.', 'Using >= would forbid a student from reaching exactly the limit.', 'Fit checks in greedy packing.'),
    N(13, 'Counts one more student.', 'The book did not fit, so a new student takes over from here.', 'count++ adds one.', 'Stopping early once count exceeds students would save work; this keeps it plain.', 'Opening a new bin in greedy packing.'),
    N(14, 'Gives the new student this book.', 'The new student starts with exactly this book\'s pages.', 'load = p replaces the old total.', 'Setting load to 0 and then adding p would do the same in two steps.', 'Starting a new running total.'),
    N(16, 'Adds the book to the current student.', 'It fits, and giving it to the same student never makes things worse.', 'load += p grows the running total.', 'Opening a new student for it would waste a student.', 'Greedy packing: fill the current bin first.'),
    N(19, 'Asks whether the students given are enough at limit mid.', 'If mid works, every larger limit works too; if not, no smaller one does.', 'count <= students, since an allocation can always be split more finely when books remain.', 'This monotone yes/no answer is what makes binary search valid here.', 'Feasibility tests in binary-search-on-answer problems.'),
    N(20, 'Moves hi below mid to look for a smaller limit.', 'mid works, so the answer is mid or smaller.', 'hi = mid - 1; lo will end on the smallest limit that worked.', 'Keeping a separate answer variable is the other common style.', 'Searching for the first passing value.'),
    N(22, 'Moves lo past mid.', 'mid needs too many students, so every limit up to mid fails.', 'lo = mid + 1 shrinks the window by at least one.', 'The mirror image of line 20; without the + 1 the loop may never end.', 'Discarding failing candidates in binary search.'),
    N(25, 'Returns lo, the smallest limit that works.', 'The loop ends with lo on the first passing limit and hi just below it.', 'lo is always between the largest book and the total.', 'Returning hi would be one too small.', 'The end of a search for the first passing value.'),
  ],
  complexity: { time: 'O(n × log(sum))', space: 'O(1)', reason: 'The window of limits halves each round, so about log₂(sum − max) rounds run, and each round walks all n books once.' },
  run({ pages, students }, t) {
    const n = pages.length;
    const tooMany = students > n;
    t.emit('check', 2, tooMany ? `${S(students)} students but only ${S(n)} book(s): someone would get none.` : `${S(students)} student(s) and ${S(n)} book(s): an allocation exists.`, arrayViz(pages), [['students', students], ['books', n]]);
    if (tooMany) {
      t.emit('impossible', 3, 'Return -1: the books cannot be shared out with one or more each.', arrayViz(pages), [['answer', -1]]);
      return -1;
    }
    let lo = Math.max(...pages);
    let hi = pages.reduce((s, p) => s + p, 0);
    const vars = (): Vars => [['lo', lo], ['hi', hi]];
    t.emit('lo', 5, `lo = ${S(lo)}: no limit below the largest book can work.`, arrayViz(pages), [['lo', lo]]);
    t.emit('hi', 6, `hi = ${S(hi)}: with every page as the limit one student reads all.`, arrayViz(pages), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 7, go ? `Limits ${S(lo)} to ${S(hi)} are still untested.` : `lo (${S(lo)}) has passed hi (${S(hi)}): ${S(lo)} is the smallest limit that works.`, arrayViz(pages), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const mv = (): Vars => [...vars(), ['mid', mid]];
      t.emit('mid', 8, `Test the middle limit mid = ${S(mid)}.`, arrayViz(pages), mv());
      t.emit('count', 9, 'count = 1: the first student starts on the first book.', arrayViz(pages), [...mv(), ['count', 1]]);
      t.emit('load', 10, 'load = 0: the first student has no pages yet.', arrayViz(pages), [...mv(), ['count', 1], ['load', 0]]);
      const count = packTrace(pages, mid, t, { loop: 11, test: 12, bump: 13, reset: 14, add: 16 }, 'student', 'count', mv);
      const ok = count <= students;
      t.emit('enough', 19, ok ? `${S(count)} student(s) needed, ${S(students)} given: mid = ${S(mid)} works.` : `${S(count)} students needed but only ${S(students)} given: mid = ${S(mid)} is too small.`, arrayViz(pages), [...mv(), ['count', count]]);
      if (ok) {
        hi = mid - 1;
        t.emit('down', 20, `hi = ${S(hi)}: look for a smaller limit.`, arrayViz(pages), vars());
      } else {
        lo = mid + 1;
        t.emit('up', 22, `lo = ${S(lo)}: every limit up to ${S(mid)} fails.`, arrayViz(pages), vars());
      }
    }
    t.emit('return', 25, `Return lo = ${S(lo)}, the fewest pages the busiest student must read.`, arrayViz(pages), [['answer', lo]]);
    return lo;
  },
  oracle({ pages, students }) {
    // Independent: try every way to cut the books into exactly `students` runs.
    return students > pages.length ? -1 : bestExactSplit(pages, students);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Books with given page counts stand on a shelf in order. Share them among the given number of students so that every student gets at least one book, every book goes to exactly one student, and each student\'s books are neighbours on the shelf. Make the largest number of pages any one student reads as small as possible and report it, or −1 if there are more students than books.',
    inputFormat: 'The page counts in shelf order, and the number of students.',
    outputFormat: 'One number: the smallest possible largest page total for one student, or −1 when the books cannot be shared out.',
    intuition: 'Fix a page limit L. Greedily handing books to the current student until the next would exceed L uses the fewest students for that L. Larger limits never need more students, so the smallest working L can be binary searched.',
    bruteForce: 'Try every limit from the largest book upwards and count the students the greedy split needs; the first that fits is the answer. O(n × (sum − max)).',
    optimal: 'Binary search the limit between the largest book and the total pages with the same greedy check. O(n log sum).',
    edgeCases: ['More students than books: return −1.', 'One student: the answer is the total of all pages.', 'As many students as books: each reads one book, so the answer is the largest book.', 'A single book and a single student.'],
    mistakes: ['Forgetting the −1 case when there are more students than books.', 'Starting the search at 0 or 1, so a limit smaller than a book looks feasible.', 'Requiring the greedy count to equal the number of students exactly instead of at most.'],
    hints: ['If no student may read more than L pages, how many students does a greedy left-to-right split need?', 'If a limit L works, does L + 1 also work?'],
    interview: 'Spot that it is the same problem as Painter\'s Partition and Split Array Largest Sum: binary search on the answer between max and sum, with a greedy count. Mention the −1 case up front.',
  },
  examples: [
    { name: 'Three students', raw: { pages: '5, 9, 3, 7, 4', students: '3' }, why: 'Limits 9, 10 and 11 need four students; 12 works with 5 | 9 3 | 7 4.' },
    { name: 'More students than books', raw: { pages: '4, 8, 2', students: '5' }, why: 'Five students cannot each get one of three books: −1.' },
    { name: 'One student', raw: { pages: '3, 6, 2, 7', students: '1' }, why: 'One student reads everything: 18.' },
    { name: 'One book each', raw: { pages: '10, 2, 6', students: '3' }, why: 'Each student gets one book, so the largest book (10) decides.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const pages = Array.from({ length: n }, () => randInt(rand, 1, 12));
    const students = rand() < 0.15 ? randInt(rand, 1, 8) : randInt(rand, 1, n);
    return { pages: pages.join(', '), students: S(students) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 151. Find a peak element
// ─────────────────────────────────────────────────────────────────────────────

export interface PeakIn {
  readonly arr: number[];
}

/**
 * Any peak is a correct answer, and the brute scan and the binary search usually find different
 * ones. So, like the original judge (which prints "true" when the returned index is a peak), the
 * answer carries the list with the index, and `format` prints whether that index is a peak.
 */
export interface PeakOut {
  readonly arr: number[];
  readonly index: number;
}

function isPeakAt(a: ReadonlyArray<number>, i: number): boolean {
  if (!Number.isInteger(i) || i < 0 || i >= a.length) return false;
  const v = a[i] ?? 0;
  return (i === 0 || (a[i - 1] ?? 0) < v) && (i === a.length - 1 || v > (a[i + 1] ?? 0));
}

const peakBrute: Approach<PeakIn, PeakOut> = {
  key: 'brute',
  name: 'Check every index',
  idea: 'Look at each index in turn and return the first one that is larger than both neighbours (a missing neighbour counts as smaller). Correct, but it may read the whole list.',
  listing: `function solve({ arr }) {
  const n = arr.length;
  for (let i = 0; i < n; i++) {
    const leftOk = i === 0 || arr[i - 1] < arr[i];
    const rightOk = i === n - 1 || arr[i] > arr[i + 1];
    if (leftOk && rightOk) {
      return { arr, index: i };
    }
  }
}`,
  syntaxLines: [8, 9, 10],
  notes: [
    N(1, 'Declares solve over the list of numbers.', 'The playground and the tests call solve with the parsed list.', 'The list is only read, from left to right.', 'This version may read every value; the optimal one reads about log n of them.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Stores the length of the list in n.', 'The last index, n - 1, is needed for the right-edge test.', 'A plain read of arr.length.', 'Writing arr.length each time works too; n reads more clearly.', 'Naming a value that several lines use.'),
    N(3, 'Tries every index from left to right.', 'Some index is always a peak, so the scan always returns.', 'i runs from 0 to n - 1.', 'Binary search reaches a peak without reading every index.', 'Linear search for the first index that passes a test.'),
    N(4, 'Checks the left side: first index, or bigger than the left neighbour.', 'A missing left neighbour counts as smaller than anything.', 'The || short-circuits, so arr[-1] is never read.', 'Padding the list with -Infinity at both ends would remove the special cases.', 'Boundary-safe neighbour checks.'),
    N(5, 'Checks the right side: last index, or bigger than the right neighbour.', 'A missing right neighbour also counts as smaller than anything.', 'The || short-circuits, so arr[n] is never read.', 'The same padding trick would apply here.', 'Boundary-safe neighbour checks.'),
    N(6, 'Asks whether both sides pass.', 'An index larger than both neighbours is a peak.', 'A logical && of the two flags.', 'One long condition would work but is harder to read.', 'Combining independent checks.'),
    N(7, 'Returns the list together with the peak index.', 'The checker needs the list to confirm the index is a peak, as the original judge does.', 'An object holding the list and the index; the index is the real answer.', 'Returning only the index is what the original asks for; the list rides along for checking.', 'Early exit at the first passing candidate.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'In the worst case every index is checked, each with two neighbour comparisons; only i and the flags are kept.' },
  run({ arr }, t) {
    const n = arr.length;
    t.emit('n', 2, `n = ${S(n)}: the last index is ${S(n - 1)}.`, arrayViz(arr), [['n', n]]);
    for (let i = 0; ; i++) {
      const pic = (): Viz => arrayViz(arr, { marks: { i }, highlight: [i], settled: range0(i) });
      t.emit('visit', 3, `i = ${S(i)}: test arr[${S(i)}] = ${S(arr[i])}.`, pic(), [['i', i]]);
      const leftOk = i === 0 || (arr[i - 1] ?? 0) < (arr[i] ?? 0);
      t.emit('left', 4, i === 0 ? 'Index 0 has no left neighbour, so the left side passes.' : leftOk ? `${S(arr[i - 1])} < ${S(arr[i])}: the left side passes.` : `${S(arr[i - 1])} > ${S(arr[i])}: the left neighbour is bigger.`, pic(), [['i', i], ['leftOk', leftOk]]);
      const rightOk = i === n - 1 || (arr[i] ?? 0) > (arr[i + 1] ?? 0);
      t.emit('right', 5, i === n - 1 ? 'The last index has no right neighbour, so the right side passes.' : rightOk ? `${S(arr[i])} > ${S(arr[i + 1])}: the right side passes.` : `${S(arr[i])} < ${S(arr[i + 1])}: the right neighbour is bigger.`, pic(), [['i', i], ['leftOk', leftOk], ['rightOk', rightOk]]);
      const both = leftOk && rightOk;
      t.emit('test', 6, both ? `Both sides pass: index ${S(i)} is a peak.` : `Index ${S(i)} is not a peak; move on.`, pic(), [['i', i], ['leftOk', leftOk], ['rightOk', rightOk]]);
      if (both) {
        t.emit('return', 7, `Return index ${S(i)} (value ${S(arr[i])}).`, arrayViz(arr, { marks: { i }, highlight: [i] }), [['index', i]]);
        return { arr, index: i };
      }
    }
  },
};

export const findPeak: AlgorithmDef<PeakIn, PeakOut> = {
  id: 'find-peak',
  title: 'Find a peak element',
  source: credit(129, 'Find peak element', 151, 'find-peak-element'),
  family: 'search-sort',
  catalogueIds: ['t0129'],
  optimalName: 'Binary search towards the higher neighbour',
  approaches: [peakBrute],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between, with no two neighbours equal. Up to 12.' }],
  limits: '1–12 numbers from -99 to 99, neighbours never equal. (The original allows 1000 numbers across the 32-bit range; these limits keep every step visible.)',
  parse(raw) {
    const arr = intList(raw['arr'], 'arr', { min: 1, max: 12, lo: -99, hi: 99 });
    if (!arr.ok) return arr;
    const bad = arr.input.findIndex((v, i) => i > 0 && v === arr.input[i - 1]);
    if (bad > 0) return err('arr', `Neighbours must differ; ${S(arr.input[bad])} appears twice in a row at indices ${S(bad - 1)} and ${S(bad)}.`);
    return { ok: true, input: { arr: arr.input } };
  },
  listing: `function solve({ arr }) {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (arr[mid] < arr[mid + 1]) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return { arr, index: lo };
}`,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    N(1, 'Declares solve over the list of numbers.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; the answer is an index into it.', 'Any peak is accepted, so the search may stop at whichever one it reaches first.', 'Finding a local maximum: a hill-climb, a turning point in a signal.'),
    N(2, 'Sets the left edge of the window to index 0.', 'At first any index might be the peak the search ends on.', 'The window [lo, hi] is inclusive and always contains a peak.', 'An inclusive window pairs with the lo < hi test that stops on one index.', 'Every bounded binary search over indices.'),
    N(3, 'Sets the right edge of the window to the last index.', 'The whole list is searched at first.', 'arr.length - 1 is the last valid index.', 'Using arr.length would let mid + 1 run past the end.', 'Every bounded binary search over indices, with line 2.'),
    N(4, 'Loops until the window holds a single index.', 'The window always contains a peak, so one index left means it is a peak.', 'lo < hi stops when the edges meet.', 'With lo <= hi the loop would need its own peak test to stop.', 'Binary search that narrows to one candidate.'),
    N(5, 'Picks the middle index of the window.', 'Comparing it with its right neighbour rules out half the window.', 'Rounding down keeps mid < hi, so mid + 1 stays inside the window.', 'Rounding up could make mid + 1 fall outside the window.', 'Every divide-in-half search.'),
    N(6, 'Asks whether the list rises from mid to mid + 1.', 'Walking uphill to the right must reach a peak before the right edge.', 'Neighbours never tie, so the list either rises or falls here.', 'Comparing with the left neighbour instead works as the mirror image.', 'Following a slope towards a local maximum.'),
    N(7, 'Moves lo past mid, keeping the right part.', 'The right part starts higher than mid and still contains a peak.', 'lo = mid + 1 shrinks the window by at least one.', 'lo = mid would allow an endless loop when hi = lo + 1.', 'Discarding a prefix in binary search.'),
    N(9, 'Moves hi down to mid, keeping the left part with mid in it.', 'The list falls after mid, so mid or something to its left is a peak.', 'hi = mid, not mid - 1, because mid itself may be the peak.', 'hi = mid - 1 could throw away the only peak in the window.', 'Discarding a suffix while keeping a possible answer.'),
    N(12, 'Returns the list together with the peak index.', 'lo and hi have met on an index that must be a peak.', 'An object holding the list and the index; the index is the real answer.', 'Returning only the index is what the original asks for; the list rides along for checking.', 'The end of a binary search that narrows to one index.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop iteration halves the window [lo, hi], so about log₂ n iterations run; three numbers of state.' },
  run({ arr }, t) {
    const n = arr.length;
    let lo = 0;
    let hi = n - 1;
    const pic = (mid?: number): Viz =>
      arrayViz(arr, {
        marks: marksIn(n, mid === undefined ? { lo, hi } : { lo, mid, hi }),
        range: [lo, hi],
        highlight: mid === undefined ? [] : [mid, mid + 1],
      });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 2, 'lo = 0: the window starts at the first index.', arrayViz(arr, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(hi)}: the window ends at the last index.`, pic(), vars());
    for (;;) {
      const go = lo < hi;
      t.emit('window', 4, go ? `Indices ${S(lo)} to ${S(hi)} hold a peak; narrow them down.` : `lo = hi = ${S(lo)}: one index is left, and it is a peak.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 5, `mid = ${S(mid)}: compare arr[${S(mid)}] = ${S(arr[mid])} with arr[${S(mid + 1)}] = ${S(arr[mid + 1])}.`, pic(mid), vars(mid));
      const up = (arr[mid] ?? 0) < (arr[mid + 1] ?? 0);
      t.emit('slope', 6, up ? `${S(arr[mid])} < ${S(arr[mid + 1])}: the list rises to the right.` : `${S(arr[mid])} > ${S(arr[mid + 1])}: the list falls to the right.`, pic(mid), vars(mid));
      if (up) {
        lo = mid + 1;
        t.emit('right', 7, `lo = ${S(lo)}: climb to the right half.`, pic(), vars());
      } else {
        hi = mid;
        t.emit('left', 9, `hi = ${S(hi)}: a peak is at mid or to its left.`, pic(), vars());
      }
    }
    t.emit('return', 12, `Return index ${S(lo)} (value ${S(arr[lo])}).`, arrayViz(arr, { marks: { i: lo }, highlight: [lo] }), [['index', lo]]);
    return { arr, index: lo };
  },
  oracle({ arr }) {
    // Independent: the largest value is always a peak, since both neighbours are smaller.
    let best = 0;
    arr.forEach((v, i) => {
      if (v > (arr[best] ?? v)) best = i;
    });
    return { arr: arr.slice(), index: best };
  },
  format: (o) => (isPeakAt(o.arr, o.index) ? 'true (the index returned is a peak; any peak is accepted)' : `false (index ${S(o.index)} is not a peak)`),
  teaching: {
    statement: 'Given a list of whole numbers in which no two neighbours are equal, return the index of any peak: an element larger than each neighbour it has. The first and last elements have only one neighbour; the missing side counts as smaller than anything. When several peaks exist, any of them is accepted.',
    inputFormat: 'A non-empty list of whole numbers with no two equal neighbours.',
    outputFormat: 'A 0-based index of a peak. Odyssey, like the original judge, prints "true" when the index returned is a peak, so any peak counts as correct.',
    intuition: 'Stand at mid and look right. If the list goes up, keep climbing right: since the far end counts as a drop, a peak must come before it. If it goes down, mid or something to its left is a peak. Either way half the window can go.',
    bruteForce: 'Check every index against both neighbours and return the first peak. O(n).',
    optimal: 'Binary search on the slope: move towards the higher neighbour of mid until the window is one index. O(log n).',
    edgeCases: ['A single number is a peak by itself (index 0).', 'A strictly increasing list peaks at the last index.', 'A strictly decreasing list peaks at index 0.', 'Several peaks: the two approaches may return different ones, and both are correct.'],
    mistakes: ['Reading arr[-1] or arr[n] at the ends instead of treating the missing neighbour as smaller.', 'Using hi = mid - 1 when the list falls after mid, which can discard the only peak.', 'Expecting the binary search to find the highest peak; it finds some peak.'],
    hints: ['If arr[mid] < arr[mid + 1], must there be a peak somewhere to the right?', 'Why does the missing neighbour at each end guarantee a peak exists?'],
    interview: 'Say first that any peak is accepted; that is what makes O(log n) possible. Then argue the invariant: the window always contains a peak because its ends slope inwards (or are the list ends).',
  },
  examples: [
    { name: 'Two peaks', raw: { arr: '1, 5, 2, 8, 3' }, why: 'Indices 1 and 3 are both peaks: the scan finds 1, the binary search finds 3, and both are accepted.' },
    { name: 'Rising list', raw: { arr: '-3, 0, 4, 9' }, why: 'Only the last index is a peak; the search keeps climbing right.' },
    { name: 'Falling list', raw: { arr: '9, 6, 2' }, why: 'Index 0 is the only peak; the scan stops at once.' },
    { name: 'Single number', raw: { arr: '42' }, why: 'The smallest case: one number is a peak with no comparison at all.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const top = rand() < 0.3 ? 5 : 99;
    const vals: number[] = [];
    while (vals.length < n) {
      const v = randInt(rand, -top, top);
      if (vals.length === 0 || vals[vals.length - 1] !== v) vals.push(v);
    }
    return { arr: vals.join(', ') };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 152. Median of two sorted arrays
// ─────────────────────────────────────────────────────────────────────────────

export interface MedianIn {
  readonly arr1: number[];
  readonly arr2: number[];
}

const medianBrute: Approach<MedianIn, number> = {
  key: 'brute',
  name: 'Merge both lists, then read the middle',
  idea: 'Merge the two sorted lists into one with two pointers, then read the middle value (or the average of the two middle values). Correct and simple, but it builds a whole new list of m + n values.',
  listing: `function solve({ arr1, arr2 }) {
  const merged = [];
  let i = 0;
  let j = 0;
  while (i < arr1.length || j < arr2.length) {
    if (j >= arr2.length || (i < arr1.length && arr1[i] <= arr2[j])) {
      merged.push(arr1[i]);
      i++;
    } else {
      merged.push(arr2[j]);
      j++;
    }
  }
  const n = merged.length;
  if (n % 2 === 1) {
    return merged[(n - 1) / 2];
  }
  return (merged[n / 2 - 1] + merged[n / 2]) / 2;
}`,
  syntaxLines: [9, 12, 13, 17, 19],
  notes: [
    N(1, 'Declares solve over the two sorted lists.', 'The playground and the tests call solve with both parsed lists.', 'Both lists are only read; a new merged list is built.', 'This version builds the whole merged list; the optimal one only finds a cut.', 'A first, plainly correct answer to check a faster one against.'),
    N(2, 'Starts the merged list empty.', 'Values are appended smallest first.', 'An array literal that grows in the loop.', 'Concatenating and sorting would also work, at O((m + n) log(m + n)).', 'Building a result in order.'),
    N(3, 'Points i at the start of arr1.', 'arr1 is read from its smallest value upwards.', 'i only moves forward.', 'Shifting values off the front of arr1 would change the input.', 'Two-pointer merging of sorted lists.'),
    N(4, 'Points j at the start of arr2.', 'arr2 is read from its smallest value upwards.', 'j only moves forward.', 'Shifting values off the front of arr2 would change the input.', 'Two-pointer merging of sorted lists.'),
    N(5, 'Loops while either list still has values.', 'Every value of both lists must end up in the merged list.', 'The || keeps going until both pointers reach their ends.', 'Merging until one list ends and then copying the rest is the other common style.', 'Merging sorted streams.'),
    N(6, 'Asks whether the next value should come from arr1.', 'Take from arr1 when arr2 is used up, or when arr1 has the smaller (or equal) next value.', 'The guards stop reading past the end of either list.', 'Comparing with < instead of <= would only change which equal value goes first.', 'The core comparison of a merge.'),
    N(7, 'Appends arr1\'s next value.', 'It is the smallest value not yet merged.', 'merged.push adds at the end.', 'Writing into a pre-sized array with an index would avoid growth.', 'Building a result in order.'),
    N(8, 'Moves i to arr1\'s next value.', 'This value has been used.', 'i++ moves one position.', 'Nothing else needs to change on this branch.', 'Advancing one pointer of a merge.'),
    N(10, 'Appends arr2\'s next value.', 'It is the smallest value not yet merged.', 'merged.push adds at the end.', 'Writing into a pre-sized array with an index would avoid growth.', 'Building a result in order.'),
    N(11, 'Moves j to arr2\'s next value.', 'This value has been used.', 'j++ moves one position.', 'Nothing else needs to change on this branch.', 'Advancing one pointer of a merge.'),
    N(14, 'Stores the merged length in n.', 'Where the middle is depends on n.', 'A plain read of merged.length.', 'arr1.length + arr2.length gives the same number.', 'Naming a value that several lines use.'),
    N(15, 'Asks whether the merged length is odd.', 'An odd count has one middle value; an even count has two.', 'n % 2 === 1 tests the last bit of n.', 'Using n & 1 is the same test in bit form.', 'Handling odd and even sizes separately.'),
    N(16, 'Returns the single middle value.', 'With n odd, (n - 1) / 2 values lie on each side of it.', '(n - 1) / 2 is a whole number when n is odd.', 'Math.floor(n / 2) gives the same index.', 'Reading the median of a sorted list.'),
    N(18, 'Returns the average of the two middle values.', 'With n even, the median is halfway between the two middle values.', 'Indices n / 2 - 1 and n / 2 are the two middle positions.', 'Integer division would drop the .5; JavaScript numbers keep it.', 'Reading the median of a sorted list of even size.'),
  ],
  complexity: { time: 'O(m + n)', space: 'O(m + n)', reason: 'Every value of both lists is copied once into the merged list, which holds all m + n values.' },
  run({ arr1, arr2 }, t) {
    const merged: number[] = [];
    let i = 0;
    let j = 0;
    const vars = (): Vars => [['i', i], ['j', j], ['merged', [...merged]]];
    const pic = (): Viz => arrayViz(merged, { settled: range0(merged.length), highlight: merged.length > 0 ? [merged.length - 1] : [] });
    t.emit('merged', 2, 'merged = []: nothing merged yet.', pic(), [['merged', []]]);
    t.emit('i', 3, 'i = 0: the next value of arr1 is its first.', pic(), [['i', i]]);
    t.emit('j', 4, 'j = 0: the next value of arr2 is its first.', pic(), vars());
    for (;;) {
      const go = i < arr1.length || j < arr2.length;
      t.emit('more', 5, go ? `Values remain: arr1 from index ${S(i)}, arr2 from index ${S(j)}.` : 'Both lists are used up: the merge is complete.', pic(), vars());
      if (!go) break;
      const fromA = j >= arr2.length || (i < arr1.length && (arr1[i] ?? 0) <= (arr2[j] ?? 0));
      t.emit(
        'pick',
        6,
        j >= arr2.length ? `arr2 is used up, so take arr1's ${S(arr1[i])}.` : i >= arr1.length ? `arr1 is used up, so take arr2's ${S(arr2[j])}.` : fromA ? `${S(arr1[i])} ≤ ${S(arr2[j])}: take from arr1.` : `${S(arr1[i])} > ${S(arr2[j])}: take from arr2.`,
        pic(),
        vars(),
      );
      if (fromA) {
        merged.push(arr1[i] ?? 0);
        t.emit('push1', 7, `Append ${S(arr1[i])} from arr1.`, pic(), vars());
        i++;
        t.emit('i++', 8, `i = ${S(i)}: move along arr1.`, pic(), vars());
      } else {
        merged.push(arr2[j] ?? 0);
        t.emit('push2', 10, `Append ${S(arr2[j])} from arr2.`, pic(), vars());
        j++;
        t.emit('j++', 11, `j = ${S(j)}: move along arr2.`, pic(), vars());
      }
    }
    const n = merged.length;
    t.emit('n', 14, `n = ${S(n)} values in the merged list.`, pic(), [['n', n]]);
    const odd = n % 2 === 1;
    t.emit('parity', 15, odd ? `${S(n)} is odd: there is one middle value.` : `${S(n)} is even: there are two middle values.`, pic(), [['n', n]]);
    if (odd) {
      const mid = (n - 1) / 2;
      const ans = merged[mid] ?? 0;
      t.emit('return', 16, `Return merged[${S(mid)}] = ${S(ans)}.`, arrayViz(merged, { marks: { mid }, highlight: [mid] }), [['answer', ans]]);
      return ans;
    }
    const a = merged[n / 2 - 1] ?? 0;
    const b = merged[n / 2] ?? 0;
    const ans = (a + b) / 2;
    t.emit('return', 18, `Return (${S(a)} + ${S(b)}) / 2 = ${S(ans)}.`, arrayViz(merged, { highlight: [n / 2 - 1, n / 2] }), [['answer', ans]]);
    return ans;
  },
};

export const medianTwoSorted: AlgorithmDef<MedianIn, number> = {
  id: 'median-two-sorted',
  title: 'Median of two sorted arrays',
  source: credit(27, 'Median of 2 sorted arrays', 152, 'median-of-2-sorted-arrays'),
  family: 'search-sort',
  catalogueIds: ['t0027'],
  optimalName: 'Binary search for the cut in the shorter list',
  approaches: [medianBrute],
  fields: [
    { name: 'arr1', label: 'First sorted list', hint: 'Whole numbers from -50 to 50 in non-decreasing order, commas between. 0 to 8; may be empty.' },
    { name: 'arr2', label: 'Second sorted list', hint: 'Whole numbers from -50 to 50 in non-decreasing order, commas between. 0 to 8; may be empty.' },
  ],
  limits: 'Each list holds 0–8 sorted numbers from -50 to 50, with at least one number in total. (The original allows 1000 per list from -10^6 to 10^6; these limits keep every step visible.)',
  parse(raw) {
    const arr1 = orderedList(raw['arr1'], 'arr1', { min: 0, max: 8, lo: -50, hi: 50 }, false);
    if (!arr1.ok) return arr1;
    const arr2 = orderedList(raw['arr2'], 'arr2', { min: 0, max: 8, lo: -50, hi: 50 }, false);
    if (!arr2.ok) return arr2;
    if (arr1.input.length + arr2.input.length === 0) return err('arr1', 'Enter at least one number in one of the two lists; an empty pair has no median.');
    return { ok: true, input: { arr1: arr1.input, arr2: arr2.input } };
  },
  listing: `function solve({ arr1, arr2 }) {
  const a = arr1.length <= arr2.length ? arr1 : arr2;
  const b = arr1.length <= arr2.length ? arr2 : arr1;
  const total = a.length + b.length;
  const half = Math.floor((total + 1) / 2);
  let lo = 0;
  let hi = a.length;
  while (true) {
    const cut1 = lo + Math.floor((hi - lo) / 2);
    const cut2 = half - cut1;
    const l1 = cut1 > 0 ? a[cut1 - 1] : -Infinity;
    const r1 = cut1 < a.length ? a[cut1] : Infinity;
    const l2 = cut2 > 0 ? b[cut2 - 1] : -Infinity;
    const r2 = cut2 < b.length ? b[cut2] : Infinity;
    if (l1 <= r2 && l2 <= r1) {
      if (total % 2 === 1) {
        return Math.max(l1, l2);
      }
      return (Math.max(l1, l2) + Math.min(r1, r2)) / 2;
    }
    if (l1 > r2) {
      hi = cut1 - 1;
    } else {
      lo = cut1 + 1;
    }
  }
}`,
  syntaxLines: [18, 20, 23, 25, 26, 27],
  notes: [
    N(1, 'Declares solve over the two sorted lists.', 'The playground and the tests call solve with both parsed lists.', 'Neither list is changed or copied.', 'Finding a cut instead of merging saves both time and memory.', 'Combining two sorted sources, such as two price feeds or two sorted logs.'),
    N(2, 'Names the shorter list a.', 'Searching the shorter list keeps the search short and the cut in b always valid.', 'A conditional expression picks arr1 when it is not longer.', 'Searching the longer list could make the matching cut in the other list fall outside it.', 'Binary searching the smaller of two inputs.'),
    N(3, 'Names the other list b.', 'b is never searched; its cut follows from a\'s cut.', 'The same condition as line 2, with the choices swapped.', 'Swapping the arguments with a recursive call is another common style.', 'Pairing a searched list with a derived one.'),
    N(4, 'Counts all the values in both lists.', 'Whether the median is one value or the average of two depends on this count.', 'A plain sum of the two lengths.', 'Nothing simpler: the count is needed twice below.', 'Naming a value that several lines use.'),
    N(5, 'Works out how many values belong in the left half.', 'The median sits at the boundary of a left half of this size.', 'floor((total + 1) / 2) gives the left half the extra value when total is odd.', 'Using floor(total / 2) instead puts the extra value on the right, changing line 17.', 'Splitting a count into two halves.'),
    N(6, 'Sets the fewest values a may give to the left half: none.', 'The left half may draw nothing from a.', 'lo is the left edge of the window of possible cuts.', 'Cuts are counts (0 to a.length), not indices, so 0 is a real choice.', 'Binary search over split points.'),
    N(7, 'Sets the most values a may give to the left half: all of them.', 'The left half may draw every value of a.', 'hi = a.length, one past the last index, because a cut is a count.', 'Using a.length - 1 would forbid taking all of a.', 'Binary search over split points, with line 6.'),
    N(8, 'Repeats until the correct cut is found.', 'A correct cut always exists, so the loop always returns from inside.', 'while (true) relies on the returns on lines 17 and 19.', 'A lo <= hi test would also work but needs an unreachable return after it.', 'Searches guaranteed to succeed.'),
    N(9, 'Tries the middle cut: cut1 values from a go to the left half.', 'Testing the middle cut rules out half the possible cuts.', 'lo + floor((hi - lo) / 2) rounds down and stays in [lo, hi].', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(10, 'Takes the rest of the left half from b.', 'The left half must hold exactly half values in total.', 'cut2 = half - cut1; a being the shorter list keeps it between 0 and b.length.', 'Searching cut2 directly would need the same bookkeeping in reverse.', 'Deriving one split point from another.'),
    N(11, 'Reads the last value a gives to the left half.', 'It must not exceed the first value b leaves on the right.', 'If a gives nothing, -Infinity stands in so every comparison passes.', 'Special-case branches for empty sides would work but multiply the cases.', 'Sentinels at the edges of a partition.'),
    N(12, 'Reads the first value a leaves on the right.', 'The last value b gives to the left must not exceed it.', 'If a gives everything, Infinity stands in so every comparison passes.', 'Special-case branches for full sides would work but multiply the cases.', 'Sentinels at the edges of a partition.'),
    N(13, 'Reads the last value b gives to the left half.', 'It must not exceed the first value a leaves on the right.', 'If b gives nothing, -Infinity stands in.', 'The mirror image of line 11 for the other list.', 'Sentinels at the edges of a partition.'),
    N(14, 'Reads the first value b leaves on the right.', 'The last value a gives to the left must not exceed it.', 'If b gives everything, Infinity stands in.', 'The mirror image of line 12 for the other list.', 'Sentinels at the edges of a partition.'),
    N(15, 'Asks whether every left value is at most every right value.', 'Then the left half is exactly the smaller half of the merged list.', 'Each list is sorted already, so only the two cross pairs need checking.', 'Checking every pair of values would be correct but slow.', 'Validating a partition of two sorted lists.'),
    N(16, 'Asks whether the total count is odd.', 'An odd count has one middle value; an even count has two.', 'total % 2 === 1 tests the last bit.', 'Using total & 1 is the same test in bit form.', 'Handling odd and even sizes separately.'),
    N(17, 'Returns the largest left value as the median.', 'With an odd count the left half holds the extra value, which is the middle one.', 'Math.max picks the larger of the two left edges.', 'This relies on line 5 giving the left half the extra value.', 'Reading a median from a partition.'),
    N(19, 'Returns the average of the two values around the cut.', 'With an even count the median is halfway between the largest left value and the smallest right value.', 'Math.max of the left edges plus Math.min of the right edges, halved.', 'Integer division would drop the .5; JavaScript numbers keep it.', 'Reading a median from a partition of even size.'),
    N(21, 'Asks whether a gave too many values to the left.', 'If a\'s left edge is larger than b\'s right edge, a\'s cut is too far right.', 'A strict comparison; equal values are fine on either side.', 'Otherwise l2 > r1 holds, and a gave too few.', 'Choosing the direction in a partition search.'),
    N(22, 'Moves the cut in a to the left.', 'Every cut from cut1 up gives a too many values.', 'hi = cut1 - 1 shrinks the window by at least one.', 'hi = cut1 could stop the window from shrinking.', 'Discarding a suffix of candidates.'),
    N(24, 'Moves the cut in a to the right.', 'a gave too few values, so b\'s left edge is too large; every cut up to cut1 fails.', 'lo = cut1 + 1 shrinks the window by at least one.', 'The mirror image of line 22.', 'Discarding a prefix of candidates.'),
  ],
  complexity: { time: 'O(log(min(m, n)))', space: 'O(1)', reason: 'Only cuts of the shorter list are searched and the window halves each round; four edge values and the cuts are kept.' },
  run({ arr1, arr2 }, t) {
    const swap = arr1.length > arr2.length;
    const a = swap ? arr2 : arr1;
    const b = swap ? arr1 : arr2;
    const nameA = swap ? 'arr2' : 'arr1';
    const nameB = swap ? 'arr1' : 'arr2';
    const both = [...a, ...b];
    const plain = (): Viz => arrayViz(both, { range: a.length > 0 ? [0, a.length - 1] : null });
    t.emit('a', 2, `a = ${nameA} (${S(a.length)} value(s)): the shorter list is searched. The picture shows a, then b.`, plain(), [['a', [...a]]]);
    t.emit('b', 3, `b = ${nameB} (${S(b.length)} value(s)).`, plain(), [['a', [...a]], ['b', [...b]]]);
    const total = a.length + b.length;
    t.emit('total', 4, `total = ${S(a.length)} + ${S(b.length)} = ${S(total)} values.`, plain(), [['total', total]]);
    const half = Math.floor((total + 1) / 2);
    t.emit('half', 5, `half = ${S(half)}: the left half must hold ${S(half)} value(s).`, plain(), [['total', total], ['half', half]]);
    let lo = 0;
    t.emit('lo', 6, 'lo = 0: a may give no values to the left half.', plain(), [['half', half], ['lo', lo]]);
    let hi = a.length;
    t.emit('hi', 7, `hi = ${S(hi)}: a may give all its values to the left half.`, plain(), [['half', half], ['lo', lo], ['hi', hi]]);
    for (;;) {
      t.emit('round', 8, `Cuts of a from ${S(lo)} to ${S(hi)} remain possible.`, plain(), [['lo', lo], ['hi', hi]]);
      const cut1 = lo + Math.floor((hi - lo) / 2);
      const cut2 = half - cut1;
      const left = [...range0(cut1), ...range0(cut2).map((x) => x + a.length)];
      const pic = (): Viz => arrayViz(both, { marks: marksIn(both.length, { cut1: cut1 < a.length ? cut1 : -1, cut2: cut2 < b.length ? a.length + cut2 : -1 }), highlight: left, range: a.length > 0 ? [0, a.length - 1] : null });
      const cv = (): Vars => [['lo', lo], ['hi', hi], ['cut1', cut1], ['cut2', cut2]];
      t.emit('cut1', 9, `cut1 = ${S(cut1)}: the first ${S(cut1)} value(s) of a go to the left half.`, pic(), [['lo', lo], ['hi', hi], ['cut1', cut1]]);
      t.emit('cut2', 10, `cut2 = ${S(half)} − ${S(cut1)} = ${S(cut2)}: the first ${S(cut2)} value(s) of b fill the rest.`, pic(), cv());
      const l1 = cut1 > 0 ? (a[cut1 - 1] ?? 0) : -Infinity;
      t.emit('l1', 11, cut1 > 0 ? `l1 = ${S(l1)}: the last value a gives to the left.` : 'l1 = -Infinity: a gives nothing to the left.', pic(), [...cv(), ['l1', l1]]);
      const r1 = cut1 < a.length ? (a[cut1] ?? 0) : Infinity;
      t.emit('r1', 12, cut1 < a.length ? `r1 = ${S(r1)}: the first value a keeps on the right.` : 'r1 = Infinity: a keeps nothing on the right.', pic(), [...cv(), ['l1', l1], ['r1', r1]]);
      const l2 = cut2 > 0 ? (b[cut2 - 1] ?? 0) : -Infinity;
      t.emit('l2', 13, cut2 > 0 ? `l2 = ${S(l2)}: the last value b gives to the left.` : 'l2 = -Infinity: b gives nothing to the left.', pic(), [...cv(), ['l1', l1], ['r1', r1], ['l2', l2]]);
      const r2 = cut2 < b.length ? (b[cut2] ?? 0) : Infinity;
      const ev = (): Vars => [...cv(), ['l1', l1], ['r1', r1], ['l2', l2], ['r2', r2]];
      t.emit('r2', 14, cut2 < b.length ? `r2 = ${S(r2)}: the first value b keeps on the right.` : 'r2 = Infinity: b keeps nothing on the right.', pic(), ev());
      const good = l1 <= r2 && l2 <= r1;
      t.emit('valid', 15, good ? 'l1 ≤ r2 and l2 ≤ r1: every left value is at most every right value.' : l1 > r2 ? 'l1 > r2: a has given too many values to the left.' : 'l2 > r1: a has given too few values to the left.', pic(), ev());
      if (good) {
        const odd = total % 2 === 1;
        t.emit('parity', 16, odd ? `${S(total)} values is odd: the median is the largest left value.` : `${S(total)} values is even: average the two values around the cut.`, pic(), ev());
        if (odd) {
          const ans = Math.max(l1, l2);
          t.emit('return', 17, `Return max(l1, l2) = ${S(ans)}.`, pic(), [['answer', ans]]);
          return ans;
        }
        const lm = Math.max(l1, l2);
        const rm = Math.min(r1, r2);
        const ans = (lm + rm) / 2;
        t.emit('return', 19, `Return (${S(lm)} + ${S(rm)}) / 2 = ${S(ans)}.`, pic(), [['answer', ans]]);
        return ans;
      }
      const tooMany = l1 > r2;
      t.emit('side', 21, tooMany ? `${S(l1)} > ${S(r2)}: move the cut in a to the left.` : `${S(l2)} > ${S(r1)}: move the cut in a to the right.`, pic(), ev());
      if (tooMany) {
        hi = cut1 - 1;
        t.emit('left', 22, `hi = ${S(hi)}: every cut from ${S(cut1)} up takes too many from a.`, plain(), [['lo', lo], ['hi', hi]]);
      } else {
        lo = cut1 + 1;
        t.emit('right', 24, `lo = ${S(lo)}: every cut up to ${S(cut1)} takes too few from a.`, plain(), [['lo', lo], ['hi', hi]]);
      }
    }
  },
  oracle({ arr1, arr2 }) {
    // Independent: join, sort numerically, read the middle.
    const all = [...arr1, ...arr2].sort((x, y) => x - y);
    const n = all.length;
    return n % 2 === 1 ? (all[(n - 1) / 2] ?? 0) : ((all[n / 2 - 1] ?? 0) + (all[n / 2] ?? 0)) / 2;
  },
  format: (o) => o.toFixed(1),
  teaching: {
    statement: 'Given two lists of whole numbers, each sorted in non-decreasing order (either may be empty, but not both), report the median of all their values together: the middle value when the count is odd, or the average of the two middle values when it is even.',
    inputFormat: 'Two sorted lists of whole numbers; one of them may be empty.',
    outputFormat: 'One number with one decimal place, e.g. 4.0 or 2.5 (the median of whole numbers is always a whole number or ends in .5).',
    intuition: 'The median splits the merged values into a left half and a right half. Choosing how many values the shorter list gives to the left half fixes how many the other list gives, and the choice is right exactly when the two cross edges are in order. That choice can be binary searched.',
    bruteForce: 'Merge the two lists with two pointers and read the middle. O(m + n) time and O(m + n) memory.',
    optimal: 'Binary search the cut in the shorter list, deriving the cut in the longer one; check the two cross edges. O(log(min(m, n))) time, O(1) memory.',
    edgeCases: ['One list is empty: the median is the other list\'s median.', 'Every value of one list is below every value of the other.', 'Negative values, and an even total whose median ends in .5.', 'Both lists of size one.'],
    mistakes: ['Binary searching the longer list, so the derived cut can fall outside the shorter one.', 'Forgetting the ±Infinity sentinels when a cut is at an end of a list.', 'Using integer division for the even case and losing the .5.'],
    hints: ['If the left half takes c values from the first list, how many must it take from the second?', 'Which two comparisons are enough to know the left half is the smaller half?'],
    interview: 'Start with the merge, then explain the partition idea: search the cut in the shorter list, derive the other, and use the cross comparisons to steer. Mention why searching the shorter list matters and the sentinel values at the ends.',
  },
  examples: [
    { name: 'Odd total', raw: { arr1: '1, 4, 7', arr2: '2, 3, 9, 10' }, why: 'Seven values; the merged middle is 4. The search moves the cut right once.' },
    { name: 'One list above the other', raw: { arr1: '10, 20', arr2: '1, 2, 3' }, why: 'The shorter list lies entirely above the longer one, so the cut moves left; the median is 3.' },
    { name: 'Even total', raw: { arr1: '1, 3', arr2: '2, 4' }, why: 'Four values: the median is (2 + 3) / 2 = 2.5.' },
    { name: 'Empty first list', raw: { arr1: '', arr2: '5, 8' }, why: 'One list is empty: the median is (5 + 8) / 2 = 6.5.' },
    { name: 'Negatives', raw: { arr1: '-8, -2, 6', arr2: '-5' }, why: 'Negative values with an even total: (−5 + −2) / 2 = −3.5.' },
  ],
  generate(rand) {
    let m = randInt(rand, 0, 8);
    const n = randInt(rand, 0, 8);
    if (m + n === 0) m = 1;
    const top = rand() < 0.3 ? 5 : 50;
    const mk = (len: number) => Array.from({ length: len }, () => randInt(rand, -top, top)).sort((x, y) => x - y);
    return { arr1: mk(m).join(', '), arr2: mk(n).join(', ') };
  },
};
