import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
  readonly low: number;
  readonly high: number;
}

const TITLE = 'Count Pairs With XOR in a Range';
const BITS = 6;

const header = solveNote(
  'returns how many pairs i < j have nums[i] XOR nums[j] between low and high, both ends included',
  'nums, low and high',
  'A plain function; the binary trie is two arrays built inside it.',
  'Counting pairs whose bitwise difference falls in a band, such as near-matching codes.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const bin = (x: number): string => x.toString(2).padStart(BITS, '0');

/** The binary trie: each node is a 0 or 1 step, labelled with how many stored numbers pass through it. */
function triePic(v: Vars): Viz {
  const kids = Array.isArray(v['kids']) ? (v['kids'] as number[][]) : [[-1, -1]];
  const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as number[]) : [0];
  const nodes: { id: number; ch: string; parent: number | null; end: number; prefix: number }[] = [{ id: 0, ch: '', parent: null, end: 0, prefix: cnt[0] ?? 0 }];
  const parent: number[] = [-1];
  const depth: number[] = [0];
  kids.forEach((pair, id) => {
    pair.forEach((child) => {
      if (child < 0) return;
      parent[child] = id;
      depth[child] = (depth[id] ?? 0) + 1;
    });
  });
  kids.forEach((pair, id) => {
    pair.forEach((child, bit) => {
      if (child < 0) return;
      nodes.push({ id: child, ch: S(bit), parent: id, end: depth[child] === BITS ? (cnt[child] ?? 0) : 0, prefix: cnt[child] ?? 0 });
    });
  });
  nodes.sort((a, b) => a.id - b.id);
  const path: number[] = [];
  let at = num(v['node']);
  while (at !== null && at >= 0 && path.length <= nodes.length) {
    path.unshift(at);
    at = at === 0 ? null : (parent[at] ?? null);
  }
  const x = num(v['x']) ?? 0;
  const b = num(v['b']);
  const limit = num(v['limit']);
  const answers = [`total = ${S(num(v['total']) ?? 0)}`];
  if (limit !== null) answers.push(`limit = ${S(limit)} = ${bin(limit)}, under = ${S(num(v['under']) ?? 0)}`);
  return { kind: 'trie', nodes, path, word: bin(x), at: b !== null && b >= 0 && b < BITS ? BITS - 1 - b : null, answers };
}

