import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: ReadonlyArray<number>;
}

const MAX_CODES = 15;

const header = solveNote(
  'returns the total of the sums along every root-to-leaf path of the tree that the three-digit codes describe',
  'nums',
  'A plain function over the codes avoids building node objects at all.',
  'Trees stored compactly as numbers or keys, such as heap positions saved in a file or a database column.',
);

/** Key of a code: depth × 10 + position. */
const keyOf = (code: number): number => Math.floor(code / 10);

function picture(v: Vars, input: In): Viz {
  const idx = new Map(input.nums.map((c, i) => [keyOf(c), i] as const));
  const nodes = input.nums.map((c, i) => {
    const d = Math.floor(c / 100);
    const p = keyOf(c) % 10;
    const l = idx.get((d + 1) * 10 + 2 * p - 1);
    const r = idx.get((d + 1) * 10 + 2 * p);
    return { id: i, value: c % 10, left: l ?? null, right: r ?? null };
  });
  const key = v['key'];
  const d = v['d'];
  const p = v['p'];
  const code = v['code'];
  let current: number | null = null;
  if (typeof key === 'number') current = idx.get(key) ?? null;
  else if (typeof d === 'number' && typeof p === 'number') current = idx.get(d * 10 + p) ?? null;
  else if (typeof code === 'number') current = idx.get(keyOf(code)) ?? null;
  const output: number[][] = [];
  for (const name of ['sum', 'here', 'total']) {
    const x = v[name];
    if (typeof x === 'number') output.push([x]);
  }
  return { kind: 'tree', nodes, root: 0, current, visited: [], queue: [], output };
}

