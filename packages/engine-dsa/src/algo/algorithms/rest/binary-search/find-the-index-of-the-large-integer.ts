import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX = 12;

const header = solveNote(
  'returns the index of the one entry that is larger than all the others, asking only the ArrayReader',
  'arr (the hidden array, used only to build the reader)',
  'A plain function drives the search; the ArrayReader class stands in for the API the platform would hand you.',
  'Finding one odd item with a balance scale: a heavier coin, a faulty batch, a slow server among equals.',
);

/** Notes for the ArrayReader class, which is the same in both listings; `c` is the line of `class ArrayReader {`. */
function readerNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares ArrayReader, the stand-in for the hidden array API.', 'The real problem never lets you index the array; only the reader may look at it.', 'The class is defined when the listing loads, before solve runs.', 'A closure holding the array would hide it just as well as a class.', 'Simulating an API whose data the caller must not touch.'),
    N(c + 1, 'Builds a reader around the hidden array.', 'Both reader methods need the array, so the object keeps it.', 'The constructor runs once, when solve says new ArrayReader(arr).', 'Passing the array to every call would let solve peek at it.', 'Wrapping hidden data behind a small interface.'),
    N(c + 2, 'Stores the hidden array inside the reader.', 'length and compareSub read it; solve itself never does.', 'A plain field assignment on the new object.', 'Copying the array first is not needed; nobody changes it.', 'Keeping the private state of a simulated API.'),
    N(c + 4, 'Declares length, which reports how many entries the array has.', 'The search needs the last index without looking at any value.', 'It takes no arguments and returns one number.', 'A length field would do the same; the real API exposes a method.', 'Size queries on a hidden collection.'),
    N(c + 5, 'Returns the number of entries.', 'Knowing the size is allowed; only the values are hidden.', 'this.arr.length is read and handed back.', 'Caching it in the constructor would save nothing here.', 'Answering a size query.'),
    N(c + 7, 'Declares compareSub, the balance scale: it weighs arr[l..r] against arr[x..y].', 'This is the only way the caller learns anything about the values.', 'It returns 1 if the left range has the larger total, -1 if the right one does, 0 if they tie.', 'Returning the two totals would reveal values; the real API only says which side is heavier.', 'A comparison oracle, like a two-pan balance.'),
    N(c + 8, 'Starts the total of the left range at 0.', 'The left pan has to be weighed before it can be compared.', 'left grows by one entry per pass of the next loop.', 'A prefix-sum table would answer in O(1) per call but is hidden-API detail.', 'Summing a range before comparing it.'),
    N(c + 9, 'Walks the left range from index l to index r.', 'Every entry in the range adds to the left pan.', 'k runs over the inclusive range l..r.', 'arr.slice(l, r + 1).reduce would do the same in one line.', 'Visiting each index of an inclusive range.'),
    N(c + 10, 'Adds the entry at k to the left total.', 'The left pan holds the sum of its range.', 'this.arr[k] is added to left.', 'Counting entries instead of adding them would lose the weight.', 'Accumulating a running sum.'),
    N(c + 12, 'Starts the total of the right range at 0.', 'The right pan is weighed the same way as the left one.', 'right grows by one entry per pass of the next loop.', 'Reusing left with a sign flip works but reads less clearly.', 'Summing a second range for comparison.'),
    N(c + 13, 'Walks the right range from index x to index y.', 'Every entry in that range adds to the right pan.', 'k runs over the inclusive range x..y.', 'A shared helper for both ranges would shorten the class.', 'Visiting each index of an inclusive range.'),
    N(c + 14, 'Adds the entry at k to the right total.', 'The right pan holds the sum of its range.', 'this.arr[k] is added to right.', 'Subtracting from left instead would give one signed total.', 'Accumulating a running sum.'),
    N(c + 16, 'Checks whether the left pan is heavier.', 'The answer of the scale is decided by the two totals.', 'A strict comparison of the two sums.', 'Math.sign(left - right) gives all three answers in one expression.', 'Turning two totals into a three-way verdict.'),
    N(c + 17, 'Reports that the left range weighs more.', 'With all other entries equal, the large one must be on the heavier side.', 'Returns the number 1.', 'Returning true would lose the tie case.', 'The "greater" result of a comparison.'),
    N(c + 19, 'Checks whether the right pan is heavier.', 'If the left is not heavier, the right one may be, or they tie.', 'A strict comparison the other way round.', 'An else branch would also work but hides the tie case.', 'The second test of a three-way comparison.'),
    N(c + 20, 'Reports that the right range weighs more.', 'The large entry sits somewhere in the right range.', 'Returns the number -1.', 'Any negative number would do; -1 is the usual convention.', 'The "less" result of a comparison.'),
    N(c + 22, 'Reports a tie between the two ranges.', 'Equal totals over equal-sized ranges mean the large entry is in neither.', 'Returns 0 when no strict test fired.', 'Throwing here would make ties look like errors, but they carry information.', 'The "equal" result of a comparison.'),
  ];
}

