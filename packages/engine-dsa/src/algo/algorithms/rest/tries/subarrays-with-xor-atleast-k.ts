import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const WIDTH = 4;

const header = solveNote(
  'returns how many contiguous stretches of nums have an XOR of at least k',
  'nums and k',
  'A plain function is enough: the list is read once and one count comes back.',
  'Counting windows of a signal whose combined bit pattern reaches a threshold, such as checksums or parity tags.',
);

/** The binary trie of prefix XORs, drawn from the listing's flat `kids` / `cnt` arrays. */
function triePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const kids = v['kids'] as number[];
  const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as number[]) : [];
  const nodes: Array<{ id: number; ch: string; parent: number | null; end: number; prefix: number }> = [{ id: 0, ch: '', parent: null, end: 0, prefix: 0 }];
  const depth: number[] = [0];
  for (let id = 0; id < cnt.length; id++) {
    for (let bitVal = 0; bitVal < 2; bitVal++) {
      const c = kids[2 * id + bitVal] ?? -1;
      if (c < 0 || c >= cnt.length) continue;
      const d = (depth[id] ?? 0) + 1;
      depth[c] = d;
      nodes.push({ id: c, ch: bitVal === 0 ? '0' : '1', parent: id, end: d === WIDTH ? (cnt[c] ?? 0) : 0, prefix: cnt[c] ?? 0 });
    }
  }
  const p = typeof v['p'] === 'number' ? v['p'] : 0;
  const b = typeof v['b'] === 'number' ? v['b'] : -1;
  const node = typeof v['node'] === 'number' ? v['node'] : -1;
  return {
    kind: 'trie',
    nodes,
    path: node >= 0 ? [node] : [],
    word: p.toString(2).padStart(WIDTH, '0'),
    at: b >= 0 && b < WIDTH ? WIDTH - 1 - b : null,
    answers: [`k = ${input.k.toString(2).padStart(WIDTH, '0')} (${S(input.k)})`, `total = ${S(typeof v['total'] === 'number' ? v['total'] : 0)}`],
  };
}