export const countPairsWithXorInARange = problem<In, number>({
  id: 'count-pairs-with-xor-in-a-range',
  title: TITLE,
  source: xCredit('x053', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/count-pairs-with-xor-in-a-range'),
    doocs(1803, TITLE),
    leetcode('count-pairs-with-xor-in-a-range', 1803, TITLE),
  ]),
  family: 'trie',
  catalogueIds: ['x053'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 31, separated by commas. 1 to 10 of them; repeats allowed.' },
    { name: 'low', label: 'Low', hint: 'A whole number from 1 to 40, at most high.' },
    { name: 'high', label: 'High', hint: 'A whole number from 1 to 40, at least low.' },
  ],
  limits: '1–10 numbers, each 1–31 (five bits; the listing walks six bits so a limit up to 41 fits); 1 ≤ low ≤ high ≤ 40. (The original allows 20,000 numbers up to 20,000 and low, high up to 20,000, so 15 bits; six bits keep the trie drawable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 31 });
    if (!a.ok) return a;
    const lo = intValue(raw['low'], 'low', 1, 40);
    if (!lo.ok) return lo;
    const hi = intValue(raw['high'], 'high', 1, 40);
    if (!hi.ok) return hi;
    if (lo.input > hi.input) return err('low', `low (${S(lo.input)}) must not be larger than high (${S(hi.input)}).`);
    return { ok: true, input: { nums: a.input, low: lo.input, high: hi.input } };
  },
  oracle({ nums, low, high }) {
    const freq = new Map<number, number>();
    for (const v of nums) freq.set(v, (freq.get(v) ?? 0) + 1);
    let twice = 0;
    for (const v of nums) {
      for (let t = low; t <= high; t++) twice += freq.get(v ^ t) ?? 0;
    }
    return twice / 2;
  },
  format: (o) => S(o),
  pic: triePic,
  brute: {
    name: 'XOR every pair and test the range',
    idea: 'Take every pair i < j, compute nums[i] XOR nums[j], and count it when it lies between low and high. Simple and obviously right, but n numbers make n(n - 1)/2 pairs.',
    watch: ['count', 'i', 'j', 'x'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      const i = num(v['i']);
      const j = num(v['j']);
      if (i !== null && i < input.nums.length) marks['i'] = i;
      if (j !== null && j < input.nums.length) marks['j'] = j;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums, low, high }) {
  let count = 0;
  let i = 0;
  let j = 0;
  let x = 0;
  for (i = 0; i < nums.length; i++) {
    for (j = i + 1; j < nums.length; j++) {
      x = nums[i] ^ nums[j];
      if (x >= low && x <= high) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the pair count at zero.', 'No pair has been tested yet.', 'let count = 0; it grows by one per pair in range.', 'Collecting the pairs in a list would use more memory for the same answer.', 'Counting with a running total.'),
      N(3, 'Declares i, the first index of the pair.', 'i is watched, so it is declared once at the top.', 'let i = 0, reused by the outer loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares j, the second index of the pair.', 'j is watched, so it is declared once at the top.', 'let j = 0, reused by the inner loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares x, the XOR of the current pair.', 'The range test reads it.', 'let x = 0 until the first pair is scored.', 'Computing the XOR twice inside the test would repeat work.', 'Naming a computed score.'),
      N(6, 'Picks the first number of the pair.', 'Every index may be the smaller one of a counted pair.', 'i runs over every index.', 'Nothing simpler enumerates the first half.', 'The outer loop of an all-pairs search.'),
      N(7, 'Picks the second number, always after the first.', 'Starting after i counts each pair once and never pairs a number with itself.', 'j runs from i + 1 to the end.', 'Starting at 0 would count every pair twice.', 'Enumerating unordered pairs.'),
      N(8, 'Computes the XOR of the two numbers.', 'The range test is on this value.', 'The ^ operator sets each bit where the two numbers differ.', 'Nothing simpler computes it.', 'Scoring a pair before testing it.'),
      N(9, 'Checks that the XOR lies between low and high.', 'Only pairs inside the range count.', 'Both ends are included: x >= low and x <= high.', 'Using < high would wrongly drop pairs equal to high.', 'Inclusive range tests.'),
      N(10, 'Counts this pair.', 'Its XOR is inside the range.', 'count grows by one.', 'Nothing simpler records it.', 'Tallying matches.'),
      N(14, 'Returns the number of pairs in range.', 'Every pair has been tested.', 'count is the answer.', 'Nothing is left to compute.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two nested loops test n(n - 1)/2 pairs, one XOR and two comparisons each; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Binary trie: count partners with XOR below a limit',
    idea: 'Count pairs in range as (pairs with XOR < high + 1) minus (pairs with XOR < low). Store earlier numbers in a binary trie, highest bit first, with a count on every node. For the current x, walk the trie against the limit: where the limit has a 1 bit, every stored number agreeing with x there gives a smaller XOR, so its whole subtree count is added; then follow the branch that keeps the XOR equal to the limit so far.',
    watch: ['kids', 'cnt', 'total', 'x', 'j', 'node', 'b', 'bit', 'under', 'limit'],
    listing: `function solve({ nums, low, high }) {
  const kids = [[-1, -1]];
  const cnt = [0];
  let total = 0;
  let x = 0;
  let j = 0;
  let node = 0;
  let b = 0;
  let bit = 0;
  let under = 0;
  function below(limit) {
    node = 0;
    under = 0;
    for (b = 5; b >= 0 && node !== -1; b--) {
      bit = (x >> b) & 1;
      if (((limit >> b) & 1) === 1) {
        if (kids[node][bit] !== -1) {
          under += cnt[kids[node][bit]];
        }
        node = kids[node][1 - bit];
      } else {
        node = kids[node][bit];
      }
    }
    return under;
  }
  for (j = 0; j < nums.length; j++) {
    x = nums[j];
    total += below(high + 1) - below(low);
    node = 0;
    for (b = 5; b >= 0; b--) {
      bit = (x >> b) & 1;
      if (kids[node][bit] === -1) {
        kids[node][bit] = kids.length;
        kids.push([-1, -1]);
        cnt.push(0);
      }
      node = kids[node][bit];
      cnt[node]++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates the binary trie, starting with the root.', 'kids[n] holds the child for bit 0 and for bit 1; -1 means none.', 'An array of two-slot arrays; nodes are numbered by position.', 'Node objects with two pointers work too; numbered nodes are easier to draw.', 'Array-backed binary tries for XOR questions.'),
      N(3, 'Creates the pass counts, 0 for the root.', 'cnt[n] says how many stored numbers go through node n.', 'Grows in step with kids.', 'Counting the subtree on demand would cost a walk per query.', 'Subtree sizes stored in trie nodes.'),
      N(4, 'Starts the answer at zero.', 'Pairs are added as each number meets the ones before it.', 'let total = 0; each number adds its partners.', 'Nothing simpler starts the count.', 'Counting with a running total.'),
      N(5, 'Declares x, the current number.', 'Both the query and the insert read it.', 'let x = 0 until the first number is read.', 'Passing it to below as a parameter would also work.', 'Naming the current item.'),
      N(6, 'Declares j, the index of the current number.', 'j is watched, so it is declared once at the top.', 'let j = 0, reused by the main loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(7, 'Declares node, the trie cursor.', 'Queries and inserts both walk one node per bit.', 'let node = 0, the root; -1 means the branch does not exist.', 'Separate cursors for query and insert would add a name.', 'Cursor variables for walking a tree.'),
      N(8, 'Declares b, the bit position, from the highest down.', 'b is watched, so it is declared once at the top.', 'let b = 0, reused by both bit loops.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(9, 'Declares bit, x’s bit at position b.', 'It decides which child agrees with x.', 'let bit = 0 until the first bit is read.', 'Writing (x >> b) & 1 everywhere would repeat it.', 'Naming the current bit.'),
      N(10, 'Declares under, the count of stored numbers whose XOR with x is below the limit.', 'below builds it bit by bit and returns it.', 'let under = 0, reset by each query.', 'A local inside below would be hidden from the watched variables.', 'Accumulating a query answer.'),
      N(11, 'Defines below: how many stored numbers y have x XOR y < limit?', 'A range count is the difference of two "below" counts.', 'Walks the trie from the highest bit, comparing the XOR with the limit.', 'Walking separately for both ends at once is possible but harder to follow.', 'Turning a range count into two prefix counts.'),
      N(12, 'Starts the walk at the root.', 'Every query compares from the highest bit.', 'node = 0, the root node number.', 'Nothing else restarts the walk.', 'Starting a trie query at the root.'),
      N(13, 'Starts the count for this limit at zero.', 'The previous query’s count must not carry over.', 'under = 0 before any bit is read.', 'Nothing else resets it.', 'Per-query resets.'),
      N(14, 'Walks the bits from the highest down, while the branch exists.', 'The highest differing bit decides whether one number is below another.', 'b goes from 5 to 0; the loop stops early when node becomes -1.', 'Walking from the lowest bit would not allow comparing as you go.', 'Most-significant-bit-first trie walks.'),
      N(15, 'Reads x’s bit at position b.', 'A stored number with the same bit gives XOR bit 0; the other gives 1.', '(x >> b) & 1 shifts the bit down and keeps it alone.', 'Masking with (1 << b) gives the same test with a different value.', 'Extracting one bit of a number.'),
      N(16, 'Checks whether the limit has a 1 at this bit.', 'With a 1 there, an XOR bit of 0 already makes the XOR smaller than the limit.', 'Shifts the limit and keeps one bit, then compares with 1.', 'Comparing bit strings would be slower and wordier.', 'Bit-by-bit comparison against a bound.'),
      N(17, 'Checks that some stored numbers agree with x here.', 'Their XOR bit is 0, below the limit’s 1.', 'The child for x’s own bit gives XOR bit 0.', 'Reading cnt[-1] would be an error, so the check comes first.', 'Guarding a child lookup.'),
      N(18, 'Adds every number in that subtree to the count.', 'All of them are already smaller than the limit, whatever their lower bits.', 'The child’s pass count says how many numbers are below it.', 'Walking the whole subtree would give the same total, slowly.', 'Counting a whole subtree in one step.'),
      N(20, 'Follows the branch whose XOR bit is 1, equal to the limit so far.', 'Those numbers are still tied with the limit and need lower bits to decide.', 'The child for 1 - bit, the opposite of x’s bit.', 'Nothing else can still be below the limit.', 'Staying on the tie path of a bound comparison.'),
      N(22, 'Follows the branch whose XOR bit is 0, the only one not above the limit.', 'An XOR bit of 1 against the limit’s 0 would make the XOR larger.', 'The child for x’s own bit.', 'Nothing is counted here because no number is decided yet.', 'Staying on the tie path of a bound comparison.'),
      N(25, 'Returns the count of stored numbers below the limit.', 'Numbers equal to the limit all the way down are not counted: the test is strictly below.', 'under holds the sum of the subtrees added.', 'Adding the final node’s count would turn < into <=.', 'Ending a trie range query.'),
      N(27, 'Takes the numbers one by one, left to right.', 'Each number is paired with the ones already stored, so every pair is counted once.', 'j runs over every index.', 'Storing all numbers first would count every pair twice and pair numbers with themselves.', 'Counting pairs with a growing structure.'),
      N(28, 'Reads the current number.', 'Both the queries and the insert use it.', 'x = nums[j], the number at index j.', 'Nothing simpler reads it.', 'Reading the current item.'),
      N(29, 'Adds the partners whose XOR with x is in [low, high].', 'XOR ≤ high is XOR < high + 1, and XOR ≥ low removes those < low.', 'Two below queries, subtracted.', 'A single walk tracking both bounds would save one walk but is harder to get right.', 'Range count as a difference of prefix counts.'),
      N(30, 'Goes back to the root to insert x.', 'Its path starts at the root.', 'node = 0, the root node number.', 'Nothing else restarts the walk.', 'Starting a trie insertion.'),
      N(31, 'Walks x’s bits from the highest down.', 'Queries read the trie in the same order, so inserts must match it.', 'b goes from 5 to 0, six bits in all.', 'Fewer bits would break limits such as 41, which needs bit 5.', 'Fixed-width binary trie insertion.'),
      N(32, 'Reads x’s bit at position b.', 'It picks the child to follow or create.', '(x >> b) & 1 shifts the bit down and keeps it alone.', 'Nothing simpler reads one bit.', 'Extracting one bit of a number.'),
      N(33, 'Checks whether that child exists yet.', 'A missing child must be created before it can be followed.', '-1 marks a missing child.', 'Pre-building all 64 leaves would waste space on unused paths.', 'Lazy creation of trie nodes.'),
      N(34, 'Links the bit to a new node number.', 'The new node will be the next slot of kids.', 'kids.length is the number the next pushed node receives.', 'A separate counter would hand out the same numbers.', 'Allocating a node in an array-backed tree.'),
      N(35, 'Adds the new node with no children.', 'Its number must now exist as a slot in kids.', 'kids.push([-1, -1]) creates it.', 'Nothing simpler creates it.', 'Allocating a node in an array-backed tree.'),
      N(36, 'Gives the new node a pass count of zero.', 'cnt must stay the same length as kids.', 'cnt.push(0) keeps the arrays parallel.', 'A map keyed by node number would not need this, but costs lookups.', 'Keeping parallel arrays in step.'),
      N(38, 'Moves down to the child for this bit.', 'The rest of x’s bits continue from there.', 'node = kids[node][bit].', 'Nothing simpler moves the cursor.', 'Descending a trie.'),
      N(39, 'Counts x as passing through this node.', 'Later queries add whole subtree counts, so every node on x’s path must include it.', 'cnt[node] grows by one.', 'Counting only at the leaf would force queries to sum subtrees.', 'Maintaining subtree sizes on insert.'),
      N(42, 'Returns the number of pairs in range.', 'Every number has been paired with every earlier one.', 'total is the answer.', 'Nothing is left to compute.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n·B)', space: 'O(n·B)', reason: 'Each of the n numbers does two queries and one insert, each walking B bits (6 here, 15 in the original). The trie holds at most B nodes per number.' },
  },
  teaching: {
    statement: 'Given a list of positive whole numbers and two bounds low and high, count the pairs of positions i < j for which nums[i] XOR nums[j] is at least low and at most high.',
    inputFormat: 'nums: positive whole numbers. low, high: whole numbers with low ≤ high.',
    outputFormat: 'One number: how many pairs have their XOR inside [low, high].',
    intuition: 'Comparing a XOR with a limit is decided by the highest bit where they differ. In a binary trie of earlier numbers, every branch where the XOR bit is 0 and the limit bit is 1 is entirely below the limit, so its stored count can be added at once.',
    bruteForce: 'XOR every pair and test the range: O(n²).',
    optimal: 'Count pairs with XOR < high + 1 minus pairs with XOR < low, using a binary trie with pass counts; insert each number after querying it: O(n·B).',
    edgeCases: [
      'A single number → no pairs, answer 0.',
      'Equal numbers XOR to 0, which is below every allowed low.',
      'high + 1 can need one more bit than the numbers themselves.',
      'A pair whose XOR equals low or high exactly is counted.',
    ],
    mistakes: [
      'Counting each pair twice (inserting all numbers before querying).',
      'Using < high instead of < high + 1 and dropping XORs equal to high.',
      'Walking too few bits, so a limit with a higher bit than any number is compared wrongly.',
    ],
    hints: [
      'Can "XOR between low and high" be written as the difference of two "XOR below a limit" counts?',
      'At a bit where the limit has a 1, which stored numbers are already certainly below the limit?',
      'What must each trie node remember so that a whole branch can be counted in one step?',
    ],
    interview: 'State the O(n²) baseline, then reduce the range to two prefix counts. Explain the bit walk carefully on one small number, and mention that the bit width comes from the largest value of high + 1, not only from the numbers.',
  },
  examples: [
    { name: 'Most pairs in range', raw: { nums: '9, 8, 4, 2, 1', low: '5', high: '14' }, why: 'Eight of the ten pairs have XOR between 5 and 14; 9 ^ 8 = 1 and 2 ^ 1 = 3 are too small.' },
    { name: 'Single number', raw: { nums: '7', low: '1', high: '5' }, why: 'The smallest input: no pair exists, so the answer is 0.' },
    { name: 'Equal numbers', raw: { nums: '3, 3, 3', low: '1', high: '10' }, why: 'Every XOR is 0, below low, so nothing counts.' },
    { name: 'Limit needs a sixth bit', raw: { nums: '31, 1, 16', low: '1', high: '40' }, why: 'high + 1 = 41 uses bit 5, which no number has; every pair counts.' },
  ],
  generate(rand) {
    const roll = rand();
    const n = roll < 0.75 ? randInt(rand, 1, 3) : roll < 0.93 ? randInt(rand, 4, 6) : randInt(rand, 7, 10);
    const top = rand() < 0.4 ? 7 : 31;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, top));
    const a = randInt(rand, 1, 40);
    const b = randInt(rand, 1, 40);
    return { nums: nums.join(', '), low: S(Math.min(a, b)), high: S(Math.max(a, b)) };
  },
});
