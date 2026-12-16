import { err, intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Two sorted lists at once (Odyssey Sheet, Arrays, positions 100–101): their union and their
 * intersection. Both optimal versions walk the two lists side by side with one pointer each,
 * which is what sortedness makes possible.
 */

const S = String;

export interface TwoLists {
  readonly nums1: number[];
  readonly nums2: number[];
}
type Out = number[];

function sortedList(raw: string | undefined, field: string, which: string): Parsed<number[]> {
  const r = intList(raw, field, { min: 1, max: 8, lo: -99, hi: 99 });
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, k) => k > 0 && v < (r.input[k - 1] ?? v));
  if (bad > 0) {
    return err(field, `The ${which} list must be sorted (non-decreasing); ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}. The two-pointer walk relies on that order.`);
  }
  return r;
}

const twoInput = {
  fields: [
    { name: 'nums1', label: 'First sorted list', hint: 'Non-decreasing whole numbers from -99 to 99, repeats allowed. Up to 8.' },
    { name: 'nums2', label: 'Second sorted list', hint: 'Non-decreasing whole numbers from -99 to 99, repeats allowed. Up to 8.' },
  ],
  limits: '1–8 numbers in each list, each from -99 to 99, each list sorted (non-decreasing). (The original allows up to 1000 per list; eight keeps both pointers readable.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<TwoLists> {
    const a = sortedList(raw['nums1'], 'nums1', 'first');
    if (!a.ok) return a;
    const b = sortedList(raw['nums2'], 'nums2', 'second');
    if (!b.ok) return b;
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
};

function genTwo(rand: () => number): Record<string, string> {
  const hi = rand() < 0.75 ? 6 : 60;
  const list = () => Array.from({ length: randInt(rand, 1, 8) }, () => randInt(rand, -hi, hi)).sort((x, y) => x - y);
  return { nums1: list().join(', '), nums2: list().join(', ') };
}

/** Both lists side by side in one row: the first list is `range`, the second is `best`. */
function twoPic({ nums1, nums2 }: TwoLists, i: number | null, j: number | null, hi: ReadonlyArray<number> = []): Viz {
  const n1 = nums1.length;
  const n2 = nums2.length;
  const marks: Record<string, number> = {};
  if (i !== null && i < n1) marks['i'] = i;
  if (j !== null && j < n2) marks['j'] = n1 + j;
  return arrayViz([...nums1, ...nums2], { marks, highlight: [...hi], range: [0, n1 - 1], best: [n1, n1 + n2 - 1] });
}

const fmt = (o: Out) => `[${o.join(', ')}]`;
const all = (n: number) => Array.from({ length: n }, (_, k) => k);

const outNote = (line: number, what: string): LineNote =>
  N(line, what, 'Values are appended to it as the walk finds them, so it ends up sorted.', 'An empty array literal that grows with push.', 'Writing into a preallocated array needs the final size, which is not known in advance.', 'Building a result list during a scan.');
const ptrNote = (line: number, name: string, which: string): LineNote =>
  N(line, `Starts ${name} at index 0 of the ${which} list.`, `${name} marks the smallest value of the ${which} list not read yet.`, `${name} only ever moves forward, one step at a time.`, 'Removing values from the front of the list instead would cost a shift each time.', 'Two-pointer walks over sorted lists.');

// ───────────────────────────── Union ─────────────────────────────

const unionFn: LineNote = N(1, 'Declares solve, which returns every value found in either list, once, in ascending order.', 'The playground and the tests call solve with both parsed lists.', 'The input object is destructured into nums1 and nums2; neither is changed.', 'A Set-based union is shorter to write but ignores the sorted order.', 'Merging two sorted sources: ID lists, timelines, index pages.');

