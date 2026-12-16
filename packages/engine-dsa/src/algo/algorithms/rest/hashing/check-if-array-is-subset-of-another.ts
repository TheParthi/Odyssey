import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr1: number[];
  readonly arr2: number[];
}

const MAX_LEN = 8;
const HI = 1_000_000_000;

const header = solveNote(
  'returns true when every entry of arr1, copies counted, can be matched with its own entry of arr2',
  'arr1 (the candidate subset) and arr2 (the larger pool)',
  'A plain function fits: two lists go in and a yes/no answer comes out.',
  'Checking a shopping list against stock, or required skills against a candidate\'s list.',
);

function twoRows(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const width = Math.max(input.arr1.length, input.arr2.length);
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
  const row = (a: number[]): string[] => Array.from({ length: width }, (_, k) => (k < a.length ? S(a[k]) : ''));
  const top = Array.from({ length: width }, (_, k) => (k >= input.arr1.length ? ('plain' as const) : k === i ? ('on' as const) : k < i ? ('done' as const) : ('plain' as const)));
  const bottom = Array.from({ length: width }, (_, k) => (k >= input.arr2.length ? ('plain' as const) : k === j ? ('on' as const) : used[k] === true ? ('muted' as const) : ('plain' as const)));
  return gridViz([row(input.arr1), row(input.arr2)], {
    tones: [top, bottom],
    rowLabels: ['arr1', 'arr2'],
    colLabels: Array.from({ length: width }, (_, k) => S(k)),
    depsLabel: 'top: entries of arr1 already matched are shaded; bottom: entries of arr2 already used up are greyed',
  });
}

function stockPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const stock = v['stock'] instanceof Map ? (v['stock'] as Map<number, number>) : new Map<number, number>();
  if (typeof v['x'] === 'number') return hashViz(input.arr1, stock, null, S(v['x']), typeof v['left'] === 'number' ? v['left'] > 0 : null);
  if (typeof v['y'] === 'number') return hashViz(input.arr2, stock, null, S(v['y']), null);
  return hashViz(input.arr2, stock, null, null, null);
}

