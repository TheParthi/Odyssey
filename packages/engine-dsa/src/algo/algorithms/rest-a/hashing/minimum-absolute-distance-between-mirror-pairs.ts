import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the smallest gap j - i over pairs i < j where reversing the digits of nums[i] gives nums[j], or -1 if there is no such pair',
  'nums (the values)',
  'A plain function plus a small digit-reversing helper; nothing here needs a class.',
  'Matching codes that were written back to front, such as order numbers typed in reverse.',
);

const revNotes = (start: number) => [
  N(start, 'Declares rev, which reverses the decimal digits of x.', 'The pair rule compares a reversed value with another value.', 'It peels digits off the right of x and pushes them onto the right of r.', 'Reversing through a string works too; arithmetic avoids building text.', 'Any digit manipulation: palindromes, reversed codes.'),
  N(start + 1, 'Starts the reversed number r at 0.', 'No digit has been moved across yet.', 'Each loop pass appends one digit to r.', 'Starting with the last digit would need a special first step.', 'An accumulator that builds a number digit by digit.'),
  N(start + 2, 'Keeps going while x still has digits.', 'When x reaches 0 every digit has been moved to r.', 'Each pass removes one digit, so there are as many passes as digits.', 'Counting the digits first is not needed.', 'Digit loops on positive whole numbers.'),
  N(start + 3, 'Moves the last digit of x onto the end of r.', 'Reading digits from the right and writing them on the right reverses them.', 'x % 10 is the last digit; r * 10 makes room for it.', 'Trailing zeros of x become leading zeros of r and vanish, as the rule wants.', 'Building a number from its digits.'),
  N(start + 4, 'Drops the last digit of x.', 'That digit has already been moved to r.', 'Math.floor(x / 10) removes it.', 'A string slice would also drop it but changes the type.', 'Peeling digits off a number.'),
  N(start + 6, 'Returns the reversed number.', 'The caller compares it with other values.', 'r holds the digits of x in reverse, with leading zeros gone.', 'Returning a string would make 021 and 21 compare differently.', 'Ending a digit-building loop.'),
];

const REV = `function rev(x) {
  let r = 0;
  while (x > 0) {
    r = r * 10 + (x % 10);
    x = Math.floor(x / 10);
  }
  return r;
}`;

