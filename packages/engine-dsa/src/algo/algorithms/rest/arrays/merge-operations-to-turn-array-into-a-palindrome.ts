import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest merges of neighbouring entries needed to make the array read the same both ways',
  'nums',
  'A plain function is enough: one array in, one count out.',
  'Balancing two ends by combining pieces: matching loads, packets or chunks from both sides.',
);

export const mergeOperationsToPalindrome = problem<In, number>({
  id: 'merge-operations-to-turn-array-into-a-palindrome',
  title: 'Merge Operations to Turn Array Into a Palindrome',
  source: restCredit(386, 'Merge Operations to Turn Array Into a Palindrome', [
    tufPage('merge-operations-to-turn-array-into-a-palindrome', 'Merge Operations to Turn Array Into a Palindrome'),
    doocs(2422, 'Merge Operations to Turn Array Into a Palindrome'),
    leetcode('merge-operations-to-turn-array-into-a-palindrome', 2422, 'Merge Operations to Turn Array Into a Palindrome'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0386'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Positive whole numbers from 1 to 20, separated by commas. 1 to 7 of them.' }],
  limits: '1–7 numbers, each 1 to 20. (The original allows 100,000 numbers up to 10^6; seven keeps the brute force, which tries every way to cut the array, within the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 7, lo: 1, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const prefixes = new Set<number>();
    let run = 0;
    for (const x of nums.slice(0, -1)) {
      run += x;
      prefixes.add(run);
    }
    const total = nums.reduce((s, x) => s + x, 0);
    const keptCuts = [...prefixes].filter((p) => prefixes.has(total - p)).length;
    return nums.length - 1 - keptCuts;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = v['i'];
    const j = v['j'];
    if (typeof i === 'number' && i < input.nums.length) marks['i'] = i;
    if (typeof j === 'number' && j >= 0) marks['j'] = j;
    const settled = input.nums.flatMap((_, k) => ((typeof i === 'number' && k < i) || (typeof j === 'number' && k > j) ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every way to cut the array into blocks',
    idea: 'Any finished array is the original cut into consecutive blocks, each replaced by its sum, and a cut into b blocks costs n - b merges. Try every set of cut points, keep the cuts whose block sums read the same both ways, and use the one with the most blocks.',
    watch: ['mask', 'g', 'sum', 'blocks', 'most'],
    pic(v, input) {
      const blocks = v['blocks'];
      return Array.isArray(blocks) && blocks.length > 0 ? arrayViz(blocks as number[], { highlight: [blocks.length - 1] }) : arrayViz(input.nums);
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  let most = 1;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const blocks = [];
    let sum = nums[0];
    for (let g = 1; g < n; g++) {
      if ((mask >> (g - 1)) & 1) {
        blocks.push(sum);
        sum = nums[g];
      } else {
        sum += nums[g];
      }
    }
    blocks.push(sum);
    const flipped = blocks.slice().reverse();
    if (blocks.join() === flipped.join() && blocks.length > most) {
      most = blocks.length;
    }
  }
  return n - most;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the array as n.', 'The number of gaps between entries, n - 1, sets how many cut patterns exist.', 'A plain copy of nums.length.', 'Reading nums.length each time works the same; n is shorter.', 'Naming a size used in several places.'),
      N(3, 'Starts the best block count at 1.', 'Merging everything into one block is always a palindrome, so 1 block is always possible.', 'most = 1 means n - 1 merges in the worst case.', 'Starting at 0 would also work since the all-merged pattern is tried too.', 'Seeding a maximum with a choice that always works.'),
      N(4, 'Tries every pattern of cuts, one bit per gap.', 'Each of the n - 1 gaps is either cut or merged, giving 2^(n-1) patterns.', 'mask counts from 0 to 2^(n-1) - 1; bit g - 1 says whether the gap before index g is cut.', 'Recursion over the gaps would enumerate the same patterns.', 'Enumerating all subsets with a bitmask.'),
      N(5, 'Starts an empty list of block sums for this pattern.', 'The blocks are built fresh for each cut pattern.', 'An empty array that collects one sum per finished block.', 'Reusing one array would need clearing each time.', 'Building the candidate described by a bitmask.'),
      N(6, 'Starts the first block with the first number.', 'Every pattern begins a block at index 0.', 'sum holds the running total of the block being built.', 'Starting sum at 0 and looping from index 0 needs an extra case for the first cut.', 'Accumulating a run until it is closed.'),
      N(7, 'Walks the gaps, from the one before index 1 to the one before index n - 1.', 'At each gap the pattern decides whether to close the block.', 'g is the index right after the gap.', 'Walking the bits of mask directly would be harder to read.', 'Decoding a bitmask position by position.'),
      N(8, 'Checks whether this pattern cuts at the gap before g.', 'A cut closes the current block; no cut merges nums[g] into it.', 'Shifts mask right by g - 1 and tests the lowest bit.', 'mask & (1 << (g - 1)) is an equivalent test.', 'Reading one bit of a subset mask.'),
      N(9, 'Closes the current block and stores its sum.', 'The cut ends this block here.', 'push appends the finished sum.', 'Storing start and end indices instead would also allow drawing the blocks.', 'Emitting a finished group.'),
      N(10, 'Starts a new block with nums[g].', 'The entry after a cut begins the next block.', 'sum is reset to this single value.', 'Setting sum to 0 and adding nums[g] would be two steps for one idea.', 'Opening a new group after a boundary.'),
      N(12, 'Merges nums[g] into the current block.', 'Without a cut, this entry joins the block on its left.', 'Adds the value to the running sum.', 'This addition is exactly what one merge operation does.', 'Extending the open group.'),
      N(15, 'Closes the last block.', 'The final block has no cut after it, so the loop never stored it.', 'push appends the last running sum.', 'Forgetting this line loses the last block of every pattern.', 'Flushing the last group after a loop.'),
      N(16, 'Makes a reversed copy of the block sums.', 'A palindrome equals its own reverse.', 'slice copies, then reverse flips the copy.', 'Comparing blocks[t] with blocks[b - 1 - t] in a loop avoids the copy.', 'Testing a sequence for symmetry.'),
      N(17, 'Checks that the blocks read the same both ways and beat the best count.', 'Only palindromic patterns are allowed, and more blocks means fewer merges.', 'join turns each array into text such as "3,3,3" so the two can be compared with ===.', 'Comparing arrays with === would test identity, which is always false here.', 'Filtering candidates, then keeping the best.'),
      N(18, 'Records this pattern\'s block count as the best.', 'It is the largest palindrome found so far.', 'most becomes blocks.length.', 'Keeping the blocks too would show the final array.', 'Updating a running maximum.'),
      N(21, 'Returns the merges needed for the best pattern.', 'Each merge turns two entries into one, so going from n entries to most blocks takes n - most merges.', 'A single subtraction.', 'Counting merges during the decoding gives the same number with more code.', 'Converting a kept count into a removed count.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'There are 2^(n-1) cut patterns and each one is decoded and checked in O(n) steps with an O(n) list of block sums.' },
  },
  optimal: {
    name: 'Greedy two pointers that merge the smaller end',
    idea: 'Compare the running block at the left end with the one at the right end. Equal: they are a matching pair, so move both inward. Unequal: the smaller one can never be matched as it is, so merge its next neighbour into it, and count one merge.',
    watch: ['i', 'j', 'left', 'right', 'ops'],
    listing: `function solve({ nums }) {
  let i = 0;
  let j = nums.length - 1;
  let left = nums[i];
  let right = nums[j];
  let ops = 0;
  while (i < j) {
    if (left < right) {
      i++;
      left += nums[i];
      ops++;
    } else if (left > right) {
      j--;
      right += nums[j];
      ops++;
    } else {
      i++;
      j--;
      left = nums[i];
      right = nums[j];
    }
  }
  return ops;
}`,
    notes: [
      header,
      N(2, 'Puts the left pointer on the first entry.', 'The outer ends of a palindrome must match first.', 'i marks the last index swallowed into the left block.', 'Copying the array and really merging would cost O(n) per merge.', 'Opening a two-pointer pass from both ends.'),
      N(3, 'Puts the right pointer on the last entry.', 'It is the partner of the left end.', 'j marks the last index swallowed into the right block.', 'Reversing a copy to compare would not tell you what to merge.', 'Opening a two-pointer pass from both ends.'),
      N(4, 'Starts the left block\'s sum with the first value.', 'left is what the outermost left entry is worth after any merges so far.', 'A running total instead of an actual merged array.', 'Writing merged values back into nums would also work but changes the input.', 'Simulating merges by keeping only running sums.'),
      N(5, 'Starts the right block\'s sum with the last value.', 'right is what the outermost right entry is worth after merges.', 'A running total for the right end.', 'Same choice as the left: sums, not a modified array.', 'Simulating merges by keeping only running sums.'),
      N(6, 'Starts the merge count at zero.', 'No merge has been done yet.', 'Grows by one for every merge on either side.', 'Counting the matched pairs and subtracting would give the same result.', 'Counting operations as they happen.'),
      N(7, 'Keeps going while the two ends are separate entries.', 'When i meets or passes j, the middle needs no partner and everything outside matches.', 'Each pass moves at least one pointer inward.', 'A for loop does not fit, because either pointer may move.', 'The loop of a meet-in-the-middle squeeze.'),
      N(8, 'Checks whether the left block is smaller than the right one.', 'The smaller end cannot match as it is and can only grow by merging.', 'A plain comparison of the two running sums.', 'Merging the larger end would only widen the gap.', 'Deciding which side must act in a greedy squeeze.'),
      N(9, 'Moves the left pointer onto its next neighbour.', 'That neighbour is about to be merged into the left block.', 'i grows by exactly one.', 'Merging any other pair would not help the ends match.', 'Swallowing the next entry from the left.'),
      N(10, 'Merges the neighbour into the left block.', 'One merge replaces two adjacent entries by their sum.', 'Adds nums[i] to the running left sum.', 'Nothing about the right block changes.', 'Applying one merge to a running total.'),
      N(11, 'Counts that merge.', 'Every merge is one operation in the answer.', 'ops grows by one.', 'Deriving it later from pointer positions is possible but harder to see.', 'Tallying operations as they happen.'),
      N(12, 'Otherwise checks whether the right block is the smaller one.', 'Then the right end must grow by merging.', 'Taken only when left is not smaller; a strict > test.', 'A plain else would also merge when the two are equal, which wastes merges.', 'The mirror case of a greedy squeeze.'),
      N(13, 'Moves the right pointer onto its next neighbour.', 'That neighbour joins the right block.', 'j shrinks by one.', 'Same reasoning as the left side, mirrored.', 'Swallowing the next entry from the right.'),
      N(14, 'Merges the neighbour into the right block.', 'One merge on the right side.', 'Adds nums[j] to the running right sum.', 'The left block is left alone.', 'Applying one merge to a running total.'),
      N(15, 'Counts that merge.', 'Every merge is one operation in the answer.', 'ops grows by one.', 'The same counter serves both sides.', 'Tallying operations as they happen.'),
      N(17, 'Moves the left pointer past the matched block.', 'The two ends are equal, so they form a matching pair and are done.', 'i grows by one, onto the next untouched entry.', 'Merging them further would only cost extra operations.', 'Settling a matched pair in a squeeze.'),
      N(18, 'Moves the right pointer past its matched block.', 'Its partner on the left is settled too.', 'j shrinks by one.', 'Both pointers must move together, or the pair would be counted again.', 'Settling a matched pair in a squeeze.'),
      N(19, 'Starts a fresh left block at the new i.', 'The next pair to match begins with a single entry.', 'left becomes nums[i]; if i has passed j the loop ends before it is used.', 'Carrying the old sum over would mix in an entry already matched.', 'Resetting a running sum for the next group.'),
      N(20, 'Starts a fresh right block at the new j.', 'Its partner block also begins with a single entry.', 'right becomes nums[j].', 'Same reasoning as the left block.', 'Resetting a running sum for the next group.'),
      N(23, 'Returns the number of merges made.', 'Every outer pair now matches, so the array reads the same both ways.', 'ops is 0 when the input already was a palindrome.', 'Returning the final array would answer a different question.', 'The end of a greedy squeeze.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every pass moves at least one pointer one step inward, so there are fewer than n passes; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You have an array of positive whole numbers. In one operation you may pick two neighbouring entries and replace them by a single entry holding their sum, so the array gets one shorter. Find the smallest number of operations after which the array reads the same from left to right as from right to left.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the fewest merges needed.',
    intuition: 'Look at the two outermost entries. If they are equal, they can be the outer pair of the palindrome and are done. If not, the smaller one can never be matched as it stands; with positive numbers the only way to grow it is to merge its neighbour in. So the smaller end must merge, and there is no choice to get wrong.',
    bruteForce: 'Every final array is the original cut into consecutive blocks. Try all 2^(n-1) ways to cut, keep the palindromic ones and take the one with the most blocks: O(2^n · n).',
    optimal: 'Two pointers with running sums: equal ends move both pointers inward, otherwise the smaller end swallows its neighbour and one merge is counted. O(n) time, O(1) memory.',
    edgeCases: ['One entry → already a palindrome, 0 merges.', 'An array that already reads the same both ways → 0.', 'Two different entries → they must merge into one: 1 merge.', 'Merging everything into one entry always works, so an answer always exists (at most n - 1).'],
    mistakes: ['Merging the larger end, or both ends, instead of only the smaller one.', 'Forgetting to reset the running sums after a matched pair.', 'Really building the merged array each time, which turns O(n) into O(n²).'],
    hints: ['If the first and last entries are different, which of them can never be the matched end as it is?', 'Do you need to rebuild the array after a merge, or is a running sum at each end enough?'],
    interview: 'Point out that the numbers are positive: that is what makes "merge the smaller end" safe, because merging only increases a sum. Then argue the greedy step: an unequal smaller end must absorb its neighbour in every solution, so doing it now loses nothing.',
  },
  examples: [
    { name: 'Merges on both sides', raw: { nums: '1, 2, 3, 1, 2' }, why: 'The left end merges once, then the right end once, and the result 3, 3, 3 is a palindrome: 2 merges.' },
    { name: 'Single entry', raw: { nums: '5' }, why: 'The smallest input is already a palindrome: 0 merges.' },
    { name: 'Already a palindrome', raw: { nums: '2, 7, 2' }, why: 'The ends match straight away and the middle needs no partner: 0 merges.' },
    { name: 'Two unequal entries', raw: { nums: '1, 2' }, why: 'They can only become one entry: 1 merge.' },
    { name: 'Right side merges twice', raw: { nums: '3, 1, 1, 1' }, why: 'The right end grows 1 → 2 → 3 to match the left 3: 2 merges.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const hi = rand() < 0.5 ? 3 : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