const READER = `class ArrayReader {
  constructor(arr) {
    this.arr = arr;
  }
  length() {
    return this.arr.length;
  }
  compareSub(l, r, x, y) {
    let left = 0;
    for (let k = l; k <= r; k++) {
      left += this.arr[k];
    }
    let right = 0;
    for (let k = x; k <= y; k++) {
      right += this.arr[k];
    }
    if (left > right) {
      return 1;
    }
    if (left < right) {
      return -1;
    }
    return 0;
  }
}`;

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function picture(v: Vars, input: In): Viz {
  const n = input.arr.length;
  const inside = (p: number | null): p is number => p !== null && p >= 0 && p < n;
  const marks: Record<string, number> = {};
  const highlight: number[] = [];
  const l = at(v['l']);
  const r = at(v['r']);
  const x = at(v['x']);
  const y = at(v['y']);
  if (inside(l) && inside(r)) for (let k = l; k <= r; k++) highlight.push(k);
  if (inside(x) && inside(y)) for (let k = x; k <= y; k++) highlight.push(k);
  const lo = at(v['lo']);
  const hi = at(v['hi']);
  if (inside(lo)) marks['lo'] = lo;
  if (inside(hi)) marks['hi'] = hi;
  const i = at(v['i']);
  if (inside(i)) marks['i'] = i;
  return arrayViz(input.arr, { marks, highlight, range: inside(lo) && inside(hi) && lo <= hi ? [lo, hi] : null });
}

