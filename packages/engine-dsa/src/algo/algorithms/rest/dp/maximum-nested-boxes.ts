import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, intList, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly boxes: number[][];
}

const MAX_N = 7;
const MAX_SIDE = 100_000;

const header = solveNote(
  'returns the most boxes that can sit one inside the next, each strictly smaller in width and height',
  'boxes, a list of [width, height] pairs',
  'A plain function is enough: the boxes are only read and one number comes back.',
  'Nesting or stacking items under a two-way size rule (Russian dolls, envelopes, packaging).',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['tails'])) {
    const tails = v['tails'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['lo'] === 'number') marks['lo'] = v['lo'];
    if (typeof v['mid'] === 'number' && v['mid'] < tails.length) marks['mid'] = v['mid'];
    return arrayViz(tails, { marks, highlight: typeof v['mid'] === 'number' && v['mid'] < tails.length ? [v['mid']] : [] });
  }
  const memo = Array.isArray(v['memo']) ? (v['memo'] as number[]) : null;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const cells = input.boxes.map((b, k) => [S(b[0]), S(b[1]), memo !== null ? (memo[k] === 0 ? '' : S(memo[k])) : '']);
  const tones = cells.map((row, k) => row.map(() => (k === i ? ('on' as const) : k === j ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels: input.boxes.map((_, k) => `box ${S(k)}`),
    colLabels: ['width', 'height', 'chain from here'],
    current: i >= 0 && i < input.boxes.length ? [i, 0] : null,
    depsLabel: 'box i (inner) and box j (tried as the next, larger box)',
  });
}

