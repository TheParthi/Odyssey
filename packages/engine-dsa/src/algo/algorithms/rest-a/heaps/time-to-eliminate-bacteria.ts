import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly timeReq: number[];
  readonly splitTime: number;
}

const header = solveNote(
  'returns the earliest time by which one starting cell, splitting as needed, can finish every strain',
  'timeReq and splitTime',
  'A plain function holds the work; small helper functions keep the heap steps visible.',
  'Building the cheapest binary "split tree" when each split adds a fixed delay.',
);

function heapPic(v: Vars, input: In): Viz {
  if (!Array.isArray(v['heap'])) {
    const row = Array.isArray(v['rest']) ? (v['rest'] as number[]) : Array.isArray(v['list']) ? (v['list'] as number[]) : input.timeReq;
    const marks: Record<string, number> = {};
    if (Array.isArray(v['list']) && !Array.isArray(v['rest'])) {
      if (typeof v['i'] === 'number' && v['i'] < row.length) marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < row.length) marks['j'] = v['j'];
    }
    return arrayViz(row, { marks, highlight: Object.values(marks) });
  }
  const heap = v['heap'] as number[];
  const highlight: number[] = [];
  for (const key of ['c', 'p']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const pending: string[] = [];
  if (typeof v['fast'] === 'number') pending.push(`first out ${S(v['fast'])}`);
  if (typeof v['slow'] === 'number') pending.push(`second out ${S(v['slow'])}`);
  return { kind: 'heap', values: [...heap], highlight, pending, output: [] };
}

