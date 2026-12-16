import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly blocks: number[];
  readonly split: number;
}

const header = solveNote(
  'returns the earliest time by which every block is built, starting from one worker who may split into two',
  'blocks (build time of each block) and split (time one split takes)',
  'A plain function; the work is written out step by step with no library heap.',
  'Fan-out jobs with a fixed start-up cost per fork: spawning helpers, splitting a broadcast, merging files pairwise.',
);

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);
const bitsOf = (mask: number, n: number): number[] => Array.from({ length: n }, (_, i) => i).filter((i) => (mask & (1 << i)) !== 0);

function pic(v: Vars, input: In): Viz {
  if (Array.isArray(v['heap'])) {
    const heap = nums(v['heap']);
    const highlight: number[] = [];
    for (const key of ['c', 'p']) {
      const at = v[key];
      if (typeof at === 'number' && at >= 0 && at < heap.length && !highlight.includes(at)) highlight.push(at);
    }
    const pending: string[] = [];
    if (typeof v['a'] === 'number' && v['a'] > 0) pending.push(`quicker job taken: ${S(v['a'])}`);
    if (typeof v['b'] === 'number' && v['b'] > 0) pending.push(`slower job taken: ${S(v['b'])} → joined job needs ${S(v['b'] + input.split)}`);
    return { kind: 'heap', values: heap, highlight, pending, output: [] };
  }
  const n = input.blocks.length;
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const part = typeof v['part'] === 'number' ? v['part'] : 0;
  const one = bitsOf(part & mask, n);
  const other = bitsOf(mask & ~part, n);
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < n && mask === 0) marks['i'] = v['i'];
  return arrayViz(input.blocks, { marks, highlight: mask === 0 ? Object.values(marks) : one, settled: mask === 0 ? [] : other });
}

/** Independent answer: try every order of joining two jobs into one (no table, no heap). */
function oracleOf({ blocks, split }: In): number {
  const go = (list: ReadonlyArray<number>): number => {
    if (list.length === 1) return list[0] ?? 0;
    let best = Infinity;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const rest = list.filter((_, k) => k !== i && k !== j);
        rest.push(Math.max(list[i] ?? 0, list[j] ?? 0) + split);
        best = Math.min(best, go(rest));
      }
    }
    return best;
  };
  return go(blocks);
}

