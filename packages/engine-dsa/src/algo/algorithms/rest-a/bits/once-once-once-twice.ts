import type { Parsed, Viz } from '../../../types.js';
import { N, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns [the value seen once, the value seen twice] from a list where every other value appears three times',
  'nums',
  'A plain function; the bit tricks need only a few integer variables.',
  'Spotting the odd records out in a log where normal records always come in threes.',
);

const MAXN = 12;
const LO = -2147483648;
const HI = 2147483647;

const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** Bits wide enough for every input value (32 once a negative or large value appears). */
function widthOf(nums: ReadonlyArray<number>): number {
  if (nums.some((x) => x < 0 || x > 255)) return 32;
  return 8;
}

export const onceOnceOnceTwice = problem<In, number[]>({
  id: 'once-once-once-twice',
  title: 'Once Once, Once Twice',
  source: restCredit(1076, 'Once Once, Once Twice', [tufPage('once-once-once-twice', 'Once Once, Once Twice')]),
  family: 'bits',
  catalogueIds: ['t1076'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `3 to ${String(MAXN)} 32-bit integers (a multiple of 3): one value once, one value twice, every other value exactly three times.` },
  ],
  limits: `3–${String(MAXN)} numbers, a multiple of 3, each a 32-bit signed integer; exactly one value once, one value twice, the rest three times each. (The original allows up to 100,000 numbers.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: MAXN, lo: LO, hi: HI });
    if (!a.ok) return a;
    const nums = a.input;
    if (nums.length % 3 !== 0) return err('nums', `${String(nums.length)} numbers is not a multiple of 3.`);
    const count = new Map<number, number>();
    for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
    const c = [...count.values()];
    if (c.some((x) => x > 3)) return err('nums', 'A value appears more than three times; each may appear once, twice or three times only.');
    if (c.filter((x) => x === 1).length !== 1) return err('nums', 'Exactly one value must appear once.');
    if (c.filter((x) => x === 2).length !== 1) return err('nums', 'Exactly one value must appear twice.');
    return { ok: true, input: { nums } };
  },
  oracle({ nums }) {
    const sorted = nums.slice().sort((p, q) => p - q);
    let once = 0;
    let twice = 0;
    let k = 0;
    while (k < sorted.length) {
      let e = k;
      while (e < sorted.length && sorted[e] === sorted[k]) e++;
      if (e - k === 1) once = sorted[k] ?? 0;
      if (e - k === 2) twice = sorted[k] ?? 0;
      k = e;
    }
    return [once, twice];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input, line): Viz {
    const width = widthOf(input.nums);
    const x = num(v['x']);
    const rows: { label: string; value: number }[] = [];
    if (x !== null) rows.push({ label: 'x', value: x });
    if (line <= 7) {
      rows.push({ label: 'ones', value: num(v['ones']) ?? 0 }, { label: 'twos', value: num(v['twos']) ?? 0 });
      const hot = line === 5 ? 1 : line === 6 ? 2 : null;
      return { kind: 'bits', width, rows, hot: x === null ? (hot === null ? null : hot - 1) : hot };
    }
    rows.push(
      { label: 'd', value: num(v['d']) ?? 0 },
      { label: 'a1 (once, bit d set)', value: num(v['a1']) ?? 0 },
      { label: 'b1 (twice, bit d set)', value: num(v['b1']) ?? 0 },
      { label: 'a0 (once, bit d clear)', value: num(v['a0']) ?? 0 },
      { label: 'b0 (twice, bit d clear)', value: num(v['b0']) ?? 0 },
    );
    const off = x === null ? 0 : 1;
    const hotByLine: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 15: 1, 16: 2, 18: 3, 19: 4 };
    const h = hotByLine[line];
    return { kind: 'bits', width, rows, hot: h === undefined ? null : h + off };
  },
  brute: {
    name: 'Count every value by rescanning',
    idea: 'For each position, walk the whole list counting how often its value occurs. A count of 1 marks the "once" value and a count of 2 the "twice" value. Simple, but n scans of n elements is O(n²).',
    watch: ['once', 'twice', 'i', 'c', 'j'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      const i = num(v['i']);
      const j = num(v['j']);
      if (i !== null && i < input.nums.length) marks['i'] = i;
      if (j !== null && j < input.nums.length) marks['j'] = j;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums }) {
  let once = 0;
  let twice = 0;
  for (let i = 0; i < nums.length; i++) {
    let c = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        c++;
      }
    }
    if (c === 1) {
      once = nums[i];
    } else if (c === 2) {
      twice = nums[i];
    }
  }
  return [once, twice];
}`,
    notes: [
      header,
      N(2, 'Starts once, the value that occurs a single time.', 'It is filled in when a count of 1 is found.', '0 is only a placeholder; the input guarantees a real value.', 'null would make "not found" explicit, at the cost of extra checks.', 'Declaring a result before a search.'),
      N(3, 'Starts twice, the value that occurs two times.', 'It is filled in when a count of 2 is found.', '0 is a placeholder replaced during the scan.', 'Storing both in an array from the start works too.', 'Declaring a result before a search.'),
      N(4, 'Picks each position i in turn.', 'Every value must be counted to learn how often it occurs.', 'i runs over every index; repeated values are counted again, which is wasteful.', 'Skipping values already counted needs extra memory.', 'The outer loop of a count-by-rescan.'),
      N(5, 'Resets c, the count of nums[i].', 'Each position starts its own count from zero.', 'A plain integer counter.', 'A hash map would remember counts instead of recomputing them.', 'Starting a fresh tally.'),
      N(6, 'Scans the whole list with j.', 'Every occurrence of nums[i] must be found.', 'j runs from the first index to the last.', 'Sorting first would group equal values next to each other.', 'The inner loop of a count-by-rescan.'),
      N(7, 'Checks whether nums[j] equals nums[i].', 'Only equal values add to the count.', 'A strict equality test between two integers.', 'XOR-ing them and testing for 0 is the same test, less readable.', 'Matching an element against a target.'),
      N(8, 'Adds one to the count.', 'Another copy of nums[i] was found.', 'c grows by one with the ++ operator.', 'Collecting the positions is unnecessary; only the number matters.', 'Tallying matches.'),
      N(11, 'Checks whether nums[i] occurs exactly once.', 'That value is the first part of the answer.', 'c === 1 means only position i itself matched.', 'Checking c % 3 === 1 would also work here.', 'Classifying by count.'),
      N(12, 'Records nums[i] as the value seen once.', 'It is the first element of the answer.', 'A plain assignment.', 'Returning early is not possible: the twice value may come later.', 'Saving a found answer.'),
      N(13, 'Otherwise checks whether nums[i] occurs exactly twice.', 'That value is the second part of the answer.', 'Reached only when c is not 1.', 'A count of 3 falls through and changes nothing.', 'Classifying by count.'),
      N(14, 'Records nums[i] as the value seen twice.', 'It is the second element of the answer.', 'Assigned twice (once per copy) with the same value; harmless.', 'Guarding against the repeat is not needed.', 'Saving a found answer.'),
      N(17, 'Returns [once, twice].', 'The problem asks for the single value first, the doubled value second.', 'A new two-element array.', 'Returning an object with names would be clearer but is not the required format.', 'Returning two results together.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n positions rescans all n numbers to count its value; only a few integers are stored.' },
  },
  optimal: {
    name: 'Count bits modulo 3, then split by a differing bit',
    idea: 'Two bit masks, ones and twos, count every bit position modulo 3 across all numbers. Triples vanish, so ones holds the bits only the once-value has and twos the bits only the twice-value has. Any such bit d separates the two values; counting modulo 3 again within each group (bit d set or clear) isolates each value whole.',
    watch: ['ones', 'twos', 'x', 'd', 'a1', 'b1', 'a0', 'b0'],
    listing: `function solve({ nums }) {
  let ones = 0;
  let twos = 0;
  for (const x of nums) {
    ones = (ones ^ x) & ~twos;
    twos = (twos ^ x) & ~ones;
  }
  const d = (ones | twos) & -(ones | twos);
  let a1 = 0;
  let b1 = 0;
  let a0 = 0;
  let b0 = 0;
  for (const x of nums) {
    if ((x & d) !== 0) {
      a1 = (a1 ^ x) & ~b1;
      b1 = (b1 ^ x) & ~a1;
    } else {
      a0 = (a0 ^ x) & ~b0;
      b0 = (b0 ^ x) & ~a0;
    }
  }
  return [a1 | a0, b1 | b0];
}`,
    notes: [
      header,
      N(2, 'Starts ones: bits seen 1 time (mod 3) so far.', 'Together with twos it counts every bit position from 0 to 2 and wraps at 3.', 'All 32 bit positions start at count 0.', 'An array of 32 counters is the readable alternative using more steps.', 'The bitwise mod-3 counter of "single number" problems.'),
      N(3, 'Starts twos: bits seen 2 times (mod 3) so far.', 'A bit can never be set in both ones and twos.', 'Count 0 is (ones 0, twos 0) for every bit.', 'Two separate counter arrays do the same with more memory.', 'The second half of a mod-3 counter.'),
      N(4, 'Feeds each number x into the counter.', 'Every number contributes its set bits to the per-bit counts.', 'for…of reads the values in order.', 'An index loop is equivalent; the index is not needed.', 'One pass over all inputs.'),
      N(5, 'Updates ones with the bits of x.', 'A bit moves 0 → 1, or 1 → 0 when it reaches 2, but never while it already sits in twos.', 'XOR toggles the bit; & ~twos clears bits that are at count 2.', 'Adding to 32 separate counters is the slower, clearer version.', 'Counting modulo 3 bit by bit.'),
      N(6, 'Updates twos with the bits of x.', 'A bit moves into twos from count 1, and out of it (to 0) on the third copy.', 'XOR toggles; & ~ones clears bits now counted once.', 'The order of these two lines matters: ones must be updated first.', 'Counting modulo 3 bit by bit.'),
      N(8, 'Picks d, the lowest bit where the two answers differ.', 'Triples cancel, so ones | twos is exactly the bits where once and twice differ.', 'm & -m keeps only the lowest set bit of m.', 'Any differing bit works; the lowest is just the easiest to extract.', 'Splitting a set by one distinguishing bit.'),
      N(9, 'Starts a1: the once-counter for numbers with bit d set.', 'Each group needs its own mod-3 counter.', 'Begins at 0, exactly like ones did.', 'Running two separate passes over the list does the same work.', 'A per-group mod-3 counter.'),
      N(10, 'Starts b1: the twice-counter for numbers with bit d set.', 'Pairs with a1 to count that group modulo 3.', 'Begins at 0, exactly like twos did.', 'A map from group to counter pair is the general version.', 'A per-group mod-3 counter.'),
      N(11, 'Starts a0: the once-counter for numbers with bit d clear.', 'The other group gets its own counter.', 'Begins at 0 with no bit counted yet.', 'Filtering into two arrays first would use O(n) memory.', 'A per-group mod-3 counter.'),
      N(12, 'Starts b0: the twice-counter for numbers with bit d clear.', 'Pairs with a0 to count that group modulo 3.', 'Begins at 0 with no bit counted yet.', 'Any two-counter scheme gives the same masks.', 'A per-group mod-3 counter.'),
      N(13, 'Feeds each number x into its group\'s counter.', 'Within a group, all copies of a value go together, so triples still cancel.', 'A second full pass over the list.', 'Remembering the groups from the first pass would need extra memory.', 'A partitioned second pass.'),
      N(14, 'Checks whether x has bit d set.', 'Bit d decides the group; the two answers land in different groups.', 'x & d is nonzero exactly when that bit is 1.', 'Testing (x >> k) & 1 with k the bit index is the same.', 'Partitioning by one bit.'),
      N(15, 'Updates a1 with x.', 'Counts the bits of the bit-d-set group modulo 3.', 'Same rule as ones: XOR, then clear bits held in b1.', 'Separate counters per bit would be slower.', 'Counting modulo 3 within a group.'),
      N(16, 'Updates b1 with x.', 'Keeps the second half of that group\'s mod-3 count.', 'Same rule as twos: XOR, then clear bits held in a1.', 'Updating b1 before a1 would break the counter.', 'Counting modulo 3 within a group.'),
      N(18, 'Updates a0 with x.', 'Counts the bits of the bit-d-clear group modulo 3.', 'XOR, then clear bits held in b0.', 'The same code as a1, just for the other group.', 'Counting modulo 3 within a group.'),
      N(19, 'Updates b0 with x.', 'Keeps the second half of that group\'s mod-3 count.', 'XOR, then clear bits held in a0.', 'Updating b0 before a0 would break the counter.', 'Counting modulo 3 within a group.'),
      N(22, 'Returns [once, twice] assembled from the groups.', 'The group holding the single value ends with a = value, b = 0; the other with a = 0, b = the doubled value.', 'OR-ing each pair keeps the nonzero side.', 'Checking which group is which with an if would do the same.', 'Combining partial results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the n numbers, each doing a constant number of bitwise operations; only eight integers are stored.' },
  },
  teaching: {
    statement: 'A list of integers has a length that is a multiple of 3. Exactly one value appears once, exactly one value appears twice, and every other value appears exactly three times. Return [the value that appears once, the value that appears twice], using constant extra memory.',
    inputFormat: 'nums: a list of 32-bit signed integers, length a multiple of 3, with the counts described above.',
    outputFormat: 'A list of two integers: [once, twice].',
    intuition: 'Count each bit position modulo 3. Values that appear three times add 0 to every count. What is left is the once-value\'s bits plus twice the twice-value\'s bits, and where both values share a bit the count is 3 ≡ 0, so that bit hides. The bits that survive are exactly where the two values differ; splitting the list by one of those bits puts the two values in different groups, and in each group only one special value remains, which the mod-3 count recovers whole.',
    bruteForce: 'Count each value by rescanning the list: O(n²) time, O(1) memory. A hash map gives O(n) time but O(n) memory.',
    optimal: 'A bitwise mod-3 counter over the whole list finds a differing bit d; a second pass with one counter per group (bit d set or clear) gives both values: O(n) time, O(1) memory.',
    edgeCases: ['The smallest list, three numbers: one value once and one twice, no triples.', 'Negative numbers → bitwise operations act on 32-bit two\'s complement, so they work unchanged.', 'Values at the 32-bit limits → no sums or products are formed, so nothing overflows.', 'With n up to 100,000 the O(n²) rescan is too slow.'],
    mistakes: ['Using only the plain mod-3 counter: where both answers share a bit the count is 0, so ones and twos are not the answers themselves.', 'Updating twos before ones, which breaks the counter.', 'Summing values to find the answer, which can overflow 32-bit integers.'],
    hints: ['If you count how many numbers have each bit set, what do the triples contribute modulo 3?', 'Which bits can the plain mod-3 count not explain, and which bits does it pin down exactly?', 'Can one bit where the two answers differ split the list so that each part has only one special value?'],
    interview: 'Start from the hash-map count, then ask whether O(1) memory is required. Explain the bitwise mod-3 counter from Single Number II, show why it is not enough on its own here (shared bits cancel), and add the split on a differing bit, as in Single Number III.',
  },
  examples: [
    { name: 'Two triples and the two special values', raw: { nums: '6, 1, 6, 8, 1, 6, 8, 8, 4' }, why: '6 and 8 appear three times, 1 twice, 4 once: the answer is [4, 1].' },
    { name: 'Smallest list', raw: { nums: '5, 9, 9' }, why: 'No triples at all: 5 once, 9 twice. Bit 4 separates them.' },
    { name: 'Negative values', raw: { nums: '-3, 7, -3, -1, -3, 7' }, why: '-1 once and 7 twice; two\'s complement bits need no special care.' },
    { name: '32-bit limits', raw: { nums: '2147483647, -2147483648, -2147483648' }, why: 'The largest and smallest 32-bit values: no arithmetic is done, so nothing overflows.' },
  ],
  generate(rand) {
    const big = rand() < 0.25;
    const pick = (): number => (big ? randInt(rand, LO, HI) : randInt(rand, -9, 20));
    const triples = randInt(rand, 0, 3);
    const vals: number[] = [];
    while (vals.length < triples + 2) {
      const v = pick();
      if (!vals.includes(v)) vals.push(v);
    }
    const out: number[] = [];
    vals.forEach((v, k) => {
      const times = k === 0 ? 1 : k === 1 ? 2 : 3;
      for (let t = 0; t < times; t++) out.push(v);
    });
    for (let k = out.length - 1; k > 0; k--) {
      const r = randInt(rand, 0, k);
      const tmp = out[k] ?? 0;
      out[k] = out[r] ?? 0;
      out[r] = tmp;
    }
    return { nums: out.join(', ') };
  },
});
