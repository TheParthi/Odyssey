import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly flowers: number[];
}

const MAX_N = 10;
const LIM = 9;

const header = solveNote(
  'returns the largest total beauty of a valid garden left after removing any flowers, where a valid garden has at least two flowers and equal beauty at both ends',
  'flowers',
  'A plain function fits: one array goes in and one number comes out.',
  'Choosing a sub-sequence between two matching endpoints: equal brackets, same-colour fences, matching start and end days.',
);

export const maximizeTheBeautyOfTheGarden = problem<In, number>({
  id: 'maximize-the-beauty-of-the-garden',
  title: 'Maximize the Beauty of the Garden',
  source: restCredit(558, 'Maximize the Beauty of the Garden', [
    tufPage('maximize-the-beauty-of-the-garden', 'Maximize the Beauty of the Garden'),
    doocs(1788, 'Maximize the Beauty of the Garden'),
    leetcode('maximize-the-beauty-of-the-garden', 1788, 'Maximize the Beauty of the Garden'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0558'],
  fields: [{ name: 'flowers', label: 'Beauty values', hint: `Whole numbers from -${S(LIM)} to ${S(LIM)}, separated by commas. 2 to ${S(MAX_N)} of them, with at least one value appearing twice.` }],
  limits: `2–${S(MAX_N)} flowers, each from -${S(LIM)} to ${S(LIM)}, with some value appearing at least twice so a valid garden exists. (The original allows 10⁵ flowers with values up to ±10⁵.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['flowers'], 'flowers', { min: 2, max: MAX_N, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    if (new Set(a.input).size === a.input.length) return err('flowers', 'Some beauty value must appear at least twice, or no valid garden can be made.');
    return { ok: true, input: { flowers: a.input } };
  },
  oracle({ flowers }) {
    let most = Number.NEGATIVE_INFINITY;
    flowers.forEach((x, i) => {
      const j = flowers.lastIndexOf(x);
      if (j <= i) return;
      const middle = flowers.slice(i + 1, j).filter((y) => y > 0);
      most = Math.max(most, x * 2 + middle.reduce((s, y) => s + y, 0));
    });
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'm', 'j']) {
      const val = v[name];
      if (typeof val === 'number' && val < input.flowers.length) marks[name] = val;
    }
    return arrayViz(input.flowers, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every pair of equal ends',
    idea: 'A valid garden starts and ends with flowers of equal beauty. For every pair i < j with equal values, keep both ends and every positive flower between them (negative ones are removed), add it up, and keep the best. O(n²) pairs, each summed in O(n).',
    watch: ['i', 'j', 'm', 'sum', 'best'],
    listing: `function solve({ flowers }) {
  let best = -Infinity;
  for (let i = 0; i < flowers.length; i++) {
    for (let j = i + 1; j < flowers.length; j++) {
      if (flowers[i] === flowers[j]) {
        let sum = flowers[i] + flowers[j];
        for (let m = i + 1; m < j; m++) {
          sum += Math.max(flowers[m], 0);
        }
        best = Math.max(best, sum);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at minus infinity.', 'Valid gardens can have negative beauty, so 0 is not a safe start.', 'Any real garden total replaces it; the input always allows one.', 'Starting at the first pair\'s total would need that pair found first.', 'A running maximum that allows negative answers.'),
      N(3, 'Picks the left end i.', 'Every flower may be the first flower of the garden.', 'i runs over every index.', 'Grouping flowers by value first would skip pairs that cannot match.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the right end j, after i.', 'The garden needs two different end flowers.', 'j runs from i + 1 to the last index.', 'Starting j at i would let a single flower be both ends.', 'Enumerating unordered pairs.'),
      N(5, 'Checks whether the two ends have equal beauty.', 'Only then is the garden from i to j valid.', 'A plain comparison of the two values.', 'Looking up partners in a map would avoid the failing pairs.', 'Filtering pairs by a matching rule.'),
      N(6, 'Starts sum with the two end flowers.', 'Both ends must stay, even when their beauty is negative.', 'Adds the two equal values.', 'Writing 2 * flowers[i] is the same.', 'Seeding a total with the required items.'),
      N(7, 'Walks each flower m strictly between the ends.', 'Each middle flower can be kept or removed freely.', 'm runs from i + 1 to j - 1.', 'Prefix sums of the positive values would give this total in O(1).', 'Scanning a range between two endpoints.'),
      N(8, 'Adds the middle flower if it is positive, nothing otherwise.', 'Keeping a positive flower raises the total; a negative one is removed.', 'Math.max(value, 0) turns negatives into 0.', 'An if (flowers[m] > 0) line does the same.', 'Greedy choice: keep only what helps.'),
      N(10, 'Keeps the larger of best and this garden\'s total.', 'The answer is the best garden over all valid end pairs.', 'Math.max returns the bigger number.', 'An if (sum > best) assignment does the same.', 'Updating a running maximum.'),
      N(14, 'Returns the best total.', 'Every pair of equal ends has been tried.', 'The input guarantees at least one pair, so best is a real total.', 'Returning the ends too would need them stored with best.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n²/2 pairs, and an equal pair sums up to n middle flowers; only a few numbers are kept.' },
  },
  optimal: {
    name: 'One pass: running sum of positives and first sighting per value',
    idea: 'Keep pos, the sum of the positive values seen so far. For each value remember pos just after its first sighting. When the value shows up again at j, the positive flowers strictly between are pos now minus the remembered pos, so the garden is worth 2·value plus that. Using the first sighting is always best, because the middle can only gain.',
    watch: ['j', 'v', 'first', 'pos', 'best'],
    listing: `function solve({ flowers }) {
  const first = new Map();
  let pos = 0;
  let best = -Infinity;
  for (let j = 0; j < flowers.length; j++) {
    const v = flowers[j];
    if (first.has(v)) {
      best = Math.max(best, 2 * v + pos - first.get(v));
    } else {
      first.set(v, pos + Math.max(v, 0));
    }
    pos += Math.max(v, 0);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts an empty map first from a beauty value to a prefix total.', 'For each value it stores the positive sum up to and including its first sighting.', 'A Map keyed by the beauty value.', 'Storing the first index plus a prefix array works too, with one more array.', 'Remembering the earliest occurrence of each key.'),
      N(3, 'Starts pos, the sum of positive values seen so far, at zero.', 'The kept middle of a garden is exactly its positive flowers, so their running sum is what matters.', 'Grows by max(value, 0) after each flower.', 'A full prefix-sum array would also work, using O(n) memory.', 'A running prefix sum of a filtered value.'),
      N(4, 'Starts best at minus infinity.', 'Valid gardens can be negative, so 0 is not a safe start.', 'The input always has a repeated value, so it gets replaced.', 'Starting at 0 would report 0 when every garden is negative.', 'A running maximum that allows negative answers.'),
      N(5, 'Takes the next flower j as a possible right end.', 'Each flower may close a garden that opened at an earlier equal flower.', 'j runs over every index once.', 'Two passes (first, then last occurrences) also work.', 'A single left-to-right scan with a map.'),
      N(6, 'Reads the beauty v of flower j.', 'It is both the lookup key and part of the total.', 'A plain read of flowers[j].', 'Writing flowers[j] each time is longer.', 'Naming the current value.'),
      N(7, 'Checks whether v was seen before.', 'Only then can flower j close a valid garden.', 'Map.has is an O(1) lookup.', 'Using get and checking undefined does the same.', 'Pairing the current item with an earlier match.'),
      N(8, 'Scores the garden from the first v to here and keeps the best.', 'Both ends count, plus every positive flower strictly between them.', 'pos − first.get(v) is the positive sum strictly between; 2·v adds the two ends.', 'Pairing with the latest earlier v instead could miss positive flowers before it.', 'Range sum from two prefix totals, then a running maximum.'),
      N(10, 'Remembers v\'s first sighting: pos including this flower.', 'Later equal flowers subtract it to get only the flowers strictly between.', 'Adds max(v, 0) so the left end itself is not counted again as a middle flower.', 'Storing pos without v would count a positive left end twice.', 'Recording the first occurrence of a key.'),
      N(12, 'Adds this flower to pos if it is positive.', 'It may be a middle flower of a garden that closes later.', 'Math.max(v, 0) skips negatives.', 'An if (v > 0) pos += v line is the same.', 'Advancing a filtered running sum.'),
      N(14, 'Returns the best total.', 'Every flower was tried as a right end against the best left end for its value.', 'The input guarantees a repeated value, so best is real.', 'Returning the ends would need them stored with best.', 'The end of a one-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with O(1) map operations per flower; the map holds at most one entry per distinct value.' },
  },
  teaching: {
    statement: 'A row of flowers has beauty values, which may be negative. You may remove any flowers you like (possibly none). The flowers left form a valid garden if there are at least two of them and the first and last have the same beauty. Return the largest possible total beauty of a valid garden. The input always allows at least one.',
    inputFormat: 'flowers: whole numbers (beauty values, possibly negative), separated by commas.',
    outputFormat: 'One number: the largest total beauty of a valid garden; it can be negative.',
    intuition: 'Once the two end flowers are chosen, the middle is easy: keep every positive flower and drop every negative one. For a given value, the widest pair (first and last occurrence) holds the most positives, so remember the first occurrence and a running sum of positives.',
    bruteForce: 'Try every pair of equal ends and sum the positive flowers between them: O(n³) time (O(n²) with prefix sums), O(1) memory.',
    optimal: 'One pass with a running sum of positives and a map from value to the sum at its first sighting: O(n) time, O(n) memory.',
    edgeCases: ['Both ends negative and nothing positive between → the answer is negative (2·value).', 'The ends stay even when negative; only middle flowers are optional.', 'Exactly two flowers with the same value → their sum.', 'A value seen three times: the outer pair beats the inner ones.'],
    mistakes: ['Starting best at 0, which is wrong when every garden is negative.', 'Dropping a negative end flower as if it were a middle flower.', 'Counting the left end twice when it is positive (prefix taken before instead of after it).'],
    hints: ['Once you fix the two ends, which middle flowers should stay?', 'For one beauty value appearing several times, which pair of its copies is best?'],
    interview: 'Clarify that the garden is a sub-sequence (removals keep order) and that ends are required. Say the greedy middle rule, then the prefix-of-positives trick, then the first-occurrence map for O(n).',
  },
  examples: [
    { name: 'Wide pair with mixed middle', raw: { flowers: '3, -4, 6, 3, -1, 2, 3, -5' }, why: 'The best garden runs from the first 3 to the last 3, dropping -4 and -1: 3 + 6 + 3 + 2 + 3 = 17.' },
    { name: 'Only negative gardens', raw: { flowers: '-2, -7, -2' }, why: 'The ends must stay: -2 + -2 = -4, and -7 is removed. The answer is negative.' },
    { name: 'Two flowers', raw: { flowers: '5, 5' }, why: 'The smallest valid input: the whole row is the garden, 10.' },
    { name: 'Inner pair beats a negative outer pair', raw: { flowers: '-3, 4, -6, 8, 4, -3' }, why: 'The 4…4 garden (4 + 8 + 4 = 16) beats -3…-3 (-3 + 4 + 8 + 4 - 3 = 10).' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.5 ? 3 : LIM;
    const flowers = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    const a = randInt(rand, 0, n - 1);
    let b = randInt(rand, 0, n - 1);
    if (b === a) b = (a + 1) % n;
    flowers[b] = flowers[a] ?? 0;
    return { flowers: flowers.join(', ') };
  },
});
