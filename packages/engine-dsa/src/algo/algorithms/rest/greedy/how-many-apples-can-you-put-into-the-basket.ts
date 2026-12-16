import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly weight: number[];
}

const MAX_N = 6;
const LIMIT = 5000;

const header = solveNote(
  'returns the largest number of apples whose weights add up to at most 5000',
  'weight, one entry per apple',
  'A plain function is enough: the weights are only read and one count comes back.',
  'Fitting as many items as possible under a total weight or cost limit, when every item counts the same.',
);

export const howManyApplesCanYouPutIntoTheBasket = problem<In, number>({
  id: 'how-many-apples-can-you-put-into-the-basket',
  title: 'How Many Apples Can You Put into the Basket',
  source: restCredit(544, 'How Many Apples Can You Put into the Basket', [
    tufPage('how-many-apples-can-you-put-into-the-basket', 'How Many Apples Can You Put into the Basket'),
    doocs(1196, 'How Many Apples Can You Put into the Basket'),
    leetcode('how-many-apples-can-you-put-into-the-basket', 1196, 'How Many Apples Can You Put into the Basket'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0544'],
  fields: [{ name: 'weight', label: 'Apple weights', hint: `Whole numbers from 1 to 1000, separated by commas. 1 to ${S(MAX_N)} of them. The basket holds 5000.` }],
  limits: `1–${S(MAX_N)} apples, each weighing 1 to 1000; the basket limit is fixed at 5000. (The original allows 1000 apples; six keep all 64 subsets of the brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['weight'], 'weight', { min: 1, max: MAX_N, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { weight: a.input } };
  },
  oracle({ weight }) {
    const left = [...weight];
    let sum = left.reduce((x, y) => x + y, 0);
    while (sum > LIMIT) {
      const heavy = Math.max(...left);
      left.splice(left.indexOf(heavy), 1);
      sum -= heavy;
    }
    return left.length;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['w'])) {
      const w = v['w'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < w.length) marks['i'] = v['i'];
      const count = typeof v['count'] === 'number' ? v['count'] : 0;
      return arrayViz(w, { marks, highlight: Object.values(marks), settled: Array.from({ length: Math.min(count, w.length) }, (_, k) => k) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.weight.length) marks['i'] = v['i'];
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const chosen = input.weight.flatMap((_, k) => ((mask >> k) & 1 ? [k] : []));
    return arrayViz(input.weight, { marks, highlight: Object.values(marks), settled: chosen });
  },
  brute: {
    name: 'Try every set of apples',
    idea: 'Each apple is either in the basket or not, so there are 2^n possible sets. Weigh every set, and among those at or under 5000 keep the largest count. Easy to trust, but the number of sets doubles with every apple.',
    watch: ['mask', 'i', 'total', 'count', 'best'],
    listing: `function solve({ weight }) {
  const n = weight.length;
  let best = 0;
  let total = 0;
  let count = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    total = 0;
    count = 0;
    for (let i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        total += weight[i];
        count++;
      }
    }
    if (total <= 5000 && count > best) best = count;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, how many apples there are.', 'The subsets are numbered from 0 to 2^n - 1, so n is needed for the loop bound.', 'Reads weight.length once.', 'Reading weight.length in every loop is fine too; n is shorter to read.', 'Setting up a subset enumeration.'),
      N(3, 'Starts best, the most apples that fit, at 0.', 'The empty basket always fits, so 0 is a safe starting answer.', 'Any fitting set with apples in it replaces it.', 'Starting at -1 would suggest "impossible", which never happens here.', 'A running maximum.'),
      N(4, 'Declares total, the weight of the set being tried.', 'Declaring it before the loop keeps it visible in every step.', 'Reset to 0 for each new set.', 'A const inside the loop would vanish between sets.', 'Accumulating one candidate.'),
      N(5, 'Declares count, how many apples the set holds.', 'The answer is a count of apples, not a weight.', 'Reset to 0 for each new set.', 'Counting bits with a helper works too.', 'Accumulating one candidate.'),
      N(6, 'Walks through every set, written as a bit mask, mask.', 'Bit i of mask says whether apple i is in this set, so 0 to 2^n - 1 covers every set once.', '1 << n is 2^n, the number of sets.', 'A recursive include/skip search visits the same sets.', 'Enumerating all subsets of a small list.'),
      N(7, 'Resets total for this set.', 'The weight of the previous set must not leak into this one.', 'Sets total back to 0.', 'Forgetting this makes every later set look too heavy.', 'Starting a fresh tally.'),
      N(8, 'Resets count for this set.', 'Same reason as total: each set is counted from nothing.', 'Sets count back to 0.', 'Forgetting this inflates every later count.', 'Starting a fresh tally.'),
      N(9, 'Looks at each apple i in turn.', 'Every apple must be checked to see whether this set includes it.', 'i from 0 to n - 1.', 'Looping only over set bits is faster but harder to read.', 'Reading the members of a bit-mask set.'),
      N(10, 'Checks whether bit i of mask is on.', 'An on bit means apple i is in the basket for this set.', 'Shift mask right by i and look at the lowest bit.', 'mask & (1 << i) works the same.', 'Testing membership in a bit-mask set.'),
      N(11, 'Adds apple i\'s weight to total.', 'The set must weigh 5000 or less to fit.', 'total grows by weight[i].', 'Summing at the end would need a second pass.', 'Weighing a candidate set.'),
      N(12, 'Counts apple i as one more in the set.', 'The count is what the set scores.', 'count grows by one.', 'Using a bit-count of mask afterwards does the same.', 'Scoring a candidate set.'),
      N(15, 'Keeps the count if the set fits and beats the best so far.', 'Only sets within the 5000 limit count, and only a larger count improves the answer.', 'Both tests joined with &&.', 'Stopping early inside the inner loop when total passes 5000 would save a little work.', 'Filtering and keeping a running maximum.'),
      N(17, 'Returns the largest count that fitted.', 'Every set has been weighed.', 'best holds the answer.', 'Returning the set itself answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(1)', reason: 'There are 2^n sets and each is weighed by looking at all n apples; only a few running numbers are stored.' },
  },
  optimal: {
    name: 'Sort, then take the lightest apples first',
    idea: 'Every apple is worth the same, one, so the lightest apples are always the best ones to take: swapping any chosen apple for a lighter unchosen one never breaks the limit. Sort the weights and add apples from the light end until the next one would push the total past 5000.',
    watch: ['w', 'i', 'total', 'count'],
    listing: `function solve({ weight }) {
  const w = weight.slice().sort((a, b) => a - b);
  let total = 0;
  let count = 0;
  for (let i = 0; i < w.length; i++) {
    total += w[i];
    if (total > 5000) break;
    count++;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the weights, w, lightest first.', 'The greedy takes apples from the light end, so they must be in order.', 'slice copies; sort with a - b orders numbers by value, not as text.', 'Counting sort fits weights up to 1000 in O(n + 1000), also fine.', 'Any "take the cheapest first" greedy.'),
      N(3, 'Starts total, the weight in the basket, at 0.', 'The basket starts empty.', 'Grows by each apple taken.', 'Subtracting from 5000 instead (remaining room) is the same idea.', 'Tracking used capacity.'),
      N(4, 'Starts count, the apples in the basket, at 0.', 'This is the answer being built.', 'Grows by one for each apple that fits.', 'Returning i at the break works too but is easy to get off by one.', 'Counting accepted items.'),
      N(5, 'Goes through the apples from lightest to heaviest, i.', 'Lighter apples leave the most room for others.', 'i runs over the sorted copy.', 'A while loop on the total works the same.', 'Scanning a sorted list greedily.'),
      N(6, 'Puts apple i in the basket by adding its weight to total.', 'The basket must be weighed with this apple to see if it still fits.', 'total grows by w[i].', 'Checking total + w[i] first and adding after is equally valid.', 'Trying the next cheapest item.'),
      N(7, 'Stops as soon as the basket is over 5000.', 'Every later apple is at least as heavy, so none of them can fit either.', 'break leaves the loop without counting this apple.', 'Carrying on would only find more apples that do not fit.', 'Ending a greedy scan early.'),
      N(8, 'Counts apple i as in the basket.', 'It fitted, so it is part of the answer.', 'count grows by one.', 'Nothing simpler records it.', 'Accepting an item.'),
      N(10, 'Returns how many apples fitted.', 'The loop either ran out of apples or stopped at the first that did not fit.', 'count holds the answer.', 'Returning total would answer "how heavy", not "how many".', 'Reading off a greedy result.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(log n)', reason: 'Sorting costs O(n log n) and the scan is O(n). Sorting in place needs O(log n) stack; this listing also keeps an O(n) copy to leave the input untouched.' },
  },
  teaching: {
    statement: 'You have some apples, each with a known weight, and a basket that can hold at most 5000 units of weight in total. Return the largest number of apples you can put in the basket together.',
    inputFormat: 'weight: a list of whole numbers, one per apple, each from 1 to 1000.',
    outputFormat: 'One whole number: the most apples that fit together within the 5000 limit.',
    intuition: 'All apples count the same, so heavy ones only cost room. If a chosen apple is heavier than one left out, swapping them keeps the count and frees space. So the best set is always "the k lightest", for the largest k that fits.',
    bruteForce: 'Try all 2^n sets of apples, weigh each, and keep the biggest count among those at or under 5000: O(2^n · n).',
    optimal: 'Sort the weights and add the lightest ones until the next would pass 5000: O(n log n) time.',
    edgeCases: ['A single apple always fits (weights are at most 1000).', 'All apples fit: the answer is n.', 'A total of exactly 5000 still fits; only going over is refused.', 'Repeated weights are separate apples.'],
    mistakes: ['Using total >= 5000 as the stop rule, which refuses a basket of exactly 5000.', 'Counting the apple that made the total go over.', 'Sorting numbers as text with the default sort (1000 before 200).'],
    hints: ['If every apple is worth one point, which apple would you never take before a lighter one?', 'After sorting, where does the answer set sit in the list?'],
    interview: 'Note that the limit is inclusive and fixed at 5000. State the exchange argument for why lightest-first is optimal; mention counting sort since weights are at most 1000.',
  },
  examples: [
    { name: 'Everything fits', raw: { weight: '820, 990, 760, 905, 640, 875' }, why: 'Together they weigh 4990, so all six fit.' },
    { name: 'Some must stay out', raw: { weight: '980, 930, 870, 990, 960, 950' }, why: 'They weigh 5680 together; the five lightest weigh 4690, adding the 990 goes over.' },
    { name: 'Exactly at the limit', raw: { weight: '1000, 1000, 1000, 1000, 1000, 1' }, why: 'Five 1000s make exactly 5000, which fits; the light apple goes in first, so only five fit in all.' },
    { name: 'One apple', raw: { weight: '350' }, why: 'The smallest input: one apple always fits.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const lo = rand() < 0.6 ? 600 : 1;
    return { weight: Array.from({ length: n }, () => randInt(rand, lo, 1000)).join(', ') };
  },
});