const unionBrute: Approach<TwoLists, Out> = {
  key: 'brute',
  name: 'Collect distinct values, then sort',
  idea: 'Put both lists end to end, keep each value only if a search of the output misses it, then sort the output. Simple, but every search can scan the whole output (O((n + m)²)) and the sort repeats work the input order already did.',
  listing: `function solve({ nums1, nums2 }) {
  const all = nums1.concat(nums2);
  const out = [];
  for (let k = 0; k < all.length; k++) {
    if (!out.includes(all[k])) {
      out.push(all[k]);
    }
  }
  out.sort((a, b) => a - b);
  return out;
}`,
  syntaxLines: [7, 8, 11],
  notes: [
    unionFn,
    N(2, 'Joins the two lists end to end into all.', 'The union is about every value from either list, so one list is easier to scan.', 'concat returns a new array; the inputs stay as they were.', 'Two separate loops over nums1 and nums2 do the same work.', 'Treating several sources as one pool.'),
    outNote(3, 'Creates out, the distinct values found so far.'),
    N(4, 'Reads every value of the joined list.', 'Each value might be the first copy of something new.', 'k runs from 0 up to the last index of all.', 'A for...of loop over all reads the same values.', 'Any single scan over a list.'),
    N(5, 'Searches out to see whether this value is already there.', 'The union holds each value once, so repeats must be skipped.', 'includes walks out from the start and compares each entry.', 'A Set answers the same question in constant time.', 'Membership tests on a short list.'),
    N(6, 'Adds the new value at the end of out.', 'It has not been seen in either list before, so it joins the union.', 'push appends; out is in first-seen order, not sorted yet.', 'Inserting at the sorted position would avoid the sort but costs shifts.', 'Collecting the items that pass a filter.'),
    N(9, 'Sorts the distinct values into ascending order.', 'Values from the second list were appended after the first, out of order.', 'The comparator a - b sorts numbers by value, not as text.', 'The optimal merge keeps the order as it goes, so it never needs this.', 'Restoring order after collecting from several sources.'),
    N(10, 'Returns the union in ascending order.', 'out now holds every value from either list exactly once, sorted.', 'The same array that was sorted in place is returned.', 'Returning out.length gives only the size of the union.', 'The end of a collect-then-sort routine.'),
  ],
  complexity: { time: 'O((n + m)²)', space: 'O(n + m)', reason: 'Each of the n + m values may scan an output of up to n + m values, then the output is sorted; out is extra memory.' },
  run(input, t) {
    const joined = input.nums1.concat(input.nums2);
    const out: number[] = [];
    t.emit('join', 2, `Joined list: [${joined.join(', ')}].`, arrayViz(joined), [['all', [...joined]]]);
    t.emit('out', 3, 'out starts empty: no value collected yet.', arrayViz(joined), [['out', []]]);
    for (let k = 0; k < joined.length; k++) {
      const x = joined[k] ?? 0;
      t.emit('visit', 4, `k = ${S(k)}: read the value ${S(x)}.`, arrayViz(joined, { marks: { k }, highlight: [k] }), [['k', k], ['out', [...out]]]);
      const fresh = !out.includes(x);
      t.emit('search', 5, fresh ? `${S(x)} is not in out yet: it is new.` : `${S(x)} is already in out: skip the repeat.`, arrayViz(joined, { marks: { k }, highlight: [k] }), [['k', k]]);
      if (fresh) {
        out.push(x);
        t.emit('push', 6, `out is now [${out.join(', ')}].`, arrayViz(joined, { marks: { k }, highlight: [k] }), [['out', [...out]]]);
      }
    }
    out.sort((a, b) => a - b);
    t.emit('sort', 9, `Sorted into ascending order: [${out.join(', ')}].`, arrayViz(out), [['out', [...out]]]);
    t.emit('return', 10, `The union is [${out.join(', ')}].`, arrayViz(out, { settled: all(out.length) }), [['answer', [...out]]]);
    return out;
  },
};

