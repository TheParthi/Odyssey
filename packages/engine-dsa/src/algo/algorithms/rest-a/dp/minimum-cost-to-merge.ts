import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import type { Pic } from '../../rest/kit.js';

interface In {
  readonly lists: number[][];
}

const TITLE = 'Minimum Cost to Merge';

const header = solveNote(
  'returns the cheapest total cost of merging all the sorted lists into one, two at a time',
  'lists',
  'A plain function; the lists are read and copied, never changed.',
  'Planning the order of pairwise merges when each merge has a price.',
);

const MAX_LISTS = 4;
const MAX_LEN = 5;
const LIM = 1_000_000_000;

function parseLists(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('lists', 'Enter at least two lists, numbers separated by spaces and lists separated by semicolons, e.g. 1 4; 2.');
  const parts = text.split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length < 2) return err('lists', 'Enter at least two lists separated by semicolons; one list needs no merging.');
  if (parts.length > MAX_LISTS) return err('lists', `${S(parts.length)} lists is over the limit of ${S(MAX_LISTS)}.`);
  const out: number[][] = [];
  for (const p of parts) {
    const xs = p.split(/[\s,]+/).filter((x) => x.length > 0);
    if (!xs.every((x) => /^-?\d+$/.test(x))) return err('lists', `"${p}" is not a list of whole numbers.`);
    if (xs.length > MAX_LEN) return err('lists', `"${p}" has ${S(xs.length)} numbers; each list may hold at most ${S(MAX_LEN)}.`);
    const nums = xs.map(Number);
    if (nums.some((x) => x < -LIM || x > LIM)) return err('lists', `"${p}" has a number outside -1000000000 to 1000000000.`);
    for (let k = 1; k < nums.length; k++) if ((nums[k] ?? 0) < (nums[k - 1] ?? 0)) return err('lists', `"${p}" is not sorted in non-decreasing order.`);
    out.push(nums);
  }
  return { ok: true, input: out };
}

const medianOf = (xs: ReadonlyArray<number>): number => {
  const t = [...xs].sort((x, y) => x - y);
  return t[(t.length - 1) >> 1] ?? 0;
};

type Tone = 'plain' | 'on' | 'done' | 'muted';

const brutePic: Pic<In> = (v, input) => {
  const cur = Array.isArray(v['cur']) ? (v['cur'] as number[][]) : input.lists;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const width = Math.max(1, ...cur.map((l) => l.length));
  const cells = cur.map((l) => Array.from({ length: width }, (_, c): string => (c < l.length ? S(l[c]) : '')));
  const tones = cur.map((l, r) => Array.from({ length: width }, (_, c): Tone => (c >= l.length ? 'plain' : r === i || r === j ? 'on' : c === (l.length - 1) >> 1 ? 'done' : 'plain')));
  return gridViz(cells, {
    tones,
    rowLabels: cur.map((_, r) => `list ${S(r)}`),
    colLabels: Array.from({ length: width }, (_, c) => S(c)),
    depsLabel: 'lists still to merge (median cell marked)',
  });
};

const tablePic: Pic<In> = (v, input) => {
  const k = input.lists.length;
  const full = (1 << k) - 1;
  const size = Array.isArray(v['size']) ? (v['size'] as number[]) : [];
  const mid = Array.isArray(v['mid']) ? (v['mid'] as number[]) : [];
  const dp = Array.isArray(v['dp']) ? (v['dp'] as Array<number | null>) : [];
  const s = typeof v['s'] === 'number' ? v['s'] : 0;
  const a = typeof v['a'] === 'number' ? v['a'] : -1;
  const b = typeof v['b'] === 'number' ? v['b'] : -1;
  const cells: string[][] = [];
  for (let m = 1; m <= full; m++) {
    const members = input.lists.map((_, t) => t).filter((t) => (m >> t) & 1).join('+');
    const seen = m <= s;
    const d = dp[m];
    cells.push([members, seen ? S(size[m] ?? 0) : '', seen ? S(mid[m] ?? 0) : '', seen && typeof d === 'number' && Number.isFinite(d) ? S(d) : '']);
  }
  const tones = cells.map((row, r) => row.map((): Tone => (r + 1 === s ? 'on' : r + 1 === a || r + 1 === b ? 'done' : 'plain')));
  const current: readonly [number, number] | null = s >= 1 && s <= full ? [s - 1, 3] : null;
  const deps: Array<readonly [number, number]> = [a, b].filter((x) => x >= 1 && x <= full && x !== s).map((x): readonly [number, number] => [x - 1, 3]);
  return gridViz(cells, {
    tones,
    current,
    deps,
    rowLabels: cells.map((_, r) => `set ${S(r + 1)}`),
    colLabels: ['lists', 'size', 'median', 'best cost'],
    depsLabel: 'the two halves of the split being tried',
  });
};