export const minimumTimeToBuildBlocks = problem<In, number>({
  id: 'minimum-time-to-build-blocks',
  title: 'Minimum Time to Build Blocks',
  source: restCredit(580, 'Minimum Time to Build Blocks', [
    tufPage('minimum-time-to-build-blocks', 'Minimum Time to Build Blocks'),
    doocs(1199, 'Minimum Time to Build Blocks'),
    leetcode('minimum-time-to-build-blocks', 1199, 'Minimum Time to Build Blocks'),
  ]),
  family: 'heap',
  catalogueIds: ['t0580'],
  fields: [
    { name: 'blocks', label: 'Block build times', hint: 'Whole numbers from 1 to 1000, separated by commas. 1 to 5 blocks.' },
    { name: 'split', label: 'Split time', hint: 'A whole number from 1 to 100: how long one worker takes to split into two.' },
  ],
  limits: '1–5 blocks, each taking 1–1000 time units; split time 1–100. (The original allows 1000 blocks up to 10^5 each; five keeps the try-every-split table, which grows like 3^n, within a readable trace.)',
  parse(raw): Parsed<In> {
    const b = intList(raw['blocks'], 'blocks', { min: 1, max: 5, lo: 1, hi: 1000 });
    if (!b.ok) return b;
    const s = intValue(raw['split'], 'split', 1, 100);
    if (!s.ok) return s;
    return { ok: true, input: { blocks: b.input, split: s.input } };
  },
  oracle: oracleOf,
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Best time for every group of blocks (subset DP)',
    idea: 'A worker handed a group of blocks either builds its single block, or splits and hands one part of the group to each new worker, who then work at the same time. So the best time for a group is split + the slower of its two parts, minimised over every way to cut the group in two. Groups are bitmasks; smaller groups are solved first.',
    watch: ['i', 'mask', 'part', 't', 'best'],
    listing: `function solve({ blocks, split }) {
  const n = blocks.length;
  const full = (1 << n) - 1;
  const best = new Array(1 << n).fill(Infinity);
  let i = 0;
  let mask = 0;
  let part = 0;
  let t = 0;
  for (i = 0; i < n; i++) {
    best[1 << i] = blocks[i];
  }
  for (mask = 1; mask <= full; mask++) {
    for (part = (mask - 1) & mask; part > 0; part = (part - 1) & mask) {
      t = split + Math.max(best[part], best[mask ^ part]);
      best[mask] = Math.min(best[mask], t);
    }
  }
  return best[full];
}`,
    notes: [
      header,
      N(2, 'Names the number of blocks.', 'Groups of blocks are written as n-bit masks, so n sets the table size.', 'n is blocks.length.', 'Reading blocks.length every time works the same.', 'Naming a size used in several formulas.'),
      N(3, 'Builds the mask of the whole group: every block\'s bit set.', 'The answer is the best time for this group.', '(1 << n) - 1 has the lowest n bits set to 1.', 'Adding the powers of two in a loop gives the same number.', 'Bitmask for "all items".'),
      N(4, 'Creates best[mask], the least time for one worker to finish group mask.', 'Every group\'s answer is built from answers of smaller groups.', 'One slot per mask; Infinity means "not known yet".', 'A Map keyed by sorted block lists works but is slower and wordier.', 'A DP table over subsets.'),
      N(5, 'Declares i, the block whose single-block group is filled in.', 'Declaring loop variables before the loops keeps them readable on every trace step.', 'Starts at 0; the first loop runs it over the blocks.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(6, 'Declares mask, the group currently being solved.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the main loop runs it from 1 to full.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(7, 'Declares part, the share of the group handed to the first new worker.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the inner loop walks every non-empty proper part of mask.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(8, 'Declares t, the time of the cut being tried.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; each cut overwrites it.', 'A const inside the loop works in plain code but hides it outside.', 'Holding a candidate value in a named variable.'),
      N(9, 'Visits each block on its own.', 'A group of one block needs no split: the worker just builds it.', 'i runs from 0 to n - 1.', 'Handling single blocks inside the main loop needs a special case there.', 'Filling the base cases of a DP.'),
      N(10, 'Sets the time of a one-block group to that block\'s build time.', 'One worker, one block: it starts now and finishes after blocks[i].', '1 << i is the mask with only bit i set.', 'Splitting first would only add time.', 'Base case of a subset DP.'),
      N(12, 'Takes each group in increasing mask order.', 'Every proper part of a mask is a smaller number, so its answer is already known.', 'mask runs from 1 to full.', 'Ordering groups by size works too, but plain counting already respects the order needed.', 'Iterating over subsets in a safe order.'),
      N(13, 'Walks every non-empty proper part of the group.', 'The splitting worker may hand any share of the group to one new worker and the rest to the other.', '(part - 1) & mask steps to the next smaller subset of mask; stops at 0. One-block groups have no proper part and skip the loop.', 'Testing every number below mask and keeping subsets also works but wastes steps.', 'Enumerating the subsets of a bitmask.'),
      N(14, 'Prices this cut: one split, then the slower of the two parts.', 'After the split the two new workers build their parts at the same time.', 'mask ^ part is the rest of the group; Math.max picks the part that finishes later.', 'Adding the two parts would treat the workers as working one after another.', 'Combining two sub-answers that run in parallel.'),
      N(15, 'Keeps the best cut found so far for this group.', 'The group\'s answer is the cheapest of all its cuts.', 'Math.min with the current best[mask].', 'Storing the cut too would allow printing the schedule.', 'A running minimum over choices.'),
      N(18, 'Returns the best time for the whole group.', 'The first worker is handed every block.', 'best[full] holds that answer.', 'Returning the whole table would answer every subgroup at once.', 'Reading the answer from a subset DP.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(2^n)', reason: 'Every block is either outside the group, in part, or in the rest, so all (mask, part) pairs together number about 3^n; the table has one entry per subset.' },
  },
  optimal: {
    name: 'Min-heap: always join the two quickest jobs',
    idea: 'Think backwards from the blocks. The two quickest blocks can safely be the two halves of the deepest split, so join them into one job that needs split + the slower of the two. Keep all jobs in a min-heap and repeat: take the two smallest, push back the larger plus split, until one job is left. Its time is the answer, as in building a Huffman tree.',
    watch: ['heap', 'i', 'c', 'p', 'top', 'last', 'a', 'b'],
    listing: `function solve({ blocks, split }) {
  const heap = [];
  let c = 0;
  let p = 0;
  let top = 0;
  let last = 0;
  let a = 0;
  let b = 0;
  let i = 0;
  function push(v) {
    heap.push(v);
    c = heap.length - 1;
    p = (c - 1) >> 1;
    while (c > 0 && heap[c] < heap[p]) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    top = heap[0];
    last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      p = 0;
      c = 1;
      while (c < heap.length) {
        if (c + 1 < heap.length && heap[c + 1] < heap[c]) {
          c = c + 1;
        }
        if (heap[p] <= heap[c]) {
          break;
        }
        [heap[c], heap[p]] = [heap[p], heap[c]];
        p = c;
        c = 2 * p + 1;
      }
    }
    return top;
  }
  for (i = 0; i < blocks.length; i++) {
    push(blocks[i]);
  }
  while (heap.length > 1) {
    a = pop();
    b = pop();
    push(b + split);
  }
  return heap[0];
}`,
    notes: [
      header,
      N(2, 'Creates the min-heap of jobs still to be joined.', 'The two quickest jobs must be found again and again as jobs are joined.', 'An array laid out as a binary heap: children of index i at 2i + 1 and 2i + 2, smallest at index 0.', 'Re-sorting a list after every join would cost O(n log n) each time.', 'Keeping the smallest of a changing group on top.'),
      N(3, 'Declares c, the child index used by the heap repairs.', 'push and pop share it, so the trace shows it moving in either one.', 'Starts at 0; push and pop set it before use.', 'A local let in each helper is the usual style; it would vanish from the other steps.', 'Sharing scratch variables between helper functions.'),
      N(4, 'Declares p, the parent index used by the heap repairs.', 'push and pop share it, so the trace shows it moving in either one.', 'Starts at 0; push and pop set it before use.', 'A local let in each helper is the usual style; it would vanish from the other steps.', 'Sharing scratch variables between helper functions.'),
      N(5, 'Declares top, the job pop is about to return.', 'Kept outside pop so the trace can show which job was taken.', 'Starts at 0; pop overwrites it first thing.', 'A const inside pop is the usual style and works the same.', 'Declaring a helper result where the trace can see it.'),
      N(6, 'Declares last, the job taken from the end of the heap array.', 'Kept outside pop so the trace can show it moving to the top.', 'Starts at 0; pop overwrites it before use.', 'A const inside pop is the usual style and works the same.', 'Declaring a helper scratch value where the trace can see it.'),
      N(7, 'Declares a, the quicker of the two jobs being joined.', 'Declared before the loop so the trace shows it on every step.', 'Starts at 0; each join overwrites it.', 'A const inside the loop works in plain code but hides it outside.', 'Holding a per-pass value in a named variable.'),
      N(8, 'Declares b, the slower of the two jobs being joined.', 'Its time decides when the joined job finishes.', 'Starts at 0; each join overwrites it.', 'A const inside the loop works in plain code but hides it outside.', 'Holding a per-pass value in a named variable.'),
      N(9, 'Declares i, the block being put into the heap.', 'Declared up front so the trace shows it on every step.', 'Starts at 0; the filling loop runs it over the blocks.', 'A let in the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(10, 'Declares push, which adds a job to the min-heap.', 'Jobs enter once at the start and once per join.', 'Appends v, then lets it climb while it is smaller than its parent.', 'A library priority queue would hide the steps shown here.', 'Writing a heap insert by hand.'),
      N(11, 'Puts the new job in the first free slot at the bottom.', 'The tree shape stays complete; only the order may be broken.', 'push appends v at the end of the array.', 'Inserting at the front would shift every index.', 'The first half of a heap insert.'),
      N(12, 'Sets c to the index of the new job.', 'It may be quicker than its parent and need to climb.', 'c is the last index.', 'Tracking the value instead of the index would not say where to swap.', 'Starting a sift-up.'),
      N(13, 'Sets p to the index of c\'s parent.', 'Sift-up compares a node only with its parent.', '(c - 1) >> 1 halves c - 1 and drops the remainder.', 'Math.floor((c - 1) / 2) is the same index.', 'Finding a parent in an array-based heap.'),
      N(14, 'Checks whether the new job is quicker than its parent.', 'In a min-heap every parent must be no larger than its children.', 'c > 0 stops at the root.', 'Using <= would swap equal values for nothing.', 'The test of every sift-up step.'),
      N(15, 'Swaps the job with its parent.', 'The smaller value belongs above.', 'Destructuring swaps both cells at once.', 'A temporary variable does the same in three lines.', 'Moving an element up a heap.'),
      N(16, 'Follows the job to its new index.', 'It may still be smaller than its new parent.', 'c takes the value of p.', 'Restarting from the bottom would repeat settled comparisons.', 'Climbing a heap path.'),
      N(17, 'Recomputes the parent of the new position.', 'The next comparison is one level higher.', 'Same formula; at the root it gives -1, but c > 0 ends the loop first.', 'Computing it in the loop condition would hide it from the trace.', 'Climbing a heap path.'),
      N(20, 'Declares pop, which removes and returns the quickest job.', 'Each join takes the two quickest jobs out.', 'Saves the top, moves the last job to the top and lets it sink.', 'Shifting the array from the front would break the heap shape.', 'Writing a heap removal by hand.'),
      N(21, 'Saves the quickest job, the one being removed.', 'It is pop\'s answer and must be kept before the array changes.', 'heap[0] is the smallest job time.', 'Reading it after the repair would give the next job instead.', 'The first step of a heap removal.'),
      N(22, 'Removes the last job from the array.', 'Only the last slot can go without breaking the tree shape.', 'pop() shortens the array and returns the old last value.', 'Removing index 0 directly would shift every other index.', 'Taking the bottom-right leaf of a heap.'),
      N(23, 'Checks whether anything is left in the heap.', 'With nothing left there is no order to repair.', 'Compares heap.length with 0.', 'Skipping this would put undefined at the top of an empty heap.', 'Guarding a heap repair.'),
      N(24, 'Moves the old last job into the empty top slot.', 'The shape is complete again; only the order at the top may be wrong.', 'heap[0] is overwritten with last.', 'Leaving a hole would break the tree shape.', 'The second step of a heap removal.'),
      N(25, 'Starts p at the root, where the moved job now sits.', 'It sinks until both children are no smaller.', 'p is set to index 0, the root.', 'Rebuilding the whole heap would cost O(n) instead of O(log n).', 'Starting a sift-down.'),
      N(26, 'Sets c to the root\'s left child.', 'Sift-down compares a node with its children.', 'The left child of index p is 2p + 1, so 1 for the root.', 'Computing it in the condition would hide it from the trace.', 'Finding a child in an array-based heap.'),
      N(27, 'Keeps sinking while the node has at least a left child.', 'A leaf is always in order.', 'Compares c with the heap length.', 'An endless loop with a break at the leaves hides the stop rule.', 'The loop of a sift-down.'),
      N(28, 'Checks whether the right child exists and is quicker than the left one.', 'The node must be compared with its smaller child.', 'c + 1 is the right child.', 'Always using the left child could put a larger value above a smaller sibling.', 'Choosing a child during sift-down.'),
      N(29, 'Picks the right child as the one to compare with.', 'It is the smaller of the two children.', 'c becomes c + 1.', 'Keeping the left child would break order between siblings after a swap.', 'Choosing a child during sift-down.'),
      N(31, 'Checks whether the node is already no larger than its smaller child.', 'Then heap order holds below it and the repair is done.', 'Compares heap[p] with heap[c].', 'Using < would swap equal values for nothing.', 'The stop test of a sift-down.'),
      N(32, 'Stops sinking the moved job.', 'Order is already correct from here down.', 'break leaves the while loop.', 'Continuing would only make useless comparisons.', 'Ending a sift-down early.'),
      N(34, 'Swaps the node with its smaller child.', 'The smaller value belongs above.', 'Destructuring swaps both cells at once.', 'A temporary variable does the same in three lines.', 'Moving an element down a heap.'),
      N(35, 'Follows the sinking job to its new index.', 'It may still be larger than its new children.', 'p takes the value of c.', 'Restarting from the root would repeat settled comparisons.', 'Descending a heap path.'),
      N(36, 'Sets c to the left child of the new position.', 'The next comparison is one level lower.', '2p + 1 is the left child.', 'Starting with the right child would need the same pick-the-smaller test.', 'Descending a heap path.'),
      N(39, 'Returns the job that was on top.', 'The main loop joins it with the next quickest job.', 'top was saved before the array changed.', 'Returning heap[0] now would give the new top instead.', 'Finishing a heap removal.'),
      N(41, 'Visits each block once.', 'Every block starts as a job of its own.', 'i runs from 0 to blocks.length - 1.', 'Heapifying the whole array at once is faster (O(n)) but harder to follow.', 'Filling a priority queue.'),
      N(42, 'Adds the block\'s build time to the heap.', 'At the start each block is a separate job.', 'Calls push, which sifts it up.', 'Sorting the blocks would order them once but not after joins.', 'Inserting into a min-heap.'),
      N(44, 'Keeps joining while more than one job is left.', 'One worker at the top must end up responsible for everything.', 'Compares heap.length with 1.', 'Looping exactly n - 1 times gives the same number of joins.', 'The main loop of a Huffman-style merge.'),
      N(45, 'Takes the quickest job.', 'The quickest jobs should be split off deepest, where the most split time is added.', 'pop returns the smallest time and repairs the heap.', 'Taking the slowest jobs first would add split time to the jobs that can least afford it.', 'Greedy choice from a min-heap.'),
      N(46, 'Takes the next quickest job.', 'It is paired with the quickest one under one split.', 'pop again; b ≥ a.', 'Pairing the quickest with the slowest would waste the split on a long job.', 'Greedy choice from a min-heap.'),
      N(47, 'Puts back the joined job: the slower of the two plus one split.', 'One worker splits (split time), then the two halves build a and b at the same time, finishing after b.', 'b is the larger of the two, so b + split is the joined time.', 'Adding a + b would treat the halves as working one after another.', 'Merging two items into one in a Huffman-style process.'),
      N(49, 'Returns the time of the one remaining job.', 'It is the first worker\'s finishing time for every block.', 'heap[0] is the only entry left.', 'Returning top would only be right if the loop ran at least once.', 'Reading the result of a merge process.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Filling the heap and then n − 1 joins each do a constant number of O(log n) heap operations; the heap holds at most n jobs.' },
  },
  teaching: {
    statement: 'You start with one worker and a list of blocks, each with its own build time. At any moment a worker may either build one block (and then stop) or split into two workers, which takes split time units. Workers act at the same time. Return the least time after which every block is built.',
    inputFormat: 'blocks: build times, whole numbers separated by commas. split: the time one split takes.',
    outputFormat: 'One whole number: the earliest time by which all blocks can be finished.',
    intuition: 'The plan is a binary tree: inner nodes are splits, leaves are blocks, and the finish time is the deepest leaf\'s split count times split plus its block time. Quick blocks can afford to sit deep, so join the two quickest blocks under one split first, and repeat with the joined job treated as one block.',
    bruteForce: 'Subset DP: the best time for a group is split + the slower of its two parts, minimised over every cut of the group; O(3^n) time, O(2^n) memory.',
    optimal: 'Min-heap: repeatedly take the two smallest times a ≤ b and push back b + split; the last value left is the answer. O(n log n) time, O(n) memory.',
    edgeCases: ['A single block → no split is needed; the answer is its build time.', 'Two blocks → one split, then the slower block: split + max.', 'A large split time → splitting is expensive, so the answer is dominated by split × the tree depth.', 'Equal block times → any pairing order gives the same result.'],
    mistakes: ['Adding the two joined times instead of taking the larger one (the halves work at the same time).', 'Joining the two slowest blocks first, which puts extra split time on the longest jobs.', 'Pushing back a + split instead of b + split.'],
    hints: ['Which blocks should end up deepest in the tree of splits, where the most split time has been spent?', 'Once two blocks are paired under one split, can you treat them as a single block?'],
    interview: 'Draw the split tree and show the finish time formula. Then argue the exchange step: in an optimal tree the two quickest blocks can be swapped into the deepest sibling pair without slowing anything, which justifies the Huffman-style min-heap. Mention that binary search on the answer with a greedy check is another accepted approach.',
  },
  examples: [
    { name: 'Five blocks', raw: { blocks: '8, 3, 14, 5, 9', split: '2' }, why: 'Several joins; quick blocks are paired first and the heap is repaired after each removal.' },
    { name: 'One block', raw: { blocks: '42', split: '10' }, why: 'The smallest input: no split happens at all.' },
    { name: 'Costly split', raw: { blocks: '1, 2, 3', split: '50' }, why: 'Splits dominate: block 3 is built after one split (53), blocks 1 and 2 after two (102), so the answer is 102.' },
    { name: 'Ties and one slow block', raw: { blocks: '20, 4, 4, 11, 30', split: '3' }, why: 'Two equal quick blocks are joined first, and removals sink the moved job past a smaller child.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const hi = rand() < 0.5 ? 20 : 1000;
    return { blocks: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', '), split: S(randInt(rand, 1, rand() < 0.5 ? 10 : 100)) };
  },
});
