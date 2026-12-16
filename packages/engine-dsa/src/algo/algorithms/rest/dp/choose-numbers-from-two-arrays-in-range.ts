import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_N = 6;
const MOD = 1_000_000_007;

const header = solveNote(
  'counts the balanced choices: a range of positions plus, at each position, a pick from the first or the second list, so that both lists\' picks add up to the same total',
  'nums1 and nums2',
  'A plain function is enough; the work is counting, not building the choices.',
  'Counting ways to split items between two sides so they balance, over every contiguous window.',
);

function draw(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.nums1.length ? v['i'] : null;
  const table = v['ways'] instanceof Map ? v['ways'] : v['memo'] instanceof Map ? v['memo'] : null;
  if (table !== null) {
    const hot = typeof v['key'] === 'string' ? v['key'] : typeof v['diff'] === 'number' ? S(v['diff']) : null;
    return hashViz(input.nums1, table as ReadonlyMap<number | string, number>, i, hot);
  }
  const l = typeof v['l'] === 'number' ? v['l'] : -1;
  const n = input.nums1.length;
  const tones = [0, 1].map(() => Array.from({ length: n }, (_, c) => (i !== null && c >= l && c <= i ? ('on' as const) : ('plain' as const))));
  return gridViz([input.nums1.map(S), input.nums2.map(S)], {
    rowLabels: ['nums1 (adds)', 'nums2 (subtracts)'],
    colLabels: input.nums1.map((_, c) => S(c)),
    tones,
    current: i !== null ? [0, i] : null,
    depsLabel: 'the range being extended, from l to i',
  });
}