export const checkIfArrayIsSubsetOfAnother = problem<In, boolean>({
  id: 'check-if-array-is-subset-of-another',
  title: 'Check if Array is Subset of Another',
  source: restCredit(851, 'Check if Array is Subset of Another', [tufPage('check-if-array-is-subset-of-another', 'Check if Array is Subset of Another')]),
  family: 'hashing',
  catalogueIds: ['t0851'],
  fields: [
    { name: 'arr1', label: 'Candidate subset arr1', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to 10⁹, separated by commas.` },
    { name: 'arr2', label: 'Pool arr2', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to 10⁹, separated by commas.` },
  ],
  limits: `Each list 1–${S(MAX_LEN)} numbers from 1 to 10⁹. (The original allows 100,000 numbers per list; eight keeps every match visible.) Here each copy in arr1 needs its own copy in arr2.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr1'], 'arr1', { min: 1, max: MAX_LEN, lo: 1, hi: HI });
    if (!a.ok) return a;
    const b = intList(raw['arr2'], 'arr2', { min: 1, max: MAX_LEN, lo: 1, hi: HI });
    if (!b.ok) return b;
    return { ok: true, input: { arr1: a.input, arr2: b.input } };
  },
  oracle({ arr1, arr2 }) {
    const a = [...arr1].sort((x, y) => x - y);
    const b = [...arr2].sort((x, y) => x - y);
    let q = 0;
    for (const x of a) {
      while (q < b.length && (b[q] ?? 0) < x) q++;
      if (q >= b.length || b[q] !== x) return false;
      q++;
    }
    return true;
  },
  format: (o) => S(o),
  pic: twoRows,
  brute: {
    name: 'Find an unused match in arr2 for every entry',
    idea: 'For each entry of arr1, scan arr2 for an equal entry that has not been used yet, and mark it used. If some entry finds nothing, arr1 is not a subset. Marking keeps a single copy in arr2 from being matched twice. Each of n entries may scan all m, so about n · m work.',
    watch: ['used', 'i', 'j', 'match'],
    listing: `function solve({ arr1, arr2 }) {
  const used = new Array(arr2.length).fill(false);
  for (let i = 0; i < arr1.length; i++) {
    let match = -1;
    for (let j = 0; j < arr2.length; j++) {
      if (!used[j] && arr2[j] === arr1[i]) {
        match = j;
        break;
      }
    }
    if (match === -1) {
      return false;
    }
    used[match] = true;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates one "already used" flag per entry of arr2.', 'A copy in arr2 may back only one copy in arr1.', 'An array of m false values, one per index of arr2.', 'Deleting matched entries from a copy of arr2 works too, but shifts indices.', 'Marking items as consumed during matching.'),
      N(3, 'Picks the next entry of arr1 to match, by index i.', 'Every entry of arr1 needs its own partner in arr2.', 'i runs from 0 to the last index of arr1.', 'Any order works; front to back is the plainest.', 'The outer loop of a matching search.'),
      N(4, 'Records that no partner has been found yet.', 'After the scan, -1 means arr2 has no free copy of this value.', 'match holds an index of arr2, or -1 for none.', 'A boolean flag would also work but would lose which index matched.', 'A sentinel for "not found".'),
      N(5, 'Scans arr2 with index j.', 'A free equal entry may sit anywhere in arr2.', 'j runs from 0 to the last index, unless a break stops it.', 'Sorting arr2 first would allow a faster search.', 'The inner loop of a linear search.'),
      N(6, 'Checks that arr2[j] is free and equal to the entry being matched.', 'Only an unused equal copy can serve as the partner.', '!used[j] is tested first; && only compares values when the copy is free.', 'Testing equality first gives the same result.', 'Searching for an item that is both equal and still available.'),
      N(7, 'Remembers where the partner was found.', 'The copy at j will be marked used after the scan.', 'match takes the index j.', 'Marking used[j] right here would also work.', 'Saving the position of a search hit.'),
      N(8, 'Stops scanning arr2.', 'One free partner is all this entry needs.', 'break leaves the inner loop only.', 'Scanning on would risk nothing but time.', 'Ending a search at the first hit.'),
      N(11, 'Checks whether the scan found no free partner.', 'Without one, this copy of the value cannot be covered.', 'match is still -1 only when nothing was found.', 'Checking j === arr2.length would be harder to read.', 'Acting on a failed search.'),
      N(12, 'Answers false at once.', 'One uncovered entry is enough to rule out a subset.', 'The function stops; later entries are never looked at.', 'Counting all failures would only waste time.', 'Exiting early on the first counterexample.'),
      N(14, 'Marks the partner in arr2 as used.', 'It must not be matched again by a later copy of the same value.', 'Sets the flag at index match to true.', 'Without marking, [5, 5] would wrongly fit inside [5].', 'Consuming a matched item.'),
      N(16, 'Answers true: every entry found its own partner.', 'The loop finished without a failure.', 'Reached only after all of arr1 was matched.', 'Returning the matching itself answers a richer question.', 'The end of a successful matching.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(m)', reason: 'Each of the n entries of arr1 may scan all m entries of arr2; the used flags take m slots.' },
  },
  optimal: {
    name: 'Count arr2 in a map, then spend the counts',
    idea: 'Count how many copies of each value arr2 holds. Then walk arr1 and take one copy of each entry from those counts; if a value has none left, arr1 is not a subset. Each step is a constant-time map lookup, so the work is one pass over each list.',
    watch: ['stock', 'y', 'x', 'left'],
    pic: stockPic,
    listing: `function solve({ arr1, arr2 }) {
  const stock = new Map();
  for (const y of arr2) {
    stock.set(y, (stock.get(y) || 0) + 1);
  }
  for (const x of arr1) {
    const left = stock.get(x) || 0;
    if (left === 0) {
      return false;
    }
    stock.set(x, left - 1);
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to copies available in arr2.', 'Counts, not just presence, are needed because copies in arr1 must each be covered.', 'new Map() keyed by the numbers.', 'A Set would answer presence only and would accept [5, 5] inside [5].', 'Building a frequency table of the pool.'),
      N(3, 'Takes each entry of arr2 in turn.', 'Every copy in the pool adds to the stock.', 'for...of walks arr2 from the front.', 'An index loop is equivalent; the index is unused.', 'The counting pass over the pool.'),
      N(4, 'Adds one copy of this value to the stock.', 'After the loop each value maps to its number of copies in arr2.', 'get returns undefined for a new value; || 0 starts it at zero.', 'Checking has first is longer but equivalent.', 'Incrementing a counter in a map.'),
      N(6, 'Takes each entry of arr1 in turn.', 'Each needs one copy from the stock.', 'for...of walks arr1 from the front.', 'Counting arr1 too and comparing the two maps also works.', 'Spending from a frequency table.'),
      N(7, 'Reads how many copies of this value are still available.', 'Zero means the pool has run out of this value.', 'get returns undefined for a value never in arr2; || 0 turns that into 0.', 'stock.get(x) ?? 0 says the same thing.', 'Looking up a remaining count.'),
      N(8, 'Checks whether no copy is left.', 'This entry of arr1 cannot be covered.', 'A single comparison with 0.', 'Letting counts go negative and checking at the end works but stops later.', 'Detecting an exhausted resource.'),
      N(9, 'Answers false at once.', 'One uncovered entry rules out a subset.', 'The function stops; the rest of arr1 is skipped.', 'Collecting every missing value would answer a different question.', 'Exiting early on the first counterexample.'),
      N(11, 'Takes one copy of the value out of the stock.', 'A later copy of the same value in arr1 needs a different copy.', 'Stores the count minus one.', 'Deleting the key at zero keeps the map small but changes nothing else.', 'Consuming one unit from a counter.'),
      N(13, 'Answers true: every entry of arr1 was covered.', 'The loop finished with no shortage.', 'Reached only after all of arr1 was paid for.', 'Returning the leftover stock would answer a richer question.', 'The end of a counting check.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(D)', reason: 'One pass over arr2 builds the counts and one pass over arr1 spends them, each step a constant-time map operation; the map holds D distinct values of arr2.' },
  },
  teaching: {
    statement: 'Given two lists of positive integers, decide whether arr1 is a subset of arr2: every entry of arr1 must be found in arr2. In this version copies count, so a value that appears twice in arr1 must appear at least twice in arr2. Extra entries in arr2 are fine and order does not matter.',
    inputFormat: 'arr1: the list to check. arr2: the pool to check it against. Both hold positive whole numbers, repeats allowed.',
    outputFormat: 'true if every entry of arr1 (with its copies) is covered by arr2, otherwise false.',
    intuition: 'Think of arr2 as stock on a shelf and arr1 as an order. Count the stock once; then fill the order item by item, taking one unit each time. The order fails the moment an item is out of stock.',
    bruteForce: 'For each entry of arr1, scan arr2 for an unused equal entry and mark it used; fail if none: O(n · m) time.',
    optimal: 'Count arr2\'s values in a map, then walk arr1 taking one from each count; fail on a zero: O(n + m) time, O(D) memory.',
    edgeCases: ['Both lists a single number: true only when the two are equal.', 'arr1 longer than arr2 can never fit once copies count.', 'A value repeated in arr1 more often than in arr2 → false, even though the value is present.', 'Values up to 10⁹: only compared, never added, so nothing overflows.'],
    mistakes: ['Using a set of arr2, which ignores copies and accepts [5, 5] inside [5].', 'Checking the wrong direction (arr2 inside arr1).', 'Forgetting to use up a copy once it is matched.'],
    hints: ['If arr1 contains 7 twice, what must be true about arr2?', 'How can you know in constant time how many copies of a value arr2 still has?'],
    interview: 'Ask first whether duplicates must be matched copy for copy; if not, a set of arr2 is enough. Mention the sort + two-pointer alternative, which needs no extra map when sorting in place is allowed.',
  },
  examples: [
    { name: 'Fits, copies included', raw: { arr1: '3, 7, 3', arr2: '7, 3, 9, 3' }, why: 'arr2 has 7 once and 3 twice, enough for every entry of arr1.' },
    { name: 'Not enough copies', raw: { arr1: '5, 5', arr2: '5, 1' }, why: '5 is present, but only once; the second 5 in arr1 has no partner.' },
    { name: 'Single numbers', raw: { arr1: '1000000000', arr2: '1000000000' }, why: 'The smallest lists, with the largest value allowed: equal, so true.' },
    { name: 'Missing at once', raw: { arr1: '4, 8', arr2: '1, 2, 3' }, why: 'The first entry already has no match, so the answer is false right away.' },
  ],
  generate(rand) {
    const span = rand() < 0.6 ? 5 : HI;
    const pool = Array.from({ length: randInt(rand, 1, MAX_LEN) }, () => randInt(rand, 1, span));
    const n = randInt(rand, 1, MAX_LEN);
    const arr1 = Array.from({ length: n }, () => (rand() < 0.7 ? (pool[randInt(rand, 0, pool.length - 1)] ?? 1) : randInt(rand, 1, span)));
    return { arr1: arr1.join(', '), arr2: pool.join(', ') };
  },
});
