import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Pair = [number, number];

interface In {
  readonly pairs: Pair[];
}

const MAX_PAIRS = 10;
const HI = 1_000_000;
const INT = /^\d+$/;

const header = solveNote(
  'returns, in input order, every pair whose reversed copy appeared earlier in the list',
  'pairs, a list of [a, b] number pairs',
  'A plain function fits: one list of pairs goes in and one list of pairs comes out.',
  'Finding mutual relations: two people who follow each other, two cities with flights both ways.',
);

function parsePairs(raw: string | undefined): Parsed<Pair[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('pairs', 'Enter at least one pair as "a b", one pair per line or separated by semicolons.');
  if (lines.length > MAX_PAIRS) return err('pairs', `${S(lines.length)} pairs is over the limit of ${S(MAX_PAIRS)}.`);
  const out: Pair[] = [];
  const keys = new Set<string>();
  for (const [k, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Pair ${S(k + 1)} ("${line}")`;
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('pairs', `${at} should be two whole numbers: a b.`);
    const [a, b] = t.map(Number) as Pair;
    if (a > HI || b > HI) return err('pairs', `${at}: numbers run from 0 to ${S(HI)}.`);
    const key = `${S(a)} ${S(b)}`;
    if (keys.has(key)) return err('pairs', `${at} repeats an earlier pair; every pair must be different.`);
    keys.add(key);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const tone = input.pairs.map((_, k) => (k === j || k === i ? ('on' as const) : k < j ? ('done' as const) : ('plain' as const)));
  return gridViz([input.pairs.map((p) => S(p[0])), input.pairs.map((p) => S(p[1]))], {
    tones: [tone, tone],
    rowLabels: ['first', 'second'],
    colLabels: input.pairs.map((_, k) => S(k)),
    depsLabel: 'one column per pair; lit: the pair(s) being compared, shaded: pairs already passed',
  });
}

export const findAllSymmetricPairs = problem<In, Pair[]>({
  id: 'find-all-symmetric-pairs',
  title: 'Find All Symmetric Pairs',
  source: restCredit(928, 'Find All Symmetric Pairs', [tufPage('find-all-symmetric-pairs', 'Find All Symmetric Pairs')]),
  family: 'hashing',
  catalogueIds: ['t0928'],
  fields: [{ name: 'pairs', label: 'Pairs', hint: `1 to ${S(MAX_PAIRS)} pairs as "a b", one per line or separated by semicolons. Numbers 0 to ${S(HI)}; no pair may repeat.` }],
  limits: `1–${S(MAX_PAIRS)} different pairs, numbers 0 to ${S(HI)}. (The original allows 100,000 pairs; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const p = parsePairs(raw['pairs']);
    if (!p.ok) return p;
    return { ok: true, input: { pairs: p.input } };
  },
  oracle({ pairs }) {
    const texts = pairs.map((p) => JSON.stringify(p));
    return pairs.filter((p, k) => {
      const at = texts.indexOf(JSON.stringify([p[1], p[0]]));
      return at !== -1 && at < k;
    });
  },
  format: (o) => `[${o.map((p) => `[${S(p[0])}, ${S(p[1])}]`).join(', ')}]`,
  pic,
  brute: {
    name: 'Look back through every earlier pair',
    idea: 'For each pair, compare it with every pair before it; if one of them is its exact reverse, report the current pair. Reporting the later pair of each mirror couple means every couple is reported once. n pairs give about n²/2 comparisons.',
    watch: ['result', 'j', 'i'],
    listing: `function solve({ pairs }) {
  const result = [];
  for (let j = 0; j < pairs.length; j++) {
    for (let i = 0; i < j; i++) {
      if (pairs[i][0] === pairs[j][1] && pairs[i][1] === pairs[j][0]) {
        result.push(pairs[j]);
        break;
      }
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates the list of symmetric pairs to report.', 'Pairs are added in the order their mirror is completed.', 'An empty array; push adds to the end.', 'Collecting indices instead would need a second pass to build the pairs.', 'Collecting results in a defined order.'),
      N(3, 'Picks the pair j that might complete a mirror couple.', 'A couple is reported when its later member is reached.', 'j runs over every index from 0 to the last.', 'Reporting the earlier member instead needs a look ahead, not back.', 'The outer loop of an all-pairs comparison.'),
      N(4, 'Picks an earlier pair i to compare with.', 'Only pairs before j are checked, so each couple is seen once.', 'i runs from 0 up to j - 1.', 'Letting i run over all indices would report each couple twice.', 'Enumerating unordered pairs of items.'),
      N(5, 'Checks whether pair i is pair j reversed.', 'Symmetric means the first of one is the second of the other and vice versa.', 'Two equalities joined by &&; the second is skipped if the first fails.', 'Comparing a joined text key works too but builds strings.', 'Matching two records field against field.'),
      N(6, 'Reports pair j as symmetric.', 'Its mirror appeared earlier, and j is the later of the two.', 'push appends the pair to result.', 'Pushing pair i would report the earlier member instead; either is consistent.', 'Recording a match.'),
      N(7, 'Stops looking back for this pair.', 'Pairs are all different, so j has at most one mirror.', 'break leaves only the inner loop.', 'Without break the answer is the same, only slower.', 'Ending a search at the first hit.'),
      N(11, 'Returns the symmetric pairs in the order they were completed.', 'Every pair has been compared with every earlier one.', 'result may be empty.', 'Sorting the output would give a different but also fixed order.', 'The end of an all-pairs search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The nested loops make about n²/2 comparisons; apart from the output only two indices are kept.' },
  },
  optimal: {
    name: 'Remember each pair in a set, look up its reverse',
    idea: 'Walk the pairs once. For pair [a, b], ask a set whether [b, a] has already been seen; if yes, report [a, b]. Then add [a, b] to the set. Each lookup is constant time, so the whole list is handled in one pass.',
    watch: ['seen', 'result', 'j', 'a', 'b'],
    listing: `function solve({ pairs }) {
  const seen = new Set();
  const result = [];
  for (let j = 0; j < pairs.length; j++) {
    const [a, b] = pairs[j];
    if (seen.has(b + ',' + a)) {
      result.push(pairs[j]);
    }
    seen.add(a + ',' + b);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set of the pairs met so far.', 'Looking up "has the reverse appeared?" must be fast.', 'Pairs are stored as text keys like "3,8", because a set compares arrays by identity.', 'A Map from first number to a set of seconds avoids building strings.', 'Remembering seen items for constant-time lookup.'),
      N(3, 'Creates the list of symmetric pairs to report.', 'They are reported in the order their mirror is completed.', 'An empty array; push adds to the end.', 'Storing indices instead would need a second pass.', 'Collecting results in a defined order.'),
      N(4, 'Takes pair j in input order.', 'Each pair is checked against all pairs before it, through the set.', 'j runs from 0 to the last index.', 'for...of would work but the index helps the picture.', 'The single pass of a seen-set scan.'),
      N(5, 'Unpacks pair j into a and b.', 'The reverse to look for is [b, a].', 'Array destructuring takes the two numbers.', 'Reading pairs[j][0] and pairs[j][1] each time is noisier.', 'Naming the fields of a small record.'),
      N(6, 'Checks whether the reverse pair has been seen already.', 'If [b, a] came earlier, [a, b] completes a mirror couple.', 'Builds the key "b,a" and asks the set; constant time.', 'Scanning earlier pairs directly is the O(n²) brute force.', 'Looking up a complement in a seen-set.'),
      N(7, 'Reports pair j as symmetric.', 'It is the later member of its couple, so the couple is reported once.', 'push appends the pair.', 'Reporting [b, a] instead reports the earlier member; both are consistent.', 'Recording a match.'),
      N(9, 'Adds this pair to the set.', 'A later reverse of it must be able to find it.', 'The key "a,b" goes in after the check, so a pair never matches itself.', 'Adding before the check would make [x, x] match itself.', 'Updating a seen-set after the lookup.'),
      N(11, 'Returns the symmetric pairs in completion order.', 'Every pair has been checked once.', 'result may be empty.', 'Sorting the output would give another fixed order.', 'The end of a one-pass seen-set scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with a constant-time set lookup and insert per pair; the set holds up to n keys.' },
  },
  teaching: {
    statement: 'You are given a list of different pairs of numbers. Two pairs form a symmetric couple when one is the other reversed, like [3, 8] and [8, 3]. Report each couple once, by listing its later pair, in the order those later pairs appear. A pair such as [5, 5] has no different pair as its mirror, so it is never reported.',
    inputFormat: 'pairs: a list of [a, b] pairs of whole numbers, written as "a b" per line or separated by semicolons; no pair repeats.',
    outputFormat: 'The list of reported pairs, each the later member of a symmetric couple, in input order ([] when there are none).',
    intuition: 'For every pair, the only question is whether its reverse has already shown up. A set of the pairs seen so far answers that instantly, so one pass is enough.',
    bruteForce: 'Compare each pair with every earlier pair and report it when an earlier one is its reverse: O(n²) time.',
    optimal: 'Keep a set of seen pairs; for [a, b], report it if [b, a] is in the set, then add [a, b]: O(n) time and space.',
    edgeCases: ['A single pair → nothing to pair with, so [].', 'A pair [x, x] is its own reverse but needs a different pair; with no repeats allowed it is never reported.', 'No mirror couples at all → [].', 'Numbers up to 10⁶ make good text keys; no arithmetic is done on them.'],
    mistakes: ['Reporting both members of a couple, so each couple appears twice.', 'Adding the pair to the set before checking, which makes [x, x] match itself.', 'Putting arrays straight into a Set, which compares them by identity and never finds a match.'],
    hints: ['What exactly would the mirror of [a, b] look like?', 'Could you remember the pairs you have passed so that checking for a mirror is instant?'],
    interview: 'Clarify which member of a couple to report, the output order, and how repeats and [x, x] pairs are treated. Then give the O(n²) look-back and the set (or map of first → second when first values are distinct).',
  },
  examples: [
    { name: 'Two couples', raw: { pairs: '3 8; 1 4; 8 3; 6 2; 4 1' }, why: '[8, 3] completes the couple with [3, 8], and [4, 1] the one with [1, 4]; [6, 2] has no mirror.' },
    { name: 'No couples', raw: { pairs: '1 2; 2 3; 3 1' }, why: 'The pairs form a cycle, but no pair is another one reversed, so the answer is [].' },
    { name: 'Single self-mirror pair', raw: { pairs: '7 7' }, why: 'The smallest input, and a pair equal to its own reverse: with no other pair it is not reported.' },
    { name: 'Large numbers and a [5, 5]', raw: { pairs: '0 1000000; 5 5; 1000000 0; 5 6' }, why: 'The extreme values 0 and 10⁶ form a couple; [5, 5] and [5, 6] are left out.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_PAIRS);
    const span = rand() < 0.7 ? 4 : HI;
    const keys = new Set<string>();
    const out: string[] = [];
    for (let k = 0; k < n * 3 && out.length < n; k++) {
      const a = randInt(rand, 0, span);
      const b = randInt(rand, 0, span);
      const key = `${S(a)} ${S(b)}`;
      if (!keys.has(key)) {
        keys.add(key);
        out.push(key);
      }
    }
    return { pairs: out.join('; ') };
  },
});