export const chooseNumbersFromTwoArraysInRange = problem<In, number>({
  id: 'choose-numbers-from-two-arrays-in-range',
  title: 'Choose Numbers From Two Arrays in Range',
  source: restCredit(581, 'Choose Numbers From Two Arrays in Range', [
    tufPage('choose-numbers-from-two-arrays-in-range', 'Choose Numbers From Two Arrays in Range'),
    doocs(2143, 'Choose Numbers From Two Arrays in Range'),
    leetcode('choose-numbers-from-two-arrays-in-range', 2143, 'Choose Numbers From Two Arrays in Range'),
  ]),
  family: 'dp',
  catalogueIds: ['t0581'],
  fields: [
    { name: 'nums1', label: 'First list', hint: `Whole numbers from 0 to 20, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'nums2', label: 'Second list', hint: 'Whole numbers from 0 to 20, as many as in the first list.' },
  ],
  limits: `1–${S(MAX_N)} positions, each value 0–20; the count is taken modulo 1,000,000,007. (The original allows 100 positions with values up to 100; ${S(MAX_N)} keeps the choice-by-choice search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAX_N, lo: 0, hi: 20 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_N, lo: 0, hi: 20 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `The second list has ${S(b.input.length)} numbers; it needs ${S(a.input.length)}, one per position of the first list.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    const n = nums1.length;
    let total = 0;
    for (let l = 0; l < n; l++) {
      for (let r = l; r < n; r++) {
        const len = r - l + 1;
        for (let mask = 0; mask < 1 << len; mask++) {
          let s1 = 0;
          let s2 = 0;
          for (let t = 0; t < len; t++) {
            if ((mask >> t) & 1) s2 += nums2[l + t] ?? 0;
            else s1 += nums1[l + t] ?? 0;
          }
          if (s1 === s2) total++;
        }
      }
    }
    return total % MOD;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every start and every pick',
    idea: 'For each start l, extend the range one position at a time and branch on the two picks, carrying the difference (first-list total minus second-list total). Every time the difference is 0 the range so far is a balanced choice. There are 2^len pick patterns per range, so the work is exponential.',
    watch: ['l', 'i', 'diff', 'd', 'count'],
    listing: `function solve({ nums1, nums2 }) {
  const MOD = 1000000007;
  const n = nums1.length;
  let count = 0;
  function go(i, diff) {
    if (i === n) {
      return;
    }
    for (const d of [nums1[i], -nums2[i]]) {
      if (diff + d === 0) {
        count = (count + 1) % MOD;
      }
      go(i + 1, diff + d);
    }
  }
  for (let l = 0; l < n; l++) {
    go(l, 0);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sets the modulus 1,000,000,007.', 'The real count can be huge, so it is reported modulo this prime.', 'A plain number constant.', 'BigInt would avoid the modulus but is not what the problem asks.', 'Any counting problem with a stated modulus.'),
      N(3, 'Stores the number of positions in n.', 'The recursion stops when it runs past the last position.', 'Reads nums1.length once.', 'Repeating nums1.length is longer to read.', 'Naming a size used several times.'),
      N(4, 'Starts the count of balanced choices at 0.', 'Each balanced range-and-picks found adds 1.', 'A plain counter.', 'Returning counts from the recursion works too; a shared counter is simpler here.', 'Counting leaves of a search.'),
      N(5, 'Declares go(i, diff): extend the current range to position i.', 'diff is the first-list total minus the second-list total of the picks so far.', 'Two numbers carry the whole state of the range.', 'Keeping both totals separately works but only their difference matters.', 'A depth-first search over choices.'),
      N(6, 'Checks whether the range has run past the last position.', 'No more positions can be added.', 'i equal to n ends the branch.', 'Checking before the call would duplicate the test at both call sites.', 'The base case of a backtracking search.'),
      N(7, 'Stops this branch.', 'Every range ending earlier was already counted on the way down.', 'A bare return ends the call.', 'Returning a value is unnecessary with a shared counter.', 'Leaving a finished branch.'),
      N(9, 'Tries both picks at position i: add nums1[i], or subtract nums2[i].', 'Each position must take exactly one of the two values.', 'A two-element list of the signed amounts.', 'Two separate blocks would repeat the same code.', 'Branching on a binary choice.'),
      N(10, 'Checks whether the range l..i with these picks balances.', 'Difference 0 means both lists\' picks add up to the same total.', 'diff + d is the new difference.', 'Checking at the next call would miss the range ending at the last position.', 'Counting every prefix of a search path that meets a goal.'),
      N(11, 'Counts this balanced choice.', 'It is a different range or a different pick pattern from all others.', 'Adds 1, then reduces modulo MOD.', 'Reducing only at the end would overflow on the full-size problem.', 'Keeping a counter under a modulus.'),
      N(13, 'Extends the range to the next position with the new difference.', 'Longer ranges starting at l may also balance.', 'Calls go(i + 1, diff + d).', 'Stopping here would count only ranges of length 1.', 'Recursing to the next decision.'),
      N(16, 'Tries every start l of the range.', 'Ranges may start at any position.', 'l runs from 0 to n - 1.', 'Starting only at 0 would miss most ranges.', 'Enumerating left ends of windows.'),
      N(17, 'Searches every range and pick pattern starting at l.', 'Before position l nothing is chosen, so the difference starts at 0.', 'Calls go(l, 0) once per start.', 'A single search with an "unstarted" flag would merge the starts but read worse.', 'Kicking off one search per start.'),
      N(19, 'Returns the number of balanced choices.', 'Every start and every pick pattern has been tried.', 'count is already reduced modulo MOD.', 'Returning count % MOD again is harmless.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n·2^n)', space: 'O(n)', reason: 'From each of the n starts the search branches two ways per position, up to 2^n patterns; the recursion is at most n deep.' },
  },
  better: {
    name: 'Remember the count for each (position, difference)',
    idea: 'How many balanced choices continue from position i depends only on i and the current difference, not on the picks that produced it. Store ways(i, diff) in a Map the first time and reuse it; the number of different states is n times the number of reachable differences.',
    watch: ['l', 'i', 'diff', 'key', 'd', 'total', 'count', 'memo'],
    listing: `function solve({ nums1, nums2 }) {
  const MOD = 1000000007;
  const n = nums1.length;
  const memo = new Map();
  function ways(i, diff) {
    if (i === n) {
      return 0;
    }
    const key = i + ',' + diff;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let total = 0;
    for (const d of [nums1[i], -nums2[i]]) {
      if (diff + d === 0) {
        total = (total + 1) % MOD;
      }
      total = (total + ways(i + 1, diff + d)) % MOD;
    }
    memo.set(key, total);
    return total;
  }
  let count = 0;
  for (let l = 0; l < n; l++) {
    count = (count + ways(l, 0)) % MOD;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sets the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'A plain number constant.', 'BigInt would avoid it but the problem asks for the remainder.', 'Any counting problem with a stated modulus.'),
      N(3, 'Stores the number of positions in n.', 'The recursion ends past the last position.', 'Reads nums1.length once.', 'Repeating nums1.length is longer to read.', 'Naming a size used several times.'),
      N(4, 'Makes memo, a Map from "i,diff" to a count.', 'The same state is reached by many pick patterns; its count is computed once.', 'A Map with string keys built from both numbers.', 'A 2D array needs an offset for negative differences.', 'Memoising a recursion with a negative-valued state.'),
      N(5, 'Declares ways(i, diff): balanced choices that extend the current range from position i on.', 'It counts how many of the longer ranges balance, given the difference so far.', 'Returns a count instead of bumping a shared counter, so it can be stored.', 'A shared counter (as in the plain search) cannot be memoised.', 'Turning a search into a counting recursion.'),
      N(6, 'Checks whether there are no positions left.', 'No further range can be formed.', 'i equal to n means past the end.', 'Checking before each call works too.', 'The base case of a counting recursion.'),
      N(7, 'Returns 0: nothing more to count.', 'Ranges ending earlier were counted by the callers.', 'A constant 0, the empty count.', 'Returning 1 here would count non-existent ranges.', 'Ending a branch with the neutral count.'),
      N(9, 'Builds the memo key from i and diff.', 'Both numbers together identify the state.', 'Joins them with a comma, e.g. "2,-3".', 'i * big + diff also works but needs a safe offset.', 'Encoding a pair as a Map key.'),
      N(10, 'Checks whether this state was already counted.', 'A stored count saves the whole sub-search.', 'memo.has looks the key up.', 'Using get and testing undefined is the same.', 'The lookup step of memoisation.'),
      N(11, 'Returns the stored count.', 'It cannot change between calls.', 'memo.get reads it.', 'Recomputing is what made the plain search exponential.', 'Reusing a stored sub-result.'),
      N(13, 'Starts this state\'s count at 0.', 'The two picks add their contributions to it.', 'A local running sum.', 'Summing two call results in one expression hides the steps.', 'Accumulating a count per state.'),
      N(14, 'Tries both picks at position i.', 'Each position takes exactly one of the two values.', 'A two-element list of signed amounts.', 'Two copies of the block would read worse.', 'Branching on a binary choice.'),
      N(15, 'Checks whether the range ending at i now balances.', 'That range is one balanced choice by itself.', 'diff + d equal to 0.', 'Leaving it to the next call would miss ranges ending at the last position.', 'Counting a prefix that meets the goal.'),
      N(16, 'Counts that balanced range.', 'It differs from all longer ones.', 'Adds 1 modulo MOD.', 'Counting it in the caller is the same with more code.', 'Keeping a counter under a modulus.'),
      N(18, 'Adds the balanced choices that extend further right.', 'Longer ranges with this pick may also balance.', 'Adds ways(i + 1, diff + d) modulo MOD.', 'Skipping it would count only one-position ranges.', 'Combining a recursive count into the total.'),
      N(20, 'Stores the count for this state.', 'Later visits read it back.', 'memo.set with the key.', 'Forgetting it leaves the search exponential.', 'The store step of memoisation.'),
      N(21, 'Returns the count for this state.', 'The caller adds it to its own total.', 'total is already reduced.', 'Returning memo.get(key) is the same.', 'Ending a memoised call.'),
      N(23, 'Starts the overall count at 0.', 'Each start l adds its balanced choices.', 'A plain counter.', 'A reduce over starts is shorter but hides the steps.', 'Summing over independent starts.'),
      N(24, 'Tries every start l.', 'A range may begin at any position.', 'l runs from 0 to n - 1.', 'Starting only at 0 misses most ranges.', 'Enumerating left ends of windows.'),
      N(25, 'Adds the balanced choices starting at l.', 'Before l nothing is picked, so the difference is 0.', 'Adds ways(l, 0) modulo MOD.', 'States shared between starts are reused from memo.', 'Combining per-start counts.'),
      N(27, 'Returns the number of balanced choices.', 'Every start has been added.', 'count is already reduced.', 'Reducing again is harmless.', 'The end of a memoised count.'),
    ],
    complexity: { time: 'O(n²·V)', space: 'O(n²·V)', reason: 'Differences stay within ±(n·V) for values up to V, so there are O(n·n·V) states, each doing constant work; the Map stores all of them.' },
  },
  optimal: {
    name: 'Roll a count of differences along the array',
    idea: 'Keep ways: for each difference, how many choices of a range ending at the previous position have it. At position i, add one fresh empty range (difference 0), then push every entry both ways (+nums1[i] or -nums2[i]). The entry for 0 afterwards counts the balanced ranges ending at i.',
    watch: ['i', 'diff', 'c', 'ways', 'next', 'count'],
    listing: `function solve({ nums1, nums2 }) {
  const MOD = 1000000007;
  let ways = new Map();
  let next = new Map();
  let count = 0;
  let diff = 0;
  let c = 0;
  for (let i = 0; i < nums1.length; i++) {
    ways.set(0, ((ways.get(0) ?? 0) + 1) % MOD);
    next = new Map();
    for ([diff, c] of ways) {
      next.set(diff + nums1[i], ((next.get(diff + nums1[i]) ?? 0) + c) % MOD);
      next.set(diff - nums2[i], ((next.get(diff - nums2[i]) ?? 0) + c) % MOD);
    }
    ways = next;
    count = (count + (ways.get(0) ?? 0)) % MOD;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sets the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'A plain number constant.', 'BigInt would avoid it but the problem asks for the remainder.', 'Any counting problem with a stated modulus.'),
      N(3, 'Makes ways: difference → number of choices for ranges ending just before i.', 'Only the difference matters for the future, so choices with the same difference are merged.', 'Starts as an empty Map: no range ends before position 0.', 'An offset array of size 2·sum + 1 is faster but harder to read.', 'Counting DP keyed by a running difference.'),
      N(4, 'Declares next, the table for ranges ending at i.', 'It is filled from ways for each position.', 'Starts as an empty Map; replaced each pass.', 'Declaring it inside the loop is the same.', 'Double-buffering a rolling DP.'),
      N(5, 'Starts the count of balanced choices at 0.', 'Each position adds the balanced ranges that end there.', 'A plain counter.', 'Summing at the very end would need every table kept.', 'Accumulating an answer per position.'),
      N(6, 'Declares diff, a difference being moved.', 'Each entry of ways is read as (diff, count).', 'Starts at 0; the loop sets it.', 'Declaring it in the loop header also works.', 'Keeping loop variables visible to the tracer.'),
      N(7, 'Declares c, the number of choices with that difference.', 'All of them move together.', 'Starts at 0; the loop sets it.', 'Declaring it in the loop header also works.', 'Keeping loop variables visible to the tracer.'),
      N(8, 'Moves to position i.', 'Each position is the right end of some ranges.', 'i runs from 0 to the last index.', 'A right-to-left pass with "ranges starting at i" is symmetric.', 'The outer loop of a rolling DP.'),
      N(9, 'Adds one new range that starts at i, with nothing picked yet.', 'A range may begin at this very position; before its first pick the difference is 0.', 'Increments the count stored for difference 0.', 'Seeding the two first picks directly into next does the same.', 'Letting a window start anywhere in a rolling DP.'),
      N(10, 'Starts an empty table for ranges ending at i.', 'Old entries must not leak in unchanged: every range has to pick at i.', 'A fresh Map, empty before the moves.', 'Updating ways in place would double-count entries.', 'Double-buffering a rolling DP.'),
      N(11, 'Goes through every (difference, count) entry.', 'Each group of choices extends by one pick.', 'for...of over the Map\'s entries, into diff and c.', 'Iterating keys and calling get works too.', 'Spreading counts to the next layer.'),
      N(12, 'Picks nums1[i]: the difference grows by nums1[i].', 'Picking from the first list adds to its total.', 'Adds c to next at diff + nums1[i], modulo MOD.', 'Forgetting the ?? 0 would add to undefined.', 'One transition of a counting DP.'),
      N(13, 'Picks nums2[i]: the difference shrinks by nums2[i].', 'Picking from the second list adds to the other total.', 'Adds c to next at diff - nums2[i], modulo MOD.', 'When both values are 0 both picks land on the same key and both count, which is right: the choices differ.', 'The other transition of a counting DP.'),
      N(15, 'Makes the new table current.', 'Next position extends ranges ending at i.', 'Plain assignment; the old Map is dropped.', 'Swapping two Maps and clearing one saves allocations.', 'Rolling a DP forward.'),
      N(16, 'Adds the balanced ranges that end at i.', 'Difference 0 means both totals match.', 'Adds the count for key 0 (or 0 if missing), modulo MOD.', 'Adding all keys would count unbalanced choices too.', 'Reading the goal state at every step.'),
      N(18, 'Returns the number of balanced choices.', 'Every right end has been added.', 'count is already reduced.', 'Reducing again is harmless.', 'The end of a rolling count.'),
    ],
    complexity: { time: 'O(n·S)', space: 'O(S)', reason: 'Each of the n positions moves at most 2S + 1 differences (S = total of all values), two writes each; only two tables of differences are kept.' },
  },
  teaching: {
    statement: 'Two lists of the same length hold non-negative whole numbers. Choose a range of positions l..r, and at every position in it take either the number from the first list or the number from the second list. The choice is balanced when the numbers taken from the first list add up to the same total as those taken from the second list (an empty side totals 0). Two choices differ if their ranges differ or any position takes from a different list. Count the balanced choices modulo 1,000,000,007.',
    inputFormat: 'nums1: the first list. nums2: the second list, the same length as nums1.',
    outputFormat: 'One whole number: how many balanced choices exist, modulo 1,000,000,007.',
    intuition: 'Only the difference between the two totals matters. Taking from the first list adds its value, taking from the second subtracts. So a balanced choice is a range plus signs whose signed sum is 0, and choices with the same running difference can be counted together.',
    bruteForce: 'For every start, extend position by position and branch on both picks, counting each time the difference returns to 0: O(n·2^n).',
    optimal: 'Roll a table difference → count over the positions, seeding a fresh range (difference 0) at each one and reading the count at 0 after each step: O(n·S) time for S the total of all values, O(S) memory.',
    edgeCases: ['A single position with two zeros → 2 balanced choices (either pick).', 'A position with 0 in the first list and 5 in the second → 1: taking the 0 leaves both totals at 0, taking the 5 does not.', 'Positions where both values are 0 double the count of every range through them.', 'All values positive and every pick unbalanced → 0.'],
    mistakes: ['Treating equal values at a position as one choice instead of two.', 'Forgetting to start a new range at every position (only counting ranges from 0).', 'Updating the table in place, so an entry is moved twice in one step.'],
    hints: ['Turn "first total equals second total" into "signed sum equals 0".', 'For ranges ending at position i, what do you need to remember about each one to extend it?'],
    interview: 'Restate it as signed sums over windows. Give the exponential search, then group by difference; mention that the difference is bounded by the total of all values, which bounds the table.',
  },
  examples: [
    { name: 'Mixed lists', raw: { nums1: '3, 5, 1', nums2: '5, 3, 2' }, why: 'Two choices balance, both on positions 0..1: 3 against 3, and 5 against 5. Both reach difference 0 at position 2, so the memo is reused there.' },
    { name: 'Zeros double up', raw: { nums1: '0, 4', nums2: '0, 4' }, why: 'Position 0 balances with either pick (two choices); any range through position 1 takes a lone 4, so nothing else balances: 2.' },
    { name: 'One position, nothing balances', raw: { nums1: '6', nums2: '2' }, why: 'The smallest size: taking 6 or 2 alone leaves the other side at 0, so the answer is 0.' },
    { name: 'Longer run', raw: { nums1: '1, 2, 1, 2, 1, 2', nums2: '2, 1, 2, 1, 2, 1' }, why: 'The largest size here: many windows balance in several ways.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.25 ? MAX_N : MAX_N - 2);
    const hi = rand() < 0.6 ? 3 : 20;
    const list = (): string => Array.from({ length: n }, () => S(randInt(rand, 0, hi))).join(', ');
    return { nums1: list(), nums2: list() };
  },
});
