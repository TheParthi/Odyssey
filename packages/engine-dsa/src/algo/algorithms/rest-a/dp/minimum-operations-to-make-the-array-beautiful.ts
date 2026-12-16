import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest +1 operations (never on the first entry) that make every entry a multiple of the one before it',
  'nums',
  'A plain function fits; the state is the final value chosen for the previous entry.',
  'Chains where each step must be a multiple of the last: gear ratios, packaging sizes.',
);

export const minimumOperationsToMakeTheArrayBeautiful = problem<In, number>({
  id: 'minimum-operations-to-make-the-array-beautiful',
  title: 'Minimum Operations to Make the Array Beautiful',
  source: restCredit(1087, 'Minimum Operations to Make the Array Beautiful', [
    page('TakeUForward practice page: "Minimum Operations to Make the Array Beautiful"', 'https://takeuforward.org/practice/dsa/minimum-operations-to-make-the-array-beautiful'),
  ]),
  family: 'dp',
  catalogueIds: ['t1087'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 9, separated by commas. 1 to 5 of them.' }],
  limits: '1–5 numbers, each 1–9. (The original allows up to 100 numbers from 1 to 50; small values keep every candidate value on screen.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 5, lo: 1, hi: 9 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    if (n === 1) return 0;
    const top = 3 * Math.max(...nums);
    const pick = nums.slice(1);
    let fewest = Number.MAX_SAFE_INTEGER;
    for (;;) {
      let prev = nums[0] ?? 1;
      let ok = true;
      let ops = 0;
      for (let i = 0; i < pick.length; i++) {
        const v = pick[i] ?? 0;
        if (v % prev !== 0) ok = false;
        ops += v - (nums[i + 1] ?? 0);
        prev = v;
      }
      if (ok && ops < fewest) fewest = ops;
      let d = pick.length - 1;
      while (d >= 0 && (pick[d] ?? 0) >= top) {
        pick[d] = nums[d + 1] ?? 0;
        d--;
      }
      if (d < 0) break;
      pick[d] = (pick[d] ?? 0) + 1;
    }
    return fewest;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const marks: Record<string, number> = {};
      const dp = v['dp'] as number[];
      if (typeof v['p'] === 'number' && v['p'] < dp.length) marks['p'] = v['p'];
      if (typeof v['v'] === 'number' && v['v'] < dp.length) marks['v'] = v['v'];
      return arrayViz(dp, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every multiple for every entry',
    idea: 'Walk left to right. For each entry, try every multiple of the previous final value that is at least the entry itself (below a safe cap), recurse on the rest, and keep the cheapest total.',
    watch: ['cap', 'i', 'prev', 'v', 'total', 'best'],
    listing: `function solve({ nums }) {
  const cap = 2 * Math.max(...nums);
  function cost(i, prev) {
    if (i === nums.length) return 0;
    let best = -1;
    for (let v = prev; v < cap; v += prev) {
      if (v < nums[i]) continue;
      const total = v - nums[i] + cost(i + 1, v);
      if (best < 0 || total < best) best = total;
    }
    return best;
  }
  return cost(1, nums[0]);
}`,
    notes: [
      header,
      N(2, 'Sets the cap: no final value ever needs to reach twice the largest entry.', 'Without a cap the multiples go on forever; the cap keeps the search finite and still exact.', 'Once a chain passes the largest entry M, setting every later value to the first multiple at or above M costs no more, and that multiple is below 2M.', 'A looser cap like 3M is also safe but tries more values.', 'Bounding an open-ended search by an exchange argument.'),
      N(3, 'Declares cost(i, prev): the cheapest way to fix entries i onward.', 'Entry i only depends on the final value of entry i - 1, so that pair is the whole subproblem.', 'prev is the final value chosen for the entry before i.', 'Passing the whole modified array would carry far more than needed.', 'Left-to-right recursion with "what came before" as state.'),
      N(4, 'Stops once every entry has been fixed.', 'Nothing remains to change, so no more operations are needed.', 'Returns 0 when i reaches the end.', 'Checking i > length would skip the last entry.', 'The base case of an index recursion.'),
      N(5, 'Marks that no choice has been costed yet.', 'Operation counts are never negative, so -1 can stand for "none yet".', 'best holds -1 until the first candidate is scored.', 'Infinity also works but prints as null in the variable panel.', 'A running minimum with a sentinel.'),
      N(6, 'Tries every multiple of prev below the cap.', 'Entry i must end up divisible by prev.', 'v starts at prev and steps by prev.', 'Testing every number for divisibility would waste most steps.', 'Enumerating multiples instead of filtering numbers.'),
      N(7, 'Skips multiples smaller than the entry.', 'Entries can only go up, never down.', 'continue moves to the next multiple.', 'Starting v at the first multiple ≥ nums[i] would avoid this check.', 'Respecting a "values only increase" rule.'),
      N(8, 'Costs raising entry i to v, plus the best for the rest.', 'Raising to v takes v - nums[i] operations; later entries then build on v.', 'Adds the raise to the recursive result from i + 1 with prev = v.', 'Caching on (i, v) turns this into the DP below.', 'Splitting a total cost into "this step + rest".'),
      N(9, 'Keeps this total if it is the first or the cheapest so far.', 'The answer is the cheapest choice of v.', 'best < 0 catches the first candidate; otherwise compare.', 'Math.min with Infinity as the start does the same.', 'Updating a running minimum.'),
      N(11, 'Returns the cheapest way to fix entries i onward.', 'The caller adds its own raise to this.', 'A candidate always exists below the cap, so best is never -1 here.', 'Returning the chosen values too would need a list.', 'Finishing one call of a recursive search.'),
      N(13, 'Starts at entry 1, with entry 0 fixed as it is.', 'The first entry may never be changed.', 'Calls cost(1, nums[0]).', 'Starting at 0 would allow raising the first entry, which is forbidden.', 'The entry call of a top-down search.'),
    ],
    complexity: { time: 'O((M log M)^n)', space: 'O(n)', reason: 'Each entry can try every multiple of the previous value below 2M, and the recursion branches on each one; only the call stack is kept.' },
  },
  optimal: {
    name: 'DP over the previous entry\'s final value',
    idea: 'dp[v] is the fewest operations so far if the current entry ends as v. For the next entry, each reachable v spreads to its multiples w at or above that entry, costing w - entry more. After the last entry, the smallest dp value is the answer.',
    watch: ['cap', 'i', 'dp', 'next', 'p', 'v', 'cost'],
    listing: `function solve({ nums }) {
  const cap = 2 * Math.max(...nums);
  let dp = new Array(cap).fill(-1);
  dp[nums[0]] = 0;
  for (let i = 1; i < nums.length; i++) {
    const next = new Array(cap).fill(-1);
    for (let p = 1; p < cap; p++) {
      if (dp[p] < 0) continue;
      for (let v = p; v < cap; v += p) {
        if (v < nums[i]) continue;
        const cost = dp[p] + v - nums[i];
        if (next[v] < 0 || cost < next[v]) next[v] = cost;
      }
    }
    dp = next;
  }
  return Math.min(...dp.filter((x) => x >= 0));
}`,
    notes: [
      header,
      N(2, 'Sets the cap of useful final values: below twice the largest entry.', 'The DP table needs a finite range of values.', 'Past the largest entry M, the first multiple at or above M serves all later entries, and it is below 2M.', 'Using the maximum possible product would make the table huge.', 'Bounding DP states by a proof.'),
      N(3, 'Creates dp, with -1 meaning "this value is unreachable".', 'Only values the first entry can lead to have a cost.', 'One slot per value from 0 to cap - 1.', 'A Map of reachable values only would also work.', 'DP over a bounded value range.'),
      N(4, 'Sets the cost of the first entry, as it is, to zero.', 'The first entry may never change, so it costs nothing and has one value.', 'dp at index nums[0] becomes 0.', 'Allowing other values for entry 0 would break the rules.', 'Seeding a DP with its fixed start.'),
      N(5, 'Processes the remaining entries left to right.', 'Each entry depends only on the final value of the one before.', 'i runs from 1 to the last index.', 'A right-to-left order would need the next value as state instead.', 'The outer loop of a layer-by-layer DP.'),
      N(6, 'Creates the next layer, all unreachable at first.', 'Costs for entry i are built from entry i - 1 only.', 'A fresh array of -1 values.', 'Updating dp in place would mix the two layers.', 'Rolling two DP layers.'),
      N(7, 'Tries every possible final value p of the previous entry.', 'Any reachable p may lead to the best answer.', 'p runs over 1 .. cap - 1.', 'Keeping a list of reachable values would skip the dead ones.', 'Iterating the states of one layer.'),
      N(8, 'Skips values the previous entry cannot end at.', 'An unreachable state has nothing to pass on.', 'dp[p] < 0 means unreachable.', 'Using Infinity would need no check but prints badly.', 'Pruning dead DP states.'),
      N(9, 'Tries every multiple v of p as entry i\'s final value.', 'Entry i must be divisible by the previous final value.', 'v starts at p and steps by p.', 'Testing every v for v % p === 0 costs more steps.', 'Harmonic-sum enumeration of multiples.'),
      N(10, 'Skips multiples below the entry\'s current value.', 'An entry can only be increased.', 'continue goes to the next multiple.', 'Starting v at the first multiple ≥ nums[i] is a small speed-up.', 'Respecting a one-way change.'),
      N(11, 'Works out the cost of reaching v this way.', 'Cost so far for p plus the raises needed to lift nums[i] to v.', 'dp[p] + v - nums[i].', 'Folding it into the next line would hide the value from the trace.', 'A DP transition cost.'),
      N(12, 'Keeps the cheaper of the stored cost and this one.', 'Several p can lead to the same v; only the cheapest matters.', 'Writes when next[v] is unreachable or the new cost is lower.', 'Math.min with Infinity defaults does the same.', 'Relaxing a DP state.'),
      N(15, 'Makes the new layer the current one.', 'The next entry builds on entry i\'s costs.', 'dp points at next.', 'Copying values over is unnecessary; the old layer is no longer used.', 'Rolling DP layers.'),
      N(17, 'Returns the cheapest reachable final state.', 'The last entry may end at any reachable value.', 'Filters out -1 and takes the minimum.', 'Tracking the minimum while filling the last layer avoids the filter.', 'Reading the answer from the last DP layer.'),
    ],
    complexity: { time: 'O(n · M log M)', space: 'O(M)', reason: 'Per entry, each value p below 2M visits its multiples, about 2M/p of them, which sums to O(M log M); two layers of size 2M are kept.' },
  },
  teaching: {
    statement: 'An array is beautiful when every entry after the first is a multiple of the entry just before it. In one operation you add 1 to any entry except the first one. Return the fewest operations that make the array beautiful.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One whole number: the fewest +1 operations needed.',
    intuition: 'The only thing an entry needs to know is the final value of the entry before it. That makes a DP over values: for each possible final value of the previous entry, try every multiple for the current one. Raising one entry a little more can make later entries much cheaper, so a greedy "smallest multiple" choice is not enough.',
    bruteForce: 'Recursively try every multiple of the previous final value (below 2·max) for each entry and keep the cheapest: exponential time.',
    optimal: 'Layered DP over final values below 2·max, spreading each reachable value to its multiples: O(n · M log M) time, O(M) memory.',
    edgeCases: ['One entry → already beautiful: 0.', 'First entry 1 → every value is a multiple of 1, but later entries still constrain each other.', 'An entry smaller than the one before must be raised to at least that value.', 'Equal neighbours already divide each other.'],
    mistakes: ['Greedily raising each entry to the nearest multiple: with 2, 5, 7 that costs 1 + 5 = 6, while raising 5 to 8 and 7 to 8 costs 3 + 1 = 4.', 'Allowing the first entry to change.', 'Not bounding the values, so the search never ends.'],
    hints: ['What is the only information about earlier entries that entry i actually needs?', 'Can it ever help to push a value far above the largest entry?'],
    interview: 'Show the counter-example to greedy, then the DP over the previous value. Justify the 2·max cap: once a chain passes the largest entry, the first multiple at or above it serves every later entry.',
  },
  examples: [
    { name: 'Greedy is not enough', raw: { nums: '2, 5, 7' }, why: 'Raising 5 to 6 forces 7 up to 12 (6 operations); raising 5 to 8 and 7 to 8 costs only 4.' },
    { name: 'A single entry', raw: { nums: '4' }, why: 'The smallest case: nothing to fix, 0 operations.' },
    { name: 'Already beautiful', raw: { nums: '1, 3, 3, 9' }, why: 'Every entry already divides the next one, so the answer is 0.' },
    { name: 'Entry below its predecessor', raw: { nums: '3, 2, 7' }, why: '2 must rise to 3, then 7 to 9: 1 + 2 = 3 operations.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const hi = rand() < 0.5 ? 4 : 9;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