export const minimumAbsoluteDistanceBetweenMirrorPairs = problem<In, number>({
  id: 'minimum-absolute-distance-between-mirror-pairs',
  title: 'Minimum Absolute Distance Between Mirror Pairs',
  source: restCredit(1311, 'Minimum Absolute Distance Between Mirror Pairs', [
    tufPage('minimum-absolute-distance-between-mirror-pairs', 'Minimum Absolute Distance Between Mirror Pairs'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1311'],
  fields: [{ name: 'nums', label: 'Values', hint: 'Whole numbers from 1 to 999, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 values, each 1–999. (The original allows 100,000 values up to 10^9; short values keep the digit reversal readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 999 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const flip = (v: number): number => Number(String(v).split('').reverse().join(''));
    for (let gap = 1; gap < nums.length; gap++) {
      for (let s = 0; s + gap < nums.length; s++) {
        if (flip(nums[s] ?? 0) === nums[s + gap]) return gap;
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Check every later value',
    idea: 'For each i, reverse nums[i] and walk right until a value equals it. The first match is the closest partner for that i; keep the smallest gap over all i. Two nested loops make this O(n²).',
    watch: ['best', 'i', 'target', 'j', 'x', 'r'],
    listing: `function solve({ nums }) {
  let best = -1;
  for (let i = 0; i < nums.length; i++) {
    const target = rev(nums[i]);
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] === target) {
        if (best === -1 || j - i < best) {
          best = j - i;
        }
        break;
      }
    }
  }
  return best;
}
${REV}`,
    notes: [
      header,
      N(2, 'Starts best at -1, the answer when there is no mirror pair.', 'If no pair is ever found, -1 is returned unchanged.', 'Any real gap is at least 1 and replaces it.', 'Infinity would need converting back to -1 at the end.', 'A running minimum with a "none yet" marker.'),
      N(3, 'Picks the left index i of the pair.', 'The rule reverses the earlier value of the pair, so i is the one reversed.', 'i runs over every index once.', 'Looping over j first would need the reverse lookup the other way.', 'The outer loop of an all-pairs search.'),
      N(4, 'Reverses nums[i] to get the value its partner must have.', 'A mirror partner of i is a later value equal to rev(nums[i]).', 'rev is computed once per i instead of once per pair.', 'Reversing inside the inner loop would repeat the same work.', 'Hoisting work that does not change in the inner loop.'),
      N(5, 'Walks right from i to look for the partner j.', 'j must come after i.', 'j runs from i + 1 to the last index.', 'Starting at 0 would also try pairs in the wrong order.', 'Searching to the right of a fixed index.'),
      N(6, 'Checks whether nums[j] is the reversed value.', 'That makes (i, j) a mirror pair.', 'A strict number comparison.', 'Comparing reversed strings would treat 021 and 21 as different.', 'Testing a candidate partner.'),
      N(7, 'Checks whether this gap beats the best so far.', 'Only a smaller gap improves the answer.', 'best === -1 means nothing was found yet.', 'Math.min would need Infinity as the start value.', 'Updating a minimum that starts as "none".'),
      N(8, 'Records the gap j - i as the new best.', 'It is the closest mirror pair seen so far.', 'j > i, so j - i is already the absolute distance.', 'Storing i and j as well would let us print the pair.', 'Keeping the best candidate.'),
      N(10, 'Stops searching for this i.', 'Later matches for the same i are farther away, never better.', 'break leaves the inner loop.', 'Not breaking gives the same answer with more steps.', 'Cutting a search at the first (closest) hit.'),
      N(14, 'Returns the smallest gap, or -1.', 'Every i has been paired with its closest partner, if any.', 'best stays -1 when no pair exists.', 'Returning the pair would answer a different question.', 'The end of an exhaustive search.'),
      ...revNotes(16),
    ],
    complexity: { time: 'O(n² + n·d)', space: 'O(1)', reason: 'About n²/2 pairs are compared, plus one d-digit reversal for each of the n values; only a few numbers are stored.' },
  },
  optimal: {
    name: 'One pass with a map of wanted values',
    idea: 'Scan left to right. After passing index i, remember "the value rev(nums[i]) is wanted, last offered at i" in a map. When a later nums[j] is a wanted value, the closest earlier partner is the latest index stored for it, so the gap is j minus that index. Each value is reversed once and looked up once.',
    watch: ['want', 'best', 'j', 'd', 'x', 'r'],
    pic(v, input) {
      const want = v['want'] instanceof Map ? (v['want'] as Map<number, number>) : new Map<number, number>();
      const j = typeof v['j'] === 'number' && v['j'] < input.nums.length ? v['j'] : null;
      const hot = j === null ? null : S(input.nums[j]);
      return hashViz(input.nums, want, j, hot, j === null ? null : want.has(input.nums[j] ?? -1));
    },
    listing: `function solve({ nums }) {
  const want = new Map();
  let best = -1;
  for (let j = 0; j < nums.length; j++) {
    if (want.has(nums[j])) {
      const d = j - want.get(nums[j]);
      if (best === -1 || d < best) {
        best = d;
      }
    }
    want.set(rev(nums[j]), j);
  }
  return best;
}
${REV}`,
    notes: [
      header,
      N(2, 'Opens a map from a wanted value to the latest index that wants it.', 'A later value equal to a key is a mirror partner of that index.', 'Keys are reversed values, map values are indices.', 'Keeping every index per key is unnecessary: the latest one is always closest.', 'Remembering the past for pair searches in one pass.'),
      N(3, 'Starts best at -1, the answer when there is no mirror pair.', 'If no lookup ever succeeds, -1 is returned unchanged.', 'Any real gap is at least 1 and replaces it.', 'Infinity would need converting back to -1 at the end.', 'A running minimum with a "none yet" marker.'),
      N(4, 'Takes each index j in turn as the right end of a pair.', 'Every earlier index has already left its wanted value in the map.', 'j runs from 0 to the last index, once.', 'A second inner loop would bring back O(n²).', 'A one-pass scan with a lookup table.'),
      N(5, 'Checks whether some earlier value wants nums[j].', 'That means an earlier i has rev(nums[i]) equal to nums[j].', 'Map.has answers in constant time on average.', 'Scanning back through the earlier values would cost O(n).', 'Replacing a search with a lookup.'),
      N(6, 'Measures the gap to the closest earlier partner.', 'The map holds the latest such index, which is the nearest.', 'd = j - (stored index).', 'Storing the first index instead would give the farthest partner.', 'Distances to the most recent occurrence.'),
      N(7, 'Checks whether this gap beats the best so far.', 'Only a smaller gap improves the answer.', 'best === -1 means nothing was found yet.', 'Math.min would need Infinity as the start value.', 'Updating a minimum that starts as "none".'),
      N(8, 'Records d as the new best gap.', 'It is the closest mirror pair seen so far.', 'A plain assignment over the old best.', 'Keeping the pair\'s indices would let us print it.', 'Keeping the best candidate.'),
      N(11, 'Registers the value that nums[j] wants, with index j.', 'Later indices will look this value up; j is now the latest index wanting it.', 'set overwrites an older index for the same key, keeping the closest one.', 'Storing nums[j] itself and reversing at lookup time would test the wrong direction.', 'Updating a table after it has been read for the current item.'),
      N(13, 'Returns the smallest gap, or -1.', 'Every j has been matched with its closest earlier partner, if any.', 'best stays -1 when no lookup ever succeeded.', 'Returning the pair would answer a different question.', 'The end of a one-pass search.'),
      ...revNotes(15),
    ],
    complexity: { time: 'O(n·d)', space: 'O(n)', reason: 'One pass over n values; each is reversed once in d digit steps (d ≤ 10 for the original limits) and used in constant-time map operations; the map holds up to n keys.' },
  },
  teaching: {
    statement: 'Given a list of positive whole numbers, a mirror pair is two positions i < j where writing nums[i] backwards (dropping any zeros that end up in front) gives exactly nums[j]. Return the smallest distance j - i over all mirror pairs, or -1 if there are none.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One number: the smallest distance between the positions of a mirror pair, or -1.',
    intuition: 'For a fixed right end j, the best partner is the closest earlier i whose reversed value is nums[j]. So while scanning, keep a map from "reversed value" to "latest index that produced it" and look nums[j] up in it before adding j\'s own reversed value.',
    bruteForce: 'Reverse each nums[i] and walk right to its first equal value; keep the smallest gap: O(n²) comparisons.',
    optimal: 'One left-to-right pass with a map from rev(nums[i]) to the latest i. Each j looks up nums[j], then stores rev(nums[j]) → j: O(n·d) time for d-digit values, O(n) memory.',
    edgeCases: ['A single value → no pair is possible: -1.', 'Direction matters: 70 then 7 is a pair (reverse of 70 is 7), but 7 then 70 is not.', 'Palindromes such as 11 or 5 pair with a later copy of themselves.', 'Trailing zeros vanish when reversed: 120 reverses to 21.'],
    mistakes: ['Reversing nums[j] instead of nums[i], which tests the pair in the wrong direction.', 'Reversing through strings and comparing text, so 021 does not equal 21.', 'Storing the first index for each wanted value instead of the latest, which gives the farthest partner.'],
    hints: ['For a fixed j, which earlier index would give the smallest gap?', 'What should you remember about index i so that a later j can find it instantly?'],
    interview: 'Clarify which side gets reversed and how zeros are handled. Give the O(n²) scan, then the one-pass map of reversed value → latest index; note that overwriting keeps the nearest partner, and that the order (look up, then store) stops an index pairing with itself.',
  },
  examples: [
    { name: 'Two pairs, same gap', raw: { nums: '52, 70, 9, 25, 7' }, why: '52 → 25 and 70 → 7 both have gap 3; the second does not beat the first. Answer 3.' },
    { name: 'Order matters', raw: { nums: '8, 80, 13' }, why: '80 reversed is 8, but the 8 comes before it, so it is not a pair. Answer -1.' },
    { name: 'One value', raw: { nums: '9' }, why: 'The smallest input: no pair exists, so -1.' },
    { name: 'Palindromes and repeats', raw: { nums: '12, 11, 12, 21, 11' }, why: 'The second 12 is closer to 21 than the first (gap 1); 11 pairs with the later 11 (gap 3). Answer 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const pool: number[] = [1, 3, 7, 11, 12, 21, 30, 13, 31, 100, 45, 54, 120, 202, 70, 5];
    const nums = Array.from({ length: n }, (): number => (rand() < 0.8 ? pool[randInt(rand, 0, pool.length - 1)] ?? 1 : randInt(rand, 1, 999)));
    return { nums: nums.join(', ') };
  },
});