export const pathSumIV = problem<In, number>({
  id: 'path-sum-iv',
  title: 'Path Sum IV',
  source: restCredit(668, 'Path Sum IV', [
    tufPage('path-sum-iv', 'Path Sum IV'),
    doocs(666, 'Path Sum IV'),
    leetcode('path-sum-iv', 666, 'Path Sum IV'),
  ]),
  family: 'tree',
  catalogueIds: ['t0668'],
  fields: [
    {
      name: 'nums',
      label: 'Node codes, ascending',
      hint: `1 to ${S(MAX_CODES)} three-digit codes: hundreds = depth (1–4), tens = position in that level (1 to 2^(depth−1)), units = value (0–9). Example: 113, 215, 221.`,
    },
  ],
  limits: `1–${S(MAX_CODES)} codes from 110 to 489, in ascending order, describing a valid tree of depth at most 4 (the same limits as the original).`,
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: MAX_CODES, lo: 110, hi: 489 });
    if (!list.ok) return list;
    const codes = list.input;
    const keys = new Set<number>();
    let prev = 0;
    for (const c of codes) {
      const d = Math.floor(c / 100);
      const p = keyOf(c) % 10;
      if (d > 4) return err('nums', `${S(c)}: the depth digit must be 1 to 4.`);
      if (p < 1 || p > 2 ** (d - 1)) return err('nums', `${S(c)}: position ${S(p)} does not exist at depth ${S(d)} (1 to ${S(2 ** (d - 1))}).`);
      if (c <= prev) return err('nums', `${S(c)} comes after ${S(prev)}; the codes must be in ascending order.`);
      if (keys.has(keyOf(c))) return err('nums', `${S(c)}: depth ${S(d)} position ${S(p)} is given twice.`);
      if (d > 1 && !keys.has((d - 1) * 10 + Math.ceil(p / 2))) return err('nums', `${S(c)} has no parent: depth ${S(d - 1)} position ${S(Math.ceil(p / 2))} is missing.`);
      keys.add(keyOf(c));
      prev = c;
    }
    if (!keys.has(11)) return err('nums', 'The tree needs a root: a code from 110 to 119.');
    return { ok: true, input: { nums: codes } };
  },
  oracle({ nums }) {
    const leaves = new Map<number, number>();
    let total = 0;
    for (const c of [...nums].reverse()) {
      const k = keyOf(c);
      const d = Math.floor(k / 10);
      const p = k % 10;
      const kids = (leaves.get((d + 1) * 10 + 2 * p - 1) ?? 0) + (leaves.get((d + 1) * 10 + 2 * p) ?? 0);
      const below = kids === 0 ? 1 : kids;
      leaves.set(k, below);
      total += (c % 10) * below;
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Find each leaf by scanning, climb to the root by scanning',
    idea: 'Go through the codes one by one. A code is a leaf if no other code sits one level lower at child position 2p − 1 or 2p, which takes a scan of the list. For each leaf, climb to the root: the parent of position p is position ceil(p / 2) one level up, and each step scans the list for that code to read its value.',
    watch: ['code', 'depth', 'pos', 'hasChild', 'd', 'p', 'found', 'sum', 'total'],
    listing: `function solve({ nums }) {
  let total = 0;
  for (const code of nums) {
    const depth = Math.floor(code / 100);
    const pos = Math.floor(code / 10) % 10;
    const hasChild = nums.some((c) => Math.floor(c / 100) === depth + 1 && Math.ceil((Math.floor(c / 10) % 10) / 2) === pos);
    if (hasChild) {
      continue;
    }
    let d = depth;
    let p = pos;
    let sum = 0;
    while (d >= 1) {
      const found = nums.find((c) => Math.floor(c / 100) === d && Math.floor(c / 10) % 10 === p);
      sum += found % 10;
      d--;
      p = Math.ceil(p / 2);
    }
    total += sum;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the grand total at zero.', 'Every leaf adds the sum of its own root-to-leaf path.', 'A running sum that each leaf grows.', 'Collecting all path sums in a list and adding them at the end works too.', 'Accumulating an answer across candidates.'),
      N(3, 'Takes each code in turn.', 'Every node is checked to see whether it ends a path.', 'code is a three-digit number such as 215.', 'Only the deepest codes can be leaves, but shallow ones can be too, so all are checked.', 'Scanning every candidate in a list.'),
      N(4, 'Reads the depth from the hundreds digit.', 'The depth says which level the node is on.', 'Integer division by 100 keeps only the first digit.', 'Converting to a string and reading characters also works.', 'Unpacking a digit-encoded record.'),
      N(5, 'Reads the position from the tens digit.', 'Position plus depth names the node; children and parent are found from them.', 'Divide by 10, then keep the last digit with % 10.', 'String slicing would give the same digit.', 'Unpacking a digit-encoded record.'),
      N(6, 'Checks whether any code is a child of this node.', 'A node with a child is not the end of a path.', 'A child is one level lower and its position halved and rounded up equals pos.', 'A set of keys answers this in O(1) instead of a full scan.', 'Testing for children in a flat encoding.'),
      N(7, 'Checks whether this node has a child.', 'Only leaves start a path sum.', 'hasChild is the boolean found above.', 'Filtering the leaves into a list first is the same idea.', 'Skipping non-candidates.'),
      N(8, 'Skips this node because it is not a leaf.', 'Its value is counted when its leaves climb through it.', 'continue moves on to the next code.', 'Wrapping the rest of the body in an else works too.', 'Skipping to the next loop pass.'),
      N(10, 'Starts the climb at the leaf\'s depth.', 'The climb goes up one level per step until the root.', 'd counts down to 1.', 'Recursion up the parents would do the same.', 'Walking from a leaf to the root.'),
      N(11, 'Starts the climb at the leaf\'s position.', 'The parent\'s position is derived from it at each step.', 'p changes as the climb goes up.', 'Keeping the key d * 10 + p in one variable also works.', 'Walking from a leaf to the root.'),
      N(12, 'Starts this path\'s sum at zero.', 'The values on the way up are added here.', 'A fresh sum for each leaf.', 'Adding straight into total would also work but hide the per-path sum.', 'A per-candidate accumulator.'),
      N(13, 'Keeps climbing while there is a level left.', 'The root is at depth 1, so the climb ends after it.', 'd drops by one each pass.', 'A for loop counting d down is the same.', 'A bounded upward walk.'),
      N(14, 'Scans the list for the code at depth d and position p.', 'Its units digit is the value on this step of the path.', 'find returns the first code whose digits match; the tree is valid, so one always does.', 'A map from key to value finds it in O(1).', 'Lookup by linear search.'),
      N(15, 'Adds that node\'s value to the path sum.', 'Every node on the path counts once.', 'The units digit is code % 10.', 'Storing the values in a separate list first works too.', 'Summing along a path.'),
      N(16, 'Moves up one level.', 'The parent is one level above.', 'd decreases by one.', 'Recomputing d from a key would also work.', 'Stepping to a parent.'),
      N(17, 'Moves to the parent\'s position.', 'Positions 2k − 1 and 2k both have parent k.', 'Math.ceil(p / 2) gives that k.', 'Using (p + 1) >> 1 is the bitwise version.', 'Parent index in a heap-shaped layout.'),
      N(19, 'Adds this leaf\'s path sum to the total.', 'The answer is the sum over all root-to-leaf paths.', 'sum holds the finished path sum.', 'Pushing it to a list first would need another loop.', 'Accumulating per-candidate results.'),
      N(21, 'Returns the total of all path sums.', 'Every leaf has been handled.', 'A plain return of the running total.', 'Returning the list of path sums would give more than asked.', 'Reporting an accumulated answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n codes scans all n codes to test for a child, and each leaf scans the list once per level, at most 4 levels. Nothing but a few counters is stored.' },
  },
  optimal: {
    name: 'Map key to value, then one walk from the root',
    idea: 'Put every node in a map from its key (depth × 10 + position) to its value. Then walk down from the root key 11 carrying the sum so far; the children of key (d, p) are (d + 1, 2p − 1) and (d + 1, 2p). A node whose two child keys are both missing is a leaf, and its running sum is one path sum to add.',
    watch: ['value', 'code', 'key', 'sum', 'here', 'left', 'right', 'total'],
    listing: `function solve({ nums }) {
  const value = new Map();
  for (const code of nums) {
    value.set(Math.floor(code / 10), code % 10);
  }
  let total = 0;
  function walk(key, sum) {
    if (!value.has(key)) {
      return;
    }
    const here = sum + value.get(key);
    const left = (Math.floor(key / 10) + 1) * 10 + 2 * (key % 10) - 1;
    const right = left + 1;
    if (!value.has(left) && !value.has(right)) {
      total += here;
      return;
    }
    walk(left, here);
    walk(right, here);
  }
  walk(Math.floor(nums[0] / 10), 0);
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates a map from a node\'s key to its value.', 'Looking up a node by depth and position must be quick.', 'The key is the first two digits of a code, such as 21 for code 215.', 'A small 2D array indexed by depth and position works too.', 'Indexing records by a compound key.'),
      N(3, 'Takes each code in turn.', 'Every node must be in the map before the walk starts.', 'code is a three-digit number.', 'The order does not matter for filling a map.', 'Building a lookup from a list.'),
      N(4, 'Stores the node\'s value under its key.', 'The walk reads values by key.', 'floor(code / 10) is the key; code % 10 is the value.', 'Storing the whole code would need another % 10 later.', 'Splitting a packed number into key and value.'),
      N(6, 'Starts the grand total at zero.', 'Each leaf adds its path sum here.', 'A running sum shared with walk.', 'Returning sums from walk and adding them also works.', 'A shared accumulator for a recursion.'),
      N(7, 'Declares walk, which visits the node with this key carrying the sum above it.', 'Path sums are built on the way down, one node at a time.', 'sum is the total of the values from the root down to the parent.', 'An explicit stack of (key, sum) pairs avoids recursion.', 'Pre-order traversal carrying a running total.'),
      N(8, 'Checks whether this key names a real node.', 'A missing child key means there is no node here.', 'Map.has on the key.', 'Checking before each recursive call would need two tests.', 'The base case of a recursion on keys.'),
      N(9, 'Stops at a missing node.', 'Nothing here adds to any path.', 'A bare return to the caller.', 'Returning 0 would also work if walk returned sums.', 'Ending a recursion branch early.'),
      N(11, 'Adds this node\'s value to the running sum.', 'The path sum so far now includes this node.', 'value.get(key) is the node\'s digit.', 'Adding after the leaf test would need the value twice.', 'Extending a running path sum.'),
      N(12, 'Builds the left child\'s key from this key.', 'In a full level, position p has children at 2p − 1 and 2p one level down.', 'floor(key / 10) is the depth and key % 10 the position; depth + 1 goes in the tens place.', 'A heap index formula on 0-based numbering is the same idea.', 'Child index in a heap-shaped layout.'),
      N(13, 'Builds the right child\'s key.', 'The right child sits just after the left one.', 'Add one to the left key.', 'Computing 2p directly gives the same number.', 'Child index in a heap-shaped layout.'),
      N(14, 'Checks whether neither child exists.', 'A node with no children ends a root-to-leaf path.', 'Both child keys are missing from the map.', 'Counting children first would take more lines.', 'Recognising a leaf in a key-based tree.'),
      N(15, 'Adds this path\'s sum to the total.', 'A full root-to-leaf path has been summed.', 'here already includes every value on the path.', 'Pushing it to a list first would need another loop.', 'Accumulating path sums at the leaves.'),
      N(16, 'Stops at the leaf.', 'There is nothing below a leaf.', 'A bare return to the caller.', 'Falling through would make two calls that return at once.', 'Ending a path at a leaf.'),
      N(18, 'Walks into the left child.', 'Paths through the left child carry the sum so far.', 'A recursive call with the left key and here.', 'Order of the two calls does not change the total.', 'Pre-order traversal: node, left, right.'),
      N(19, 'Walks into the right child.', 'Paths through the right child need the same sum so far.', 'A recursive call with the right key and here.', 'Skipping it would miss every path on that side.', 'Pre-order traversal: node, left, right.'),
      N(21, 'Starts the walk at the root with a sum of zero.', 'The codes are sorted, so the first one is the root at depth 1, position 1.', 'Its key is floor(nums[0] / 10), always 11.', 'Writing walk(11, 0) directly works too.', 'Starting a traversal from the root.'),
      N(22, 'Returns the total of all path sums.', 'Every leaf has added its path sum.', 'A plain return of the shared total.', 'Returning walk\'s result would need walk to return sums.', 'Reporting an accumulated answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Filling the map takes one pass and the walk visits each node once, with a few failed lookups for missing children. The map holds n entries; the recursion is at most 4 deep.' },
  },
  teaching: {
    statement: 'A binary tree of depth at most 4 is given as a list of three-digit numbers. In each number the hundreds digit is the node\'s depth (the root is depth 1), the tens digit is its position within that level counted from 1 on the left as if the level were full, and the units digit is its value from 0 to 9. The list is in ascending order and describes a valid tree. Return the sum of all root-to-leaf path sums.',
    inputFormat: 'nums: the node codes in ascending order, separated by commas or spaces.',
    outputFormat: 'One whole number: the total, over every root-to-leaf path, of the values along that path.',
    intuition: 'The codes are heap positions in disguise: the node at position p one level down from a node has positions 2p − 1 and 2p, and its parent is at ceil(p / 2). With a lookup from (depth, position) to value, the tree can be walked without ever building nodes.',
    bruteForce: 'For each code, scan the list to see whether it has a child; for each leaf, climb to the root by scanning the list for each parent. O(n²) time, O(1) memory.',
    optimal: 'Store key → value in a map, then walk down from key 11 carrying the running sum; at a node with no child keys, add the running sum to the total. O(n) time and memory.',
    edgeCases: [
      'A single code: the root is the only leaf, so the answer is its value.',
      'Values of 0 still count as nodes even though they add nothing.',
      'A node with only a right child is not a leaf.',
      'Positions are counted as if the level were full, so gaps in a level are normal.',
    ],
    mistakes: [
      'Counting positions only among the nodes that exist, instead of as if the level were full.',
      'Treating a node with one child as a leaf and adding a partial path.',
      'Adding each node\'s value once instead of once per leaf below it.',
    ],
    hints: ['If a node is at depth d, position p, where would its children be?', 'Can you check whether a child exists without scanning the whole list?'],
    interview: 'Say out loud how depth and position map to heap indices, then use a map keyed by the first two digits. Mention that the sorted input puts the root first, and that the answer equals each value times the number of leaves below it.',
  },
  examples: [
    { name: 'Three paths', raw: { nums: '113, 215, 221, 312, 324' }, why: 'Paths 3→5→2, 3→5→4 and 3→1 sum to 10, 12 and 4, so the total is 26.' },
    { name: 'Single node', raw: { nums: '117' }, why: 'The root is the only leaf, so the answer is its value 7.' },
    { name: 'Gaps and a zero', raw: { nums: '110, 222, 344, 489' }, why: 'One path down the right edge: 0 + 2 + 4 + 9 = 15; the zero at the root still counts as a node.' },
    { name: 'Deep path beside a short one', raw: { nums: '115, 213, 226, 337, 452' }, why: '5→3 ends at depth 2 (8) while 5→6→7→2 reaches depth 4 (20), total 28.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 9);
    const keys: Array<[number, number]> = [[1, 1]];
    let guard = 0;
    while (keys.length < n && guard < 200) {
      guard++;
      const parent = keys[randInt(rand, 0, keys.length - 1)];
      if (parent === undefined || parent[0] >= 4) continue;
      const child: [number, number] = [parent[0] + 1, 2 * parent[1] - (rand() < 0.5 ? 1 : 0)];
      if (keys.some((k) => k[0] === child[0] && k[1] === child[1])) continue;
      keys.push(child);
    }
    const codes = keys.map(([d, p]) => d * 100 + p * 10 + randInt(rand, 0, 9)).sort((a, b) => a - b);
    return { nums: codes.join(', ') };
  },
});