export const subarraysWithXorAtleastK = problem<In, number>({
  id: 'subarrays-with-xor-atleast-k',
  title: 'Subarrays With XOR Atleast K',
  source: restCredit(776, 'Subarrays With XOR Atleast K', [tufPage('subarrays-with-xor-atleast-k', 'Subarrays With XOR Atleast K')]),
  family: 'trie',
  catalogueIds: ['t0776'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 15, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Threshold k', hint: 'A whole number from 0 to 15. A stretch counts when its XOR is k or more.' },
  ],
  limits: '1–8 numbers, each 0–15; k from 0 to 15, so every value fits in 4 bits. (The original allows up to 100,000 numbers and values up to 10^9, about 30 bits; the method is the same with a deeper trie.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 15 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 15);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let count = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let z = a; z < nums.length; z++) {
        if (nums.slice(a, z + 1).reduce((acc, x) => acc ^ x, 0) >= k) count++;
      }
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['kids'])) return triePic(v, input);
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const range = typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < input.nums.length && v['i'] <= v['j'] ? ([v['i'], v['j']] as [number, number]) : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Every start, running XOR',
    idea: 'Fix where the stretch starts, then extend it one number at a time while keeping the XOR of the stretch so far. Each extension is one new stretch to compare with k. About n²/2 stretches, so the work grows with the square of the length.',
    watch: ['i', 'j', 'x', 'total'],
    listing: `function solve({ nums, k }) {
  let total = 0;
  let x = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < nums.length; i++) {
    x = 0;
    for (j = i; j < nums.length; j++) {
      x = x ^ nums[j];
      if (x >= k) {
        total += 1;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of qualifying stretches at zero.', 'Nothing has been checked yet, so no stretch has been counted.', 'A plain number that only ever grows by one.', 'Collecting the stretches in a list would cost memory the question never asks for.', 'Any "how many windows satisfy X" count.'),
      N(3, 'Creates x, the XOR of the stretch being built.', 'x is updated in place as the stretch grows, so it is declared once here.', 'It is reset to 0 at every new start, because 0 is the XOR of nothing.', 'Declaring it inside the loop would also work; declaring it here keeps the watch panel steady.', 'Keeping a running aggregate across a growing window.'),
      N(4, 'Declares i, the index where the current stretch starts.', 'Declaring the loop counters up front lets the panel show them from the first step.', 'It is set properly by the for loop below.', 'A let inside the for header would hide it from the panel before the loop starts.', 'Setting up the counters of a nested loop.'),
      N(5, 'Declares j, the index where the current stretch ends.', 'The inner loop moves j, and the panel shows it from the start.', 'It is set properly by the inner for loop.', 'Same reason as i: declared once, reused by every pass.', 'Setting up the counters of a nested loop.'),
      N(6, 'Picks the start index i of the stretch.', 'Every contiguous stretch has exactly one starting index, so trying each start covers them all.', 'i runs from 0 up to the last index.', 'Looping over end points first would work equally well.', 'The outer loop of an all-subarrays scan.'),
      N(7, 'Resets the running XOR for the new start.', 'A new start means an empty stretch, and the XOR of nothing is 0.', 'Assigning 0 drops the previous start\'s value.', 'Forgetting this reset would mix two different stretches.', 'Restarting an accumulator for each outer pass.'),
      N(8, 'Extends the stretch so it ends at j.', 'Each j gives one more stretch starting at i: nums[i..j].', 'j runs from i up to the last index.', 'Starting j at i + 1 would skip single-number stretches.', 'The inner loop of an all-subarrays scan.'),
      N(9, 'Folds nums[j] into the running XOR.', 'XOR of nums[i..j] equals XOR of nums[i..j-1] with nums[j] folded in.', 'The ^ operator flips the bits of x where nums[j] has a 1.', 'Recomputing the XOR from i every time would add a third loop.', 'Extending a running XOR by one element.'),
      N(10, 'Checks whether this stretch reaches the threshold.', 'The question counts stretches whose XOR is at least k, equal included.', 'A plain >= comparison of numbers.', 'Using > would miss stretches whose XOR is exactly k.', 'Testing one candidate window against a limit.'),
      N(11, 'Counts this stretch.', 'Its XOR is k or more, so it is one of the stretches being counted.', 'total grows by one.', 'total++ means the same thing.', 'Tallying windows that pass a test.'),
      N(15, 'Returns the number of qualifying stretches.', 'Every start and every end has been tried, so every stretch was checked once.', 'total holds the final count.', 'The original asks for a 64-bit count because n² can be huge; here it is small.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are n(n + 1)/2 stretches and each is checked in constant time thanks to the running XOR; only a few counters are kept.' },
  },
  optimal: {
    name: 'Prefix XOR + binary trie',
    idea: 'The XOR of nums[a..z] is prefix[z + 1] ^ prefix[a]. So walk the prefixes left to right; for each one, count the earlier prefixes q with p ^ q >= k, then store p. The earlier prefixes live in a binary trie, and one walk down it, bit by bit from the top, counts them all.',
    watch: ['i', 'p', 'b', 'bit', 'node', 'total', 'kids', 'cnt'],
    listing: `function solve({ nums, k }) {
  const B = 4;
  const kids = [-1, -1];
  const cnt = [0];
  let total = 0;
  let p = 0;
  let node = 0;
  let b = 0;
  let bit = 0;
  let i = 0;
  for (i = 0; i <= nums.length; i++) {
    p = i === 0 ? 0 : p ^ nums[i - 1];
    node = 0;
    for (b = B - 1; b >= 0 && node !== -1; b--) {
      bit = (p >> b) & 1;
      if (((k >> b) & 1) === 0) {
        if (kids[2 * node + 1 - bit] !== -1) {
          total += cnt[kids[2 * node + 1 - bit]];
        }
        node = kids[2 * node + bit];
      } else {
        node = kids[2 * node + 1 - bit];
      }
    }
    if (node !== -1) {
      total += cnt[node];
    }
    node = 0;
    for (b = B - 1; b >= 0; b--) {
      bit = (p >> b) & 1;
      if (kids[2 * node + bit] === -1) {
        kids[2 * node + bit] = cnt.length;
        kids.push(-1, -1);
        cnt.push(0);
      }
      node = kids[2 * node + bit];
      cnt[node] += 1;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sets B, the number of bits every value is read with.', 'All values here are below 16, so 4 bits hold each of them; the trie is B levels deep.', 'Bits are read from position B - 1 (the highest) down to 0.', 'The original limits (up to 10^9) would need B = 30: the same code with a deeper trie.', 'Fixing the width of a binary trie before building it.'),
      N(3, 'Creates the trie with only its root, node 0.', 'kids[2 * id] and kids[2 * id + 1] hold the children of node id for bit 0 and bit 1; -1 means "no child yet".', 'Two slots per node in one flat list, so the trie is plain numbers with no objects.', 'Node objects with child pointers work the same; a flat list keeps the picture and the copy cheap.', 'Storing a trie in flat arrays.'),
      N(4, 'Creates cnt, how many stored prefixes pass through each node.', 'The query needs "how many earlier prefixes share this path" in one read, not a walk of the subtree.', 'cnt[id] grows by one each time an insert passes node id.', 'Counting at query time by visiting the subtree would make each query slower.', 'Keeping pass-through counts in a counting trie.'),
      N(5, 'Starts the answer at zero.', 'No pair of prefixes has been examined yet.', 'It grows by whole groups of prefixes at a time, not one by one.', 'The original needs a 64-bit integer here because the count can reach about n²/2.', 'Accumulating a count across many queries.'),
      N(6, 'Creates p, the running prefix XOR.', 'p is the XOR of nums[0..i-1]; two prefixes XORed give one stretch\'s XOR.', 'It starts at 0, the XOR of the empty prefix.', 'Storing every prefix in an array first would also work but needs a second pass.', 'Turning stretch questions into pairs of prefixes.'),
      N(7, 'Creates node, the trie node the current walk is standing on.', 'Both the query walk and the insert walk move one node per bit.', '-1 means the walk fell off the trie: no stored prefix continues this way.', 'Using null for "fell off" would work too; -1 matches the child encoding.', 'Walking down a trie one level at a time.'),
      N(8, 'Declares b, the bit position being looked at.', 'Both inner loops reuse it, and the panel shows it from the start.', 'It counts down from B - 1 to 0.', 'Two separate loop variables would show the same thing twice.', 'Setting up the counter of a bit-by-bit walk.'),
      N(9, 'Declares bit, the value (0 or 1) of p at position b.', 'Every branch of the walk depends on this one bit.', 'It is recomputed at the top of every level.', 'Reading (p >> b) & 1 inline each time would repeat the work and be harder to follow.', 'Caching the bit a trie walk branches on.'),
      N(10, 'Declares i, the number of elements in the current prefix.', 'The outer loop sets it; declaring it here lets the panel show it throughout.', 'i runs from 0 to n, one more than the last index.', 'A let inside the for header would hide it from the panel before the loop.', 'Setting up the counter of the main loop.'),
      N(11, 'Visits every prefix, from the empty one to the whole list.', 'There are n + 1 prefixes; each pair of them is one stretch.', 'i = 0 is the empty prefix, i = n is the whole list.', 'Stopping at n - 1 would miss every stretch that ends at the last number.', 'The main loop of a prefix-pair count.'),
      N(12, 'Updates p to the XOR of the first i numbers.', 'The previous prefix plus one more number gives the next prefix.', 'For i = 0 it is 0; otherwise nums[i - 1] is folded in with ^.', 'Keeping a separate prefix array is clearer on paper but costs O(n) memory.', 'Building prefix XORs on the fly.'),
      N(13, 'Puts the query walk at the root.', 'Every count starts from the top bit, at the root.', 'node = 0 is the root.', 'Querying after inserting p would wrongly pair p with itself (XOR 0).', 'Starting a fresh trie descent.'),
      N(14, 'Walks the bits of p from the highest to the lowest, while the path exists.', 'The highest differing bit decides which of two numbers is bigger, so the walk goes top-down.', 'It stops early when node becomes -1: no stored prefix matches this far.', 'Walking from the lowest bit would lose the comparison with k.', 'Comparing a whole set of numbers against a threshold, bit by bit.'),
      N(15, 'Reads the bit of p at position b.', 'The walk picks a child by this bit and by k\'s bit at the same position.', 'Shift p right by b and keep the last bit with & 1.', 'Testing p & (1 << b) gives the same answer in another form.', 'Extracting one bit of a number.'),
      N(16, 'Checks whether k has a 0 at this position.', 'Where k has a 0, a stored prefix whose XOR with p has a 1 here is already bigger than k.', 'The same shift-and-mask trick on k.', 'Comparing with k as a whole would need the full XOR, which the trie never builds.', 'The branch of a "count values >= threshold" trie walk.'),
      N(17, 'Checks whether the opposite-bit child exists.', 'Prefixes there differ from p at this bit, so their XOR with p has a 1 where k has a 0.', 'Child 1 - bit is the one that disagrees with p.', 'Reading cnt of a missing child would read cnt[-1], which is undefined.', 'Guarding a read of an optional trie child.'),
      N(18, 'Adds every prefix under that child to the answer.', 'All of them make an XOR larger than k, whatever their lower bits are.', 'cnt of the child says how many stored prefixes pass through it.', 'Visiting each of them would cost far more than one read.', 'Counting a whole subtree at once.'),
      N(20, 'Follows the same-bit child to keep matching k.', 'Prefixes that agree with p here give a 0 like k, so the lower bits still decide.', 'node becomes that child, or -1 when it does not exist.', 'Stopping here would miss prefixes that tie with k so far and win later.', 'Continuing a descent along the "still equal" path.'),
      N(22, 'Follows the opposite-bit child when k has a 1 here.', 'A 0 where k has a 1 makes the XOR smaller than k, so only the disagreeing child can still qualify.', 'node becomes the child for 1 - bit, or -1.', 'Adding anything here would count prefixes that are already too small.', 'The forced move of a threshold trie walk.'),
      N(25, 'Checks whether the walk survived all B bits.', 'Surviving means some stored prefixes give an XOR exactly equal to k.', 'node is -1 if the walk fell off early.', 'Skipping this would miss stretches whose XOR equals k, and the question says "at least".', 'Handling the tie at the end of a comparison walk.'),
      N(26, 'Adds the prefixes whose XOR with p is exactly k.', 'Equal to k counts, because the question asks for at least k.', 'cnt[node] is how many stored prefixes end on this leaf path.', 'Forgetting it turns "at least k" into "more than k".', 'Counting exact matches at the bottom of a trie.'),
      N(28, 'Puts the insert walk at the root.', 'Now p is stored so later prefixes can be paired with it.', 'node = 0 is the root again.', 'Inserting before the query would let p pair with itself.', 'Starting a trie insert.'),
      N(29, 'Walks all B bits of p from the top.', 'Each stored prefix is a path of exactly B bits from the root to a leaf.', 'b counts down from B - 1 to 0.', 'Variable-length paths would break the "same depth" comparison.', 'Inserting a fixed-width number into a binary trie.'),
      N(30, 'Reads the bit of p at position b.', 'This bit decides which child the insert follows.', 'Shift and mask, as in the query.', 'Converting p to a binary string would be slower and needs padding.', 'Extracting one bit of a number.'),
      N(31, 'Checks whether that child is missing.', 'A path the trie has never seen needs a new node.', '-1 marks a missing child.', 'Always creating a node would duplicate paths and break the counts.', 'Creating trie nodes only when needed.'),
      N(32, 'Links the new child id into the parent.', 'The new node will be the next row of cnt, so its id is the current length of cnt.', 'cnt.length is read before cnt grows below.', 'Pushing first and using length - 1 is the same idea.', 'Allocating a node in an array-backed trie.'),
      N(33, 'Adds the new node\'s row with no children.', 'Every node starts with both children missing.', 'Two -1 slots at the end of kids, one per possible child.', 'A separate array per node reads more naturally but costs more to copy at every step.', 'Growing an array-backed trie.'),
      N(34, 'Gives the new node a pass-through count of zero.', 'cnt must have one entry per node, kept in step with kids.', 'The count is raised just below, on the step into it.', 'Starting it at 1 here and skipping the raise would miss existing nodes.', 'Keeping parallel arrays the same length.'),
      N(36, 'Steps down into the child for this bit.', 'The insert follows exactly the path of p\'s bits.', 'node becomes the child id.', 'Stepping before creating would read -1.', 'Descending one level of a trie.'),
      N(37, 'Counts p as passing through this node.', 'Later queries read these counts to add whole groups at once.', 'cnt[node] grows by one.', 'Counting only at leaves would force queries to walk whole subtrees.', 'Maintaining prefix counts in a trie.'),
      N(40, 'Returns the number of stretches with XOR at least k.', 'Every prefix was paired with every earlier prefix through the trie.', 'total holds the final count.', 'Returning a 64-bit integer is needed in the original for large n.', 'The end of a prefix-pair count.'),
    ],
    complexity: { time: 'O(n · B)', space: 'O(n · B)', reason: 'Each of the n + 1 prefixes makes one query walk and one insert walk of B levels (B = 30 for the original limits). Each insert adds at most B nodes.' },
  },
  teaching: {
    statement: 'You get a list of non-negative whole numbers and a threshold k. A stretch is any run of one or more neighbouring numbers. Count the stretches whose XOR (all numbers combined with bitwise exclusive or) is k or more.',
    inputFormat: 'nums: a list of whole numbers from 0 to 15. k: a whole number from 0 to 15.',
    outputFormat: 'One whole number: how many stretches have an XOR of at least k.',
    intuition: 'XOR undoes itself, so the XOR of a stretch is the XOR of two prefix XORs. The question becomes: for each prefix, how many earlier prefixes give an XOR of at least k with it? Comparing against k bit by bit from the top, a binary trie of earlier prefixes answers that with one walk.',
    bruteForce: 'Fix each start, extend the stretch one number at a time and keep a running XOR; compare each with k. O(n²) time, O(1) memory.',
    optimal: 'Walk the prefixes; for each, query a binary trie of earlier prefixes (add whole subtrees where k has a 0 and p\'s XOR would have a 1; follow the forced child where k has a 1; add the exact-match leaf), then insert the prefix. O(n · B) time.',
    edgeCases: ['k = 0 → every stretch counts, so the answer is n(n + 1)/2.', 'A single number → one stretch, counted only if the number is at least k.', 'A stretch whose XOR is exactly k counts.', 'Zeros in the list make different stretches with the same XOR; each one still counts.', 'With the original limits the count can pass 2^31, so it needs a 64-bit integer.'],
    mistakes: ['Inserting the current prefix before querying, which pairs it with itself and counts an empty stretch.', 'Forgetting the empty prefix 0, which loses every stretch that starts at index 0.', 'Skipping the exact-match leaf at the end, which turns "at least k" into "more than k".', 'Walking bits from low to high: the comparison with k is decided by the highest differing bit.'],
    hints: ['Write the XOR of nums[a..z] using two prefix XORs.', 'Compare p ^ q with k from the highest bit down: where k has a 0 and p ^ q has a 1, is the rest of the bits still important?', 'A binary trie that stores how many numbers pass through each node can count a whole group at once.'],
    interview: 'Start with the O(n²) running-XOR scan. Then note XOR of a stretch = prefix ^ prefix, and say the "count pairs with XOR at least k" trick with a counting binary trie: O(n · 30). Mention the 64-bit result and the "equal counts" detail.',
  },
  examples: [
    { name: 'Mixed bits, k = 8', raw: { nums: '5, 9, 12, 3, 6', k: '8' }, why: 'k = 8 is 1000: the walk is forced at its one 1 bit and adds whole groups of prefixes at its 0 bits.' },
    { name: 'k = 0 counts everything', raw: { nums: '7, 7, 7', k: '0' }, why: 'Every stretch qualifies, including ones whose XOR is 0 = k, so the exact-match leaf is used.' },
    { name: 'One number below k', raw: { nums: '4', k: '13' }, why: 'The smallest input: one stretch, and its XOR 4 is below 13, so the answer is 0.' },
    { name: 'Exact ties with k', raw: { nums: '6, 3, 5, 0, 6', k: '6' }, why: 'Several stretches XOR to exactly 6, and the zero makes repeats; all of them count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const nums = Array.from({ length: n }, () => randInt(rand, 0, 15));
    const k = rand() < 0.15 ? 0 : randInt(rand, 0, 15);
    return { nums: nums.join(', '), k: S(k) };
  },
});
