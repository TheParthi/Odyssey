import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MIN_N = 5;
const MAX_N = 8;
const LIMIT = 1000;

const header = solveNote(
  'returns how many length-5 subsequences have their middle value as the one most frequent value, modulo 1,000,000,007',
  'nums, the list of numbers',
  'A plain function fits: one list goes in and one count comes out.',
  'Counting picks with a positional rule: medians, majority votes, "the centre wins" patterns.',
);

/** The input with the chosen or current positions marked, beside a table of counts. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.nums.length;
  const left = v['left'] instanceof Map ? (v['left'] as Map<number, number>) : null;
  const right = v['right'] instanceof Map ? (v['right'] as Map<number, number>) : null;
  const marks: Record<string, number> = {};
  for (const name of ['a', 'b', 'c', 'd', 'e', 'i']) {
    const at = v[name];
    if (typeof at === 'number' && at >= 0 && at < n) marks[name] = at;
  }
  const view = (rows: ReadonlyArray<readonly [string, string]>, hot: string | null, found: boolean | null): Viz => ({
    kind: 'hash',
    values: [...input.nums],
    marks,
    highlight: Object.values(marks),
    table: rows.map(([key, value]) => ({ key, value })),
    hot,
    found,
  });
  if (left !== null || right !== null) {
    const keys = [...new Set([...(left?.keys() ?? []), ...(right?.keys() ?? [])])];
    const counts = keys.map((key) => [S(key), `${S(left?.get(key) ?? 0)} left · ${S(right?.get(key) ?? 0)} right`] as const);
    const hotValue = typeof v['v'] === 'number' ? S(v['v']) : null;
    return view(counts, hotValue, null);
  }
  const rows: Array<readonly [string, string]> = [];
  if (typeof v['mid'] === 'number') rows.push(['middle value', S(v['mid'])]);
  if (typeof v['midCount'] === 'number') rows.push(['its count of 5', S(v['midCount'])]);
  if (typeof v['rival'] === 'boolean') rows.push(['rival found', S(v['rival'])]);
  const mid = typeof v['mid'] === 'number' ? 'middle value' : null;
  return view(rows, mid, typeof v['rival'] === 'boolean' ? !v['rival'] : null);
}

export const subsequencesWithAUniqueMiddleModeII = problem<In, number>({
  id: 'subsequences-with-a-unique-middle-mode-ii',
  title: 'Subsequences with a Unique Middle Mode II',
  source: restCredit(802, 'Subsequences with a Unique Middle Mode II', [
    tufPage('subsequences-with-a-unique-middle-mode-ii', 'Subsequences with a Unique Middle Mode II'),
    doocs(3416, 'Subsequences with a Unique Middle Mode II'),
    leetcode('subsequences-with-a-unique-middle-mode-ii', 3416, 'Subsequences with a Unique Middle Mode II'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0802'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `${S(MIN_N)} to ${S(MAX_N)} whole numbers from -${S(LIMIT)} to ${S(LIMIT)}, separated by commas.` }],
  limits: `${S(MIN_N)}–${S(MAX_N)} numbers, each from -${S(LIMIT)} to ${S(LIMIT)}. (The original allows 100,000 numbers from -10⁹ to 10⁹; eight numbers keep all 56 picks of the brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: MIN_N, max: MAX_N, lo: -LIMIT, hi: LIMIT });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let total = 0;
    for (let mask = 0; mask < 1 << nums.length; mask++) {
      const chosen = nums.filter((_, k) => (mask >> k) & 1);
      if (chosen.length !== 5) continue;
      const centre = chosen[2];
      const tally = chosen.map((x) => chosen.filter((y) => y === x).length);
      const centreTally = chosen.filter((y) => y === centre).length;
      if (chosen.every((x, k) => x === centre || (tally[k] ?? 0) < centreTally)) total++;
    }
    return total % 1000000007;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every choice of five positions',
    idea: 'Five nested loops pick positions a < b < c < d < e. For each pick, count how often the middle value (at c) appears and look for any other value that appears at least as often; if there is none, the pick counts. There are C(n, 5) picks, which is about n⁵/120.',
    watch: ['a', 'b', 'c', 'd', 'e', 'pick', 'mid', 'midCount', 'rival', 'count'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let count = 0;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        for (let d = c + 1; d < n; d++) {
          for (let e = d + 1; e < n; e++) {
            const pick = [nums[a], nums[b], nums[c], nums[d], nums[e]];
            const mid = pick[2];
            const midCount = pick.filter((y) => y === mid).length;
            const rival = pick.some((y) => y !== mid && pick.filter((z) => z === y).length >= midCount);
            if (!rival) {
              count++;
            }
          }
        }
      }
    }
  }
  return count % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'Every loop below runs up to n.', 'nums.length is read once and named.', 'Reading nums.length in every loop condition works the same.', 'Naming a size used in many places.'),
      N(3, 'Starts the count of good subsequences at zero.', 'Each pick that passes the test adds one.', 'A plain counter, increased below.', 'Collecting the picks themselves would cost memory for nothing.', 'Counting how many candidates pass a test.'),
      N(4, 'Chooses the first position a.', 'A subsequence keeps the original order, so positions are chosen in increasing order.', 'a runs over every index.', 'Stopping a at n - 5 would skip loops that cannot finish; the inner loops already end at once.', 'The outer loop of choosing k items out of n.'),
      N(5, 'Chooses the second position b, after a.', 'Increasing positions make each subsequence appear exactly once.', 'b starts at a + 1.', 'Starting at 0 would count the same set of positions in many orders.', 'Choosing items in increasing index order.'),
      N(6, 'Chooses the third position c, after b: the middle of the subsequence.', 'The value at c is the one that must be the unique mode.', 'c starts at b + 1.', 'Choosing the middle first and then two on each side is the faster idea used later.', 'Choosing items in increasing index order.'),
      N(7, 'Chooses the fourth position d, after c.', 'Two values must follow the middle one.', 'd starts at c + 1.', 'There is no shortcut inside the brute force: every position is tried.', 'Choosing items in increasing index order.'),
      N(8, 'Chooses the fifth position e, after d.', 'With e fixed, one complete subsequence of length 5 is chosen.', 'e starts at d + 1.', 'A bitmask over all 2ⁿ subsets would reach the same picks with more waste.', 'The innermost loop of choosing 5 out of n.'),
      N(9, 'Collects the five chosen values in order.', 'The test looks at their values, not their positions.', 'An array literal of the five values.', 'Reading nums[...] directly in the checks would be harder to follow.', 'Materialising a candidate before checking it.'),
      N(10, 'Takes the middle value, the third of the five.', 'The rule is about this value being the only most frequent one.', 'pick[2] is the third element (indices start at 0).', 'Reading nums[c] gives the same value.', 'Naming the value a rule is about.'),
      N(11, 'Counts how many of the five values equal the middle value.', 'This is the score every other value has to stay below.', 'filter keeps the equal values; length counts them.', 'A frequency Map gives every count at once, at the cost of more lines.', 'Counting occurrences in a small group.'),
      N(12, 'Looks for a rival: another value appearing at least as often as the middle value.', 'One rival with an equal or bigger count means the middle value is not the unique mode.', 'some stops at the first value y ≠ mid whose own count reaches midCount.', 'Using > instead of >= would wrongly accept ties as unique.', 'Checking "for all" by searching for a counterexample.'),
      N(13, 'Checks that no rival was found.', 'Only then is the middle value the unique mode.', 'Reads the negated flag.', 'Writing count += rival ? 0 : 1 does the same in one line.', 'Acting on the result of a "for all" check.'),
      N(14, 'Counts this subsequence as good.', 'Its middle value is the unique mode.', 'count grows by one.', 'Taking the modulus here as well is only needed for huge counts.', 'Tallying a passing candidate.'),
      N(21, 'Returns the count modulo 1,000,000,007.', 'The real problem asks for the count modulo this prime because it can be huge.', 'With at most 56 picks here the modulus changes nothing, but it keeps the contract.', 'Returning the raw count would break the contract at full size.', 'Reporting a count under a modulus.'),
    ],
    complexity: { time: 'O(n⁵)', space: 'O(1)', reason: 'There are C(n, 5) ≈ n⁵/120 picks and each is checked with a constant amount of work (five values).' },
  },
  better: {
    name: 'Fix the middle, count the sides with two maps',
    idea: 'Choose the middle position i and its value v, then count how to pick two values on the left and two on the right. If v appears at least twice more among those four, v wins automatically. If it appears exactly once more, the other three values must all be different. Both cases are counted with combinations, looping over the distinct values on each side: O(n · d) for d distinct values.',
    watch: ['x', 'left', 'right', 'count', 'i', 'v', 'lv', 'rv', 'ln', 'rn', 'atLeastTwo', 'u', 'k', 'pairsR', 'pairsL', 'oneMore'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const c2 = (k) => k * (k - 1) / 2;
  const left = new Map();
  const right = new Map();
  for (const x of nums) {
    right.set(x, (right.get(x) ?? 0) + 1);
  }
  let count = 0;
  let v, lv, rv, ln, rn, atLeastTwo, pairsR, pairsL, oneMore;
  for (let i = 0; i < n; i++) {
    v = nums[i];
    right.set(v, right.get(v) - 1);
    lv = left.get(v) ?? 0;
    rv = right.get(v);
    ln = i - lv;
    rn = n - 1 - i - rv;
    atLeastTwo = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn;
    pairsR = c2(rn);
    for (const [u, k] of right) {
      if (u !== v) {
        pairsR -= c2(k);
      }
    }
    pairsL = c2(ln);
    for (const [u, k] of left) {
      if (u !== v) {
        pairsL -= c2(k);
      }
    }
    oneMore = 0;
    for (const [u, k] of left) {
      if (u !== v) {
        oneMore += lv * k * (pairsR - (right.get(u) ?? 0) * (rn - (right.get(u) ?? 0)));
      }
    }
    for (const [u, k] of right) {
      if (u !== v) {
        oneMore += rv * k * (pairsL - (left.get(u) ?? 0) * (ln - (left.get(u) ?? 0)));
      }
    }
    count += atLeastTwo + oneMore;
    left.set(v, lv + 1);
  }
  return count % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'The sizes of the left and right parts are worked out from n.', 'nums.length read once.', 'Reading nums.length each time works the same.', 'Naming a size used in formulas.'),
      N(3, 'Defines c2(k), the number of ways to choose 2 items out of k.', 'Every case picks exactly two values on each side, so "k choose 2" appears everywhere.', 'k(k - 1)/2, which is 0 for k = 0 or 1.', 'A small lookup table would also work; the formula is clearer.', 'Counting pairs without listing them.'),
      N(4, 'Creates the map of value counts to the left of the middle.', 'It starts empty because nothing is left of position 0.', 'A Map from value to how many times it appears on the left.', 'Recounting the left part for every middle would cost O(n) more each time.', 'A sliding split of the array into a left and a right part.'),
      N(5, 'Creates the map of value counts to the right of the middle.', 'It is filled with every value first and drained as the middle moves right.', 'A Map from value to count.', 'Two arrays indexed by compressed values work the same.', 'A sliding split of the array into a left and a right part.'),
      N(6, 'Walks over every value once.', 'At the start the whole array is "to the right".', 'for…of over nums.', 'An index loop is the same.', 'Building a frequency table.'),
      N(7, 'Adds one to the right-hand count of x.', 'After the loop right holds the count of every value.', 'get(x) ?? 0 starts a new value at zero.', 'A has() check first does the same with more code.', 'The standard frequency-count update.'),
      N(9, 'Starts the total count at zero.', 'Each middle position adds the number of good subsequences centred on it.', 'A plain running sum.', 'Taking the modulus as you go matters only for huge counts.', 'Summing a per-position contribution.'),
      N(10, 'Declares the quantities worked out for each middle position.', 'They are recomputed for every middle, and declaring them once keeps them visible in the variables panel throughout.', 'One let statement with several names, all undefined until the loop assigns them.', 'Declaring them with const inside the loop is more usual; the values are the same.', 'Naming the parts of a formula before computing them.'),
      N(11, 'Tries each position i as the middle of the subsequence.', 'Every good subsequence has exactly one middle position, so no subsequence is counted twice.', 'i runs over every index; positions with fewer than two on a side give zero.', 'Starting at 2 and ending at n - 3 would skip zero work only.', 'Counting by fixing the centre element.'),
      N(12, 'Reads the middle value v.', 'v must be the only most frequent value in the subsequence.', 'Plain indexing into nums at i.', 'Reading nums[i] everywhere would be harder to read.', 'Naming the value a rule is about.'),
      N(13, 'Removes position i from the right-hand counts.', 'The middle itself is neither left nor right of itself.', 'Decrements v\'s right count by one.', 'Deleting the key at zero is optional; a zero count adds nothing below.', 'Moving the split point one step right.'),
      N(14, 'Reads lv, how many copies of v are on the left.', 'Copies of v among the side picks raise the middle value\'s count.', 'get(v) ?? 0 handles a value not seen on the left yet.', 'Nothing simpler gives the count.', 'Looking up a side count.'),
      N(15, 'Reads rv, how many copies of v are on the right.', 'Same reason, for the right-hand side.', 'v is always in right (it was counted there first).', 'The ?? 0 guard is not needed here.', 'Looking up a side count.'),
      N(16, 'Counts ln, the left values that are not v.', 'Cases are split by how many copies of v are picked, so the non-v values need their own count.', 'i values lie left of the middle; lv of them are v.', 'Summing the left map without v gives the same number more slowly.', 'Splitting a group into "this value" and "the rest".'),
      N(17, 'Counts rn, the right values that are not v.', 'Same split for the right side.', 'n - 1 - i values lie right of the middle; rv of them are v.', 'Summing the right map without v is slower.', 'Splitting a group into "this value" and "the rest".'),
      N(18, 'Counts picks where v appears at least twice more among the four side values.', 'Then v appears 3 or more times out of 5, and no other value can match it.', 'All ways C(i,2)·C(R,2) minus the ways with no extra v, minus the ways with exactly one extra v (on the left or on the right).', 'Adding the cases "2, 3 and 4 extra copies" one by one gives the same total with more terms.', 'Counting "at least k" by subtracting the small cases from the total.'),
      N(19, 'Starts pairsR at all pairs of non-v values on the right.', 'Pairs whose two values differ are needed in the "exactly one extra v" case.', 'c2(rn) counts all pairs; same-value pairs are removed next.', 'Listing the pairs would cost O(n²) per middle.', 'Counting distinct-value pairs by subtracting equal-value pairs.'),
      N(20, 'Walks over each value u with its right-hand count k.', 'Each value forms c2(k) equal-value pairs that must be removed.', 'Iterating the Map gives [value, count] pairs.', 'Keeping the sum of c2(k) up to date avoids this loop; that is the optimal version.', 'Visiting every distinct value once.'),
      N(21, 'Skips the middle value v itself.', 'Only non-v values are counted in pairsR.', 'A strict inequality test, u !== v.', 'Subtracting v\'s pairs and adding them back is equivalent but more confusing.', 'Excluding one key from a sum over a map.'),
      N(22, 'Removes the pairs where both values are u.', 'Two copies of u would tie with the middle value\'s two copies.', 'pairsR shrinks by c2(k).', 'Counting the distinct pairs directly needs a double loop.', 'Inclusion–exclusion on pairs.'),
      N(25, 'Starts pairsL at all pairs of non-v values on the left.', 'The mirror case, with the extra v on the right, needs distinct pairs on the left.', 'c2(ln) counts all pairs.', 'Same idea as pairsR, mirrored.', 'Counting distinct-value pairs by subtraction.'),
      N(26, 'Walks over each value u with its left-hand count k.', 'Equal-value pairs on the left must be removed.', 'Iterating the left Map.', 'A running sum would avoid the loop.', 'Visiting every distinct value once.'),
      N(27, 'Skips the middle value v itself.', 'Only non-v values belong in pairsL.', 'A strict inequality test, u !== v.', 'Same as the right-hand loop.', 'Excluding one key from a sum.'),
      N(28, 'Removes the pairs where both left values are u.', 'They would tie with the middle value.', 'pairsL shrinks by c2(k).', 'Same as for pairsR.', 'Inclusion–exclusion on pairs.'),
      N(31, 'Starts counting picks with exactly one extra v.', 'Then v appears twice, so the other three values must all differ (no value may also appear twice).', 'A running sum for the two mirror cases.', 'Merging this with atLeastTwo would hide the two different rules.', 'Splitting a count into cases with different rules.'),
      N(32, 'Case: the extra v is on the left. Walks over the other left value u.', 'Left gives one v and one u; the right must give two different values, neither equal to u.', 'Iterates the left map with counts k.', 'The optimal version replaces this loop with running sums.', 'Counting one case per value of the free element.'),
      N(33, 'Skips u equal to v.', 'The second left value must not be v in this case.', 'A strict inequality test, u !== v.', 'Starting from all pairs and subtracting would need the same test.', 'Excluding one key from a sum.'),
      N(34, 'Adds lv · k · (right pairs that are distinct and avoid u).', 'Choose which copy of v (lv ways), which copy of u (k ways), and a right pair with two different values that are not u.', 'Pairs containing u and some other non-v value number Ru · (rn - Ru); they are subtracted from pairsR.', 'Listing the right pairs for every u would be O(n²) per middle.', 'Multiplying independent choices, after removing forbidden ones.'),
      N(37, 'Case: the extra v is on the right. Walks over the other right value u.', 'Mirror image: the right gives one v and one u, the left must give two different values avoiding u.', 'Iterates the right map with counts k.', 'Same as the left case, sides swapped.', 'Counting the mirror case.'),
      N(38, 'Skips u equal to v.', 'The second right value must not be v in this case.', 'A strict inequality test, u !== v.', 'Same test as the left case.', 'Excluding one key from a sum.'),
      N(39, 'Adds rv · k · (left pairs that are distinct and avoid u).', 'Choose the copy of v on the right, the copy of u, and a suitable left pair.', 'Left pairs containing u number Lu · (ln - Lu); they are removed from pairsL.', 'Same formula as the left case, sides swapped.', 'Multiplying independent choices.'),
      N(42, 'Adds this middle position\'s good subsequences to the total.', 'The two cases do not overlap, so their sum is the count for this middle.', 'count grows by atLeastTwo + oneMore.', 'Taking the modulus here keeps numbers small at full size.', 'Summing a per-position contribution.'),
      N(43, 'Moves position i into the left-hand counts.', 'For the next middle, this value lies on its left.', 'v\'s left count grows by one.', 'Recounting the left part from scratch would cost O(n) per step.', 'Moving the split point one step right.'),
      N(45, 'Returns the total modulo 1,000,000,007.', 'The real problem asks for the count under this modulus.', 'The counts are tiny here, so the modulus changes nothing.', 'Returning the raw count breaks the contract at full size.', 'Reporting a count under a modulus.'),
    ],
    complexity: { time: 'O(n · d)', space: 'O(d)', reason: 'Each of the n middle positions loops over the d distinct values on each side; the two maps hold at most d values each.' },
  },
  optimal: {
    name: 'Fix the middle, keep running sums of the counts',
    idea: 'The same case split as the two-map version, but the sums over distinct values (of L², R², L·R, L²·R and L·R², where L and R are a value\'s counts left and right of the middle) are kept up to date. Moving the middle one step changes only one value\'s counts, so only its terms change: take them out, count, put the new ones back. O(1) per position, O(n) in all.',
    watch: ['x', 'left', 'right', 's', 'count', 'i', 'v', 'lv', 'rv', 'ln', 'rn', 'atLeastTwo', 'pairsR', 'pairsL', 'fromLeft', 'fromRight'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const c2 = (k) => k * (k - 1) / 2;
  const left = new Map();
  const right = new Map();
  for (const x of nums) {
    right.set(x, (right.get(x) ?? 0) + 1);
  }
  const s = { ll: 0, rr: 0, lr: 0, llr: 0, lrr: 0 };
  for (const x of right.values()) {
    s.rr += x * x;
  }
  let count = 0;
  let v, lv, rv, ln, rn, atLeastTwo, pairsR, pairsL, fromLeft, fromRight;
  for (let i = 0; i < n; i++) {
    v = nums[i];
    lv = left.get(v) ?? 0;
    rv = right.get(v) - 1;
    s.ll -= lv * lv;
    s.rr -= (rv + 1) ** 2;
    s.lr -= lv * (rv + 1);
    s.llr -= lv * lv * (rv + 1);
    s.lrr -= lv * (rv + 1) ** 2;
    ln = i - lv;
    rn = n - 1 - i - rv;
    atLeastTwo = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn;
    pairsR = c2(rn) - (s.rr - rn) / 2;
    pairsL = c2(ln) - (s.ll - ln) / 2;
    fromLeft = lv * (pairsR * ln - rn * s.lr + s.lrr);
    fromRight = rv * (pairsL * rn - ln * s.lr + s.llr);
    count += atLeastTwo + fromLeft + fromRight;
    left.set(v, lv + 1);
    right.set(v, rv);
    s.ll += (lv + 1) ** 2;
    s.rr += rv * rv;
    s.lr += (lv + 1) * rv;
    s.llr += (lv + 1) ** 2 * rv;
    s.lrr += (lv + 1) * rv * rv;
  }
  return count % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'The sizes of the left and right parts come from n.', 'nums.length is read once and named.', 'Reading nums.length each time works the same.', 'Naming a size used in formulas.'),
      N(3, 'Defines c2(k), the number of ways to choose 2 items out of k.', 'Every case picks exactly two values on each side.', 'k(k - 1)/2, which is 0 for k = 0 or 1.', 'A lookup table would also work; the formula is clearer.', 'Counting pairs without listing them.'),
      N(4, 'Creates the left-hand count map, empty at first.', 'A value\'s count left of the middle is needed for its own terms in the sums.', 'A Map from value to count.', 'An array over compressed values would be faster at full size.', 'A sliding split of the array into two parts.'),
      N(5, 'Creates the right-hand count map.', 'It holds the counts right of the middle and is drained as the middle moves.', 'A Map from value to count.', 'Same choice as the left map.', 'A sliding split of the array into two parts.'),
      N(6, 'Walks over every value once to fill the right side.', 'Before the first middle, the whole array is to the right.', 'for…of over nums.', 'An index loop is the same.', 'Building a frequency table.'),
      N(7, 'Adds one to the right-hand count of x.', 'After the loop right holds every value\'s count.', 'get(x) ?? 0 starts a new value at zero.', 'A has() check first does the same with more code.', 'The standard frequency-count update.'),
      N(9, 'Creates the five running sums over all values: ΣL², ΣR², ΣL·R, ΣL²·R, ΣL·R².', 'They are exactly the sums the two-map version recomputed with loops for every middle.', 'One object with five number fields; all zero while the left side is empty.', 'Five separate variables work the same; one object keeps them together.', 'Maintaining aggregates instead of recomputing them.'),
      N(10, 'Walks over the right-hand counts.', 'Only ΣR² is non-zero at the start, because every L is 0.', 'values() gives the counts without the keys.', 'Computing it inside the fill loop would need the old count each time.', 'Initialising an aggregate from a table.'),
      N(11, 'Adds this count squared to ΣR².', 'ΣR² is later used to count equal-value pairs on the right.', 's.rr grows by x · x.', 'x ** 2 is the same.', 'Summing squares of counts.'),
      N(13, 'Starts the total count at zero.', 'Each middle position adds its good subsequences.', 'A plain running sum.', 'Taking the modulus as you go matters only for huge counts.', 'Summing a per-position contribution.'),
      N(14, 'Declares the quantities worked out for each middle position.', 'They are recomputed for every middle, and declaring them once keeps them visible in the variables panel throughout.', 'One let statement with several names, all undefined until the loop assigns them.', 'Declaring them with const inside the loop is more usual; the values are the same.', 'Naming the parts of a formula before computing them.'),
      N(15, 'Tries each position i as the middle.', 'Every good subsequence has exactly one middle, so nothing is counted twice.', 'i runs over every index; positions too close to an end contribute 0.', 'Skipping the first and last two positions saves only a few steps.', 'Counting by fixing the centre element.'),
      N(16, 'Reads the middle value v.', 'v must be the unique mode.', 'Plain indexing into nums.', 'Reading nums[i] everywhere is harder to read.', 'Naming the value a rule is about.'),
      N(17, 'Reads lv, the copies of v left of the middle.', 'They decide which case a pick falls into.', 'get(v) ?? 0 for a value not seen on the left yet.', 'Nothing simpler gives the count.', 'Looking up a side count.'),
      N(18, 'Reads rv, the copies of v right of the middle.', 'The middle itself is still counted in right, so one is taken off.', 'right.get(v) - 1.', 'Updating the map first and then reading it works too.', 'Looking up a side count.'),
      N(19, 'Takes v\'s term out of ΣL².', 'The formulas below need sums over values other than v.', 'Subtracts lv², v\'s current term.', 'Keeping sums that already skip v is impossible: v changes every step.', 'Excluding one item from a maintained sum.'),
      N(20, 'Takes v\'s term out of ΣR².', 'Same reason; v\'s right count is still rv + 1 in the sum.', 'Subtracts (rv + 1)².', 'Same as for ΣL².', 'Excluding one item from a maintained sum.'),
      N(21, 'Takes v\'s term out of ΣL·R.', 'Same reason, for the cross sum.', 'Subtracts lv · (rv + 1).', 'Recomputing the sum without v would cost O(d).', 'Excluding one item from a maintained sum.'),
      N(22, 'Takes v\'s term out of ΣL²·R.', 'Same reason, for the mirror-case sum.', 'Subtracts lv² · (rv + 1).', 'Recomputing the sum without v would cost O(d).', 'Excluding one item from a maintained sum.'),
      N(23, 'Takes v\'s term out of ΣL·R².', 'Same reason, for the left-case sum.', 'Subtracts lv · (rv + 1)².', 'Recomputing the sum without v would cost O(d).', 'Excluding one item from a maintained sum.'),
      N(24, 'Counts ln, the left values that are not v.', 'The case split separates v from all other values.', 'i values lie left of the middle; lv of them are v.', 'Summing the map is slower.', 'Splitting a group into "this value" and "the rest".'),
      N(25, 'Counts rn, the right values that are not v.', 'Same split on the right.', 'n - 1 - i values lie right of the middle; rv of them are v.', 'Summing the map is slower.', 'Splitting a group into "this value" and "the rest".'),
      N(26, 'Counts picks where v appears at least twice more among the four side values.', 'With 3 or more copies of v out of 5, no other value can match it.', 'All ways minus the ways with zero extra v minus the ways with exactly one extra v.', 'Adding the 2-, 3- and 4-extra cases separately gives the same total.', 'Counting "at least k" by subtraction.'),
      N(27, 'Counts right pairs of two different non-v values.', 'In the one-extra-v case no other value may appear twice.', 'All pairs c2(rn) minus the equal pairs Σc2(R) = (ΣR² - ΣR)/2, with ΣR = rn.', 'Looping over the right map does the same in O(d).', 'Counting distinct-value pairs from a sum of squares.'),
      N(28, 'Counts left pairs of two different non-v values.', 'Needed for the mirror case.', 'All pairs c2(ln) minus (ΣL² - ln)/2.', 'Looping over the left map does the same in O(d).', 'Counting distinct-value pairs from a sum of squares.'),
      N(29, 'Counts picks with one extra v on the left and three different other values.', 'It is the sum over left values u of Lu · (pairsR - Ru · (rn - Ru)), expanded so only the running sums are needed.', 'lv · (pairsR · ln - rn · ΣL·R + ΣL·R²).', 'The two-map version loops over u for the same number.', 'Turning a per-value sum into maintained aggregates.'),
      N(30, 'Counts picks with one extra v on the right and three different other values.', 'The mirror image of the line above.', 'rv · (pairsL · rn - ln · ΣL·R + ΣL²·R).', 'Same as the left case with the sides swapped.', 'Turning a per-value sum into maintained aggregates.'),
      N(31, 'Adds this middle\'s good subsequences to the total.', 'The cases do not overlap, so their sum is the count for this middle.', 'count grows by the three parts.', 'At full size, take the modulus here (and use BigInt for the products).', 'Summing a per-position contribution.'),
      N(32, 'Moves position i into the left-hand counts.', 'For the next middle, this value lies on its left.', 'v\'s left count becomes lv + 1.', 'Recounting the left part would cost O(n).', 'Moving the split point one step right.'),
      N(33, 'Stores v\'s new right-hand count.', 'The middle position has left the right side for good.', 'v\'s right count becomes rv.', 'Decrementing earlier would work if the reads above were adjusted.', 'Moving the split point one step right.'),
      N(34, 'Puts v\'s new term back into ΣL².', 'The sums must again cover every value for the next middle.', 'Adds (lv + 1)², the new left term of v.', 'Recomputing over all values would bring back the O(d) loop.', 'Re-adding one item to a maintained sum.'),
      N(35, 'Puts v\'s new term back into ΣR².', 'Every value must be back in the sums before the next middle.', 'Adds rv², the new right term of v.', 'Recomputing over all values would cost O(d).', 'Re-adding one item to a maintained sum.'),
      N(36, 'Puts v\'s new term back into ΣL·R.', 'Every value must be back in the sums before the next middle.', 'Adds (lv + 1) · rv.', 'Recomputing over all values would cost O(d).', 'Re-adding one item to a maintained sum.'),
      N(37, 'Puts v\'s new term back into ΣL²·R.', 'Every value must be back in the sums before the next middle.', 'Adds (lv + 1)² · rv.', 'Recomputing over all values would cost O(d).', 'Re-adding one item to a maintained sum.'),
      N(38, 'Puts v\'s new term back into ΣL·R².', 'Every value must be back in the sums before the next middle.', 'Adds (lv + 1) · rv².', 'Recomputing over all values would cost O(d).', 'Re-adding one item to a maintained sum.'),
      N(40, 'Returns the total modulo 1,000,000,007.', 'The real problem asks for the count under this modulus.', 'The counts are tiny here, so the modulus changes nothing.', 'Returning the raw count breaks the contract at full size.', 'Reporting a count under a modulus.'),
    ],
    complexity: { time: 'O(n)', space: 'O(d)', reason: 'Each position is handled once with a fixed number of O(1) updates; the two maps hold at most d distinct values.' },
  },
  teaching: {
    statement: 'Given a list of numbers, count the subsequences of length 5 (positions kept in their original order) whose middle element, the third of the five, is the unique mode: its value appears strictly more often in the subsequence than any other value. Return the count modulo 1,000,000,007.',
    inputFormat: 'nums: a list of at least five whole numbers (they may be negative and may repeat).',
    outputFormat: 'One whole number: how many length-5 subsequences have a unique middle mode, modulo 1,000,000,007.',
    intuition: 'Fix the middle position. The other four values come two from the left and two from the right. If the middle value v shows up at least twice more among them, v wins outright. If it shows up exactly once more, v has 2 copies and the other three values must be all different. With no extra copy, v appears once and can never be the unique mode. So count by cases with combinations instead of listing subsequences.',
    bruteForce: 'Five nested loops over increasing positions, a frequency count of the five values, and a check that the middle value beats every other count: O(n⁵).',
    optimal: 'For each middle position, count the "two or more extra copies" case with C(·,2) products, and the "exactly one extra copy" case with distinct-pair counts; keep sums of squares and cross products of the left and right counts up to date so each middle costs O(1). O(n) in total.',
    edgeCases: [
      'All values different: the middle value appears once, ties with everyone, so the answer is 0.',
      'All values equal: every length-5 subsequence counts, so the answer is C(n, 5).',
      'Exactly five values: only one subsequence exists; the answer is 0 or 1.',
      'Negative values behave like any other values; only equality matters.',
    ],
    mistakes: [
      'Accepting a tie (using > where >= is needed when looking for a rival).',
      'Forgetting the case with exactly one extra copy, or allowing two other values to be equal in it.',
      'Counting the middle position on its own left or right side.',
      'At full size: forgetting the modulus, or overflowing in the products (use BigInt or reduce often).',
    ],
    hints: [
      'Fix the middle position first: what is left to choose on each side?',
      'How many copies of the middle value must the subsequence hold for it to be the unique mode, and what does each case demand of the other values?',
      'To count pairs of different values, start from all pairs and subtract the pairs of equal values.',
    ],
    interview: 'Start with the O(n⁵) definition check to pin down the rule (strictly more than any other value). Then fix the middle and split by the number of extra copies of its value: 0 (never), 1 (others all distinct), 2+ (always). Count each with combinations, first looping over distinct values (O(n·d)), then with maintained sums (O(n)). Mention modular arithmetic and overflow.',
  },
  examples: [
    { name: 'Two values in turns', raw: { nums: '4, 9, 4, 9, 4' }, why: 'The only subsequence is the whole list; 4 sits in the middle and appears three times against two, so the answer is 1.' },
    { name: 'All different', raw: { nums: '6, -2, 11, 0, 5, 3' }, why: 'Every value appears once, so the middle value always ties: 0.' },
    { name: 'All equal', raw: { nums: '-3, -3, -3, -3, -3, -3' }, why: 'Every pick of five positions works, so the answer is C(6, 5) = 6.' },
    { name: 'Mixed repeats, eight values', raw: { nums: '2, 9, 4, 9, 2, 8, 9, 4' }, why: 'Both the "one extra copy, others different" and "two or more extra copies" cases occur; the answer is 13.' },
    { name: 'Repeats near the middle', raw: { nums: '3, 1, 3, 2, 3, 1, 4' }, why: 'The value 3 appears three times and 1 twice, so many picks tie; the answer is 7.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 7, MAX_N) : randInt(rand, MIN_N, 6);
    const spread = rand() < 0.6 ? randInt(rand, 1, 4) : LIMIT;
    const nums = Array.from({ length: n }, () => randInt(rand, -spread, spread));
    return { nums: nums.join(', ') };
  },
});
