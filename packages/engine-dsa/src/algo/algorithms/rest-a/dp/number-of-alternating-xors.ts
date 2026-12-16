import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target1: number;
  readonly target2: number;
}

const header = solveNote(
  'counts the ways to cut nums into blocks whose XORs go target1, target2, target1, … in turn',
  'nums, target1 and target2',
  'A plain function is enough; the counting state is a few numbers and tables.',
  'Counting ways to cut a sequence into pieces that must each satisfy a rule.',
);

const MOD = 1000000007;

export const numberOfAlternatingXors = problem<In, number>({
  id: 'number-of-alternating-xors',
  title: "Number of Alternating XOR's",
  source: restCredit(1360, "Number of Alternating XOR's", [
    page('TakeUForward practice page: "Number of Alternating XOR\'s"', 'https://takeuforward.org/practice/dsa/number-of-alternating-xors'),
  ]),
  family: 'dp',
  catalogueIds: ['t1360'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 8 of them.' },
    { name: 'target1', label: 'target1', hint: 'A whole number from 0 to 100: the XOR every odd-numbered block (1st, 3rd, …) must have.' },
    { name: 'target2', label: 'target2', hint: 'A whole number from 0 to 100, different from target1: the XOR every even-numbered block must have.' },
  ],
  limits: '1–8 numbers, each 0–100; targets 0–100 and different. (The original allows up to 100,000 numbers with values up to 100,000; eight keeps every cut of the slow version visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const t1 = intValue(raw['target1'], 'target1', 0, 100);
    if (!t1.ok) return t1;
    const t2 = intValue(raw['target2'], 'target2', 0, 100);
    if (!t2.ok) return t2;
    if (t1.input === t2.input) return err('target2', 'target2 must be different from target1.');
    return { ok: true, input: { nums: a.input, target1: t1.input, target2: t2.input } };
  },
  oracle({ nums, target1, target2 }) {
    const n = nums.length;
    let total = 0;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      const blocks: number[] = [0];
      nums.forEach((x, k) => {
        blocks[blocks.length - 1] = (blocks[blocks.length - 1] ?? 0) ^ x;
        if (k < n - 1 && (mask >> k) & 1) blocks.push(0);
      });
      if (blocks.every((b, k) => b === (k % 2 === 0 ? target1 : target2))) total++;
    }
    return total % MOD;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'start', 'end']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
    }
    if (v['needOne'] instanceof Map && v['needTwo'] instanceof Map) {
      const one = [...(v['needOne'] as Map<number, number>)].map(([k, x]): readonly [string, string] => [`next block XOR ${S(input.target1)}, prefix ${S(k)}`, S(x)]);
      const two = [...(v['needTwo'] as Map<number, number>)].map(([k, x]): readonly [string, string] => [`next block XOR ${S(input.target2)}, prefix ${S(k)}`, S(x)]);
      const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      return hashViz(input.nums, [...one, ...two], i, null);
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every way to cut',
    idea: 'From the current start, grow the next block one number at a time; whenever its XOR equals the target this block needs, count the ways to finish the rest with the other target. Reaching the end of the array is one finished way. Every cut is tried, so the work can double with each extra number.',
    watch: ['MOD', 'n', 'start', 'want', 'ways', 'x', 'end', 'next'],
    listing: `function solve({ nums, target1, target2 }) {
  const MOD = 1000000007;
  const n = nums.length;
  function count(start, want) {
    let ways = 0;
    let x = 0;
    if (start === n) return 1;
    for (let end = start; end < n; end++) {
      x = x ^ nums[end];
      if (x === want) {
        const next = want === target1 ? target2 : target1;
        ways = (ways + count(end + 1, next)) % MOD;
      }
    }
    return ways;
  }
  return count(0, target1);
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number answers are reduced by.', 'The true count can be astronomically large, so the problem asks for it modulo 10^9 + 7.', 'A constant used after every addition.', 'With eight numbers it never matters here, but the habit carries to the real limits.', 'Any counting problem with a modulo in the statement.'),
      N(3, 'Stores the length n of the array.', 'The recursion stops when a block would start at n.', 'nums.length read once.', 'Reading nums.length each time works too; a name reads better.', 'Bounding a recursion over positions.'),
      N(4, 'Declares count(start, want): ways to cut nums[start..] when the next block must XOR to want.', 'Each cut leaves a smaller version of the same question for the rest of the array.', 'start is where the next block begins; want is target1 or target2.', 'Passing a block number instead of want works; want is what the test needs.', 'Recursive enumeration of all splits.'),
      N(5, 'Starts this call\'s count of ways at zero.', 'Each block that fits adds the ways to finish after it.', 'A local let, separate for every call.', 'A global counter needs care to reset; a return value is cleaner.', 'Summing results of sub-calls.'),
      N(6, 'Starts the XOR of the growing block at zero.', 'Zero is the XOR of an empty block, and XOR-ing a number into it gives that number.', 'A local let updated as the block grows.', 'Recomputing the block\'s XOR from scratch each time costs a loop per length.', 'Running XOR over a growing range.'),
      N(7, 'If the start is past the last number, this is one finished way.', 'All numbers are already in blocks that each matched their target.', 'Returns 1 so the caller adds exactly one way.', 'Returning 0 here would make every count zero.', 'The base case of counting splits.'),
      N(8, 'Tries every end for the next block, from start to the last index.', 'The next block can be any length from 1 up to the rest of the array.', 'end moves one step right each pass.', 'Stopping early is not safe: XOR can return to the target after growing further.', 'Enumerating where a block ends.'),
      N(9, 'XORs nums[end] into the block.', 'The block now covers start..end, and x is its XOR.', 'x ^ nums[end] keeps the running value.', 'A prefix-XOR table would give this in one lookup; the brute keeps it simple.', 'Extending a range by one element.'),
      N(10, 'Checks whether this block has the XOR it must have.', 'Only a matching block may be cut here.', 'Compares x with want.', 'Checking against both targets would ignore the required order.', 'Filtering candidate cuts.'),
      N(11, 'Picks the target the following block will need.', 'Targets take turns: after target1 comes target2 and after target2 comes target1.', 'A conditional expression swaps between the two.', 'Passing a block index and testing its parity works the same.', 'Alternating between two states.'),
      N(12, 'Adds the ways to finish after this block.', 'Every way to cut the rest, after this block, is a different full cut.', 'Recurses from end + 1 with the other target and reduces modulo MOD.', 'Memoizing count(start, want) would turn this into a DP.', 'Combining sub-counts.'),
      N(15, 'Returns the number of ways found from this start.', 'All block ends were tried, so ways is complete for this call.', 'The caller adds it to its own total.', 'Returning a list of cuts would use far more memory.', 'Finishing a counting recursion.'),
      N(17, 'Counts the ways from the very start, where the first block needs target1.', 'The first block is block 1, which is odd-numbered.', 'count(0, target1) does all the work.', 'Starting with target2 would answer a different question.', 'Launching the recursion.'),
    ],
    complexity: { time: 'O(n·2^n)', space: 'O(n)', reason: 'There are up to 2^(n-1) ways to cut, and each call scans the rest of the array; the recursion is at most n calls deep.' },
  },
  better: {
    name: 'Prefix XOR table, every block end against every block start',
    idea: 'With prefix XORs, the block from j to i - 1 has XOR pre[i] ^ pre[j]. Let odd[i] count the cuts of the first i numbers whose last block is odd-numbered and even[i] those whose last block is even-numbered (even[0] = 1 is the empty start). Each pair j < i adds even[j] to odd[i] when the block XOR is target1, or odd[j] to even[i] when it is target2.',
    watch: ['MOD', 'n', 'pre', 'odd', 'even', 'i', 'j', 'block'],
    listing: `function solve({ nums, target1, target2 }) {
  const MOD = 1000000007;
  const n = nums.length;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] ^ nums[i]);
  }
  const odd = new Array(n + 1).fill(0);
  const even = new Array(n + 1).fill(0);
  even[0] = 1;
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < i; j++) {
      const block = pre[i] ^ pre[j];
      if (block === target1) {
        odd[i] = (odd[i] + even[j]) % MOD;
      } else if (block === target2) {
        even[i] = (even[i] + odd[j]) % MOD;
      }
    }
  }
  return (odd[n] + even[n]) % MOD;
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number every count is reduced by.', 'The statement asks for the count modulo 10^9 + 7.', 'A constant applied after each addition.', 'BigInt would avoid the modulo but is slower and not what is asked.', 'Counting problems with large answers.'),
      N(3, 'Stores the length n of the array.', 'The tables have one slot per prefix length 0..n.', 'nums.length read once.', 'Using nums.length everywhere works; n is shorter.', 'Sizing DP tables.'),
      N(4, 'Starts the prefix-XOR list with 0, the XOR of no numbers.', 'pre[k] will be the XOR of the first k numbers.', 'A list with one entry for the empty prefix.', 'Starting empty would shift every index by one.', 'Prefix tables for range queries.'),
      N(5, 'Walks over the numbers to extend the prefix list.', 'Each number adds one more prefix.', 'i runs from 0 to n - 1.', 'reduce could build it, but a loop shows every step.', 'Building a prefix table.'),
      N(6, 'Appends the XOR of the first i + 1 numbers.', 'XOR of a longer prefix is the shorter one XOR the new number.', 'pre[i] ^ nums[i] pushed at the end.', 'Recomputing each prefix from scratch would cost O(n²).', 'Prefix sums, here with XOR instead of +.'),
      N(8, 'Makes odd, counts of cuts ending with an odd-numbered block.', 'odd[i] covers the first i numbers when the last block was block 1, 3, 5, ….', 'n + 1 zeros, one per prefix length.', 'One table with a parity index is the same thing.', 'DP with a small state per position.'),
      N(9, 'Makes even, counts of cuts ending with an even-numbered block.', 'even[i] covers the first i numbers when the last block was block 2, 4, ….', 'n + 1 zeros, one per prefix length.', 'Keeping both tables makes the alternation explicit.', 'Two-state DP over positions.'),
      N(10, 'Sets even[0] = 1: the empty start, ready for block 1.', 'Before any block, the next one is odd-numbered, just as after an even block.', 'One way to cut nothing at all.', 'A separate start case would repeat the inner loop for j = 0.', 'Seeding a counting DP.'),
      N(11, 'Picks i, the end (exclusive) of the last block.', 'Every prefix length from 1 to n gets its counts.', 'i runs from 1 to n.', 'Going backwards over suffixes works equally well.', 'Outer loop of a DP over positions.'),
      N(12, 'Picks j, where the last block starts.', 'Any earlier cut point can be the last cut.', 'j runs from 0 to i - 1.', 'A hash map of prefix values removes this loop (the optimal way).', 'Trying every previous state.'),
      N(13, 'Gets the XOR of the block nums[j..i - 1].', 'Equal prefix parts cancel out under XOR.', 'pre[i] ^ pre[j] in one step.', 'Looping over the block would add another factor of n.', 'Range XOR from prefix XORs.'),
      N(14, 'Checks whether the block could be an odd-numbered block.', 'Odd-numbered blocks must XOR to target1.', 'Compares block with target1.', 'The targets differ, so at most one of the two tests can be true.', 'Choosing a transition by value.'),
      N(15, 'Adds the cuts of the first j numbers that wait for an odd block.', 'Each of them, followed by this block, ends with an odd-numbered block.', 'odd[i] += even[j], modulo MOD.', 'Forgetting the modulo is harmless here but wrong at the real limits.', 'Adding up DP transitions.'),
      N(16, 'Otherwise checks whether the block could be even-numbered.', 'Even-numbered blocks must XOR to target2.', 'Taken only when block is not target1.', 'A second plain if is fine too, as the targets differ.', 'Second transition of a two-state DP.'),
      N(17, 'Adds the cuts of the first j numbers that end with an odd block.', 'After an odd block comes an even one, and this block fits.', 'even[i] += odd[j], modulo MOD.', 'Using even[j] here would allow two even blocks in a row.', 'Alternating-state transitions.'),
      N(21, 'Returns the cuts of the whole array, whichever block came last.', 'A cut may end on an odd or an even block.', 'odd[n] + even[n], modulo MOD; even[n] never includes the empty start because n is at least 1.', 'Returning only odd[n] would miss cuts with an even number of blocks.', 'Reading the answer from final states.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair j < i is checked once in O(1) thanks to the prefix XORs; three tables of n + 1 entries are kept.' },
  },
  optimal: {
    name: 'Count prefix XORs in two hash maps',
    idea: 'A block ending here with XOR target1 must start where the prefix XOR was pre ^ target1. So keep, for each prefix value, how many cuts there are that wait for an odd block (needOne) or for an even block (needTwo). Each number then needs just two lookups and two updates.',
    watch: ['MOD', 'needOne', 'needTwo', 'pre', 'endOne', 'endTwo', 'i'],
    listing: `function solve({ nums, target1, target2 }) {
  const MOD = 1000000007;
  const needOne = new Map();
  const needTwo = new Map();
  needOne.set(0, 1);
  let pre = 0;
  let endOne = 0;
  let endTwo = 0;
  for (let i = 0; i < nums.length; i++) {
    pre = pre ^ nums[i];
    endOne = needOne.get(pre ^ target1) ?? 0;
    endTwo = needTwo.get(pre ^ target2) ?? 0;
    needTwo.set(pre, ((needTwo.get(pre) ?? 0) + endOne) % MOD);
    needOne.set(pre, ((needOne.get(pre) ?? 0) + endTwo) % MOD);
  }
  return (endOne + endTwo) % MOD;
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number every count is reduced by.', 'The statement asks for the answer modulo 10^9 + 7.', 'A constant used in both updates and the return.', 'Skipping it overflows safe integers at the real limits.', 'Any modular counting problem.'),
      N(3, 'Makes needOne: prefix value → cuts that wait for an odd-numbered block.', 'A block with XOR target1 can follow exactly these cuts.', 'A Map keyed by the prefix XOR where the cut was made.', 'An array of size 2^17 works for the original limits; a Map stays small.', 'Hash map of states keyed by prefix value.'),
      N(4, 'Makes needTwo: prefix value → cuts that wait for an even-numbered block.', 'A block with XOR target2 can follow exactly these cuts.', 'A second Map, same keys, other state.', 'One Map with keys like "1:5" works but is harder to read.', 'Two-state DP stored by value.'),
      N(5, 'Records the empty start: prefix XOR 0, waiting for block 1.', 'Before any number, the next block must be odd-numbered.', 'needOne gets 0 → 1.', 'Forgetting it makes every count zero.', 'Seeding a prefix-count map.'),
      N(6, 'Starts the running prefix XOR at 0.', 'XOR of no numbers is 0.', 'A let updated with each number.', 'A full prefix list is not needed: only the current value is used.', 'Running prefix value.'),
      N(7, 'Starts endOne, cuts ending here with an odd block.', 'After the loop it holds the count for the whole array.', 'A let overwritten at every number.', 'Keeping a whole table would waste memory.', 'Rolling DP variables.'),
      N(8, 'Starts endTwo, cuts ending here with an even block.', 'Together with endOne it gives the final answer.', 'A let overwritten at every number.', 'A table indexed by position is the O(n) memory version.', 'Rolling DP variables.'),
      N(9, 'Walks over the numbers once.', 'Each number is the possible end of the current last block.', 'i runs from 0 to the last index.', 'There is no need for an inner loop over block starts any more.', 'Single pass with lookups.'),
      N(10, 'XORs nums[i] into the running prefix.', 'pre is now the XOR of nums[0..i].', 'pre ^ nums[i] replaces the old value of pre.', 'Nothing simpler extends a prefix XOR.', 'Prefix XOR, the range trick for XOR.'),
      N(11, 'Counts the cuts that end right here with an odd block.', 'The block XOR is target1 exactly when it starts where the prefix was pre ^ target1.', 'Looks up that prefix in needOne; ?? 0 means "none".', 'Scanning all earlier prefixes is the O(n²) way.', 'Complement lookup (like two-sum, with XOR).'),
      N(12, 'Counts the cuts that end right here with an even block.', 'The block XOR is target2 exactly when it starts where the prefix was pre ^ target2.', 'Looks up that prefix in needTwo.', 'Both lookups use the old maps, before this number updates them.', 'Complement lookup for the second state.'),
      N(13, 'Records that endOne cuts, cut here, now wait for an even block.', 'After an odd block the next block must be even-numbered.', 'Adds endOne to needTwo at key pre, modulo MOD.', 'Overwriting instead of adding would lose cuts from earlier positions.', 'Accumulating state counts by key.'),
      N(14, 'Records that endTwo cuts, cut here, now wait for an odd block.', 'After an even block the next block must be odd-numbered.', 'Adds endTwo to needOne at key pre, modulo MOD.', 'Updating before the lookups could let a block of length 0 count.', 'Accumulating state counts by key.'),
      N(16, 'Returns the cuts that end at the last number, either way.', 'A full cut ends on an odd or an even block.', 'endOne + endTwo from the last pass, modulo MOD.', 'Reading needOne/needTwo would mix in cuts from earlier positions.', 'Reading the answer from the last state.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with two Map lookups and two updates per number; the maps hold at most one key per distinct prefix value.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers and two different targets. Cut the list into one or more consecutive blocks. Number the blocks 1, 2, 3, … from left to right. Every odd-numbered block must have XOR equal to target1 and every even-numbered block must have XOR equal to target2. Count the valid ways to cut, modulo 1,000,000,007.',
    inputFormat: 'nums: a list of whole numbers. target1, target2: two different whole numbers.',
    outputFormat: 'One number: the count of valid cuts, modulo 1,000,000,007.',
    intuition: 'A cut is decided block by block, and each block\'s XOR is a difference of two prefix XORs. So the only thing that matters about a cut point is its prefix XOR and which target the next block needs. Counting cut points by those two facts turns the search into lookups.',
    bruteForce: 'Recursively try every end for the next block and recurse when it matches the needed target: up to 2^(n-1) cuts.',
    optimal: 'Scan once with a running prefix XOR and two maps counting waiting cut points by prefix value: O(n) time.',
    edgeCases: ['One number: the answer is 1 if it equals target1, else 0.', 'No cut works at all: the answer is 0.', 'The whole list as one block counts when its XOR is target1.', 'Zeros let a block grow without changing its XOR, which multiplies the cuts.'],
    mistakes: ['Letting the first block use target2: block 1 is odd-numbered.', 'Updating the maps before the lookups, which can create an empty block.', 'Returning only one of the two end states.', 'Forgetting the modulo at the real limits.'],
    hints: ['What is the XOR of nums[j..i] in terms of prefix XORs?', 'For a cut point, what two facts decide which blocks may follow it?', 'Can you count earlier cut points by their prefix value instead of looping over them?'],
    interview: 'Clarify that blocks are consecutive and non-empty and that numbering starts at the left. Show the recursion, then the O(n²) prefix DP, then replace the inner loop with hash-map counts keyed by prefix XOR.',
  },
  examples: [
    { name: 'Zeros multiply the cuts', raw: { nums: '3, 0, 3, 3, 0', target1: '3', target2: '0' }, why: 'Zeros can join either neighbour, so several different cuts all work.' },
    { name: 'Both targets needed', raw: { nums: '5, 2, 7, 5, 2', target1: '5', target2: '2' }, why: 'Blocks must go 5, 2, 5, …; the 7 can only sit inside a longer block.' },
    { name: 'One number that fits', raw: { nums: '9', target1: '9', target2: '1' }, why: 'The smallest input: one block, and it matches target1.' },
    { name: 'Nothing fits', raw: { nums: '6, 1, 2', target1: '7', target2: '4' }, why: 'No first block has XOR 7, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.8 ? 3 : 100;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    const target1 = rand() < 0.5 ? (nums[0] ?? 0) : randInt(rand, 0, hi);
    let target2 = randInt(rand, 0, hi);
    if (target2 === target1) target2 = (target1 + 1) % 101;
    return { nums: nums.join(', '), target1: S(target1), target2: S(target2) };
  },
});
