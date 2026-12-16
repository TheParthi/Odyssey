import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, nums, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 6;

const header = solveNote(
  'returns every subset of nums whose sum is odd',
  'nums',
  'A plain function; each subset is chosen by the bits of a counter.',
  'Listing the subsets of a small set that pass a parity test.',
);

function sortedSets(o: ReadonlyArray<ReadonlyArray<number>>): number[][] {
  const s = o.map((x) => [...x].sort((a, b) => a - b));
  s.sort((a, b) => {
    for (let t = 0; t < Math.min(a.length, b.length); t++) if (a[t] !== b[t]) return (a[t] ?? 0) - (b[t] ?? 0);
    return a.length - b.length;
  });
  return s;
}

export const formatSets = (o: ReadonlyArray<ReadonlyArray<number>>): string => `[${sortedSets(o).map((x) => `[${x.join(', ')}]`).join(', ')}]`;

export const oddSubsets = problem<In, number[][]>({
  id: 'odd-subsets',
  title: 'Odd Subsets',
  source: restCredit(701, 'Odd Subsets', [tufPage('odd-subsets', 'Odd Subsets')]),
  family: 'bits',
  catalogueIds: ['t0701'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} different whole numbers from -10000 to 10000, separated by commas.` }],
  limits: `1–${S(MAX_N)} different numbers, each from -10000 to 10000. (The original allows up to 10 numbers; ${S(MAX_N)} keeps all 2^n subsets short enough to watch.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -10000, hi: 10000 });
    if (!a.ok) return a;
    if (new Set(a.input).size !== a.input.length) return err('nums', 'The numbers must all be different.');
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: list }) {
    const out: number[][] = [];
    const walk = (at: number, chosen: number[]): void => {
      if (at === list.length) {
        const total = chosen.reduce((s, x) => s + x, 0);
        if (Math.abs(total) % 2 === 1) out.push([...chosen]);
        return;
      }
      walk(at + 1, chosen);
      walk(at + 1, [...chosen, list[at] ?? 0]);
    };
    walk(0, []);
    return out;
  },
  format: formatSets,
  pic(v, input) {
    const arr = Array.isArray(v['rest']) ? nums(v['rest']) : input.nums;
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const picked = arr.flatMap((_, j) => ((mask >> j) & 1 ? [j] : []));
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < arr.length) marks['i'] = v['i'];
    return arrayViz(arr, { marks, highlight: picked });
  },
  brute: {
    name: 'Every subset, add it up',
    idea: 'Each counter value from 1 to 2^n - 1 names one non-empty subset: bit j set means nums[j] is in. For each, add up the chosen numbers and keep the subset if the sum is odd. All 2^n subsets are built, and about half are thrown away.',
    watch: ['mask', 'i', 'sum', 'pick', 'result'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const result = [];
  let mask = 0;
  let i = 0;
  let sum = 0;
  let pick = [];
  for (mask = 1; mask < (1 << n); mask++) {
    sum = 0;
    pick = [];
    for (i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        sum += nums[i];
        pick.push(nums[i]);
      }
    }
    if ((sum & 1) === 1) result.push(pick);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are, n.', 'The counter runs up to 2^n and the inner loop over n positions.', 'Read once from nums.length.', 'Reading nums.length each time is fine too; n is shorter to read.', 'Sizing a bitmask enumeration.'),
      N(3, 'Creates the list of odd-sum subsets.', 'Every subset that passes the test is added here.', 'An empty array of arrays.', 'Counting instead of listing would answer a different question.', 'Collecting the output of an enumeration.'),
      N(4, 'Declares mask, the counter whose bits pick a subset.', 'Declared before the loop so the trace can show it on every step.', 'It runs from 1 to 2^n - 1.', 'Recursion (take / skip) lists the same subsets.', 'Bitmask subset enumeration.'),
      N(5, 'Declares i, the position being looked at.', 'Each bit of mask is read by position.', 'Reset by the inner loop for each mask.', 'A const inside the loop would hide it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares sum, the total of the chosen numbers.', 'The odd/even test is made on this total.', 'Reset to 0 for each subset.', 'Tracking only the parity is the trick the optimal method uses.', 'Accumulating a subset sum.'),
      N(7, 'Declares pick, the chosen numbers of the current subset.', 'A passing subset is stored as this list.', 'A fresh array is made for each mask.', 'Reusing one array would make every stored subset the same object.', 'Building one output item.'),
      N(8, 'Walks the counter through every non-empty subset.', 'Masks 1 to 2^n - 1 are exactly the non-empty subsets; the empty one has sum 0, which is even.', '1 << n is 2^n; small n keeps it inside 32 bits.', 'Starting at 0 would test the empty subset for nothing.', 'The outer loop of bitmask enumeration.'),
      N(9, 'Resets the sum for this subset.', 'Each subset is added up from scratch.', 'Plain assignment to 0.', 'Carrying the sum over from the last mask needs Gray-code order.', 'Starting a fresh total.'),
      N(10, 'Starts an empty list for this subset.', 'A new array per subset keeps stored results separate.', 'A fresh empty array.', 'Clearing the old array would change already-stored results.', 'Starting a fresh output item.'),
      N(11, 'Looks at every position i.', 'Each bit of mask says whether nums[i] is chosen.', 'i runs from 0 to n - 1.', 'Peeling only the set bits is faster but harder to read.', 'Reading the bits of a mask.'),
      N(12, 'Checks whether bit i of mask is set.', 'Only chosen numbers count toward the sum.', 'Shift right by i, then & 1 keeps the lowest bit.', 'mask & (1 << i) is the same test written the other way.', 'Testing one bit.'),
      N(13, 'Adds the chosen number to the sum.', 'The sum decides whether the subset is kept.', 'Plain addition; negative numbers work too.', 'Adding only parities would be enough, as the optimal method shows.', 'Accumulating a subset sum.'),
      N(14, 'Adds the chosen number to this subset\'s list.', 'If the subset is kept, its numbers are needed.', 'push appends at the end, in input order.', 'Building the list only for kept subsets would need a second pass.', 'Recording a chosen element.'),
      N(17, 'Keeps the subset if its sum is odd.', 'Odd means the lowest bit of the sum is 1.', 'sum & 1 reads the lowest bit; it is 1 for negative odd sums too, unlike sum % 2, which gives -1.', 'Writing sum % 2 === 1 would miss negative odd sums.', 'Parity test with a bit operation.'),
      N(19, 'Returns all subsets with an odd sum.', 'Every non-empty subset was tested.', 'The list may be empty when every number is even.', 'Returning a count would answer a different question.', 'The end of an exhaustive enumeration.'),
    ],
    complexity: { time: 'O(n · 2^n)', space: 'O(n · 2^n)', reason: 'All 2^n masks are tried and each reads n bits; the output can hold up to 2^(n-1) subsets of up to n numbers.' },
  },
  optimal: {
    name: 'Pair every subset with one odd number',
    idea: 'If no number is odd, every sum is even: answer nothing. Otherwise set one odd number o aside. For each subset of the other numbers, exactly one of "it" and "it plus o" has an odd sum, because adding o flips the parity. So list the subsets of the rest, track only their parity, and add o when the parity is even. No subset is built and thrown away.',
    watch: ['odd', 'rest', 'mask', 'i', 'parity', 'pick', 'result'],
    listing: `function solve({ nums }) {
  const odd = nums.findIndex((x) => (x & 1) === 1);
  if (odd === -1) return [];
  const rest = nums.filter((x, j) => j !== odd);
  const result = [];
  let mask = 0;
  let i = 0;
  let parity = 0;
  let pick = [];
  for (mask = 0; mask < (1 << rest.length); mask++) {
    parity = 0;
    pick = [];
    for (i = 0; i < rest.length; i++) {
      if ((mask >> i) & 1) {
        parity ^= rest[i] & 1;
        pick.push(rest[i]);
      }
    }
    if (parity === 0) pick.push(nums[odd]);
    result.push(pick);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Finds the position of the first odd number.', 'One odd number is enough to fix the parity of any subset.', 'x & 1 is 1 for odd x, negative ones included; findIndex gives -1 if none.', 'x % 2 === 1 would miss negative odd numbers, whose remainder is -1.', 'Picking a pivot element for a pairing argument.'),
      N(3, 'Returns no subsets when every number is even.', 'A sum of even numbers is always even.', 'odd is -1 exactly when no odd number exists.', 'Letting the enumeration run would list nothing but waste 2^n steps.', 'An early exit from a parity argument.'),
      N(4, 'Collects the other numbers into rest.', 'Subsets of rest are paired with or without the set-aside odd number.', 'filter keeps every position except odd.', 'Swapping the odd number to the end would avoid the copy.', 'Removing the pivot before enumerating.'),
      N(5, 'Creates the list of odd-sum subsets.', 'Every subset of rest produces exactly one answer here.', 'An empty array of arrays.', 'Pre-sizing to 2^(n-1) is possible but not needed.', 'Collecting the output of an enumeration.'),
      N(6, 'Declares mask, the counter whose bits pick a subset of rest.', 'Declared before the loop so the trace can show it.', 'It runs from 0 to 2^(n-1) - 1.', 'Recursion would list the same subsets.', 'Bitmask subset enumeration.'),
      N(7, 'Declares i, the position in rest being looked at.', 'Each bit of mask is read by position.', 'Reset by the inner loop for each mask.', 'A const inside the loop would hide it between passes.', 'Loop counters shown in a trace.'),
      N(8, 'Declares parity, the lowest bit of the chosen sum.', 'Only odd or even matters, not the sum itself.', 'Kept as 0 or 1 and flipped with XOR.', 'Keeping the full sum works too; parity is all the test needs.', 'Tracking parity instead of a total.'),
      N(9, 'Declares pick, the numbers of the current subset.', 'Each answer is stored as this list.', 'A fresh array is made for each mask.', 'Reusing one array would make every stored subset the same object.', 'Building one output item.'),
      N(10, 'Walks the counter through every subset of rest, the empty one included.', 'The empty subset of rest becomes the answer containing only the odd number.', '1 << rest.length is 2^(n-1).', 'Starting at 1 would lose the single-odd-number answer.', 'The outer loop of bitmask enumeration.'),
      N(11, 'Resets the parity for this subset.', 'An empty choice has an even (zero) sum.', 'Plain assignment to 0.', 'Gray-code order could carry it over, at the cost of clarity.', 'Starting a fresh parity.'),
      N(12, 'Starts an empty list for this subset.', 'A new array per subset keeps stored results separate.', 'A fresh empty array.', 'Clearing the old array would change already-stored results.', 'Starting a fresh output item.'),
      N(13, 'Looks at every position i of rest.', 'Each bit of mask says whether rest[i] is chosen.', 'i runs from 0 to n - 2.', 'Peeling only the set bits is faster but harder to read.', 'Reading the bits of a mask.'),
      N(14, 'Checks whether bit i of mask is set.', 'Only chosen numbers affect the parity.', 'Shift right by i, then & 1 keeps the lowest bit.', 'mask & (1 << i) is the same test.', 'Testing one bit.'),
      N(15, 'Flips the parity if the chosen number is odd.', 'Adding an odd number flips odd/even; an even one changes nothing.', 'XOR with the number\'s lowest bit.', 'parity = (parity + rest[i]) % 2 fails on negatives.', 'Parity arithmetic with XOR.'),
      N(16, 'Adds the chosen number to this subset\'s list.', 'Every subset of rest becomes part of an answer.', 'push appends in input order.', 'Collecting indices and mapping later adds a pass.', 'Recording a chosen element.'),
      N(19, 'Adds the odd number when the sum so far is even.', 'Even plus odd is odd, so this subset needs it; an odd subset already qualifies without it.', 'parity === 0 means even so far.', 'Always adding it would give half the answers an even sum.', 'Fixing parity with a pivot element.'),
      N(20, 'Stores this subset as an answer.', 'Every subset of rest maps to exactly one odd-sum subset, and every odd-sum subset arises once.', 'push appends the finished list.', 'Testing again here would be redundant: the parity is now odd by construction.', 'A bijection turned into a generator.'),
      N(22, 'Returns all subsets with an odd sum.', 'There are exactly 2^(n-1) of them when an odd number exists.', 'Nothing was generated and discarded.', 'A count would be just 2^(n-1), with no listing at all.', 'The end of an output-sensitive enumeration.'),
    ],
    complexity: { time: 'O(n · 2^n)', space: 'O(n · 2^n)', reason: 'Only 2^(n-1) masks are tried, each reading n - 1 bits, and every one yields an answer, so the work matches the output size; the output holds 2^(n-1) lists.' },
  },
  teaching: {
    statement: 'You have a list of different whole numbers (some may be negative). Return every subset whose numbers add up to an odd total. Subsets may be listed in any order; here each is shown sorted and the list is sorted.',
    inputFormat: 'nums: 1 to 6 different whole numbers from -10000 to 10000 (the original allows up to 10).',
    outputFormat: 'A list of lists: every subset with an odd sum, each sorted, the whole list in sorted order; [] if there is none.',
    intuition: 'Odd or even is all that matters, and adding an odd number flips it. Fix one odd number o: every subset S of the others pairs with S plus o, and exactly one of the pair has an odd sum. So there are exactly 2^(n-1) answers when any odd number exists, and none otherwise.',
    bruteForce: 'Build all 2^n subsets with a bitmask, add each up, keep the odd sums: O(n · 2^n), with half the subsets wasted.',
    optimal: 'Set one odd number aside, list the 2^(n-1) subsets of the rest tracking only parity, and add the odd number when the parity is even: O(n · 2^(n-1)), every subset built is an answer.',
    edgeCases: ['A single odd number → one answer, the number itself.', 'A single even number → no answer.', 'All numbers even → the empty list.', 'Negative odd numbers: -3 % 2 is -1 in JavaScript, so test with & 1 or Math.abs.', 'The empty subset has sum 0, which is even, so it never appears.'],
    mistakes: ['Testing oddness with x % 2 === 1, which misses negative odd numbers.', 'Including the empty subset.', 'Reusing one array for every subset, so all stored answers change together.'],
    hints: ['What happens to the parity of a sum when you add an odd number? An even one?', 'If you fix one odd number, how many answers does each subset of the others give?'],
    interview: 'Start with bitmask enumeration and the parity test. Then use the pairing argument to show there are exactly 2^(n-1) answers when an odd number exists, and generate them directly. Mention the negative-number trap in % 2.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '5, -2, 8, -7' }, why: 'Two odd numbers, two even ones, negatives included: 8 of the 16 subsets are odd.' },
    { name: 'All even', raw: { nums: '6, -4, 10' }, why: 'No odd number at all, so no subset can have an odd sum.' },
    { name: 'One odd number', raw: { nums: '9' }, why: 'The smallest case: the only subset is [9], and it is odd.' },
    { name: 'Six numbers', raw: { nums: '11, 0, -13, 20, 3, 14' }, why: 'The largest size here: 32 of the 64 subsets have an odd sum.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 20 : 10000;
    const allEven = rand() < 0.15;
    const set = new Set<number>();
    while (set.size < n) set.add(allEven ? 2 * randInt(rand, -hi / 2, hi / 2) : randInt(rand, -hi, hi));
    return { nums: [...set].join(', ') };
  },
});
