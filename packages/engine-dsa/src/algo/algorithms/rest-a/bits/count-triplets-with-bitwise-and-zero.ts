import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'counts the ordered index triples (i, j, k), repeats allowed, whose three values AND together to 0',
  'nums',
  'A plain function is enough; the helpers are loops and one map.',
  'Counting combinations that share no common set bit, e.g. feature flags with no overlap.',
);

export const countTripletsWithBitwiseAndZero = problem<In, number>({
  id: 'count-triplets-with-bitwise-and-zero',
  title: 'Count Triplets With Bitwise AND Zero',
  source: restCredit(1336, 'Count Triplets With Bitwise AND Zero', [
    page('TakeUForward practice page: "Count Triplets With Bitwise AND Zero"', 'https://takeuforward.org/practice/dsa/count-triplets-with-bitwise-and-zero'),
  ]),
  family: 'bits',
  catalogueIds: ['t1336'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 15, separated by commas. 1 to 6 of them.' }],
  limits: '1–6 numbers, each 0–15. (The original allows 1000 numbers below 2^16; six small values keep the n³ brute force and every submask readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 0, hi: 15 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let bits = 0;
    while ((1 << bits) <= Math.max(...nums)) bits++;
    let total = 0;
    for (let set = 0; set < 1 << bits; set++) {
      const having = nums.filter((v) => (v & set) === set).length;
      let size = 0;
      for (let b = 0; b < bits; b++) if ((set >> b) & 1) size++;
      total += (size % 2 === 0 ? 1 : -1) * having * having * having;
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    if (v['pairs'] instanceof Map) {
      const hot = typeof v['sub'] === 'number' ? S(v['sub']) : typeof v['mask'] === 'number' ? S(v['mask']) : typeof v['both'] === 'number' ? S(v['both']) : null;
      return hashViz(input.nums, v['pairs'] as Map<number, number>, null, hot);
    }
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'k']) {
      const at = v[key];
      if (typeof at === 'number' && at < input.nums.length) marks[key] = at;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every ordered triple of indexes',
    idea: 'Three nested loops pick i, j and k independently (the same index may repeat), AND the three values and count the triples that give 0. Exactly what the statement says, at n³ work.',
    watch: ['count', 'i', 'j', 'k'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < nums.length; j++) {
      for (let k = 0; k < nums.length; k++) {
        if ((nums[i] & nums[j] & nums[k]) === 0) count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of good triples at 0.', 'Each triple whose AND is zero adds one.', 'count is a plain integer counter.', 'Collecting the triples in a list just to count them wastes memory.', 'Counting matches during a search.'),
      N(3, 'Picks the first index i.', 'Triples are ordered and indexes may repeat, so i ranges over every index.', 'i runs from 0 to n - 1.', 'Starting the inner loops after i would count unordered triples instead.', 'The outer loop of an all-triples search.'),
      N(4, 'Picks the second index j.', 'j is chosen independently of i, including j = i.', 'j also runs over every index.', 'Skipping j = i would miss triples like (0, 0, 1).', 'Nested loops for ordered tuples.'),
      N(5, 'Picks the third index k.', 'k is again free, so n³ triples are tried in total.', 'k runs over every index.', 'Memoising the AND of i and j is the idea behind the faster methods.', 'Nested loops for ordered tuples.'),
      N(6, 'Counts the triple when the three values share no set bit.', 'x & y & z is 0 exactly when no bit position is 1 in all three numbers.', 'The single-line if adds one to count.', 'Testing each bit separately gives the same answer in more steps.', 'Checking a bitwise condition per candidate.'),
      N(10, 'Returns the number of good triples.', 'Every ordered triple has been checked once.', 'count holds the total.', 'Dividing by symmetries would answer the unordered version instead.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops over n indexes try n³ triples; only a counter is kept.' },
  },
  better: {
    name: 'Count pair ANDs, then match each third value',
    idea: 'The AND of the first two values only has a few possible results. Count how many ordered pairs (i, j) give each result in a map. Then, for each third value z, add the counts of every stored result that shares no bit with z.',
    watch: ['pairs', 'x', 'y', 'both', 'count', 'z', 'mask', 'ways'],
    listing: `function solve({ nums }) {
  const pairs = new Map();
  for (const x of nums) {
    for (const y of nums) {
      const both = x & y;
      pairs.set(both, (pairs.get(both) ?? 0) + 1);
    }
  }
  let count = 0;
  for (const z of nums) {
    for (const [mask, ways] of pairs) {
      if ((mask & z) === 0) count += ways;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates a map from pair-AND result to how many pairs give it.', 'Many pairs give the same AND, so grouping them saves work later.', 'A Map with numbers as keys and counts as values.', 'An array of size 2^16 is faster for the full limits; a Map shows only the keys that occur.', 'Grouping intermediate results by value.'),
      N(3, 'Takes the first value of a pair.', 'Pairs are ordered and may reuse the same index.', 'for...of over nums visits each position once.', 'Indexes are not needed, only the values.', 'Enumerating ordered pairs.'),
      N(4, 'Takes the second value of the pair.', 'Every ordered combination, including a value with itself, counts.', 'A second for...of over the same array.', 'Starting after x would count unordered pairs.', 'Enumerating ordered pairs.'),
      N(5, 'Computes the AND of the pair.', 'Only this result matters for the third value later.', 'x & y keeps the bits set in both.', 'Storing the pair itself would not shrink the work.', 'Reducing a pair to the value that matters.'),
      N(6, 'Adds one to the count for that AND result.', 'The map ends up holding n² pairs grouped by result.', 'get(...) ?? 0 treats a missing key as zero before adding one.', 'An if (has) ... else ... branch does the same in more lines.', 'Frequency counting with a map.'),
      N(9, 'Starts the number of good triples at 0.', 'Matching pair groups will add their sizes.', 'A plain integer counter.', 'Nothing smaller works; the total can reach n³.', 'Accumulating a count.'),
      N(10, 'Takes each value as the third member z.', 'Every index can be k in a triple.', 'for...of over nums, repeats included.', 'Grouping equal z values would save work when values repeat.', 'Pairing stored groups with a final element.'),
      N(11, 'Walks the stored pair results.', 'Each one is a group of pairs with the same AND.', 'Destructuring gives the result mask and its pair count ways.', 'Iterating all 2^16 possible masks is slower than the keys present.', 'Iterating a frequency map.'),
      N(12, 'Adds the whole group when it shares no bit with z.', '(mask & z) === 0 means each of those pairs completes a good triple with z.', 'count grows by ways, the number of pairs in the group.', 'Visiting the pairs one by one would bring back the n³ cost.', 'Counting a whole group at once.'),
      N(15, 'Returns the number of good triples.', 'Every (pair group, z) combination has been checked.', 'count holds the total.', 'Nothing else needs combining.', 'The end of a grouped count.'),
    ],
    complexity: { time: 'O(n² + n·D)', space: 'O(D)', reason: 'n² pairs fill the map, then each of the n values scans the D distinct pair results (D is at most 2^16).' },
  },
  optimal: {
    name: 'Pair ANDs, then only the submasks of the free bits',
    idea: 'A pair result works with z exactly when it uses only bits that z lacks, i.e. it is a submask of free = ~z. Walk only those submasks with the trick sub = (sub - 1) & free, looking each one up in the pair map. Values with many set bits leave few free bits, so most z values are cheap.',
    watch: ['full', 'pairs', 'x', 'y', 'both', 'count', 'z', 'free', 'sub'],
    listing: `function solve({ nums }) {
  let full = 1;
  while (full < Math.max(...nums)) {
    full = full * 2 + 1;
  }
  const pairs = new Map();
  for (const x of nums) {
    for (const y of nums) {
      const both = x & y;
      pairs.set(both, (pairs.get(both) ?? 0) + 1);
    }
  }
  let count = 0;
  for (const z of nums) {
    const free = full & ~z;
    let sub = free;
    while (true) {
      count += pairs.get(sub) ?? 0;
      if (sub === 0) break;
      sub = (sub - 1) & free;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the bit mask full at a single 1 bit.', 'full must cover every bit any value uses, and no more.', 'It grows as 1, 3, 7, 15 ... until it reaches the largest value.', 'Using 2^16 - 1 always is correct but walks many useless submasks for small values.', 'Sizing a mask to the data.'),
      N(3, 'Keeps widening while full is below the largest value.', 'Once full ≥ max, every value fits inside its bits.', 'Math.max(...nums) is the largest value; the condition has no side effect.', 'Computing the bit length with Math.clz32 does it in one step.', 'Growing a mask to cover a range.'),
      N(4, 'Adds one more 1 bit to full.', 'Doubling and adding one appends a set bit on the right.', 'full * 2 + 1 turns 0b11 into 0b111.', '(full << 1) | 1 is the same operation written with bits.', 'Building an all-ones mask.'),
      N(6, 'Creates a map from pair-AND result to its number of pairs.', 'The lookups below need "how many pairs have AND exactly sub".', 'A Map with numbers as keys and counts as values.', 'An array indexed by mask is faster when the mask range is fixed.', 'Grouping intermediate results by value.'),
      N(7, 'Takes the first value of a pair.', 'Pairs are ordered and may reuse an index.', 'for...of over nums.', 'Only the values matter, not their indexes.', 'Enumerating ordered pairs.'),
      N(8, 'Takes the second value of the pair.', 'Every ordered combination counts, including a value with itself.', 'A second for...of over nums.', 'Starting after x would undercount ordered pairs.', 'Enumerating ordered pairs.'),
      N(9, 'Computes the AND of the pair.', 'The third value only needs this combined result.', 'x & y keeps the bits common to both.', 'Nothing simpler.', 'Reducing a pair to the value that matters.'),
      N(10, 'Adds one to that result\'s pair count.', 'After the loops the map holds all n² pairs grouped by AND.', 'get(...) ?? 0 starts a new key at zero.', 'A has/else branch would take two lines.', 'Frequency counting with a map.'),
      N(13, 'Starts the number of good triples at 0.', 'Matching pair groups add their sizes here.', 'A plain integer counter.', 'Nothing smaller works; the total may reach n³.', 'Accumulating a count.'),
      N(14, 'Takes each value as the third member z.', 'Each index can be k of a triple.', 'for...of over nums, with repeats.', 'Grouping equal z values first would skip repeated work.', 'Combining stored groups with one more element.'),
      N(15, 'Finds the bits that z does not have.', 'A pair result works with z exactly when all of its bits lie in this set.', '~z flips z\'s bits and & full trims them to the useful width.', 'Testing (mask & z) === 0 for every stored mask is the better approach.', 'Complement within a fixed width.'),
      N(16, 'Starts the submask walk at free itself.', 'free is the largest submask; the walk goes down from there.', 'sub takes every submask of free exactly once on the way to 0.', 'Looping over all masks and testing (m & free) === m visits far more.', 'Submask enumeration.'),
      N(17, 'Loops until the walk reaches the empty mask.', 'The exit is the break on the next lines, taken after 0 is counted.', 'while (true) with a break avoids a do...while, which the listing format does not allow.', 'A for loop with the test in the middle is not expressible more simply.', 'Loops whose exit test sits in the middle.'),
      N(18, 'Adds the number of pairs whose AND is exactly sub.', 'Each such pair forms a good triple with z.', 'pairs.get(sub) ?? 0 adds zero for results no pair produced.', 'Checking has() first costs an extra lookup.', 'Summing counts over a family of keys.'),
      N(19, 'Stops after the empty submask has been counted.', 'Zero is the last submask; going further would wrap around to free again.', 'A single-line if with break.', 'Testing before the addition would skip pairs whose AND is 0.', 'Ending a submask walk.'),
      N(20, 'Moves to the next smaller submask of free.', 'Subtracting one and masking with free jumps straight to the next submask.', '(sub - 1) & free clears the lowest set bit and refills the lower free bits.', 'Decrementing by one and testing each number visits non-submasks too.', 'The standard submask-walk trick.'),
      N(23, 'Returns the number of good triples.', 'Every z has collected all pair groups compatible with it.', 'count holds the total.', 'Nothing else needs combining.', 'The end of a grouped count.'),
    ],
    complexity: { time: 'O(n² + n·2^B)', space: 'O(2^B)', reason: 'n² pairs fill the map; each z walks at most 2^B submasks of its free bits, with B bits per value (16 in the original).' },
  },
  teaching: {
    statement: 'Given a list of non-negative whole numbers, count the ordered triples of positions (i, j, k) such that the bitwise AND of the three values at those positions is 0. Positions may repeat, and (0, 1, 2) and (2, 1, 0) count separately.',
    inputFormat: 'nums: a list of whole numbers (here 1–6 values, each 0–15).',
    outputFormat: 'One number: how many ordered triples have AND equal to 0.',
    intuition: 'The AND of three numbers is 0 when no bit is set in all three. The first two values only matter through their AND, and there are few distinct ANDs, so count pairs by their AND first. Then a third value z pairs with exactly the AND results that fit inside z\'s missing bits.',
    bruteForce: 'Loop over all n³ ordered triples and test each AND: O(n³) time, O(1) memory.',
    optimal: 'Count the n² pair ANDs in a table, then for each z walk the submasks of its complement and add their counts: O(n² + n·2^B) time with B bits per value.',
    edgeCases: ['A single value 0 → the triple (0, 0, 0) works: answer 1.', 'A single non-zero value → its AND with itself is itself: answer 0.', 'A 0 anywhere makes every triple containing it good.', 'All values equal and non-zero → answer 0.'],
    mistakes: ['Counting only i < j < k when the problem wants ordered triples with repeats.', 'Stopping the submask walk before counting sub = 0, which misses pairs with AND 0.', 'Walking submasks of a 32-bit complement instead of trimming ~z to the value width.'],
    hints: ['How many different values can x & y take when every value is below 2^16?', 'Which pair results r are compatible with z? Describe them using the bits z does not have.', 'How do you visit every submask of a mask without trying all numbers?'],
    interview: 'Confirm ordered triples and repeated indexes first. Then the pair-AND table is the key step; the submask walk is the polish. Mention that the table is an array of 2^16 counts in a real solution.',
  },
  examples: [
    { name: 'Just a zero', raw: { nums: '0' }, why: 'The smallest input: the one triple (0, 0, 0) has AND 0.' },
    { name: 'Just a non-zero value', raw: { nums: '6' }, why: 'One value ANDed with itself stays 6, so nothing counts.' },
    { name: 'Overlapping bits', raw: { nums: '3, 5, 6' }, why: 'Every pair shares a bit but no bit is in all three, so the mixed triples count.' },
    { name: 'Single bits and a full mask', raw: { nums: '8, 4, 2, 1, 0, 15' }, why: 'Six values, including 0 and 15, give many different pair results and long submask walks.' },
    { name: 'Two equal values and a zero', raw: { nums: '15, 15, 0' }, why: 'Only triples that include the 0 work; 15 leaves no free bits at all.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const hi = rand() < 0.5 ? 3 : 15;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    return { nums: nums.join(', ') };
  },
});