export const maximumNestedBoxes = problem<In, number>({
  id: 'maximum-nested-boxes',
  title: 'Maximum Nested Boxes',
  source: restCredit(763, 'Maximum Nested Boxes', [page('TakeUForward practice page: "Maximum Nested Boxes"', 'https://takeuforward.org/practice/dsa/maximum-nested-boxes')]),
  family: 'dp',
  catalogueIds: ['t0763'],
  fields: [{ name: 'boxes', label: 'Boxes', hint: `"width, height" pairs separated by semicolons, each side from 1 to ${S(MAX_SIDE)}. 1 to ${S(MAX_N)} boxes.` }],
  limits: `1–${S(MAX_N)} boxes, each side from 1 to ${S(MAX_SIDE)}; boxes cannot be rotated. (The original allows 10^5 boxes; ${S(MAX_N)} keeps the follow-every-chain search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const text = (raw['boxes'] ?? '').trim();
    if (text === '') return err('boxes', 'Enter at least one box: "width, height" pairs separated by semicolons.');
    const parts = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
    if (parts.length > MAX_N) return err('boxes', `${S(parts.length)} boxes is over the limit of ${S(MAX_N)}.`);
    const out: number[][] = [];
    for (const [k, r] of parts.entries()) {
      const p = intList(r, 'boxes', { min: 2, max: 2, lo: 1, hi: MAX_SIDE });
      if (!p.ok) return err('boxes', `Box ${S(k + 1)}: ${p.errors[0]?.message ?? 'needs two numbers'} Each box is "width, height".`);
      out.push(p.input);
    }
    return { ok: true, input: { boxes: out } };
  },
  oracle({ boxes }) {
    const n = boxes.length;
    let best = 0;
    for (let set = 1; set < 1 << n; set++) {
      const pick = boxes.filter((_, k) => ((set >> k) & 1) === 1).sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
      const ok = pick.every((b, k) => k === 0 || ((b[0] ?? 0) > (pick[k - 1]?.[0] ?? 0) && (b[1] ?? 0) > (pick[k - 1]?.[1] ?? 0)));
      if (ok) best = Math.max(best, pick.length);
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Follow every chain outward',
    idea: 'From each box, try every box that is strictly wider and strictly taller as the next one around it, and recurse. The longest chain found from any starting box is the answer. Chains are followed again and again, so in the worst case 2^n of them are walked.',
    watch: ['i', 'j', 'best', 'answer'],
    listing: `function solve({ boxes }) {
  const n = boxes.length;
  function longest(i) {
    let best = 1;
    for (let j = 0; j < n; j++) {
      if (boxes[j][0] > boxes[i][0] && boxes[j][1] > boxes[i][1]) {
        best = Math.max(best, 1 + longest(j));
      }
    }
    return best;
  }
  let answer = 0;
  for (let i = 0; i < n; i++) {
    answer = Math.max(answer, longest(i));
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of boxes, n.', 'Both loops run over every box.', 'boxes.length read once.', 'Reading boxes.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Declares longest(i): the most boxes in a chain whose innermost box is i.', 'Any nesting starts from some smallest box and grows outward.', 'One parameter: the current innermost box.', 'Growing inward from the largest box is the mirror image.', 'Longest path in a "fits inside" graph by recursion.'),
      N(4, 'Starts the chain length at 1: box i alone.', 'A single box is always a valid chain.', 'best = 1 before any larger box is tried.', 'Starting at 0 and adding 1 at return is the same.', 'The base value of a longest-chain recursion.'),
      N(5, 'Tries every box j as the next, larger box.', 'Any box that strictly contains i could be next.', 'j runs over every index, including i, which the test below rejects.', 'Sorting first would let the loop look only to the right.', 'Branching over every next step.'),
      N(6, 'Checks that box j is strictly wider and strictly taller than box i.', 'Only then does box i fit inside box j; equal sides do not fit and rotation is not allowed.', 'Two strict comparisons joined with &&.', 'Using >= would let equal boxes nest, which the rules forbid.', 'Testing the edge of a dominance graph.'),
      N(7, 'Keeps the longer of the current best and 1 + the chain from j.', 'Putting i inside j adds one box to whatever chain continues from j.', 'Math.max with 1 + longest(j).', 'Without memo, the chain from j is recomputed every time j is reached.', 'The recurrence of longest path in a DAG.'),
      N(10, 'Returns the longest chain with i innermost.', 'Every possible next box has been tried.', 'best holds the maximum.', 'Returning the chain itself would need the choices stored.', 'Ending one recursive call.'),
      N(12, 'Starts the overall answer at 0.', 'Every box\'s chain is at least 1, so the first one replaces it.', 'A running maximum.', 'Starting at 1 is also safe since there is at least one box.', 'A running maximum over starts.'),
      N(13, 'Tries every box as the innermost one.', 'The best chain may start from any box.', 'i runs over every index.', 'Starting only from boxes that fit inside nothing else saves calls.', 'Trying every starting point.'),
      N(14, 'Keeps the longest chain seen so far.', 'The answer is the best over all starting boxes.', 'Math.max with longest(i).', 'Collecting all lengths and taking the max at the end is the same.', 'Updating a running maximum.'),
      N(16, 'Returns the most boxes that can be nested.', 'Every starting box has been tried.', 'answer holds the maximum.', 'Returning the chain too is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'When every box fits in the next, each subset of later boxes is walked as a chain, with a loop of n per call; the stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each box\'s chain',
    idea: 'The longest chain outward from box i does not depend on how box i was reached, so store it the first time. Each box is then solved once with a loop over all boxes: O(n²).',
    watch: ['i', 'j', 'best', 'memo', 'answer'],
    listing: `function solve({ boxes }) {
  const n = boxes.length;
  const memo = new Array(n).fill(0);
  function longest(i) {
    if (memo[i] !== 0) {
      return memo[i];
    }
    let best = 1;
    for (let j = 0; j < n; j++) {
      if (boxes[j][0] > boxes[i][0] && boxes[j][1] > boxes[i][1]) {
        best = Math.max(best, 1 + longest(j));
      }
    }
    memo[i] = best;
    return best;
  }
  let answer = 0;
  for (let i = 0; i < n; i++) {
    answer = Math.max(answer, longest(i));
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of boxes, n.', 'It sizes the memo and bounds both loops.', 'boxes.length read once.', 'Reading boxes.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Makes one memo slot per box, all 0.', 'Every real chain has length at least 1, so 0 can mean "not solved yet".', 'new Array(n).fill(0).', 'Using -1 or null as the marker works too.', 'Top-down memoisation over items.'),
      N(4, 'Declares longest(i): the most boxes in a chain whose innermost box is i.', 'Any nesting starts from some smallest box and grows outward.', 'One parameter; the memo is shared.', 'An explicit bottom-up loop needs the boxes sorted first.', 'A memoised longest-path recursion.'),
      N(5, 'Checks whether box i has been solved before.', 'Several smaller boxes can lead to the same box i.', 'A non-zero slot holds a finished answer.', 'Skipping this check turns it back into the brute force.', 'The lookup of top-down memoisation.'),
      N(6, 'Returns the stored chain length at once.', 'Solving box i again would redo a whole subtree.', 'Reads the stored memo[i].', 'Nothing is cheaper than a stored value.', 'Reusing an overlapping subproblem.'),
      N(8, 'Starts the chain length at 1: box i alone.', 'A single box is always a valid chain.', 'best = 1, before any larger box is tried.', 'Starting at 0 and adding 1 at return is the same.', 'The base value of a longest-chain recursion.'),
      N(9, 'Tries every box j as the next, larger box.', 'Any box that strictly contains i could be next.', 'j runs over every index.', 'Sorting first would let the loop look only to the right.', 'Branching over every next step.'),
      N(10, 'Checks that box j is strictly wider and strictly taller than box i.', 'Only then does i fit inside j; equal sides do not fit and rotation is not allowed.', 'Two strict comparisons joined with &&.', 'Using >= would let equal boxes nest.', 'Testing the edge of a dominance graph.'),
      N(11, 'Keeps the longer of best and 1 + the chain from j.', 'Putting i inside j adds one box to the best chain from j, now looked up once.', 'Math.max with 1 + longest(j).', 'Without the memo this call would repeat work.', 'The recurrence of longest path in a DAG.'),
      N(14, 'Saves box i\'s answer in the memo.', 'Later callers read it instead of recomputing.', 'Writes best into memo[i].', 'Saving before the loop would store an unfinished value.', 'The store of top-down memoisation.'),
      N(15, 'Returns the longest chain with i innermost.', 'Every possible next box has been tried.', 'best holds the maximum.', 'Returning memo[i] is the same value.', 'Ending one memoised call.'),
      N(17, 'Starts the overall answer at 0.', 'Every box\'s chain is at least 1, so the first one replaces it.', 'A running maximum.', 'Starting at 1 is also safe since there is at least one box.', 'A running maximum over starts.'),
      N(18, 'Tries every box as the innermost one.', 'The best chain may start from any box; solved boxes return instantly.', 'i runs over every index.', 'Only boxes that fit inside nothing else need trying, but checking that costs O(n²) too.', 'Trying every starting point.'),
      N(19, 'Keeps the longest chain seen so far.', 'The answer is the best over all starting boxes.', 'Math.max with longest(i).', 'Taking the max of memo at the end is the same.', 'Updating a running maximum.'),
      N(21, 'Returns the most boxes that can be nested.', 'Every box has been solved once.', 'answer holds the maximum.', 'Returning the chain too is a different question.', 'The end of a memoised search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n boxes is solved once with a loop over all n boxes; the memo and the call stack take O(n).' },
  },
  optimal: {
    name: 'Sort by width, then longest increasing heights',
    idea: 'Sort by width ascending, and for equal widths by height descending. Now a valid chain is exactly a strictly increasing run of heights read left to right (the descending tie-break stops two equal-width boxes from both being picked). Find the longest strictly increasing subsequence with the "smallest tail" array and binary search: O(n log n).',
    watch: ['w', 'h', 'lo', 'hi', 'mid', 'tails'],
    listing: `function solve({ boxes }) {
  const sorted = boxes.slice().sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const tails = [];
  let lo = 0;
  let hi = 0;
  let mid = 0;
  for (const [w, h] of sorted) {
    lo = 0;
    hi = tails.length;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      if (tails[mid] < h) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    tails[lo] = h;
  }
  return tails.length;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy by width up, and by height down when widths tie.', 'After this, any chain is an increasing run of heights; the downward tie-break keeps equal widths from chaining.', 'a[0] - b[0] first; if 0, || falls through to b[1] - a[1].', 'Sorting ties by height up would let two boxes of equal width look nestable.', 'The standard "Russian doll" reduction to LIS.'),
      N(3, 'Starts tails, where tails[k] is the smallest possible last height of an increasing run of length k + 1.', 'Keeping each length\'s smallest ending leaves the most room to extend it.', 'An empty array that grows by one when a longer run appears.', 'An O(n²) LIS table would also work but is slower.', 'Patience-sorting LIS.'),
      N(4, 'Declares lo, the left end of the binary search.', 'Watched names declared up front can be shown on every step.', 'let lo = 0, reset for each box.', 'Declaring inside the loop hides it from the trace until then.', 'Keeping traced loop variables in scope.'),
      N(5, 'Declares hi, the right end of the binary search.', 'The search range is [lo, hi).', 'let hi = 0, reset for each box.', 'Declaring inside the loop hides it from the trace until then.', 'Keeping traced loop variables in scope.'),
      N(6, 'Declares mid, the middle of the search range.', 'Each pass of the search looks at tails[mid].', 'let mid = 0, overwritten each pass.', 'Declaring inside the loop hides it from the trace until then.', 'Keeping traced loop variables in scope.'),
      N(7, 'Takes the boxes in sorted order, as width w and height h.', 'Each box either extends the longest run or improves some run\'s ending.', 'Destructures each [width, height] pair.', 'Indexing box[1] works the same.', 'One pass of patience-sorting LIS.'),
      N(8, 'Opens the search range at the start of tails.', 'The new height may belong anywhere in tails.', 'Sets lo back to index 0.', 'Remembering the last position does not help; heights come in any order.', 'Resetting a binary search.'),
      N(9, 'Closes the range at the end of tails.', 'If every tail is smaller than h, h starts a longer run at index tails.length.', 'hi = tails.length, one past the end.', 'Using tails.length - 1 would miss the "append" case.', 'Resetting a binary search.'),
      N(10, 'Searches while the range is not empty.', 'It finds the first tail that is not smaller than h.', 'Each pass halves [lo, hi).', 'A linear scan gives the same place in O(n).', 'A lower-bound binary search.'),
      N(11, 'Picks the middle index.', 'Halving the range keeps the search logarithmic.', '(lo + hi) >> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same here.', 'Binary search midpoint.'),
      N(12, 'Checks whether the tail at mid is below h.', 'A smaller tail can be extended by h, so the place for h lies to the right.', 'Strictly less, because heights must strictly increase.', 'Using <= would allow equal heights to chain.', 'The comparison of a lower-bound search.'),
      N(13, 'Moves lo past mid.', 'h belongs after every tail that is smaller than it.', 'Sets lo to mid + 1.', 'lo = mid could loop forever.', 'Shrinking a binary search from the left.'),
      N(15, 'Moves hi down to mid.', 'tails[mid] is at least h, so mid itself is still a candidate place.', 'Sets hi to mid, keeping mid in range.', 'hi = mid - 1 could skip the right place.', 'Shrinking a binary search from the right.'),
      N(18, 'Writes h at index lo: it either extends the longest run or lowers a run\'s ending.', 'A smaller ending for the same length can only help later boxes.', 'Assigning past the end appends.', 'Only appending when h is larger would lose the improvements.', 'The update of patience-sorting LIS.'),
      N(20, 'Returns the length of tails: the longest chain.', 'tails holds one entry per achievable chain length.', 'Reads the length of tails.', 'tails itself is not a real chain, only its length is meaningful.', 'Reading the result of patience-sorting LIS.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting takes O(n log n) and each box does one binary search over tails; the sorted copy and tails take O(n).' },
  },
  teaching: {
    statement: 'Each box has a width and a height. A box fits inside another only if it is strictly narrower and strictly shorter; boxes cannot be turned. Find the largest number of boxes that can be nested one inside the next.',
    inputFormat: 'boxes: a list of [width, height] pairs of positive whole numbers.',
    outputFormat: 'One whole number: the most boxes in a single nesting chain (at least 1).',
    intuition: 'Sorted by width, a chain must read left to right, so only heights are left to check: the answer is a longest strictly increasing subsequence of heights. Equal widths are the trap; ordering them by height descending stops the LIS from picking two of them.',
    bruteForce: 'Recursively follow every chain outward from every box: exponential in the worst case. Memoising each box\'s best chain gives O(n²).',
    optimal: 'Sort by (width up, height down), then run the O(n log n) "smallest tails" LIS on heights with strict comparison.',
    edgeCases: ['A single box → the answer is 1.', 'All boxes the same width → none nests in another, so the answer is 1.', 'Equal heights with different widths → they cannot nest either.', 'With 10^5 boxes the O(n²) memo is too slow; only the sort + LIS passes.'],
    mistakes: ['Sorting ties by height ascending, which lets equal widths chain.', 'Using <= in the binary search, which allows equal heights.', 'Rotating boxes when the rules say they cannot turn.'],
    hints: ['If the boxes were sorted by width, what would a chain look like?', 'What is left to check after the widths are in order?', 'How should two boxes of the same width be ordered so they are never both chosen?'],
    interview: 'Say it is the Russian-doll envelopes pattern: sort by width up and height down, then LIS on heights. Show the O(n²) memo first if asked, then the binary-search LIS, and explain the tie-break.',
  },
  examples: [
    { name: 'A chain of four', raw: { boxes: '6, 9; 2, 3; 4, 4; 5, 8; 3, 7; 7, 2' }, why: 'Several chains exist; the longest is 2x3 → 4x4 → 5x8 → 6x9.' },
    { name: 'One box', raw: { boxes: '10, 10' }, why: 'The smallest input: the answer is 1.' },
    { name: 'Same widths', raw: { boxes: '5, 1; 5, 4; 5, 9; 2, 2' }, why: 'Equal widths never nest in each other, so only 2x2 inside one of them works: the answer is 2. The descending tie-break keeps the LIS from picking two width-5 boxes.' },
    { name: 'Every box nests', raw: { boxes: '1, 1; 2, 2; 3, 3; 4, 4; 5, 5; 6, 6; 7, 7' }, why: 'The worst case for the brute force: every subset is a chain.' },
    { name: 'Equal heights', raw: { boxes: '3, 6; 8, 6; 1, 2' }, why: 'Boxes of the same height cannot nest even if one is wider.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.8 ? 8 : MAX_SIDE;
    return { boxes: Array.from({ length: n }, () => `${S(randInt(rand, 1, hi))}, ${S(randInt(rand, 1, hi))}`).join('; ') };
  },
});
