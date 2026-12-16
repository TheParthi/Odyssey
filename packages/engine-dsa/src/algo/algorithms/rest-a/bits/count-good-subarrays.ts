import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'counts the blocks of neighbours whose bitwise OR equals one of the values inside the block',
  'nums (the values)',
  'A plain function over one array; nothing here needs a class.',
  'Permission masks: a run of users is "covered" when one user already holds every permission any of them holds.',
);

function orPicture(v: Readonly<Record<string, unknown>>, nums: ReadonlyArray<number>): Viz | null {
  const i = v['i'];
  const j = v['j'];
  const or = v['or'];
  if (typeof i !== 'number' || typeof j !== 'number' || typeof or !== 'number' || j >= nums.length) return null;
  const width = Math.max(4, Math.max(...nums).toString(2).length);
  const rows = nums.slice(i, j + 1).map((x, d) => ({ label: `nums[${String(i + d)}]`, value: x }));
  rows.push({ label: 'or', value: or });
  return { kind: 'bits', width, rows, hot: rows.length - 1 };
}

export const countGoodSubarrays = problem<In, number>({
  id: 'count-good-subarrays',
  title: 'Count Good Subarrays',
  source: restCredit(1310, 'Count Good Subarrays', [tufPage('count-good-subarrays', 'Count Good Subarrays')]),
  family: 'bits',
  catalogueIds: ['t1310'],
  fields: [{ name: 'nums', label: 'Values', hint: 'Whole numbers from 0 to 15, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 values, each 0–15 (four bits). (The original allows 100,000 values up to 10^9; small values keep every bit visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 15 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let count = 0;
    for (let s = 0; s < nums.length; s++) {
      for (let e = s; e < nums.length; e++) {
        const block = nums.slice(s, e + 1);
        if (Math.max(...block) === block.reduce((acc, v) => acc | v, 0)) count++;
      }
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    const bits = orPicture(v, input.nums);
    if (bits !== null) return bits;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'OR every block, then search it',
    idea: 'For every block nums[i..j], build its OR one value at a time, then scan the block again to see whether some value equals that OR. Three nested loops make this O(n³).',
    watch: ['total', 'i', 'or', 'j', 'found', 't'],
    listing: `function solve({ nums }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let or = 0;
    for (let j = i; j < nums.length; j++) {
      or = or | nums[j];
      let found = false;
      for (let t = i; t <= j; t++) {
        if (nums[t] === or) {
          found = true;
        }
      }
      if (found) {
        total++;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good blocks at 0.', 'No block has been checked yet.', 'total goes up by one for each good block found.', 'Collecting the blocks in a list would cost memory for nothing.', 'Counting the candidates that pass a test.'),
      N(3, 'Picks the start i of the block.', 'Every index can be where a good block begins.', 'i runs over every index once.', 'Starting from the right end instead gives the same count.', 'The outer loop of an all-blocks search.'),
      N(4, 'Starts the OR of the block at 0.', 'Zero has no bits set, so OR-ing values into it collects exactly their bits.', 'or is reset for every new start.', 'Starting at nums[i] works too but needs a special first step.', 'The identity value of an OR accumulator.'),
      N(5, 'Extends the block to end at j.', 'Blocks from i are checked from shortest to longest.', 'j starts at i and moves right one value at a time.', 'Recomputing the OR from scratch for each j would add another loop.', 'Growing a range from a fixed left end.'),
      N(6, 'Adds the bits of nums[j] to the block OR.', 'The OR of the block is every bit set in any of its values.', 'The | operator keeps every bit that is 1 in either side.', 'Bits only ever get added, so the OR never shrinks as the block grows.', 'Folding a block into one bitmask.'),
      N(7, 'Starts with "no value equals the OR yet".', 'The search below may or may not find a match.', 'found is a plain boolean flag.', 'Using some() would hide the scan inside one call.', 'Searching with a flag.'),
      N(8, 'Walks through the block again, value by value.', 'The OR has to equal a value that is actually inside the block.', 't runs from i to j inclusive.', 'Keeping a set of the block values avoids this rescan; see the next approach.', 'A linear search inside a range.'),
      N(9, 'Checks whether nums[t] equals the block OR.', 'That value would already hold every bit of the block.', 'A strict equality between two numbers.', 'Comparing with >= would be wrong: a bigger value may miss some bits.', 'Testing a candidate against a target.'),
      N(10, 'Notes that a matching value was found.', 'One match is enough to make the block good.', 'found becomes true and stays true.', 'A break here would save steps; the flag keeps the loop simple.', 'Recording a search hit.'),
      N(13, 'Checks whether this block is good.', 'Only good blocks are counted.', 'found is true when some value equalled the OR.', 'Counting inside the inner loop could count one block twice.', 'Turning a search result into a count.'),
      N(14, 'Counts this good block.', 'The answer is the number of good blocks.', 'total grows by one.', 'Adding found as a number (true → 1) is shorter but less clear.', 'Tallying successes.'),
      N(18, 'Returns the number of good blocks.', 'Every block nums[i..j] has been tested once.', 'total holds the final count.', 'Returning a list of blocks would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'There are about n²/2 blocks and each is rescanned, up to n values; only a few numbers are stored.' },
  },
  better: {
    name: 'Keep the block values in a set',
    idea: 'While extending a block from i, keep both its OR and a set of the values inside it. Checking whether the OR is one of those values is then a single set lookup, which removes the rescan and gives O(n²).',
    watch: ['total', 'i', 'or', 'inside', 'j'],
    listing: `function solve({ nums }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let or = 0;
    const inside = new Set();
    for (let j = i; j < nums.length; j++) {
      or = or | nums[j];
      inside.add(nums[j]);
      if (inside.has(or)) {
        total++;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good blocks at 0.', 'No block has been checked yet.', 'total goes up by one for each good block found.', 'Collecting the blocks would cost memory for nothing.', 'Counting the candidates that pass a test.'),
      N(3, 'Picks the start i of the block.', 'Every index can be where a good block begins.', 'i runs over every index once.', 'Starting from the right end gives the same count.', 'The outer loop of an all-blocks search.'),
      N(4, 'Starts the OR of the block at 0.', 'Zero has no bits set, so it collects exactly the bits OR-ed in.', 'or is reset for every new start.', 'Starting at nums[i] needs a special first step.', 'The identity value of an OR accumulator.'),
      N(5, 'Opens an empty set of the values in the block.', 'It answers "is this number inside the block?" without a rescan.', 'A new set for each start, because the block starts over.', 'A count array indexed by value also works for small values.', 'Membership tests on a growing range.'),
      N(6, 'Extends the block to end at j.', 'Blocks from i are checked from shortest to longest.', 'j starts at i and moves right one value at a time.', 'Starting j at i + 1 would skip single-value blocks.', 'Growing a range from a fixed left end.'),
      N(7, 'Adds the bits of nums[j] to the block OR.', 'The OR of the block is every bit set in any of its values.', 'The | operator keeps every bit that is 1 in either side.', 'Recomputing the OR from scratch would cost a loop.', 'Folding a block into one bitmask.'),
      N(8, 'Adds nums[j] to the set of block values.', 'The set must hold exactly the values in nums[i..j].', 'Set.add ignores a value already present.', 'An array with includes would bring the rescan back.', 'Keeping a membership set in step with a range.'),
      N(9, 'Checks whether the OR is one of the block values.', 'That is exactly the definition of a good block.', 'Set.has answers in constant time on average.', 'Scanning the block would cost O(n) per check.', 'Replacing a search with a lookup.'),
      N(10, 'Counts this good block.', 'The answer is the number of good blocks.', 'total grows by one.', 'Adding a boolean as a number is shorter but less clear.', 'Tallying successes.'),
      N(14, 'Returns the number of good blocks.', 'Every block nums[i..j] has been tested once.', 'total holds the final count.', 'Returning the blocks would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'About n²/2 blocks, each checked with one constant-time set lookup; the set holds at most n values.' },
  },
  optimal: {
    name: 'Count blocks owned by each value, bit by bit',
    idea: 'A block is good exactly when one of its values contains every bit of all the others. Give each good block to the leftmost value that equals its OR. Value p owns the blocks that stay between two walls: on the left, the nearest value with a bit p lacks or an equal value; on the right, the nearest value with a bit p lacks. Tracking the last position of each bit finds both walls, so p owns (p - left wall) × (right wall - p) blocks.',
    watch: ['n', 'B', 'left', 'last', 'lastSame', 'p', 'wall', 'b', 'next', 'total'],
    pic(v, input) {
      const n = input.nums.length;
      const marks: Record<string, number> = {};
      if (typeof v['p'] === 'number' && v['p'] >= 0 && v['p'] < n) marks['p'] = v['p'];
      if (typeof v['wall'] === 'number' && v['wall'] >= 0 && v['wall'] < n) marks['wall'] = v['wall'];
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const B = Math.max(...nums).toString(2).length;
  const left = new Array(n).fill(-1);
  const last = new Array(B).fill(-1);
  const lastSame = new Map();
  for (let p = 0; p < n; p++) {
    let wall = lastSame.has(nums[p]) ? lastSame.get(nums[p]) : -1;
    for (let b = 0; b < B; b++) {
      if (((nums[p] >> b) & 1) === 0) {
        wall = Math.max(wall, last[b]);
      } else {
        last[b] = p;
      }
    }
    left[p] = wall;
    lastSame.set(nums[p], p);
  }
  const next = new Array(B).fill(n);
  let total = 0;
  for (let p = n - 1; p >= 0; p--) {
    let wall = n;
    for (let b = 0; b < B; b++) {
      if (((nums[p] >> b) & 1) === 0) {
        wall = Math.min(wall, next[b]);
      } else {
        next[b] = p;
      }
    }
    total += (p - left[p]) * (wall - p);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'It is used for array sizes and as the "no wall on the right" position.', 'n = nums.length.', 'Writing nums.length everywhere works but is longer.', 'Naming a size used many times.'),
      N(3, 'Works out how many bits the largest value needs, B.', 'Only bits that some value can have need tracking.', 'toString(2) writes the maximum in binary; its length is the bit count (at least 1).', 'A fixed 30 bits would cover the original limits but adds empty work here.', 'Sizing a per-bit table.'),
      N(4, 'Makes room for each position\'s left wall, starting at -1.', 'The second pass needs the left wall of every p.', '-1 means "no wall: the block may start at index 0".', 'Storing the count of starts (p - wall) instead works the same.', 'Saving the result of a left-to-right pass for a right-to-left one.'),
      N(5, 'Makes a table of the last index where each bit was set, starting at -1.', 'The nearest value with a bit p lacks is the latest of those positions.', 'last[b] is updated whenever a value with bit b goes by.', 'Searching back through the array for each p would cost O(n) per value.', 'Nearest-occurrence tables for each bit.'),
      N(6, 'Opens a map from a value to the last index where it appeared.', 'An equal value to the left must stop p\'s blocks, so each block is owned once.', 'Keys are values, map values are indices.', 'Letting equal values share blocks would count some blocks twice.', 'Breaking ties by "leftmost wins".'),
      N(7, 'Takes each position p from left to right.', 'The left walls depend only on what lies to the left of p.', 'p runs from 0 to n - 1.', 'Both walls could be found by scanning out from p, at O(n) per value.', 'A left-to-right pass that remembers the past.'),
      N(8, 'Starts p\'s left wall at the last equal value, or -1.', 'An equal value on the left would already own any block that reaches it.', 'lastSame.get gives that index when the value was seen before.', 'Starting at -1 and ignoring ties double-counts blocks with two equal maxima.', 'Applying a tie-break rule.'),
      N(9, 'Looks at each bit b of nums[p].', 'Bits that p lacks decide where its blocks must stop.', 'b runs from 0 to B - 1.', 'Looping over set bits only would skip the bits that matter here.', 'Per-bit processing of a number.'),
      N(10, 'Checks whether bit b is missing from nums[p].', 'A value with that bit cannot be inside a block that p owns.', 'Shifting right by b and masking with 1 reads bit b.', 'Testing nums[p] & (1 << b) works the same for small numbers.', 'Reading one bit of a number.'),
      N(11, 'Moves the left wall to the last value that has bit b.', 'Blocks owned by p must start after that value.', 'Math.max keeps the nearest wall among all missing bits.', 'Checking every earlier value instead would cost O(n).', 'Taking the closest of several blockers.'),
      N(13, 'Records that bit b was last seen at p.', 'p has this bit, so it may block later values that lack it.', 'last[b] becomes p.', 'Updating before reading the walls would wrongly make p block itself.', 'Keeping a nearest-occurrence table current.'),
      N(16, 'Saves p\'s left wall.', 'The right-to-left pass needs it to count p\'s blocks.', 'left[p] is set to wall.', 'Recomputing it later would repeat the work.', 'Storing a per-index result.'),
      N(17, 'Records p as the latest index of its value.', 'A later equal value must stop at p.', 'lastSame.set overwrites any older index.', 'Keeping the first index instead would let ties slip through.', 'Remembering the most recent occurrence.'),
      N(19, 'Makes a table of the next index where each bit is set, starting at n.', 'The nearest value on the right with a bit p lacks ends p\'s blocks.', 'n means "no such value: blocks may reach the end".', 'Scanning right from each p would cost O(n) per value.', 'Nearest-occurrence tables, looking right.'),
      N(20, 'Starts the count of good blocks at 0.', 'Each value adds the number of blocks it owns.', 'total is a plain number sum.', 'Counting blocks one by one would be quadratic.', 'Summing contributions per element.'),
      N(21, 'Takes each position p from right to left.', 'The right walls depend only on what lies to the right of p.', 'p runs from n - 1 down to 0.', 'A second left-to-right pass cannot see the future values.', 'A right-to-left pass that remembers the future.'),
      N(22, 'Starts p\'s right wall at n.', 'With no blocker, p\'s blocks may reach the last index.', 'wall = n means "past the end".', 'Equal values are not walls on this side; the leftmost copy owns the block.', 'A default boundary.'),
      N(23, 'Looks at each bit b of nums[p] again.', 'The bits p lacks decide where its blocks must stop on the right.', 'b runs from 0 to B - 1.', 'Merging both passes into one loop is not possible: the walls look in opposite directions.', 'Per-bit processing of a number.'),
      N(24, 'Checks whether bit b is missing from nums[p].', 'A value with that bit cannot be in a block that p owns.', 'Shift right by b and mask with 1.', 'Testing nums[p] & (1 << b) is the same for small numbers.', 'Reading one bit of a number.'),
      N(25, 'Moves the right wall to the next value that has bit b.', 'p\'s blocks must end before that value.', 'Math.min keeps the nearest wall among all missing bits.', 'Scanning ahead value by value would cost O(n).', 'Taking the closest of several blockers.'),
      N(27, 'Records that bit b is next seen at p.', 'Values to the left of p that lack this bit must stop before p.', 'next[b] becomes p.', 'Updating before reading the walls would make p block itself.', 'Keeping a nearest-occurrence table current.'),
      N(30, 'Adds the number of blocks p owns.', 'A block owned by p starts after the left wall and ends before the right wall.', 'There are p - left[p] possible starts and wall - p possible ends.', 'Listing the blocks would cost their number; multiplying costs one step.', 'Counting ranges by their choice of ends.'),
      N(32, 'Returns the total number of good blocks.', 'Every good block was owned by exactly one value.', 'total is the sum of all owned counts.', 'In other languages this sum needs a 64-bit integer.', 'The end of a contribution count.'),
    ],
    complexity: { time: 'O(n·B)', space: 'O(n + B)', reason: 'Two passes over the n values, each looking at B bits (about 30 for the original limits); the walls take n slots and the bit tables B.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers that are 0 or more, count the blocks of neighbouring values that are good. A block is good when the bitwise OR of all its values is equal to at least one value inside that block.',
    inputFormat: 'nums: a list of whole numbers, each 0 or more.',
    outputFormat: 'One number: how many good blocks there are (it can exceed the 32-bit range for long inputs).',
    intuition: 'The OR is at least as large as every value in the block, and a value equals the OR only if it already holds every bit of the others. So a good block is one where a single value "covers" all the rest; equivalently, the largest value equals the OR. Count, for each value, the blocks it covers and owns.',
    bruteForce: 'For every block, build the OR and rescan the block for a matching value: O(n³). Keeping a set of the block values while it grows cuts this to O(n²).',
    optimal: 'Give each good block to its leftmost value equal to the OR. That value p owns every block between the nearest blocker on each side (a value with a bit p lacks, or on the left an equal value). Per-bit "last seen" tables find both walls in O(B) each, and p owns (p - left) × (right - p) blocks: O(n·B) in total.',
    edgeCases: ['A single value → its one block is good, so the answer is 1.', 'All values equal → every block is good: n(n + 1)/2.', 'Values that share no bits (1, 2, 4) → only the single-value blocks are good.', 'Zeros: a block of zeros has OR 0, so it is good; a zero next to 5 is covered by 5.'],
    mistakes: ['Counting a block once per value equal to its OR, which double-counts blocks with repeated maxima.', 'Comparing the OR with the maximum using >= instead of ==.', 'Storing the total in a 32-bit integer for long inputs.'],
    hints: ['When can the OR of a block equal one of its values? What must that value contain?', 'Fix the value that equals the OR. How far left and right can the block stretch?', 'If two equal values could both claim a block, which one should get it?'],
    interview: 'State the key fact first: a block is good when one value contains every bit of the others (its maximum equals its OR). Give the O(n²) grow-and-check, then the contribution count with per-bit nearest blockers and a leftmost tie-break; mention the 64-bit answer.',
  },
  examples: [
    { name: 'Covering values and ties', raw: { nums: '5, 1, 4, 5, 2' }, why: '5 covers 1 and 4 but not 2; the two 5s show why ties need a rule. 10 of the 15 blocks are good.' },
    { name: 'Disjoint bits', raw: { nums: '1, 2, 8' }, why: 'No value covers another, so only the three single-value blocks are good.' },
    { name: 'One value', raw: { nums: '0' }, why: 'The smallest input: one block, with OR 0, which is good.' },
    { name: 'All equal', raw: { nums: '6, 6, 6' }, why: 'Every block has OR 6 and contains 6, so all 6 blocks count — each exactly once.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const pool: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 12, 13, 15];
    const nums = Array.from({ length: n }, (): number => (rand() < 0.7 ? pool[randInt(rand, 0, pool.length - 1)] ?? 0 : randInt(rand, 0, 15)));
    return { nums: nums.join(', ') };
  },
});