export const timeToEliminateBacteria = problem<In, number>({
  id: 'time-to-eliminate-bacteria',
  title: 'Time To Eliminate Bacteria',
  source: restCredit(1103, 'Time To Eliminate Bacteria', [
    page('TakeUForward practice page: "Time To Eliminate Bacteria"', 'https://takeuforward.org/practice/dsa/time-to-eliminate-bacteria'),
  ]),
  family: 'heap',
  catalogueIds: ['t1103'],
  fields: [
    { name: 'timeReq', label: 'Strain times', hint: 'Whole numbers from 1 to 30, separated by commas. 2 to 4 strains.' },
    { name: 'splitTime', label: 'Split time', hint: 'A whole number from 1 to 10: how long one split takes.' },
  ],
  limits: '2–4 strains, each needing 1–30 time units; split time 1–10. (The original allows 100,000 strains with times up to 10^9, so the answer needs 64-bit integers; four keeps the try-every-pairing search short, since it grows faster than factorially.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['timeReq'], 'timeReq', { min: 2, max: 4, lo: 1, hi: 30 });
    if (!a.ok) return a;
    const s = intValue(raw['splitTime'], 'splitTime', 1, 10);
    if (!s.ok) return s;
    return { ok: true, input: { timeReq: a.input, splitTime: s.input } };
  },
  oracle({ timeReq, splitTime }) {
    const n = timeReq.length;
    const full = (1 << n) - 1;
    const best = new Array<number>(1 << n).fill(Infinity);
    for (let mask = 1; mask <= full; mask++) {
      if ((mask & (mask - 1)) === 0) {
        best[mask] = timeReq[Math.log2(mask)] ?? Infinity;
        continue;
      }
      for (let part = (mask - 1) & mask; part > 0; part = (part - 1) & mask) {
        const other = mask ^ part;
        const t = splitTime + Math.max(best[part] ?? Infinity, best[other] ?? Infinity);
        if (t < (best[mask] ?? Infinity)) best[mask] = t;
      }
    }
    return best[full] ?? Infinity;
  },
  format: (o) => S(o),
  pic: heapPic,
  brute: {
    name: 'Try every order of pairing strains',
    idea: 'One cell that splits and hands its two halves to groups A and B finishes at split + max(finish of A, finish of B). So repeatedly pick any two groups, join them into one that needs max + split, and recurse; trying every pair at every level covers every possible split tree.',
    watch: ['list', 'i', 'j', 'rest', 'answer'],
    listing: `function solve({ timeReq, splitTime }) {
  function best(list) {
    if (list.length === 1) {
      return list[0];
    }
    let answer = Infinity;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const rest = list.filter((_, k) => k !== i && k !== j);
        rest.push(Math.max(list[i], list[j]) + splitTime);
        answer = Math.min(answer, best(rest));
      }
    }
    return answer;
  }
  return best(timeReq);
}`,
    notes: [
      header,
      N(2, 'Declares best, the least finishing time for a list of jobs, one cell to start.', 'Joining two jobs leaves a smaller list of the same kind, so recursion fits.', 'best takes the current list of job times and returns the earliest finish.', 'A loop over all trees is much harder to write than this recursion.', 'Exhaustive search over merge orders.'),
      N(3, 'Checks whether only one job is left.', 'A single job needs no split: the one cell just does it.', 'Compares the list length with 1.', 'Stopping at an empty list would need a different base answer.', 'The base case of a recursive search.'),
      N(4, 'Returns that single job\'s time.', 'The cell starts now and finishes after that many units.', 'list[0] is the only entry.', 'Returning 0 would ignore the job\'s own time.', 'Answering the base case.'),
      N(6, 'Starts this call\'s answer at Infinity.', 'Any real pairing beats it, so the first one replaces it.', 'Infinity compares larger than every number.', 'Starting from the first pair\'s result needs a special first step.', 'A running minimum with a sentinel.'),
      N(7, 'Picks the first job of the pair to join, i.', 'Any two jobs may be the ones split from the same cell at the bottom of the tree.', 'i runs over every index.', 'Only joining the two smallest is the greedy idea, not yet trusted here.', 'Outer loop of an all-pairs search.'),
      N(8, 'Picks the second job of the pair, j, after i.', 'Each unordered pair is tried once.', 'j runs from i + 1 to the end.', 'Starting j at 0 would try every pair twice.', 'Enumerating unordered pairs.'),
      N(9, 'Copies the list without jobs i and j.', 'Those two are replaced by their joined job.', 'filter keeps every index except i and j.', 'Splicing the original list would need undoing afterwards.', 'Building the smaller subproblem.'),
      N(10, 'Adds the joined job: the slower of the two plus one split.', 'One cell splits (splitTime), then its halves do the two jobs at the same time.', 'Math.max picks the slower job; splitTime is added once.', 'Adding both times would treat the halves as working one after the other.', 'Turning two jobs into one bigger job.'),
      N(11, 'Solves the smaller list and keeps the best result.', 'The finish for this pairing is the best finish of the reduced list.', 'Calls best recursively and takes the minimum with answer.', 'Memoising on the sorted list would avoid repeated work.', 'Combining recursion with a running minimum.'),
      N(14, 'Returns the best finish over all pairs tried.', 'Every first join was tried, each followed by its best continuation.', 'answer holds the minimum.', 'Returning the tree would need more bookkeeping.', 'Ending a level of exhaustive search.'),
      N(16, 'Starts the search on the full list of strains.', 'The single starting cell must cover all of them.', 'Calls best with timeReq.', 'Sorting first would not change the answer of this search.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(n · n!² / 2^n)', space: 'O(n²)', reason: 'A list of k jobs tries k(k - 1)/2 pairs and recurses on each, so the join orders multiply to n!(n - 1)!/2^(n - 1), each costing O(n) to copy; the recursion keeps n lists of up to n items.' },
  },
  optimal: {
    name: 'Min-heap: always join the two quickest jobs',
    idea: 'As in building a Huffman tree, the two shortest jobs should be the deepest in the split tree. Keep the jobs in a min-heap; take out the two smallest, put back the larger of them plus one split, and repeat until one job is left. Its time is the answer.',
    watch: ['heap', 'c', 'p', 'top', 'last', 'fast', 'slow'],
    listing: `function solve({ timeReq, splitTime }) {
  const heap = [];
  function push(x) {
    heap.push(x);
    let c = heap.length - 1;
    while (c > 0 && heap[(c - 1) >> 1] > heap[c]) {
      const p = (c - 1) >> 1;
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let p = 0;
      while (2 * p + 1 < heap.length) {
        let c = 2 * p + 1;
        if (c + 1 < heap.length && heap[c + 1] < heap[c]) {
          c = c + 1;
        }
        if (heap[p] <= heap[c]) {
          break;
        }
        [heap[c], heap[p]] = [heap[p], heap[c]];
        p = c;
      }
    }
    return top;
  }
  for (const t of timeReq) {
    push(t);
  }
  while (heap.length > 1) {
    const fast = pop();
    const slow = pop();
    push(slow + splitTime);
  }
  return heap[0];
}`,
    notes: [
      header,
      N(2, 'Creates an empty array that will hold a min-heap.', 'The two smallest jobs are needed again and again, and a heap gives them cheaply.', 'Index 0 is the smallest; the children of i are 2i + 1 and 2i + 2.', 'Re-sorting an array each round costs O(n log n) per round.', 'Any repeated "take the smallest" process.'),
      N(3, 'Declares push, which adds a value to the heap.', 'Every new joined job must go back in its right place.', 'Appends the value, then moves it up while its parent is larger.', 'A library priority queue would hide these steps.', 'Inserting into a binary heap.'),
      N(4, 'Puts the new value at the end of the array.', 'The end is the only free leaf of a complete tree.', 'heap.push adds it as the last leaf.', 'Inserting at the front would break the tree shape.', 'First step of a heap insert.'),
      N(5, 'Remembers where the new value sits, c.', 'It may need to move up from there.', 'c is the last index.', 'Tracking the value instead of its index makes swapping harder.', 'Following an item during sift-up.'),
      N(6, 'Moves up while the parent is larger than the new value.', 'A min-heap needs every parent to be at most its children.', '(c - 1) >> 1 is the parent index; the loop stops at the root.', 'Comparing with >= would swap equal values for no gain.', 'The sift-up loop.'),
      N(7, 'Works out the parent index, p.', 'The swap and the next step both need it.', 'Shifting right by one halves c - 1.', 'Math.floor((c - 1) / 2) gives the same number.', 'Heap index arithmetic.'),
      N(8, 'Swaps the value with its parent.', 'The smaller value must be above the larger one.', 'Array destructuring swaps the two slots.', 'A temporary variable swap takes three lines.', 'Restoring the heap order.'),
      N(9, 'Follows the value to its new place, c = p.', 'The next comparison is with the new parent.', 'c moves up one level.', 'Restarting from the root would waste work.', 'Continuing a sift-up.'),
      N(12, 'Declares pop, which removes and returns the smallest value.', 'The two quickest jobs are taken out with it.', 'Takes the root, moves the last leaf to the root, then sifts it down.', 'Scanning the array for the minimum costs O(n) each time.', 'Extracting the minimum of a heap.'),
      N(13, 'Saves the smallest value, the root.', 'It is what pop returns.', 'heap[0] is the minimum of a min-heap.', 'Reading it after the rebuild would give the wrong value.', 'First step of extract-min.'),
      N(14, 'Removes the last leaf and keeps it.', 'It will fill the hole at the root.', 'heap.pop shortens the array by one.', 'Shifting the whole array left would cost O(n).', 'Keeping the tree complete after removal.'),
      N(15, 'Checks whether anything is left to rebuild.', 'If the heap held one value, it is now empty and done.', 'Compares the length with 0.', 'Without this check the last leaf would be written back into an empty heap.', 'Guarding an edge case of extract-min.'),
      N(16, 'Moves the last leaf to the root.', 'The root slot is empty after the minimum left.', 'Writes last into heap[0].', 'Promoting a child would leave a hole lower down.', 'Refilling the root.'),
      N(17, 'Starts the sift-down at the root, p = 0.', 'The moved value may be too big for the top.', 'p tracks where that value is now.', 'Rebuilding the whole heap costs O(n).', 'Beginning a sift-down.'),
      N(18, 'Keeps going while p has at least one child.', 'A value with no children cannot move further down.', '2p + 1 is the left child, which exists if it is inside the array.', 'Checking the right child alone would miss a lone left child.', 'The sift-down loop.'),
      N(19, 'Picks the left child, c.', 'The smaller child is the one that may rise.', 'Sets c to 2p + 1, the left child index.', 'Checking the right child first works with the mirrored test.', 'Choosing a child during sift-down.'),
      N(20, 'Checks whether the right child is smaller still.', 'Swapping with the larger child would break the order.', 'Compares the two children, if the right one exists.', 'Ignoring the right child gives a wrong heap.', 'Picking the smaller of two children.'),
      N(21, 'Switches to the right child.', 'It is the smaller one.', 'c grows by one, to the right sibling.', 'Storing both indices and comparing later adds lines.', 'Updating the chosen child.'),
      N(23, 'Checks whether the value is already no bigger than its child.', 'Then the heap is in order and the sift-down can stop.', 'Compares parent and chosen child.', 'Using < would swap equal values needlessly.', 'The stopping test of a sift-down.'),
      N(24, 'Stops the sift-down.', 'The value has found its place.', 'break leaves the while loop.', 'Letting the loop run on would just compare more.', 'Ending a sift-down early.'),
      N(26, 'Swaps the value with its smaller child.', 'The smaller child must sit above.', 'Array destructuring swap.', 'A temporary variable swap takes three lines.', 'Restoring heap order downwards.'),
      N(27, 'Follows the value down, p = c.', 'The next comparison is with its new children.', 'p moves to the child index.', 'Restarting from the root wastes work.', 'Continuing a sift-down.'),
      N(30, 'Returns the smallest value that was removed.', 'The caller wants the quickest job.', 'top was saved before the rebuild.', 'Returning heap[0] would give the new minimum.', 'Finishing extract-min.'),
      N(32, 'Visits every strain time, t.', 'Every strain starts out as its own job in the heap.', 'for…of over timeReq.', 'Building the heap in O(n) by heapify is faster but longer to show.', 'Loading items into a priority queue.'),
      N(33, 'Pushes the strain time into the heap.', 'It becomes one of the jobs to join.', 'Calls push, which sifts the value up.', 'Sorting the array once makes it a valid min-heap too.', 'Filling a heap one item at a time.'),
      N(35, 'Keeps joining while more than one job is left.', 'One job left means one cell can handle everything.', 'Compares the heap size with 1.', 'Counting n - 1 rounds does the same.', 'The main loop of a Huffman-style merge.'),
      N(36, 'Takes out the quickest job, fast.', 'The two quickest jobs should be split off last, deepest in the tree.', 'pop returns the minimum.', 'Taking the largest first would put long jobs behind many splits.', 'The greedy choice of Huffman merging.'),
      N(37, 'Takes out the next quickest job, slow.', 'It is paired with fast under one split.', 'pop returns the new minimum, so slow ≥ fast.', 'Pairing fast with a big job wastes the split on the big job.', 'Second half of the greedy pair.'),
      N(38, 'Puts back the joined job: slow + splitTime.', 'One cell splits, then its halves finish fast and slow together; the slower one decides.', 'max(fast, slow) is slow, since slow ≥ fast; push adds the result.', 'Adding fast + slow would treat the halves as working in turn.', 'Merging two items into one.'),
      N(40, 'Returns the last job\'s time.', 'It is the finish time of the single starting cell.', 'heap[0] is the only value left.', 'Popping it gives the same number.', 'Reading the result of a merge process.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Loading takes n pushes and the merge loop does n - 1 rounds of two pops and one push, each O(log n) on the heap; the heap holds at most n values.' },
  },
  teaching: {
    statement: 'Some strains of bacteria must be destroyed; strain i takes timeReq[i] units for one white blood cell to destroy, and a cell is used up once it has destroyed one strain. You start with one cell. A cell can split into two cells, which takes splitTime units, and new cells can split again. Cells work at the same time. Find the earliest time at which every strain has been destroyed.',
    inputFormat: 'timeReq: at least two positive whole numbers. splitTime: a positive whole number.',
    outputFormat: 'One number: the earliest time all strains are gone.',
    intuition: 'Draw the splits as a binary tree whose leaves are strains. A strain at depth d finishes at d · splitTime + its own time. Short strains can afford to sit deep, so the two shortest should be siblings at the bottom: join them into one job needing max + splitTime, and repeat, just like building a Huffman tree.',
    bruteForce: 'Recursively try every pair of jobs to join first, then solve the smaller list: exponential, fine only for a handful of strains.',
    optimal: 'Use a min-heap: pop the two smallest, push the larger plus splitTime, until one value remains: O(n log n).',
    edgeCases: ['Two strains → one split, then max of the two times: splitTime + max.', 'All strains equal → the answer grows with the depth of a balanced tree, about splitTime · ceil(log2 n) + time.', 'One very long strain → it should sit right under the root, with few splits above it.', 'Times and split near 10^9 with 10^5 strains → the total can pass 2^31; use 64-bit integers.'],
    mistakes: ['Adding both job times when joining (cells work at the same time, so it is the maximum).', 'Joining the two largest jobs first, which puts the long strains deep in the tree.', 'Forgetting that the starting cell also counts: n strains need exactly n - 1 splits.'],
    hints: ['Picture the splits as a binary tree. Which strains should be deepest?', 'If two strains are handled by the two halves of the same split, what single job could replace them?'],
    interview: 'Model the process as a binary tree, note the leaf cost depth · split + time, and connect it to Huffman merging with max in place of sum. Explain the exchange argument for joining the two smallest, then give the heap solution.',
  },
  examples: [
    { name: 'Three strains', raw: { timeReq: '3, 12, 4', splitTime: '3' }, why: 'The 3 and 4 are joined first (7), then joined with 12 under the first split: 15.' },
    { name: 'Two strains', raw: { timeReq: '6, 2', splitTime: '4' }, why: 'The smallest input: one split, then the longer strain decides: 10.' },
    { name: 'Four mixed strains', raw: { timeReq: '8, 3, 1, 9', splitTime: '1' }, why: 'Three rounds of joining; the heap sifts up and down, and once the right child is the smaller one. Answer 10.' },
    { name: 'One long strain', raw: { timeReq: '2, 2, 2, 25', splitTime: '2' }, why: 'The long strain should be split off at the top: 27.' },
  ],
  generate(rand) {
    const n = rand() < 0.7 ? randInt(rand, 2, 3) : 4;
    const hi = rand() < 0.5 ? 9 : 30;
    const t = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { timeReq: t.join(', '), splitTime: S(randInt(rand, 1, 10)) };
  },
});