export const unionSorted: AlgorithmDef<TwoLists, Out> = {
  id: 'union-sorted',
  title: 'Union of two sorted arrays',
  source: credit(713, 'Union of two sorted arrays', 100, 'union-of-two-sorted-arrays'),
  family: 'two-pointer',
  catalogueIds: ['t0713'],
  ...twoInput,
  optimalName: 'Merge with two pointers, skipping repeats',
  approaches: [unionBrute],
  listing: `function solve({ nums1, nums2 }) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < nums1.length || j < nums2.length) {
    let next;
    if (j >= nums2.length || (i < nums1.length && nums1[i] <= nums2[j])) {
      next = nums1[i];
      i++;
    } else {
      next = nums2[j];
      j++;
    }
    if (out.length === 0 || out[out.length - 1] !== next) {
      out.push(next);
    }
  }
  return out;
}`,
  syntaxLines: [10, 13, 16, 17, 19],
  notes: [
    unionFn,
    outNote(2, 'Creates out, the union built in ascending order.'),
    ptrNote(3, 'i', 'first'),
    ptrNote(4, 'j', 'second'),
    N(5, 'Keeps going while either list still has unread values.', 'Every value of both lists must be considered for the union.', 'The loop ends only when i and j have both reached the ends.', 'Two extra loops for the leftovers of each list do the same job.', 'Merging until both sources are drained.'),
    N(6, 'Declares next, the value this round will consider.', 'Both branches below set it, and the repeat check reads it.', 'let with no value; the if/else always assigns it.', 'Pushing inside each branch would duplicate the repeat check.', 'Choosing a value in branches, then using it once.'),
    N(7, 'Decides which list holds the smaller unread value.', 'Taking the smaller value each time keeps out in ascending order.', 'If the second list is used up, or the first has a value no bigger, take from the first.', 'Comparing with < instead of <= also works, since repeats are skipped anyway.', 'The merge step of merge sort.'),
    N(8, 'Takes the value at i from the first list.', 'It is the smallest value not yet read in either list.', 'A plain read of nums1[i].', 'Pushing it straight away would skip the repeat check below.', 'Reading from the chosen source in a merge.'),
    N(9, 'Moves i past the value just taken.', 'That value has been handled and must not be read again.', 'i grows by one; it never moves backwards.', 'Nothing simpler advances a pointer by one place.', 'Advancing one side of a two-pointer walk.'),
    N(11, 'Takes the value at j from the second list.', 'It is the smallest value not yet read in either list.', 'A plain read of nums2[j].', 'Pushing it straight away would skip the repeat check below.', 'Reading from the chosen source in a merge.'),
    N(12, 'Moves j past the value just taken.', 'That value has been handled and must not be read again.', 'j grows by one; it never moves backwards.', 'Nothing simpler advances a pointer by one place.', 'Advancing one side of a two-pointer walk.'),
    N(14, 'Checks whether next differs from the last value kept.', 'Values arrive in ascending order, so a repeat always equals the last one kept.', 'An empty out has no last value, so the first value is always kept.', 'A Set of kept values would work too, at O(n + m) extra memory.', 'De-duplicating a sorted stream.'),
    N(15, 'Appends next to the union.', 'It is new and no smaller than anything already in out.', 'push keeps out sorted because values arrive in order.', 'Nothing simpler adds one value to the end of a list.', 'Writing the output of a merge.'),
    N(18, 'Returns the union in ascending order.', 'Every value of either list is in out exactly once, sorted.', 'out was built in order, so it needs no sort.', 'Returning out.length gives only the size of the union.', 'The end of a merge.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Each step moves i or j forward once, so there are n + m steps; besides the answer only two indices are stored.' },
  run(input, t) {
    const { nums1, nums2 } = input;
    const n1 = nums1.length;
    const n2 = nums2.length;
    const out: number[] = [];
    let i = 0;
    let j = 0;
    t.emit('out', 2, 'out starts empty; values will be added in ascending order.', twoPic(input, null, null), [['out', []]]);
    t.emit('i', 3, 'i = 0: the first unread value of the first list.', twoPic(input, i, null), [['i', i]]);
    t.emit('j', 4, 'j = 0: the first unread value of the second list.', twoPic(input, i, j), [['i', i], ['j', j]]);
    for (;;) {
      const more = i < n1 || j < n2;
      t.emit('loop', 5, more ? `Values remain to read: i = ${S(i)}, j = ${S(j)}.` : 'Both lists are fully read.', twoPic(input, i, j), [['i', i], ['j', j]]);
      if (!more) break;
      t.emit('next', 6, 'next will hold the smaller unread value.', twoPic(input, i, j), [['i', i], ['j', j]]);
      const a = nums1[i] ?? 0;
      const b = nums2[j] ?? 0;
      const fromFirst = j >= n2 || (i < n1 && a <= b);
      const why = j >= n2 ? 'The second list is used up, so take from the first.' : i >= n1 ? 'The first list is used up, so take from the second.' : fromFirst ? `${S(a)} ≤ ${S(b)}: the first list's value comes first.` : `${S(b)} < ${S(a)}: the second list's value comes first.`;
      const both = [...(i < n1 ? [i] : []), ...(j < n2 ? [n1 + j] : [])];
      t.emit('pick', 7, why, twoPic(input, i, j, both), [['i', i], ['j', j]]);
      let next: number;
      if (fromFirst) {
        next = a;
        t.emit('take1', 8, `next = ${S(next)}, from the first list.`, twoPic(input, i, j, [i]), [['next', next]]);
        i++;
        t.emit('adv1', 9, `i moves on to ${S(i)}.`, twoPic(input, i, j), [['i', i]]);
      } else {
        next = b;
        t.emit('take2', 11, `next = ${S(next)}, from the second list.`, twoPic(input, i, j, [n1 + j]), [['next', next]]);
        j++;
        t.emit('adv2', 12, `j moves on to ${S(j)}.`, twoPic(input, i, j), [['j', j]]);
      }
      const last = out[out.length - 1];
      const add = out.length === 0 || last !== next;
      const said = add ? (out.length === 0 ? `out is empty, so ${S(next)} is new.` : `${S(next)} differs from the last kept value ${S(last)}: it is new.`) : `${S(next)} equals the last kept value: skip the repeat.`;
      t.emit('test', 14, said, twoPic(input, i, j), [['next', next], ['out', [...out]]]);
      if (add) {
        out.push(next);
        t.emit('push', 15, `out is now [${out.join(', ')}].`, twoPic(input, i, j), [['out', [...out]]]);
      }
    }
    t.emit('return', 18, `The union is [${out.join(', ')}].`, arrayViz(out, { settled: all(out.length) }), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums1, nums2 }) {
    return [...new Set([...nums1, ...nums2])].sort((x, y) => x - y);
  },
  format: fmt,
  teaching: {
    statement: 'Given two lists of whole numbers, each sorted in non-decreasing order and possibly with repeats, return their union: every value that appears in at least one list, each exactly once, in ascending order.',
    inputFormat: 'Two non-empty lists, nums1 and nums2, each sorted in non-decreasing order. Repeats are allowed.',
    outputFormat: 'The distinct values found in either list, in ascending order.',
    intuition: 'Both lists are already sorted, so walk them together like the merge step of merge sort: always take the smaller front value. Values then arrive in order, and a repeat can only ever equal the last value kept.',
    bruteForce: 'Join the lists, keep each value only if the output does not contain it yet, then sort: O((n + m)²) time for the searches plus a sort, and O(n + m) memory.',
    optimal: 'Two pointers, one per list; take the smaller front value, and append it only if it differs from the last value appended. O(n + m) time, no extra memory besides the answer.',
    edgeCases: ['One list has a single value → the union is that value plus the other list\'s distinct values.', 'No values in common → every distinct value of both lists, interleaved in order.', 'Lists made of negative numbers → the same walk, nothing special.', 'Repeats inside one list (4, 4, 4) → kept once.'],
    mistakes: ['Forgetting the leftovers once one list runs out, which drops the tail of the other list.', 'Checking for repeats only within one list, so a value present in both lists is added twice.', 'Reading nums1[i] after i has passed the end, which compares with undefined.'],
    hints: ['If you always take the smaller of the two front values, in what order do values come out?', 'Once values come out in order, where can a repeat of the current value be?'],
    interview: 'Ask whether the result should keep repeats (a multiset union) or list each value once; here each value appears once. Then mention that the walk is the merge step of merge sort.',
  },
  examples: [
    { name: 'Overlapping lists with repeats', raw: { nums1: '1, 1, 2, 4', nums2: '2, 3, 4, 6, 6' }, why: 'Repeats inside a list and values shared by both lists are each kept once.' },
    { name: 'No overlap, negatives first', raw: { nums1: '-5, -3', nums2: '1, 2' }, why: 'The first list runs out, and the rest comes from the second list.' },
    { name: 'One value each, equal', raw: { nums1: '7', nums2: '7' }, why: 'The smallest input; the shared value appears once.' },
    { name: 'Second list ends first', raw: { nums1: '0, 5, 9', nums2: '-1, 0' }, why: 'Once the second list is used up, the remaining values come from the first.' },
  ],
  generate: genTwo,
};

// ───────────────────────────── Intersection ─────────────────────────────

const interFn: LineNote = N(1, 'Declares solve, which returns the values common to both lists, repeats included.', 'The playground and the tests call solve with both parsed lists.', 'The input object is destructured into nums1 and nums2; neither is changed.', 'Returning only distinct common values is a different, simpler task.', 'Matching two sorted sources: shared tags, common IDs, overlapping bookings.');

const interBrute: Approach<TwoLists, Out> = {
  key: 'brute',
  name: 'Pair each value with an unused match',
  idea: 'For every value of the first list, scan the second list for an equal value that has not been paired yet, and mark it used. Correct with repeats, but each scan can cover the whole second list: O(n × m), plus a used-flag per value.',
  listing: `function solve({ nums1, nums2 }) {
  const used = new Array(nums2.length).fill(false);
  const out = [];
  for (let i = 0; i < nums1.length; i++) {
    for (let j = 0; j < nums2.length; j++) {
      if (!used[j] && nums1[i] === nums2[j]) {
        out.push(nums1[i]);
        used[j] = true;
        break;
      }
    }
  }
  return out;
}`,
  syntaxLines: [10, 11, 12, 14],
  notes: [
    interFn,
    N(2, 'Creates one used flag per value of the second list.', 'A value of the second list may be paired with only one value of the first.', 'new Array(m).fill(false) starts every flag as unused.', 'Removing matched values from a copy of nums2 also works, but each removal shifts the rest.', 'Matching items one-to-one between two lists.'),
    outNote(3, 'Creates out, the common values found so far.'),
    N(4, 'Takes each value of the first list in turn.', 'Each might have a partner in the second list.', 'i runs from 0 up to the last index of nums1.', 'Starting from the shorter list makes fewer outer rounds.', 'Pairing every item of one list against another.'),
    N(5, 'Scans the second list for a partner.', 'A partner could be anywhere in the second list.', 'j runs over every index of nums2 until a pair is made.', 'Sortedness would let the scan stop early; the optimal walk uses it fully.', 'Searching one list for a match.'),
    N(6, 'Checks for an unused value equal to nums1[i].', 'Equal values pair up, and a used value is already taken by an earlier copy.', 'Both conditions must hold; the flag is checked first.', 'Without the used flag, one copy in nums2 would match many in nums1.', 'One-to-one matching with repeats.'),
    N(7, 'Adds the matched value to the answer.', 'A pair was made, so this copy is common to both lists.', 'push keeps out in the order of the first list, which is sorted.', 'Nothing simpler adds one value to the end of a list.', 'Recording a successful match.'),
    N(8, 'Marks the partner in the second list as used.', 'It must not be paired again with a later copy from the first list.', 'Sets the flag at index j to true.', 'Overwriting nums2[j] with a sentinel would change the input.', 'Consuming an item once it is matched.'),
    N(9, 'Stops scanning for this value of the first list.', 'One partner is enough; taking more would over-count.', 'break leaves only the inner loop; i then moves on.', 'Scanning on would risk pairing one value twice.', 'Early exit once a match is found.'),
    N(13, 'Returns the common values in ascending order.', 'Each value appears as many times as it does in the list that has fewer copies.', 'out follows the order of nums1, which is sorted.', 'Returning out.length gives only how many pairs there are.', 'The end of a pairing routine.'),
  ],
  complexity: { time: 'O(n × m)', space: 'O(m)', reason: 'Each of the n values may scan all m values of the second list; the used flags take m extra slots.' },
  run(input, t) {
    const { nums1, nums2 } = input;
    const n1 = nums1.length;
    const used = new Array<boolean>(nums2.length).fill(false);
    const out: number[] = [];
    const usedIdx = () => used.flatMap((u, k) => (u ? [n1 + k] : []));
    const pic = (i: number | null, j: number | null, hi: number[] = []) => {
      const v = twoPic(input, i, j, hi);
      return v.kind === 'array' ? { ...v, settled: usedIdx() } : v;
    };
    t.emit('used', 2, 'Every value of the second list starts unused.', pic(null, null), [['used', [...used]]]);
    t.emit('out', 3, 'out starts empty: no common value found yet.', pic(null, null), [['out', []]]);
    for (let i = 0; i < n1; i++) {
      const a = nums1[i] ?? 0;
      t.emit('take', 4, `Find a partner for ${S(a)} (first list, index ${S(i)}).`, pic(i, null, [i]), [['i', i]]);
      for (let j = 0; j < nums2.length; j++) {
        const b = nums2[j] ?? 0;
        t.emit('scan', 5, `j = ${S(j)}: look at ${S(b)} in the second list.`, pic(i, j, [i, n1 + j]), [['i', i], ['j', j]]);
        const hit = !used[j] && a === b;
        const said = used[j] ? `${S(b)} at index ${S(j)} is already paired.` : hit ? `${S(b)} equals ${S(a)} and is unused: a pair.` : `${S(b)} does not equal ${S(a)}.`;
        t.emit('test', 6, said, pic(i, j, [i, n1 + j]), [['i', i], ['j', j]]);
        if (hit) {
          out.push(a);
          t.emit('push', 7, `out is now [${out.join(', ')}].`, pic(i, j, [i, n1 + j]), [['out', [...out]]]);
          used[j] = true;
          t.emit('mark', 8, `Mark index ${S(j)} of the second list as used.`, pic(i, j, [i]), [['used', [...used]]]);
          t.emit('break', 9, `${S(a)} has its partner; stop scanning.`, pic(i, j), [['i', i]]);
          break;
        }
      }
    }
    t.emit('return', 13, `The intersection is [${out.join(', ')}].`, arrayViz(out, { settled: all(out.length) }), [['answer', [...out]]]);
    return out;
  },
};

export const intersectionSorted: AlgorithmDef<TwoLists, Out> = {
  id: 'intersection-sorted',
  title: 'Intersection of two sorted arrays',
  source: credit(706, 'Intersection of two sorted arrays', 101, 'intersection-of-two-sorted-arrays'),
  family: 'two-pointer',
  catalogueIds: ['t0706'],
  ...twoInput,
  optimalName: 'Walk both lists with two pointers',
  approaches: [interBrute],
  listing: `function solve({ nums1, nums2 }) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < nums1.length && j < nums2.length) {
    if (nums1[i] < nums2[j]) {
      i++;
    } else if (nums1[i] > nums2[j]) {
      j++;
    } else {
      out.push(nums1[i]);
      i++;
      j++;
    }
  }
  return out;
}`,
  syntaxLines: [10, 14, 15, 17],
  notes: [
    interFn,
    outNote(2, 'Creates out, the common values in ascending order.'),
    ptrNote(3, 'i', 'first'),
    ptrNote(4, 'j', 'second'),
    N(5, 'Keeps going while both lists still have unread values.', 'Once either list is used up, nothing left in the other can be common.', 'The && stops the loop as soon as one pointer reaches its end.', 'Running on with || would read past the end of one list.', 'Two-pointer walks that need both sides.'),
    N(6, 'Checks whether the first list\'s value is the smaller one.', 'A smaller value cannot appear later in the second list, which only grows.', 'Compares the two front values directly.', 'Binary-searching each value in the other list costs O(n log m).', 'Discarding the side that can no longer match.'),
    N(7, 'Moves i past a value with no partner.', 'Every unread value of the second list is bigger, so this one is not common.', 'i grows by one; j stays where it is.', 'Nothing simpler advances one pointer by one place.', 'Advancing the smaller side of a two-pointer walk.'),
    N(8, 'Otherwise checks whether the second list\'s value is the smaller one.', 'Then that value cannot appear later in the first list.', 'Reached only when nums1[i] is not below nums2[j].', 'Swapping the order of the two tests changes nothing.', 'Discarding the side that can no longer match.'),
    N(9, 'Moves j past a value with no partner.', 'Every unread value of the first list is bigger, so this one is not common.', 'j grows by one; i stays where it is.', 'Nothing simpler advances one pointer by one place.', 'Advancing the smaller side of a two-pointer walk.'),
    N(11, 'Adds the shared value to the answer.', 'Both front values are equal, so this copy is in both lists.', 'push keeps out sorted, because both lists are read in order.', 'Checking out for repeats here would give distinct values only, a different task.', 'Recording a match in a sorted merge.'),
    N(12, 'Moves i past the matched copy.', 'Each copy may be used in one pair only.', 'i grows by one, together with j on the next line.', 'Moving only one pointer would pair the same copy twice.', 'Consuming both sides of a match.'),
    N(13, 'Moves j past the matched copy.', 'Each copy may be used in one pair only.', 'j grows by one, matching the step taken by i.', 'Moving only one pointer would pair the same copy twice.', 'Consuming both sides of a match.'),
    N(16, 'Returns the common values in ascending order.', 'Each value appears as many times as it does in the list that has fewer copies.', 'out was built in order, so it needs no sort.', 'Returning out.length gives only how many pairs there are.', 'The end of a two-pointer match.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Every step moves i, j or both forward, so there are at most n + m steps; besides the answer only two indices are stored.' },
  run(input, t) {
    const { nums1, nums2 } = input;
    const n1 = nums1.length;
    const n2 = nums2.length;
    const out: number[] = [];
    let i = 0;
    let j = 0;
    t.emit('out', 2, 'out starts empty; common values will be added in order.', twoPic(input, null, null), [['out', []]]);
    t.emit('i', 3, 'i = 0: the first unread value of the first list.', twoPic(input, i, null), [['i', i]]);
    t.emit('j', 4, 'j = 0: the first unread value of the second list.', twoPic(input, i, j), [['i', i], ['j', j]]);
    for (;;) {
      const more = i < n1 && j < n2;
      t.emit('loop', 5, more ? `Compare ${S(nums1[i])} (i = ${S(i)}) with ${S(nums2[j])} (j = ${S(j)}).` : 'One list is used up, so nothing more can be common.', twoPic(input, i, j), [['i', i], ['j', j]]);
      if (!more) break;
      const a = nums1[i] ?? 0;
      const b = nums2[j] ?? 0;
      const hi = [i, n1 + j];
      t.emit('less', 6, a < b ? `${S(a)} < ${S(b)}: ${S(a)} cannot appear later in the second list.` : `${S(a)} is not below ${S(b)}.`, twoPic(input, i, j, hi), [['i', i], ['j', j]]);
      if (a < b) {
        i++;
        t.emit('adv1', 7, `i moves on to ${S(i)}.`, twoPic(input, i, j), [['i', i]]);
        continue;
      }
      t.emit('more', 8, a > b ? `${S(a)} > ${S(b)}: ${S(b)} cannot appear later in the first list.` : `${S(a)} equals ${S(b)}: a common value.`, twoPic(input, i, j, hi), [['i', i], ['j', j]]);
      if (a > b) {
        j++;
        t.emit('adv2', 9, `j moves on to ${S(j)}.`, twoPic(input, i, j), [['j', j]]);
        continue;
      }
      out.push(a);
      t.emit('push', 11, `out is now [${out.join(', ')}].`, twoPic(input, i, j, hi), [['out', [...out]]]);
      i++;
      t.emit('adv1', 12, `i moves on to ${S(i)}.`, twoPic(input, i, j), [['i', i]]);
      j++;
      t.emit('adv2', 13, `j moves on to ${S(j)}.`, twoPic(input, i, j), [['j', j]]);
    }
    t.emit('return', 16, `The intersection is [${out.join(', ')}].`, arrayViz(out, { settled: all(out.length) }), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums1, nums2 }) {
    // Count-based: each distinct value appears min(copies in nums1, copies in nums2) times.
    const res: number[] = [];
    for (const v of [...new Set(nums1)].sort((x, y) => x - y)) {
      const c = Math.min(nums1.filter((x) => x === v).length, nums2.filter((x) => x === v).length);
      for (let r = 0; r < c; r++) res.push(v);
    }
    return res;
  },
  format: fmt,
  teaching: {
    statement: 'Given two lists of whole numbers, each sorted in non-decreasing order, return the values they have in common, in ascending order. Repeats count: a value appears in the answer as many times as it appears in the list that has fewer copies of it.',
    inputFormat: 'Two non-empty lists, nums1 and nums2, each sorted in non-decreasing order. Repeats are allowed.',
    outputFormat: 'The common values in ascending order, repeats included; an empty list when nothing is shared.',
    intuition: 'Look at the two front values. If they differ, the smaller one can never meet its equal later, because the other list only grows, so drop it. If they are equal, that is a pair: record it and drop both.',
    bruteForce: 'For each value of the first list, scan the second list for an equal value that is not yet paired and mark it used: O(n × m) time and O(m) memory for the flags.',
    optimal: 'Two pointers: advance the side with the smaller value; on a tie, record the value and advance both. O(n + m) time, no extra memory besides the answer.',
    edgeCases: ['Nothing in common → an empty list.', 'A value repeated in both lists → kept as many times as the smaller count (two 4s and three 4s give two 4s).', 'Single-value lists → either that value or nothing.', 'Negative values → the same walk, nothing special.'],
    mistakes: ['Keeping only distinct values, which loses the repeats this task asks for.', 'Advancing only one pointer on a match, which pairs the same copy twice.', 'Looping until both lists end, which reads past the end of the shorter one.'],
    hints: ['If the front of the first list is smaller than the front of the second, can it still match anything?', 'When the two fronts are equal, how many copies does that pair use up from each list?'],
    interview: 'Ask whether repeats should be kept (as many as the smaller count) or collapsed; here they are kept. Mention that a hash map of counts handles unsorted input in O(n + m) with extra memory.',
  },
  examples: [
    { name: 'Repeats on both sides', raw: { nums1: '-2, 0, 0, 4, 4, 4, 9', nums2: '0, 4, 4, 5, 9' }, why: 'Two 4s in one list and three in the other give two 4s; both pointers take turns moving.' },
    { name: 'Nothing in common', raw: { nums1: '1, 3, 5', nums2: '2, 4, 6' }, why: 'The answer is an empty list.' },
    { name: 'One value each, equal', raw: { nums1: '8', nums2: '8' }, why: 'The smallest input; one pair.' },
    { name: 'One copy used up', raw: { nums1: '3, 3, 3', nums2: '3, 7' }, why: 'Only one 3 can be paired; the brute force meets a used value.' },
  ],
  generate: genTwo,
};
