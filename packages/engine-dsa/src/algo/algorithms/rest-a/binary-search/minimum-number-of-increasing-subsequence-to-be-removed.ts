import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest strictly increasing subsequences that together use up every entry of nums',
  'nums',
  'A plain function; the list is only read.',
  'Covering a sequence with the fewest increasing chains: scheduling, stacking boxes, patience sorting.',
);

export const minimumNumberOfIncreasingSubsequenceToBeRemoved = problem<In, number>({
  id: 'minimum-number-of-increasing-subsequence-to-be-removed',
  title: 'Minimum Number of Increasing Subsequence to Be Removed',
  source: restCredit(977, 'Minimum Number of Increasing Subsequence to Be Removed', [
    tufPage('minimum-number-of-increasing-subsequence-to-be-removed', 'Minimum Number of Increasing Subsequence to Be Removed'),
    doocs(3231, 'Minimum Number of Increasing Subsequence to Be Removed'),
    leetcode('minimum-number-of-increasing-subsequence-to-be-removed', 3231, 'Minimum Number of Increasing Subsequence to Be Removed'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0977'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 1–100. (The original allows up to 100,000 numbers up to 100,000; ten keeps every chain visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let best = 0;
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const picked = nums.filter((_, k) => (mask >> k) & 1);
      if (picked.every((x, k) => k === 0 || (picked[k - 1] ?? 0) >= x)) best = Math.max(best, picked.length);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['tails'])) {
      const tails = v['tails'] as number[];
      const marks: Record<string, number> = {};
      const len = tails.length;
      for (const name of ['lo', 'mid', 'hi']) {
        const p = v[name];
        if (typeof p === 'number' && p < len) marks[name] = p;
      }
      if (len > 0) return arrayViz(tails, { marks, highlight: Object.values(marks) });
      return arrayViz(input.nums, {});
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && typeof v['i'] === 'number' && v['j'] < v['i']) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Longest non-increasing subsequence by DP',
    idea: 'Entries that never go up (a ≥ b ≥ c …) must all land in different increasing chains, and Dilworth\'s theorem says that many chains also suffice. So compute the longest non-increasing subsequence with the classic O(n²) table: len[i] is the longest one ending at i.',
    watch: ['i', 'j', 'len', 'best'],
    listing: `function solve({ nums }) {
  const len = nums.map(() => 1);
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] >= nums[i] && len[j] + 1 > len[i]) {
        len[i] = len[j] + 1;
      }
    }
    best = Math.max(best, len[i]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes len, one entry per position, all starting at 1.', 'Each entry on its own is a non-increasing run of length 1.', 'nums.map(() => 1) builds a same-length array of ones.', 'new Array(n).fill(1) does the same.', 'The table of a "longest subsequence ending here" DP.'),
      N(3, 'Starts best at 0.', 'It will hold the longest run found over all end positions.', 'The first len[i] (at least 1) replaces it.', 'Taking Math.max(...len) at the end also works.', 'A running maximum.'),
      N(4, 'Chooses the end position i of the run.', 'len[i] is finished once every earlier j has been tried.', 'i goes left to right so earlier entries are final when read.', 'Right to left would need the table defined by start positions instead.', 'Filling a DP table in dependency order.'),
      N(5, 'Tries each earlier position j as the entry just before i.', 'A run ending at i extends some run ending earlier.', 'j runs over 0 … i - 1.', 'Binary search over a tails array replaces this loop in the optimal approach.', 'The inner loop of an O(n²) DP.'),
      N(6, 'Checks that nums[j] ≥ nums[i] and that extending j beats len[i].', 'Only a non-increasing step may extend the run, and only a longer run is worth recording.', 'Equal values count: two equal entries cannot share a strictly increasing chain.', 'Using > instead of >= would miss repeated values.', 'The transition test of a subsequence DP.'),
      N(7, 'Extends the run ending at j by nums[i].', 'This is the longest non-increasing run ending at i found so far.', 'len[i] becomes len[j] + 1.', 'Storing the predecessor j as well would let you rebuild the run.', 'A DP transition.'),
      N(10, 'Updates best with the finished len[i].', 'The longest run may end at any position.', 'Math.max keeps the larger.', 'Scanning len after both loops is equivalent.', 'Collecting a DP answer over all states.'),
      N(12, 'Returns the longest non-increasing run, the number of chains needed.', 'That many entries must go to different chains, and that many chains are enough.', 'best holds the maximum over all end positions.', 'Returning the chains themselves needs the greedy of the optimal approach.', 'Answering via a min-max duality (Dilworth).'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of n end positions looks at every earlier position once; the len table has n entries.' },
  },
  optimal: {
    name: 'Greedy chains with binary search',
    idea: 'Build the chains as you read. tails holds the last value of each chain, kept in non-increasing order. Put x on the chain with the largest tail still below x, found by binary search; if no tail is below x, open a new chain.',
    watch: ['x', 'lo', 'hi', 'mid', 'tails'],
    listing: `function solve({ nums }) {
  const tails = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (tails[mid] < x) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    if (lo === tails.length) {
      tails.push(x);
    } else {
      tails[lo] = x;
    }
  }
  return tails.length;
}`,
    notes: [
      header,
      N(2, 'Starts with no chains: tails is empty.', 'tails[k] will be the last value of chain k.', 'The array only grows when a new chain is opened.', 'Keeping the whole chains would show them but costs more memory.', 'Patience-sorting style tails arrays.'),
      N(3, 'Reads each value x in order.', 'Each value must join exactly one chain, in the order it appears.', 'for … of walks the list left to right.', 'An index loop works the same.', 'Single-pass greedy over a sequence.'),
      N(4, 'Sets lo, the left end of the search, to 0.', 'The answer index can be anywhere from 0 to tails.length.', 'lo will end on the first tail below x.', 'A linear scan from 0 would find the same index more slowly.', 'Opening a lower-bound binary search.'),
      N(5, 'Sets hi to tails.length, one past the last chain.', 'hi = tails.length stands for "no chain fits, open a new one".', 'The search range is the half-open interval [lo, hi).', 'Using tails.length - 1 needs an extra check afterwards.', 'Half-open binary search bounds.'),
      N(6, 'Keeps searching while the range is not empty.', 'When lo meets hi, it marks the first tail below x.', 'Each pass halves the range.', 'A linear while loop would be O(k) per value.', 'The loop of a binary search.'),
      N(7, 'Picks the middle chain mid.', 'Halving the range each time gives log₂ passes.', 'Math.floor rounds down so mid stays below hi.', 'lo + ((hi - lo) >> 1) avoids overflow in fixed-width languages.', 'The midpoint of a binary search.'),
      N(8, 'Checks whether chain mid ends below x.', 'Tails are non-increasing, so all chains after mid end below x too: the answer is at mid or to its left.', 'A strict < keeps chains strictly increasing.', 'Using <= would put equal values in one chain, which is not allowed.', 'The test of a lower-bound search.'),
      N(9, 'Moves hi down to mid.', 'mid fits, but an earlier chain with a larger tail might fit too.', 'hi = mid keeps mid in the range.', 'hi = mid - 1 could lose the right answer.', 'Shrinking the right side of a search.'),
      N(11, 'Moves lo past mid.', 'Chain mid ends at x or above, and so do all chains before it.', 'lo = mid + 1 drops mid and everything left of it.', 'lo = mid would loop forever when hi = lo + 1.', 'Shrinking the left side of a search.'),
      N(14, 'Checks whether no chain ends below x.', 'Then x cannot extend any chain.', 'lo === tails.length means the search fell off the end.', 'Checking tails[lo] === undefined is the same but less clear.', 'Handling "not found" after a binary search.'),
      N(15, 'Opens a new chain ending in x.', 'Every existing chain ends at x or above.', 'push adds x at the end; tails stays non-increasing since x is ≤ every tail.', 'Nothing else can hold x.', 'Growing the number of piles in patience sorting.'),
      N(17, 'Puts x at the end of chain lo.', 'That chain ends with the largest value still below x, so the others keep their larger room for later values.', 'tails[lo] becomes x; tails[lo - 1] ≥ x and tails[lo + 1] < x keep the order.', 'Choosing the chain with the smallest tail below x wastes room and can need extra chains.', 'The greedy placement step.'),
      N(20, 'Returns the number of chains opened.', 'Each chain is one increasing subsequence to remove.', 'tails.length counts the chains.', 'The DP approach returns the same number by a different route.', 'Reading a greedy answer off its state.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of n values does a binary search over at most n chain tails; the tails array holds up to n values.' },
  },
  teaching: {
    statement: 'In one step you may remove any strictly increasing subsequence from the list: a set of entries, kept in their original order, where each is larger than the one before. What is the fewest number of steps that removes every entry?',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the minimum number of removal steps.',
    intuition: 'Two entries where the later one is not larger (a ≥ b) can never be removed in the same step. So a longest non-increasing subsequence forces that many steps, and a greedy that always puts a value on the chain with the largest end still below it shows that many is enough.',
    bruteForce: 'Compute the longest non-increasing subsequence with an O(n²) table: len[i] = 1 + the best len[j] over earlier j with nums[j] ≥ nums[i].',
    optimal: 'Keep the last value of each chain in a non-increasing array. For each value, binary search for the first tail below it and replace that tail, or open a new chain. O(n log n) time, O(n) memory.',
    edgeCases: ['One entry → one step.', 'A strictly increasing list → one step removes it all.', 'Equal values (like 2, 2, 2) need separate steps because "strictly" increasing forbids equals.', 'A strictly decreasing list → one step per entry.'],
    mistakes: ['Allowing equal values in one chain (using <= in the search).', 'Placing a value on the chain with the smallest tail below it instead of the largest.', 'Greedily removing the longest increasing subsequence first: it is not always optimal.'],
    hints: ['Which pairs of entries can never be removed in the same step?', 'If you build the steps as you read the list, on which existing chain should a new value go?'],
    interview: 'State the duality: fewest increasing chains = longest non-increasing subsequence (Dilworth / Mirsky). Give the O(n²) DP, then the patience-sorting greedy with binary search for O(n log n).',
  },
  examples: [
    { name: 'Mixed order', raw: { nums: '6, 3, 4, 1, 2' }, why: 'Values go on different chains and the search moves both ways; three chains are needed (for example 6, 4, 2 must be separate).' },
    { name: 'Already increasing', raw: { nums: '1, 5, 7, 9' }, why: 'Every value extends the one chain: the answer is 1.' },
    { name: 'Repeated values', raw: { nums: '2, 2, 2' }, why: 'Equal values can never share a strictly increasing chain: the answer is 3.' },
    { name: 'Single value', raw: { nums: '8' }, why: 'The smallest input: one step.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.3 ? 4 : 100;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
