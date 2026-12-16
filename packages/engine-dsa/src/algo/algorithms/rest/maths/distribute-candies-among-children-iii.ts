import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
  readonly limit: number;
}

const header = solveNote(
  'returns how many ways n candies can be shared among three children when no child may get more than limit',
  'n and limit',
  'A plain function: it only counts, so nothing needs to be kept between calls.',
  'Counting bounded splits: stock across three shelves with a capacity, budget across three teams with a cap.',
);

const SHOWN = ['x', 'y', 'z', 'rest', 'lo', 'hi', 'all', 'oneOver', 'twoOver', 'count'];

function pic(v: Readonly<Record<string, unknown>>): Viz {
  const values: number[] = [];
  const marks: Record<string, number> = {};
  for (const name of SHOWN) {
    const x = v[name];
    if (typeof x === 'number') {
      marks[name] = values.length;
      values.push(x);
    }
  }
  return arrayViz(values, { marks, highlight: typeof v['count'] === 'number' ? [values.length - 1] : [] });
}

export const distributeCandiesAmongChildrenIii = problem<In, number>({
  id: 'distribute-candies-among-children-iii',
  title: 'Distribute Candies Among Children III',
  source: restCredit(427, 'Distribute Candies Among Children III', [
    page('TakeUForward practice page: "Distribute Candies Among Children III"', 'https://takeuforward.org/practice/dsa/distribute-candies-among-children-iii'),
    doocs(2927, 'Distribute Candies Among Children III'),
    leetcode('distribute-candies-among-children-iii', 2927, 'Distribute Candies Among Children III'),
  ]),
  family: 'math',
  catalogueIds: ['t0427'],
  fields: [
    { name: 'n', label: 'Candies n', hint: 'A whole number from 1 to 30: how many candies to hand out.' },
    { name: 'limit', label: 'Limit', hint: 'A whole number from 1 to 8: the most candies one child may get.' },
  ],
  limits: '1 ≤ n ≤ 30, 1 ≤ limit ≤ 8. (The original allows both up to 10⁸; the formula handles that instantly, but the brute force tries (limit + 1)³ shares, so the playground keeps limit small.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 30);
    if (!n.ok) return n;
    const limit = intValue(raw['limit'], 'limit', 1, 8);
    if (!limit.ok) return limit;
    return { ok: true, input: { n: n.input, limit: limit.input } };
  },
  oracle({ n, limit }) {
    let ways = 0;
    for (let a = 0; a <= n; a++) {
      for (let b = 0; a + b <= n; b++) {
        const c = n - a - b;
        if (a <= limit && b <= limit && c <= limit) ways++;
      }
    }
    return ways;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every share',
    idea: 'Each child gets between 0 and limit candies. Try every combination of the three amounts and count those that use exactly n candies. There are (limit + 1)³ combinations, so this only works for tiny limits.',
    watch: ['x', 'y', 'z', 'count'],
    listing: `function solve({ n, limit }) {
  let count = 0;
  for (let x = 0; x <= limit; x++) {
    for (let y = 0; y <= limit; y++) {
      for (let z = 0; z <= limit; z++) {
        if (x + y + z === n) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of valid shares at 0.', 'Each share that uses exactly n candies adds one.', 'A plain counter.', 'Collecting the shares in a list would cost memory just to count them.', 'Counting by enumeration.'),
      N(3, 'Picks how many candies the first child gets, x.', 'Any amount from 0 to limit is allowed for this child.', 'x runs from 0 up to and including limit.', 'Stopping at min(n, limit) would skip amounts that can never fit.', 'The outer loop of a three-way enumeration.'),
      N(4, 'Picks how many candies the second child gets, y.', 'The second child is also capped by limit.', 'y runs from 0 to limit for every x.', 'Starting y at x would count only sorted shares, but children are different people.', 'The middle loop of a three-way enumeration.'),
      N(5, 'Picks how many candies the third child gets, z.', 'Every triple (x, y, z) is a possible share.', 'z runs from 0 to limit for every x and y.', 'z is forced to n - x - y; the better approach uses that.', 'The inner loop of a three-way enumeration.'),
      N(6, 'Checks that the share uses exactly n candies.', 'All candies must be handed out, no more and no fewer.', 'Adds the three amounts and compares with n.', 'Using <= n would count shares that keep candies back.', 'Filtering enumerated candidates.'),
      N(7, 'Counts this share.', 'It uses n candies and gives nobody more than limit.', 'count goes up by one.', 'Order matters: (1, 2, 0) and (2, 1, 0) are different shares and both get counted.', 'Counting matches.'),
      N(12, 'Returns the number of valid shares.', 'Every combination has been checked.', 'count holds the total.', 'Returning the shares themselves would answer a listing question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(limit³)', space: 'O(1)', reason: 'Three nested loops of limit + 1 passes each; only a counter is stored.' },
  },
  better: {
    name: 'Fix the first child, count the rest',
    idea: 'Once the first child\'s amount x is fixed, the other two share rest = n - x candies. The second child can take any amount from max(0, rest - limit) to min(limit, rest) and the third gets what is left, so that whole range is counted in one subtraction. One loop instead of three.',
    watch: ['x', 'rest', 'lo', 'hi', 'count'],
    listing: `function solve({ n, limit }) {
  let count = 0;
  for (let x = 0; x <= Math.min(n, limit); x++) {
    const rest = n - x;
    const lo = Math.max(0, rest - limit);
    const hi = Math.min(limit, rest);
    if (lo <= hi) {
      count += hi - lo + 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of valid shares at 0.', 'Each value of x adds the number of ways to finish the share.', 'A plain counter.', 'A list of per-x counts would only be summed at the end.', 'Summing counts over one free choice.'),
      N(3, 'Picks the first child\'s amount, x.', 'x can be anything from 0 up to the cap, but never more than n candies exist.', 'x runs from 0 to the smaller of n and limit.', 'Running to limit alone would make rest negative and need an extra check.', 'Fixing one variable of a counting problem.'),
      N(4, 'Works out how many candies the other two must share.', 'All n candies are handed out, so the rest is n - x.', 'One subtraction, n minus x.', 'Recomputing n - x in each later line repeats the work.', 'Reducing a three-way split to a two-way split.'),
      N(5, 'Finds the least the second child can take, lo.', 'The third child can hold at most limit, so the second must take at least rest - limit (and never below 0).', 'Math.max keeps it from going negative.', 'Looping y and testing z would give the same lower edge in O(limit) steps.', 'Turning a constraint into a range bound.'),
      N(6, 'Finds the most the second child can take, hi.', 'The second child is capped by limit and cannot take more than rest.', 'Math.min picks the tighter of the two caps.', 'Testing each y one by one is the slower way to the same edge.', 'Turning a constraint into a range bound.'),
      N(7, 'Checks that the range of choices is not empty.', 'If rest is more than 2·limit, even the most generous split leaves someone over the cap.', 'Compares the two bounds.', 'Math.max(0, hi - lo + 1) adds nothing for an empty range in one line.', 'Guarding an inclusive range count.'),
      N(8, 'Adds every allowed amount for the second child.', 'Each y from lo to hi gives exactly one share, with z = rest - y.', 'An inclusive range from lo to hi has hi - lo + 1 numbers.', 'Forgetting the + 1 undercounts by one per x.', 'Counting the integers in a range.'),
      N(11, 'Returns the number of valid shares.', 'Every possible amount for the first child has been counted.', 'count holds the total.', 'The closed formula gets the same number with no loop.', 'The end of a one-loop count.'),
    ],
    complexity: { time: 'O(min(n, limit))', space: 'O(1)', reason: 'One pass per possible amount for the first child, each doing a few arithmetic steps; only counters are stored.' },
  },
  optimal: {
    name: 'Stars and bars with inclusion-exclusion',
    idea: 'Without a cap, n candies among 3 children can be shared in C(n + 2, 2) ways (stars and bars). Subtract the shares where some child gets more than limit: give that child limit + 1 first and share the rest freely, C(n - limit + 1, 2) ways, times 3 children. Shares with two children over the cap were subtracted twice, so add C(n - 2·limit, 2) back, times 3 pairs. Three over the cap is impossible once n ≤ 3·limit.',
    watch: ['all', 'oneOver', 'twoOver'],
    listing: `function solve({ n, limit }) {
  if (n > 3 * limit) {
    return 0;
  }
  const pairs = (k) => (k < 2 ? 0 : (k * (k - 1)) / 2);
  const all = pairs(n + 2);
  const oneOver = 3 * pairs(n - limit + 1);
  const twoOver = 3 * pairs(n - 2 * limit);
  return all - oneOver + twoOver;
}`,
    notes: [
      header,
      N(2, 'Checks whether there are more candies than the three caps allow.', 'Three children can hold at most 3·limit candies between them.', 'One multiplication and one comparison.', 'Leaving this out would need a fourth formula term for "all three over the cap".', 'Ruling out impossible inputs first.'),
      N(3, 'Returns 0: no share is possible.', 'Every way of handing out n candies breaks somebody\'s cap.', 'Returns before any formula runs.', 'The formula with a fourth term would also give 0 here.', 'An early exit for an impossible case.'),
      N(5, 'Defines pairs(k), the number of ways to choose 2 of k things.', 'Every term of the count is "choose 2" of something: C(m + 2, 2) shares m candies among 3 children.', 'k·(k - 1)/2, and 0 when k is below 2 (no way to share a negative number of candies).', 'A loop adding 1 + 2 + … + (k - 1) gives the same value slowly.', 'Binomial coefficients in counting formulas.'),
      N(6, 'Counts all shares with no cap at all.', 'Stars and bars: n candies and 2 dividers in a row, choose where the 2 dividers go among n + 2 spots.', 'pairs(n + 2) = C(n + 2, 2).', 'The brute force lists these shares one by one.', 'Counting unrestricted splits into a fixed number of parts.'),
      N(7, 'Counts the shares where one chosen child is over the cap, for each of the 3 children.', 'Give that child limit + 1 candies first; the other n - limit - 1 are shared freely in C(n - limit + 1, 2) ways.', 'pairs gives 0 automatically when n ≤ limit.', 'Counting "over the cap" one candy amount at a time is the better approach\'s loop.', 'The subtract step of inclusion-exclusion.'),
      N(8, 'Counts the shares where two chosen children are over the cap, for each of the 3 pairs.', 'Those shares were subtracted twice above, once for each child, so they must be added back once.', 'Give both limit + 1 first: C(n - 2·limit, 2) ways to share what remains.', 'Forgetting this term undercounts whenever n > 2·limit + 1.', 'The add-back step of inclusion-exclusion.'),
      N(9, 'Returns all shares minus the over-cap ones, plus the double-subtracted ones.', 'Inclusion-exclusion counts each share that respects every cap exactly once.', 'One subtraction and one addition.', 'For the original limits (10⁸) the numbers stay well inside safe integers.', 'Combining inclusion-exclusion terms.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed handful of multiplications and comparisons, whatever n and limit are; nothing grows with the input.' },
  },
  teaching: {
    statement: 'You have n identical candies and three children. Hand out all n candies so that no child gets more than limit of them (a child may get none). Two hand-outs are different if some child gets a different amount. Count the possible hand-outs.',
    inputFormat: 'n: the number of candies (a positive whole number). limit: the most any one child may receive (a positive whole number).',
    outputFormat: 'One whole number: how many different hand-outs respect the limit (0 if none do).',
    intuition: 'Count everything, then remove what breaks the rule. Shares with no cap are a classic stars-and-bars count. A share that breaks the cap for a child looks like an ordinary share after you pre-give that child limit + 1 candies, so it is easy to count too; overlaps are fixed by inclusion-exclusion.',
    bruteForce: 'Try every (x, y, z) with each amount from 0 to limit and count those adding to n: O(limit³).',
    optimal: 'C(n + 2, 2) − 3·C(n − limit + 1, 2) + 3·C(n − 2·limit, 2), and 0 when n > 3·limit: O(1) time and memory.',
    edgeCases: ['n > 3·limit → 0: the caps cannot hold all the candies.', 'n = 3·limit → exactly 1 way: everyone gets limit.', 'limit ≥ n → the cap never bites, so the answer is C(n + 2, 2).', 'n = 1 → 3 ways: one of the three children gets the candy.'],
    mistakes: ['Counting (1, 2, 0) and (2, 1, 0) as the same share: the children are different people.', 'Forgetting to add back the shares where two children are over the cap.', 'Letting C(k, 2) go negative or non-zero for k < 2 instead of 0.'],
    hints: ['If there were no limit, how many ways are there to put 2 dividers among n candies?', 'If one child must get more than limit, what happens when you hand it limit + 1 up front?'],
    interview: 'Start with the triple loop, then remove a loop by solving for the last child, then derive the closed form with stars and bars plus inclusion-exclusion. Check the formula on a tiny case by hand.',
  },
  examples: [
    { name: 'Cap bites for one child at a time', raw: { n: '7', limit: '4' }, why: '36 uncapped shares, minus 3·6 with someone over 4: 18 ways.' },
    { name: 'Too many candies', raw: { n: '10', limit: '3' }, why: '10 > 3·3, so no share fits and the answer is 0.' },
    { name: 'Exactly full', raw: { n: '6', limit: '2' }, why: 'Only (2, 2, 2) works; the add-back term is needed to get 1.' },
    { name: 'One candy', raw: { n: '1', limit: '1' }, why: 'The smallest input: one of three children gets it, 3 ways.' },
    { name: 'Cap never bites', raw: { n: '8', limit: '8' }, why: 'limit ≥ n, so all C(10, 2) = 45 uncapped shares count.' },
    { name: 'Some first amounts leave too much', raw: { n: '20', limit: '8' }, why: 'With x from 0 to 3 the other two would need more than 16, so those x add nothing; answer 15.' },
  ],
  generate(rand) {
    const limit = randInt(rand, 1, 8);
    const n = rand() < 0.2 ? randInt(rand, 1, 30) : randInt(rand, 1, Math.min(30, 3 * limit));
    return { n: S(n), limit: S(limit) };
  },
});