export const findTheIndexOfTheLargeInteger = problem<In, number>({
  id: 'find-the-index-of-the-large-integer',
  title: 'Find the Index of the Large Integer',
  source: restCredit(540, 'Find the Index of the Large Integer', [
    tufPage('find-the-index-of-the-large-integer', 'Find the Index of the Large Integer'),
    doocs(1533, 'Find the Index of the Large Integer'),
    leetcode('find-the-index-of-the-large-integer', 1533, 'Find the Index of the Large Integer'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0540'],
  fields: [{ name: 'arr', label: 'Hidden array', hint: '2 to 12 whole numbers from 1 to 100. All equal except one, which is larger. Your code may only reach it through the ArrayReader.' }],
  limits: '2–12 entries, each 1–100, all equal but one larger entry. (The original allows up to 500,000 entries and at most 20 calls to compareSub; twelve keeps every weighing visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 2, max: MAX, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const top = Math.max(...a.input);
    const tops = a.input.filter((x) => x === top).length;
    const rest = new Set(a.input.filter((x) => x !== top));
    if (tops !== 1 || rest.size !== 1) return err('arr', 'Every entry must be the same number except exactly one, which must be larger than the rest.');
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    let best = 0;
    arr.forEach((x, k) => {
      if (x > (arr[best] ?? 0)) best = k;
    });
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Weigh each entry against entry 0',
    idea: 'Put entry 0 on one pan and entry i on the other, for i = 1, 2, … . While they balance, both are ordinary. The first time entry i is heavier, i is the answer; if entry 0 is ever heavier, entry 0 is the answer. Up to n - 1 weighings.',
    watch: ['n', 'i', 'cmp', 'l', 'r', 'x', 'y', 'k', 'left', 'right', 'this.arr'],
    listing: `function solve({ arr }) {
  const reader = new ArrayReader(arr);
  const n = reader.length();
  let i = 1;
  let cmp = reader.compareSub(1, 1, 0, 0);
  while (cmp === 0 && i < n - 1) {
    i++;
    cmp = reader.compareSub(i, i, 0, 0);
  }
  if (cmp > 0) {
    return i;
  }
  return 0;
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden array.', 'On the platform the reader is handed to you; here this object plays that part.', 'new runs the ArrayReader constructor with the array.', 'Reading arr directly would break the rules of the problem.', 'Setting up a simulated API before using it.'),
      N(3, 'Asks the reader how many entries there are, n.', 'The loop must stop before running off the end of the array.', 'reader.length() returns the size without showing any value.', 'Using arr.length would peek behind the API.', 'Size queries before a scan.'),
      N(4, 'Starts i at 1, the first entry to weigh against entry 0.', 'Entry 0 is the reference weight on the other pan.', 'i is the index on the left pan.', 'Comparing neighbours i and i + 1 also works, with the same count of calls.', 'Starting a linear scan after a reference item.'),
      N(5, 'Weighs entry 1 against entry 0.', 'The first weighing decides whether the scan needs to continue.', 'compareSub(1, 1, 0, 0) compares two single-entry ranges.', 'Putting the call in the while condition would run it twice per pass for the record.', 'Priming a loop with its first measurement.'),
      N(6, 'Keeps going while the pans balance and entries remain.', 'A tie means entry i is ordinary, so the large one is further on.', 'Both conditions are tested before each pass, joined with &&.', 'Looping to n without the tie test would ignore what the scale said.', 'Scanning until a measurement differs.'),
      N(7, 'Moves on to the next entry, i.', 'Entry i balanced with entry 0, so it is not the large one.', 'i grows by one, to the next index.', 'Skipping two at a time would need a different weighing.', 'Advancing a linear scan.'),
      N(8, 'Weighs the new entry i against entry 0.', 'Each new weighing tests one more candidate.', 'compareSub(i, i, 0, 0) again with the new i.', 'Weighing against entry i - 1 would work just as well.', 'Taking the next measurement in a scan.'),
      N(10, 'Checks whether entry i was the heavier pan.', 'The loop stopped on an unbalanced scale; this says which side was heavy.', 'cmp is 1 when the left pan, entry i, weighs more.', 'Testing cmp === 1 is the same here.', 'Reading the verdict of the last comparison.'),
      N(11, 'Returns i, the heavier entry.', 'All entries before i balanced with entry 0, and i outweighed it.', 'The loop index is the answer.', 'Returning i + 1 would be a one-based answer, which the problem does not use.', 'Ending a scan at the first hit.'),
      N(13, 'Returns 0: entry 0 itself is the large one.', 'Entry 0 outweighed entry 1, which can only happen if entry 0 is large.', 'The reference entry is the answer.', 'Weighing entry 0 against entry 2 to double-check would waste a call.', 'The case where the reference item is the odd one.'),
      ...readerNotes(15),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Up to n - 1 calls to compareSub, each weighing single entries here (O(1) inside the simulation); on the real API every call counts, and n - 1 calls is far over the limit of 20.' },
  },
  optimal: {
    name: 'Split the range into two equal pans',
    idea: 'Keep a range lo..hi that holds the large entry. Weigh its first half against its last half, two pans of the same size; if the length is odd, the middle entry stays off the scale. A tie means the middle entry is the large one; otherwise keep the heavier half. The range halves on every weighing, so about log₂ n calls are enough.',
    watch: ['lo', 'hi', 'half', 'cmp', 'l', 'r', 'x', 'y', 'k', 'left', 'right', 'this.arr'],
    listing: `function solve({ arr }) {
  const reader = new ArrayReader(arr);
  let lo = 0;
  let hi = reader.length() - 1;
  while (lo < hi) {
    const half = Math.floor((hi - lo + 1) / 2);
    const cmp = reader.compareSub(lo, lo + half - 1, hi - half + 1, hi);
    if (cmp === 0) {
      return lo + half;
    }
    if (cmp > 0) {
      hi = lo + half - 1;
    } else {
      lo = hi - half + 1;
    }
  }
  return lo;
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden array.', 'On the platform the reader is handed to you; here this object plays that part.', 'new runs the ArrayReader constructor with the array.', 'Reading arr directly would break the rules of the problem.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts the search range at index 0, lo.', 'At first the large entry could be anywhere.', 'lo is the left end of the range still in play.', 'A half-open range [lo, hi) also works with adjusted arithmetic.', 'Opening a binary search over indexes.'),
      N(4, 'Sets hi to the last index, using the reader\'s length.', 'The range must cover the whole array at the start.', 'reader.length() - 1 is the last valid index.', 'Using arr.length would peek behind the API.', 'Closing the right end of a binary search range.'),
      N(5, 'Keeps weighing while more than one entry is in play.', 'Once lo meets hi, that single entry must be the large one.', 'lo < hi is tested before each weighing.', 'Looping while hi - lo > 1 needs an extra weighing at the end.', 'The main loop of a halving search.'),
      N(6, 'Works out the size of each pan, half.', 'Both pans must hold the same number of entries for the totals to be fair.', 'Half the range length, rounded down; an odd length leaves the middle entry out.', 'Weighing unequal halves would make the totals meaningless.', 'Splitting a range into two equal parts plus a possible middle.'),
      N(7, 'Weighs the first half of the range against the last half.', 'The heavier side holds the large entry; a tie clears both sides.', 'Left pan lo..lo + half - 1, right pan hi - half + 1..hi.', 'Splitting into three pans (ternary search) can use even fewer calls, at more arithmetic.', 'One comparison that rules out about half of the candidates.'),
      N(8, 'Checks whether the two pans balanced.', 'Equal pans can only happen when the large entry was left off the scale.', 'cmp is 0 on a tie.', 'Ignoring the tie and recursing would never find the middle entry.', 'Handling the odd-length case of a halving search.'),
      N(9, 'Returns the middle entry, which was left off the scale.', 'Both pans balanced, so the large entry is the one that was not weighed.', 'lo + half is the index between the two pans.', 'Weighing the middle against a neighbour would cost one more call.', 'Reading the answer from a tie.'),
      N(11, 'Checks whether the left pan was heavier.', 'The heavier side is the side to keep.', 'cmp is 1 when the first half weighs more.', 'Testing cmp === 1 says the same here.', 'Choosing which half survives.'),
      N(12, 'Keeps only the left half, by moving hi.', 'The large entry is among lo..lo + half - 1.', 'hi becomes the last index of the left pan.', 'Moving lo instead would keep the wrong half.', 'Shrinking a binary search range from the right.'),
      N(14, 'Keeps only the right half, by moving lo.', 'The right pan was heavier, so the large entry is in hi - half + 1..hi.', 'lo becomes the first index of the right pan.', 'Setting lo = lo + half would keep the middle entry too, which is fine only for even lengths.', 'Shrinking a binary search range from the left.'),
      N(17, 'Returns lo, the only entry still in play.', 'Every weighing kept the side with the large entry, so the last one left is it.', 'lo equals hi when the loop ends.', 'Returning hi gives the same index.', 'The end of a halving search.'),
      ...readerNotes(19),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'About log₂ n calls to compareSub, since every call halves the range. Each call counts as one step on the real API (inside this simulation a call also sums its ranges, which the platform does for you).' },
  },
  teaching: {
    statement: 'An array is hidden behind an ArrayReader. Every entry has the same value except one, which is larger. You may ask reader.length() for the size, and reader.compareSub(l, r, x, y), which compares the total of arr[l..r] with the total of arr[x..y] and returns 1 if the first is larger, -1 if the second is larger and 0 if they are equal. Return the index of the large entry, using as few compareSub calls as you can (the platform allows 20).',
    inputFormat: 'arr: the hidden array (used only to build the reader), all entries equal except one larger entry.',
    outputFormat: 'One whole number: the zero-based index of the large entry.',
    intuition: 'Think of a balance scale and a pile of identical coins with one heavier coin. Put the same number of coins on each pan: the heavier pan contains the odd coin, and if the pans balance, the odd coin is the one you held back. Each weighing throws away about half the coins.',
    bruteForce: 'Weigh every entry against entry 0 until the scale tips: up to n - 1 calls, O(n) calls in all.',
    optimal: 'Halve the range with each weighing, putting two equal halves on the pans and leaving the middle entry out when the length is odd: about log₂ n calls, O(1) extra memory.',
    edgeCases: ['Two entries → one weighing decides it.', 'The large entry is at index 0 → the very first weighing tips towards entry 0.', 'Odd range length with the large entry exactly in the middle → the pans balance and the middle is the answer.', 'Very long arrays (up to 500,000) → n - 1 calls is far too many; only a halving search fits in 20 calls.'],
    mistakes: ['Comparing halves of different sizes when the length is odd, so the totals do not mean anything.', 'Forgetting the tie case and never checking the entry left off the scale.', 'Off-by-one errors when moving lo to the start of the right pan (hi - half + 1, not lo + half).'],
    hints: ['If two ranges of the same length have the same total, what does that tell you about the large entry?', 'How many entries can you rule out with a single weighing?'],
    interview: 'Say the balance-scale picture out loud, then explain why the pans must be the same size. Count the calls: log₂(500,000) is about 19, which is why the limit is 20. Mention ternary splitting as a follow-up that cuts the calls further.',
  },
  examples: [
    { name: 'Even length, large entry on the right', raw: { arr: '5, 5, 5, 5, 5, 9, 5, 5' }, why: 'The right half weighs more, then the left quarter, then a single entry: three weighings find index 5, where the scan needs five.' },
    { name: 'Odd length, large entry in the middle', raw: { arr: '7, 7, 7, 12, 7, 7, 7' }, why: 'The first weighing balances 0..2 against 4..6, so the entry held back, index 3, is the answer.' },
    { name: 'Two entries, the first is large', raw: { arr: '40, 3' }, why: 'Smallest input: one weighing, and the left pan (index 0) is heavier.' },
    { name: 'Large entry at the very end', raw: { arr: '2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3' }, why: 'Twelve entries and the scan needs eleven weighings; halving needs four.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX);
    const base = randInt(rand, 1, 99);
    const big = randInt(rand, base + 1, 100);
    const where = randInt(rand, 0, n - 1);
    return { arr: Array.from({ length: n }, (_, k) => (k === where ? big : base)).join(', ') };
  },
});