export const minimumCostToMerge = problem<In, number>({
  id: 'minimum-cost-to-merge',
  title: TITLE,
  source: restCredit(1359, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/minimum-cost-to-merge')]),
  family: 'dp',
  catalogueIds: ['t1359'],
  fields: [{ name: 'lists', label: 'Sorted lists (numbers; ...)', hint: '2 to 4 lists separated by semicolons, each 1 to 5 sorted whole numbers from -1000000000 to 1000000000, e.g. 1 4; 2; 3 3.' }],
  limits: '2–4 lists, each 1–5 sorted numbers from -10^9 to 10^9. (The original allows 12 lists and 2,000 numbers in total, with the answer in 64 bits; four lists keep the try-every-order brute force readable.)',
  parse(raw): Parsed<In> {
    const l = parseLists(raw['lists']);
    if (!l.ok) return l;
    return { ok: true, input: { lists: l.input } };
  },
  oracle({ lists }) {
    const cost = (idx: number[]): number => {
      if (idx.length === 1) return 0;
      const union = idx.flatMap((t) => lists[t] ?? []);
      const first = idx[0] ?? 0;
      const others = idx.slice(1);
      let best = Infinity;
      for (let m = 0; m < 1 << others.length; m++) {
        const left: number[] = [first];
        const right: number[] = [];
        others.forEach((x, t) => ((m >> t) & 1 ? right : left).push(x));
        if (right.length === 0) continue;
        const ml = medianOf(left.flatMap((t) => lists[t] ?? []));
        const mr = medianOf(right.flatMap((t) => lists[t] ?? []));
        best = Math.min(best, cost(left) + cost(right) + union.length + Math.abs(ml - mr));
      }
      return best;
    };
    return cost(lists.map((_, t) => t));
  },
  format: (o) => S(o),
  pic: brutePic,
  brute: {
    name: 'Try every order of merges',
    idea: 'Pick any two of the current lists, pay for merging them, replace them by their merged list and solve what is left the same way; keep the cheapest total over every choice. The number of merge orders grows faster than k!, so this only suits a handful of lists.',
    watch: ['cur', 'best', 'i', 'j', 'a', 'b', 'cost', 'merged', 'rest'],
    pic: brutePic,
    listing: `function solve({ lists }) {
  return go(lists);
}
function go(cur) {
  if (cur.length === 1) {
    return 0;
  }
  let best = Infinity;
  for (let i = 0; i < cur.length; i++) {
    for (let j = i + 1; j < cur.length; j++) {
      const a = cur[i];
      const b = cur[j];
      const cost = a.length + b.length + Math.abs(a[(a.length - 1) >> 1] - b[(b.length - 1) >> 1]);
      const merged = [...a, ...b].sort((x, y) => x - y);
      const rest = cur.filter((_, k) => k !== i && k !== j);
      best = Math.min(best, cost + go([...rest, merged]));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Hands the whole collection of lists to go and returns its answer.', 'go solves "merge these lists as cheaply as possible" for any collection.', 'go returns the cheapest total cost for the lists it is given.', 'Writing the search inside solve would make the recursion awkward.', 'Wrapping a recursive helper.'),
      N(4, 'Enters go with the lists still to merge, cur.', 'Each call faces a smaller collection after one merge.', 'cur is an array of sorted lists.', 'Passing indices into a shared array would save copying but hide the idea.', 'A recursive search over states.'),
      N(5, 'Checks whether only one list is left.', 'A single list is fully merged; nothing more to pay.', 'Compares the count of lists with 1.', 'Stopping at two lists and paying the last merge directly also works.', 'The base case of a recursive search.'),
      N(6, 'Returns 0: no merges remain.', 'The cost of merging one list into itself is nothing.', 'Ends this call at once.', 'There is no other sensible value here.', 'A base-case answer.'),
      N(8, 'Starts the cheapest total for this collection at Infinity.', 'Every real plan costs less, so the first plan tried replaces it.', 'Infinity loses every Math.min.', 'Using the first pair\'s cost needs special handling.', 'A running minimum with a sentinel.'),
      N(9, 'Picks the first list i of the pair to merge next.', 'Any two lists may be merged at any time.', 'i runs over every list in cur.', 'Only adjacent pairs would be a different, more limited problem.', 'Enumerating unordered pairs.'),
      N(10, 'Picks the second list j, after i.', 'Each unordered pair is tried once; a list never merges with itself.', 'j runs from i + 1 to the end.', 'Starting j at 0 would try each pair twice.', 'Enumerating unordered pairs.'),
      N(11, 'Names the first chosen list a.', 'Its size and median go into the price.', 'A reference to cur[i]; nothing is copied.', 'Using cur[i] everywhere makes the cost line longer.', 'Naming operands before a calculation.'),
      N(12, 'Names the second chosen list b.', 'Its size and median go into the price too.', 'A reference to cur[j].', 'Using cur[j] everywhere makes the cost line longer.', 'Naming operands before a calculation.'),
      N(13, 'Prices this merge: both sizes plus the gap between the medians.', 'That is the rule for one merge.', 'The median of a sorted list of length L is at index (L - 1) >> 1, the left middle for even L.', 'Using L >> 1 would pick the right middle for even lengths.', 'Evaluating a cost formula.'),
      N(14, 'Builds the merged list, sorted.', 'Its median decides the prices of later merges.', 'Joins both lists and sorts the result by value.', 'A two-pointer merge of two sorted lists is O(L) instead of O(L log L).', 'Producing the state after a move.'),
      N(15, 'Collects the lists that were not chosen, rest.', 'They carry on unchanged into the next round.', 'filter drops positions i and j.', 'splice on a copy does the same with index bookkeeping.', 'Removing chosen items from a collection.'),
      N(16, 'Adds this merge\'s price to the best plan for what remains, and keeps the cheaper total.', 'The best plan starting with this merge costs its price plus the best way to finish.', 'go is called on rest plus the merged list, one list fewer than cur.', 'Caching results by which originals are inside each list is the DP that follows.', 'Exhaustive search with recursion.'),
      N(19, 'Returns the cheapest total for this collection.', 'Every first merge, and every way to finish after it, has been tried.', 'best now holds the minimum over all pairs.', 'Returning the plan too would need the choices recorded.', 'Returning a minimum from a search.'),
    ],
    complexity: { time: 'O(k!^2 · L log L)', space: 'O(k · L)', reason: 'Each level tries every pair of the remaining lists, so the number of merge orders is the product of (m choose 2) over m = k down to 2, roughly (k!)² / 2^k; each merge sorts up to L numbers. The recursion is k deep and holds the lists at each level.' },
  },
  optimal: {
    name: 'Bitmask DP over sets of lists',
    idea: 'Whatever the merge order, the list made from a set of originals is the same sorted union, so its size and median depend only on the set. The cheapest way to build a set S is the best split of S into two non-empty parts A and B: build each, then merge them for size(S) + |median(A) - median(B)|.',
    watch: ['k', 'full', 'size', 'mid', 'dp', 's', 'all', 'a', 'b'],
    pic: tablePic,
    listing: `function solve({ lists }) {
  const k = lists.length;
  const full = (1 << k) - 1;
  const size = new Array(full + 1).fill(0);
  const mid = new Array(full + 1).fill(0);
  const dp = new Array(full + 1).fill(Infinity);
  for (let s = 1; s <= full; s++) {
    const all = lists.filter((_, i) => (s >> i) & 1).flat().sort((x, y) => x - y);
    size[s] = all.length;
    mid[s] = all[(all.length - 1) >> 1];
    if ((s & (s - 1)) === 0) {
      dp[s] = 0;
      continue;
    }
    for (let a = (s - 1) & s; a > 0; a = (a - 1) & s) {
      const b = s ^ a;
      if (a < b) {
        continue;
      }
      dp[s] = Math.min(dp[s], dp[a] + dp[b] + size[s] + Math.abs(mid[a] - mid[b]));
    }
  }
  return dp[full];
}`,
    notes: [
      header,
      N(2, 'Stores the number of lists as k.', 'Sets of lists are written as k-bit masks.', 'A plain read of lists.length.', 'Reading lists.length each time works too.', 'Naming the size before a bitmask DP.'),
      N(3, 'Builds the mask with all k bits set, full.', 'It stands for "every list merged", the final answer\'s set.', '(1 << k) - 1 sets bits 0 to k - 1.', 'Computing 2^k - 1 with Math.pow is the same.', 'The goal state of a subset DP.'),
      N(4, 'Makes a table of merged sizes, size, one slot per set.', 'The price of the last merge into a set is its total size.', 'Indexed by mask; filled as each set is first met.', 'Summing the list lengths per set is cheaper than sorting, but the sort is needed for the median anyway.', 'Precomputing per-subset facts.'),
      N(5, 'Makes a table of medians, mid, one slot per set.', 'The price of merging two parts needs each part\'s median.', 'Indexed by mask like size.', 'Recomputing medians inside the split loop would repeat work.', 'Precomputing per-subset facts.'),
      N(6, 'Makes the cost table dp, every set unknown (Infinity) at first.', 'dp[S] will hold the cheapest way to merge exactly the lists in S.', 'Infinity loses every Math.min below.', 'A separate "known" flag would do the same with more code.', 'Initialising a minimisation DP.'),
      N(7, 'Visits every non-empty set s in increasing order.', 'Both parts of any split of s are smaller numbers than s, so they are already done.', 's runs from 1 to full.', 'Ordering by the number of bits also works but needs sorting.', 'The usual order for subset DP.'),
      N(8, 'Gathers every number of the lists in s, sorted, as all.', 'Its length and middle give the size and median of the merged list for s.', 'filter keeps list i when bit i of s is set; flat joins them; sort orders by value.', 'Merging the two parts\' sorted lists would avoid re-sorting.', 'Building a per-subset aggregate.'),
      N(9, 'Records the size of the merged list for s.', 'It is the size part of the last merge\'s price.', 'The length of the sorted union all.', 'Adding up the lists\' lengths gives the same number.', 'Filling a per-subset table.'),
      N(10, 'Records the median of the merged list for s.', 'It is needed when s is one part of a bigger merge.', 'Index (length - 1) >> 1 is the left middle for an even count.', 'Using length >> 1 would take the right middle, which this problem does not use.', 'Filling a per-subset table.'),
      N(11, 'Checks whether s holds a single list.', 'A single list needs no merging.', 's & (s - 1) clears the lowest set bit; zero means only one bit was set.', 'Counting bits with a loop gives the same test.', 'The base case of a subset DP.'),
      N(12, 'Sets the cost of a single list to 0.', 'Nothing has to be merged.', 'A plain assignment.', 'Pre-filling the single-bit slots before the loop is the same.', 'Base-case values.'),
      N(13, 'Moves on to the next set.', 'A single list cannot be split.', 'continue skips the split loop.', 'An else block is the alternative.', 'Guard clauses in a DP loop.'),
      N(15, 'Walks every proper non-empty part a of s.', 'The final merge for s joins some part a with the rest.', '(a - 1) & s steps to the next smaller subset of s; the loop stops at 0.', 'Looping over all masks and testing (a & s) === a is slower.', 'Submask enumeration.'),
      N(16, 'Takes the other part, b = s without a.', 'The two parts together must cover s exactly.', 'XOR removes a\'s bits from s.', 's - a gives the same value because a is inside s.', 'Complement within a set.'),
      N(17, 'Checks whether this split was already seen the other way round.', 'Splitting into (a, b) and (b, a) cost the same.', 'Only the order with a > b is kept.', 'Skipping the check just does each split twice.', 'Halving symmetric work.'),
      N(18, 'Skips the mirrored split.', 'Its cost is computed when a and b swap roles.', 'continue moves to the next submask.', 'Leaving it in gives the same answer, twice as slowly.', 'Guard clauses in a DP loop.'),
      N(20, 'Keeps the cheaper of the current best for s and this split.', 'Building a and b separately, then merging them, is one complete plan for s.', 'dp[a] + dp[b] plus the last merge: size of s and the gap between the two medians.', 'Trying only splits that peel off one list would miss plans merging two big groups.', 'The transition of a partition DP.'),
      N(23, 'Returns the cheapest cost for the set of all lists.', 'That set is exactly "merge everything".', 'Reads the last slot of dp.', 'Returning the whole table answers every subset at once.', 'Reading the goal state of a DP.'),
    ],
    complexity: { time: 'O(3^k + 2^k · L log L)', space: 'O(2^k + L)', reason: 'Over all sets, the submask loops visit about 3^k (set, part) pairs; building each set\'s sorted union costs O(L log L) for L numbers in total. The three tables have 2^k slots.' },
  },
  teaching: {
    statement: 'You are given several lists of whole numbers, each sorted. Repeatedly choose any two lists, merge them into one sorted list, and pay the length of the first plus the length of the second plus the absolute difference of their medians (the middle entry; for an even length, the left of the two middle entries). Stop when one list remains. Return the smallest possible total payment.',
    inputFormat: 'lists: at least two sorted lists of whole numbers, separated by semicolons; numbers inside a list separated by spaces.',
    outputFormat: 'One whole number: the smallest total cost. In a 32-bit language it needs a 64-bit integer.',
    intuition: 'The list you get from a group of originals does not depend on the order they were merged in: it is always their sorted union. So the only real choice is how to split the whole collection into two groups for the last merge, then how to split each group, and so on. With at most a dozen lists, every group is a bitmask.',
    bruteForce: 'Try every pair to merge first, recurse on what is left, keep the cheapest: the number of orders explodes faster than k!.',
    optimal: 'Subset DP: dp[S] is the best split of S into two parts A and B, costing dp[A] + dp[B] + size(S) + |median(A) - median(B)|: O(3^k) transitions.',
    edgeCases: ['Two lists: there is only one merge, so the answer is its price.', 'Lists of length 1: the median is the only number.', 'Negative numbers and gaps near 2 · 10^9: the median gap does not fit in 32 bits.', 'Even-length lists use the left middle as the median.', 'Equal medians make a merge cost only the sizes.'],
    mistakes: ['Taking the right middle (index L / 2) as the median for even lengths.', 'Assuming the cheapest plan always merges the two smallest lists first, as in the classic rope problem; the median gap breaks that.', 'Forgetting that the merged list\'s median comes from the whole union, not from the two old medians.', 'Using 32-bit integers for the total.'],
    hints: ['Does the list produced from a given group of originals depend on the order of merges inside the group?', 'Think about the very last merge: it joins two groups that together contain every list.'],
    interview: 'Note that k ≤ 12 invites a bitmask. Argue that the merged list of a set is fixed (its sorted union), then present dp over subsets with submask enumeration and its O(3^k) bound. Mention the greedy that fails and a small case that breaks it.',
  },
  examples: [
    { name: 'Three lists', raw: { lists: '1 3; 4; 6 6 6' }, why: 'Two different first merges give different medians later; the DP must compare them.' },
    { name: 'Negative numbers', raw: { lists: '-5 -1; 0 2 7; 3' }, why: 'Medians on both sides of zero; the gap is an absolute value.' },
    { name: 'Two lists only', raw: { lists: '-7; 9' }, why: 'Only one merge is possible: 1 + 1 + 16 = 18.' },
    { name: 'Four single numbers', raw: { lists: '1; 2; 3; 100' }, why: 'The outlier should be merged last, when its gap is paid once.' },
    { name: 'Extreme values', raw: { lists: '-1000000000; 1000000000; 0 0' }, why: 'Median gaps up to 2 · 10^9 need more than 32 bits.' },
  ],
  generate(rand) {
    const k = randInt(rand, 2, MAX_LISTS);
    const r = rand();
    const lo = r < 0.4 ? 0 : r < 0.8 ? -20 : -LIM;
    const hi = r < 0.4 ? 9 : r < 0.8 ? 20 : LIM;
    const lists = Array.from({ length: k }, (): number[] =>
      Array.from({ length: randInt(rand, 1, rand() < 0.7 ? 3 : MAX_LEN) }, (): number => randInt(rand, lo, hi)).sort((x, y) => x - y),
    );
    return { lists: lists.map((l) => l.join(' ')).join('; ') };
  },
});
