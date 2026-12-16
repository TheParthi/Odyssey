import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 14;

const header = solveNote(
  'returns how many ways a "w", then an "o", then another "w" can be picked from s in that order, where each "w" is two neighbouring v letters',
  's (a string of the letters v and o only)',
  'A plain function is enough; the answer is one count.',
  'Counting patterns hidden in a stream, such as a symbol flanked by a marker on both sides.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const wonderValue = problem<In, number>({
  id: 'wonder-value',
  title: 'Wonder Value',
  source: restCredit(1122, 'Wonder Value', [tufPage('wonder-value', 'Wonder Value')]),
  family: 'string',
  catalogueIds: ['t1122'],
  fields: [{ name: 's', label: 'String s', hint: `1 to ${String(MAX)} letters, each a lowercase v or o.` }],
  limits: `s has 1–${String(MAX)} letters, only v and o. (The original allows up to 1,000,000 letters and a 64-bit answer; a short string keeps every pair visible.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX, alphabet: /^[vo]+$/, describe: 'the lowercase letters v and o' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const wCount = (t: string): number => (t.match(/(?=vv)/g) ?? []).length;
    let sum = 0;
    [...s].forEach((ch, j) => {
      if (ch === 'o') sum += wCount(s.slice(0, j)) * wCount(s.slice(j + 1));
    });
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    const j = at(v['j']);
    const i = at(v['i']);
    const pair = i === null ? [] : j === null ? [i - 1, i] : [i, i + 1];
    const hot = pair.filter((k) => k >= 0 && k < input.s.length);
    return textViz([{ label: 's', text: input.s, hot, done: j === null ? [] : [j] }], 'letters of s; the pair being checked is lit');
  },
  brute: {
    name: 'For each o, count the w pairs on each side',
    idea: 'Every wow uses exactly one o in the middle. For each o, scan everything to its left and count the places where two neighbouring v letters sit, do the same to its right, and multiply: each left w can team up with each right w.',
    watch: ['j', 'i', 'left', 'right', 'total'],
    listing: `function solve({ s }) {
  let total = 0;
  for (let j = 0; j < s.length; j++) {
    if (s[j] !== 'o') continue;
    let left = 0;
    for (let i = 0; i + 1 < j; i++) {
      if (s[i] === 'v' && s[i + 1] === 'v') left++;
    }
    let right = 0;
    for (let i = j + 1; i + 1 < s.length; i++) {
      if (s[i] === 'v' && s[i + 1] === 'v') right++;
    }
    total += left * right;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the running count of wow picks at zero.', 'Each o adds its own share to this total, so it must begin empty.', 'A plain number; JavaScript numbers hold the small answers here exactly.', 'The original needs a 64-bit integer because the count grows like n cubed.', 'Any problem that sums a contribution from each position.'),
      N(3, 'Walks over every index j as a possible middle letter.', 'The middle of a wow must be an o, and every o may be that middle.', 'j runs from 0 to the last index of s, one step at a time.', 'Collecting the o indices first would skip v letters but adds a list.', 'Fixing the middle element of a three-part pattern.'),
      N(4, 'Skips position j when it is not an o.', 'A v cannot be the middle of a wow, so it contributes nothing here.', 'continue jumps straight to the next j without counting anything.', 'Wrapping the rest of the body in an if block works the same way.', 'Filtering positions before doing expensive work on them.'),
      N(5, 'Starts the count of w pairs to the left of this o.', 'The number of left choices is one of the two factors for this o.', 'A fresh counter for every o, reset to zero.', 'Reusing a counter from the previous o would need careful updating.', 'Recounting from scratch, the simplest correct approach.'),
      N(6, 'Tries every start i of a two-letter pair that ends before j.', 'A left w must lie wholly before the o, so its second letter is at most j - 1.', 'The condition i + 1 < j keeps both letters of the pair left of j.', 'Using i < j would let a pair overlap the o itself, which is wrong.', 'Sliding a two-letter window over a prefix.'),
      N(7, 'Counts the pair when both neighbouring letters are v.', 'Two adjacent v letters form one w, and overlapping pairs count separately.', 'Both tests must hold; the counter grows by one when they do.', 'Counting runs of v and adding run length minus one gives the same total.', 'Counting occurrences of a fixed two-letter pattern.'),
      N(9, 'Starts the count of w pairs to the right of this o.', 'The number of right choices is the other factor for this o.', 'A fresh counter, reset to zero for every o.', 'It could be derived from a total of all pairs, which the faster way does.', 'Recounting a suffix from scratch.'),
      N(10, 'Tries every start i of a pair that begins after j.', 'A right w must lie wholly after the o, so its first letter is at j + 1 or later.', 'i starts at j + 1 and stops while i + 1 is still inside s.', 'Starting at j would include the o itself, which can never be part of a w.', 'Sliding a two-letter window over a suffix.'),
      N(11, 'Counts the pair when both neighbouring letters are v.', 'Each such pair is one way to choose the right w for this o.', 'Same test as on the left side, on the suffix.', 'A shared helper could count both sides, but inline keeps every step visible.', 'Counting occurrences of a fixed two-letter pattern.'),
      N(13, 'Adds left times right to the total.', 'Any left w can pair with any right w around this o, so the choices multiply.', 'The product is added to the running total for all o letters.', 'Adding left + right would count single sides, not whole wow patterns.', 'The multiplication rule for independent choices.'),
      N(15, 'Returns the total number of wow picks.', 'Every possible middle o has added its share, so the total is complete.', 'The running sum is returned unchanged.', 'Returning a list of the picks would be far larger than the count.', 'The end of a sum-of-contributions loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of up to n letters that is an o, both sides are rescanned, about n steps each; only counters are stored.' },
  },
  optimal: {
    name: 'Count all w pairs once, then sweep',
    idea: 'First count every w pair in the whole string. Then sweep left to right keeping how many w pairs have been completed so far; at an o, the pairs seen are its left choices and the rest of the total are its right choices, because an o breaks any pair.',
    watch: ['i', 'all', 'seen', 'total'],
    listing: `function solve({ s }) {
  let all = 0;
  for (let i = 1; i < s.length; i++) {
    if (s[i] === 'v' && s[i - 1] === 'v') all++;
  }
  let seen = 0;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === 'o') {
      total += seen * (all - seen);
    } else if (i > 0 && s[i - 1] === 'v') {
      seen++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of every w pair in s at zero.', 'Knowing the whole total lets each o find its right side by subtraction.', 'A single counter, filled by the first pass.', 'A full suffix-count array also works but stores n numbers.', 'A first pass that gathers a global total.'),
      N(3, 'Walks i over every letter that has a left neighbour.', 'A pair ending at i needs index i - 1, so i starts at 1.', 'i runs from 1 to the last index.', 'Indexing pairs by their start instead works if the bound is adjusted.', 'Scanning adjacent pairs of a string.'),
      N(4, 'Counts the pair ending at i when both letters are v.', 'Each such pair is one w somewhere in the string.', 'Both letters are compared with v; all grows by one when they match.', 'A regular expression with a lookahead can count overlapping pairs too.', 'Counting a two-letter pattern, overlaps included.'),
      N(6, 'Starts the number of completed w pairs so far at zero.', 'At each o, this is exactly how many w pairs lie to its left.', 'It grows during the second sweep whenever a pair ends.', 'A prefix array would store this for every index; one counter is enough.', 'A running prefix count during a sweep.'),
      N(7, 'Starts the running answer at zero.', 'Each o adds its own left times right share to it.', 'A plain number; each o adds to it.', 'The original needs a 64-bit type because the answer can be huge.', 'Summing per-position contributions.'),
      N(8, 'Sweeps i over every letter of s from left to right.', 'Letters are met in order, so seen is always the count before i.', 'One pass from index 0 to the last.', 'A right-to-left sweep with suffix counts works just as well.', 'The single sweep of a prefix-count method.'),
      N(9, 'Checks whether the letter at i is an o.', 'Only an o is a possible middle of a wow, so only it adds to the answer.', 'A direct comparison with the letter o.', 'The v case is handled by the else-if branch below.', 'Branching on the kind of element met in a sweep.'),
      N(10, 'Adds seen times (all - seen) to the answer.', 'seen pairs lie left of this o; since an o splits pairs, the other all - seen lie to its right.', 'One multiplication and one addition, no rescanning.', 'Keeping a separate right counter that shrinks also works.', 'Using a total minus a prefix to get a suffix count.'),
      N(11, 'When the letter is a v whose left neighbour is also v, a pair has just ended.', 'That pair is now fully left of every later o.', 'The i > 0 test stops the code from reading before the start of s.', 'Comparing with s[i + 1] instead would count a pair one step early.', 'Updating a prefix count at the moment an item completes.'),
      N(12, 'Counts the newly completed w pair in seen.', 'Every later o can use it as a left w.', 'seen grows by one.', 'Adding to a prefix array entry would do the same with more memory.', 'Advancing a running prefix count.'),
      N(15, 'Returns the total number of wow picks.', 'Every o has added its share in the single sweep.', 'The running sum is returned unchanged.', 'A modulo would be needed only if the problem asked for one; it does not.', 'The end of a prefix-count sweep.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two straight passes over the string, each doing constant work per letter; only three counters are kept.' },
  },
  teaching: {
    statement: 'A string s uses only the letters v and o. Two v letters standing next to each other can be read as one w. Count how many ways you can choose a w, then a later o, then a later w (the three parts in this order, not necessarily touching, and the two w pairs using different letters). Return that count.',
    inputFormat: 's: a string made only of lowercase v and o letters.',
    outputFormat: 'One whole number: the number of w, o, w choices.',
    intuition: 'Fix the o in the middle. The left w can be any neighbouring vv pair before it, the right w any vv pair after it, and the two choices are independent, so the o contributes left × right. Adding this over every o gives the answer.',
    bruteForce: 'For every o, rescan the left part and the right part to count vv pairs, then multiply. O(n²) time, O(1) memory.',
    optimal: 'Count all vv pairs once. Sweep left to right with a counter of pairs already completed; at an o, add seen × (all - seen). O(n) time, O(1) memory.',
    edgeCases: ['No o at all → nothing can be the middle, so the answer is 0.', 'An o with only one v on a side → no vv pair there, so that o adds 0.', 'A run of k v letters holds k - 1 overlapping w pairs, all counted.', 'A single-letter string → the answer is 0.'],
    mistakes: ['Counting non-overlapping pairs only, so vvv gives 1 instead of 2.', 'Counting a pair that straddles the o, or including the o in a pair.', 'Using a 32-bit integer in a typed language: with a million letters the count overflows.'],
    hints: ['Which letter must sit in the middle of every wow?', 'For a fixed o, are the choices on its left independent of those on its right?', 'Could one total count of vv pairs tell you how many lie to the right of a given o?'],
    interview: 'Clarify that overlapping vv pairs count separately and that the parts need not touch. Start with the per-o rescan, then show the total-minus-prefix sweep, and mention that the answer needs 64-bit storage at full size.',
  },
  examples: [
    { name: 'Two middles, uneven sides', raw: { s: 'vvovvvovv' }, why: 'Both o letters contribute (1 × 3 and 3 × 1), and the run of three v letters holds two overlapping pairs.' },
    { name: 'No o at all', raw: { s: 'vvvv' }, why: 'Edge case: plenty of w pairs but no middle, so the answer is 0.' },
    { name: 'A lonely v on the left', raw: { s: 'vovvo' }, why: 'Edge case: one v cannot form a w, so neither o can be the middle of anything.' },
    { name: 'Long runs either side', raw: { s: 'vvvvovvvvv' }, why: 'Three pairs on the left times four on the right: 12 choices from one o.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const pO = rand() < 0.3 ? 0.15 : 0.35;
    const s = Array.from({ length: n }, () => (rand() < pO ? 'o' : 'v')).join('');
    return { s };
  },
});
