import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many pairs i < j have nums[i] AND nums[j] at least nums[i] XOR nums[j]',
  'nums',
  'A plain function over the list; nothing needs a class or extra structure beyond counters.',
  'Grouping numbers by their leading bit, a trick that turns many bitwise pair questions into counting.',
);

/** Position of the highest set bit of each value, for the pictures. */
function topBit(x: number): number {
  return x.toString(2).length - 1;
}

export const countPairsWithAndGreaterThanOrEqualToXor = problem<In, number>({
  id: 'count-pairs-with-and-greater-than-or-equal-to-xor',
  title: 'Count Pairs With AND Greater Than or Equal to XOR',
  source: restCredit(1271, 'Count Pairs With AND Greater Than or Equal to XOR', [
    tufPage('count-pairs-with-and-greater-than-or-equal-to-xor', 'Count Pairs With AND Greater Than or Equal to XOR'),
  ]),
  family: 'bits',
  catalogueIds: ['t1271'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 1000000000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from 1 to 10⁹. (The original allows up to 10⁵ numbers; ten keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const byLength = new Map<number, number>();
    for (const x of nums) {
      const len = x.toString(2).length;
      byLength.set(len, (byLength.get(len) ?? 0) + 1);
    }
    let total = 0;
    for (const c of byLength.values()) total += (c * (c - 1)) / 2;
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['group'])) {
      const width = Math.max(1, ...input.nums.map((x) => topBit(x) + 1));
      const g = (v['group'] as unknown[]).slice(0, width).map((x): number => (typeof x === 'number' ? x : 0));
      const marks: Record<string, number> = {};
      if (typeof v['top'] === 'number' && v['top'] < width) marks['top'] = v['top'];
      return arrayViz(g, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Compute AND and XOR for every pair',
    idea: 'Visit every pair i < j, compute both bitwise results and count the pair when the AND is not smaller than the XOR. Direct and easy to trust, but n numbers make about n²/2 pairs.',
    watch: ['i', 'j', 'and', 'xor', 'count'],
    listing: `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const and = nums[i] & nums[j];
      const xor = nums[i] ^ nums[j];
      if (and >= xor) {
        count += 1;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the pair counter at zero.', 'No pair has been checked yet, so none has been counted.', 'A plain number that grows by one per good pair.', 'A list of the good pairs would also work but costs memory for nothing.', 'Counting how many candidates pass a test.'),
      N(3, 'Picks the first number of the pair, index i.', 'Every number can be the smaller-index member of a good pair.', 'i walks from 0 to the last index.', 'Sorting first does not help this brute force; it only reorders the pairs.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the second number, index j, always after i.', 'The task counts each unordered pair once, with the smaller index first.', 'j starts at i + 1, so a number is never paired with itself.', 'Starting j at 0 would count every pair twice and add self-pairs.', 'Enumerating unordered pairs.'),
      N(5, 'Computes the bitwise AND of the two numbers.', 'It is the left side of the comparison the task asks for.', 'The & operator keeps only the bits set in both numbers.', 'Values stay below 2^31, so JavaScript\'s 32-bit & is exact here.', 'Any question about shared bits of two values.'),
      N(6, 'Computes the bitwise XOR of the two numbers.', 'It is the right side of the comparison.', 'The ^ operator keeps the bits set in exactly one of the numbers.', 'Computing it inline inside the if would hide the value from the trace.', 'Any question about differing bits of two values.'),
      N(7, 'Checks whether AND is at least XOR for this pair.', 'Only such pairs are counted.', 'A plain comparison of the two computed numbers.', 'Using > instead of >= would miss pairs where both sides are equal.', 'Filtering candidates by a condition.'),
      N(8, 'Counts this pair as a good one.', 'The pair met the condition, so the answer grows by one.', 'count goes up by one.', 'Storing the pair is unnecessary because only the number is asked.', 'Counting matches during a scan.'),
      N(12, 'Returns the number of good pairs.', 'Every pair has been checked exactly once.', 'count holds the total after both loops end.', 'The original allows up to 10^5 numbers, so a language with 32-bit ints needs a 64-bit counter.', 'Finishing an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The nested loops check n(n - 1)/2 pairs, each in constant time; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Group by highest set bit',
    idea: 'Look at the highest set bit of the pair. If both numbers have it, the AND keeps it and the XOR loses it, so AND wins. If only one has it, the XOR keeps it and the AND loses it, so XOR wins. Count, per highest-bit position, how many numbers share it, and add the pairs inside each group.',
    watch: ['x', 'top', 'group', 'count'],
    listing: `function solve({ nums }) {
  const group = new Array(31).fill(0);
  let count = 0;
  for (const x of nums) {
    let top = 0;
    while ((x >> (top + 1)) > 0) {
      top += 1;
    }
    count += group[top];
    group[top] += 1;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes a counter for each possible highest-bit position, all zero.', 'Numbers are grouped by the position of their leading 1 bit.', 'Values are below 2^30, so 31 slots (positions 0 to 30) are more than enough.', 'A Map keyed by position works too, but a fixed array is simpler.', 'Bucketing values by a small key.'),
      N(3, 'Starts the pair counter at zero.', 'No number has been grouped yet, so no pair exists.', 'It grows as each number meets the earlier ones in its group.', 'Adding c(c - 1)/2 per group at the end gives the same total.', 'Counting pairs incrementally.'),
      N(4, 'Takes the numbers one at a time.', 'Each number is placed in its group and paired with the ones before it.', 'for...of gives the values in order.', 'An index loop works too, but the index itself is not needed.', 'A single pass over the input.'),
      N(5, 'Starts the search for x\'s highest set bit at position 0.', 'Every positive number has at least bit 0 or a higher bit set.', 'top will move up while a higher bit is still present.', 'Math.clz32 gives the same position in one call; the loop shows why.', 'Finding the leading bit of a number.'),
      N(6, 'Checks whether x has any set bit above position top.', 'If it does, top is not yet the highest set bit.', 'Shifting x right by top + 1 leaves exactly the bits above top; a positive result means some remain.', 'Testing one bit at a time from the top down also works.', 'Scanning bits of a number with shifts.'),
      N(7, 'Moves top one position higher.', 'A set bit exists above the old position.', 'top grows by one; at most 30 times per number.', 'Halving x repeatedly is the same idea with division.', 'Counting the bit length of a number.'),
      N(9, 'Pairs x with every earlier number that has the same highest bit.', 'Exactly those pairs have AND at least XOR.', 'group[top] is how many earlier numbers share this leading bit.', 'Counting each group at the end with c(c - 1)/2 is the same sum.', 'Counting pairs with equal keys in one pass.'),
      N(10, 'Adds x to its group.', 'Later numbers with the same highest bit will pair with it.', 'group[top] goes up by one.', 'Doing this before line 9 would pair x with itself.', 'Updating a frequency count after using it.'),
      N(12, 'Returns the number of good pairs.', 'Every number has been paired with all earlier members of its group.', 'count is the sum over groups of c(c - 1)/2.', 'With 10^5 numbers the count can reach about 5·10^9, so a 64-bit integer is needed in C++ or Java.', 'Finishing a counting pass.'),
    ],
    complexity: { time: 'O(n log V)', space: 'O(log V)', reason: 'Each number needs at most about 30 shifts to find its highest bit (V is the largest value); the group array has one slot per bit position.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Count the pairs of positions i < j for which nums[i] AND nums[j] (bitwise) is greater than or equal to nums[i] XOR nums[j] (bitwise). Each pair of positions is counted once.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One whole number: how many pairs pass the test.',
    intuition: 'Compare two numbers by their highest bit where they could differ. If both have the same leading bit, the AND keeps it and the XOR clears it, so the AND is bigger whatever the lower bits do. If their leading bits differ, the larger leading bit survives in the XOR but not in the AND, so the XOR is bigger. The test only depends on the leading bit.',
    bruteForce: 'Check every pair directly: n(n - 1)/2 AND and XOR computations, O(n²) time.',
    optimal: 'Group the numbers by the position of their highest set bit and count the pairs inside each group: O(n log V) time with about 31 counters.',
    edgeCases: [
      'A single number: there is no pair, so the answer is 0.',
      'All numbers equal: AND equals the number and XOR is 0, so every pair counts.',
      'Powers of two that are all different: no two share a leading bit, so the answer is 0.',
      'Values near 10^9 still fit below 2^30, so 32-bit bit operations are safe; but the pair count itself can exceed 32 bits for 10^5 numbers.',
    ],
    mistakes: [
      'Writing a & b >= a ^ b without parentheses: in C, C++, Java and JavaScript the comparison binds tighter than & and ^, so it compares the wrong things.',
      'Storing the pair count in a 32-bit integer in C++ or Java when n is 10^5.',
      'Grouping by the number of set bits instead of the position of the highest set bit.',
    ],
    hints: [
      'Write two numbers in binary, one above the other. Which bit decides whether AND or XOR is larger?',
      'What happens to the highest bit when both numbers have it? When only one does?',
      'Once you know the deciding property, how do you count pairs that share it in one pass?',
    ],
    interview: 'Start with the O(n²) check, then argue from the most significant bit that only the leading-bit position matters. Count group sizes and sum c(c - 1)/2. Mention the 64-bit result and that Math.clz32 or __builtin_clz finds the leading bit in O(1).',
  },
  examples: [
    { name: 'Three groups', raw: { nums: '4, 5, 6, 1, 3, 2' }, why: '4, 5, 6 share bit 2 (3 pairs), 3 and 2 share bit 1 (1 pair), 1 is alone: 4 pairs in total.' },
    { name: 'One number', raw: { nums: '7' }, why: 'The smallest input: no pair exists, so the answer is 0.' },
    { name: 'Different leading bits', raw: { nums: '1, 2, 4, 8' }, why: 'Every pair has different highest bits, so the XOR always wins: answer 0.' },
    { name: 'Near the upper limit', raw: { nums: '1000000000, 999999999, 536870912, 600000000' }, why: 'All four have bit 29 as their highest bit, so all 6 pairs count; values this large still fit in 32-bit bit operations.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, 10);
    const hi = rand() < 0.6 ? 16 : 1_000_000_000;
    const nums: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
