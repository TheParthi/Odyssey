import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Query = [number, number];

interface In {
  readonly a: number;
  readonly b: number;
  readonly queries: Query[];
}

const header = solveNote(
  'returns, for every range [low, high], the largest number dividing both a and b that lies in the range, or -1 when none does',
  'a, b and queries',
  'A plain function: the common divisors are worked out once and every question reads them.',
  'Choosing a common tile size, batch size or period for two quantities within allowed bounds.',
);

function parseQueries(raw: string | undefined, field: string): Parsed<Query[]> {
  const ls = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (ls.length === 0) return err(field, 'Type 1 to 4 ranges, one per line, as "low high".');
  if (ls.length > 4) return err(field, `${S(ls.length)} ranges given; at most 4 are allowed.`);
  const out: Query[] = [];
  for (const [k, l] of ls.entries()) {
    const m = /^(\d+)[\s,]+(\d+)$/.exec(l);
    if (m === null) return err(field, `Line ${S(k + 1)} "${l}" is not two whole numbers "low high".`);
    const lo = Number(m[1]);
    const hi = Number(m[2]);
    if (lo < 1 || hi > 100) return err(field, `Line ${S(k + 1)}: low and high must lie between 1 and 100.`);
    if (lo > hi) return err(field, `Line ${S(k + 1)}: low (${S(lo)}) is greater than high (${S(hi)}).`);
    out.push([lo, hi]);
  }
  return { ok: true, input: out };
}

export const greatestCommonDivisorInARange = problem<In, number[]>({
  id: 'greatest-common-divisor-in-a-range',
  title: 'Greatest Common Divisor in a Range',
  source: restCredit(1157, 'Greatest Common Divisor in a Range', [
    page('TakeUForward practice page: "Greatest Common Divisor in a Range"', 'https://takeuforward.org/practice/dsa/greatest-common-divisor-in-a-range'),
  ]),
  family: 'math',
  catalogueIds: ['t1157'],
  fields: [
    { name: 'a', label: 'Number a', hint: 'A whole number from 1 to 100.' },
    { name: 'b', label: 'Number b', hint: 'A whole number from 1 to 100.' },
    { name: 'queries', label: 'Ranges', hint: 'One range per line as "low high", with 1 ≤ low ≤ high ≤ 100. 1 to 4 ranges.', multiline: true },
  ],
  limits: 'a and b from 1 to 100; 1–4 ranges with 1 ≤ low ≤ high ≤ 100. (The original allows a, b and the bounds up to 10⁹ and 10⁴ ranges; small numbers keep the downward scan of the brute force short enough to watch.)',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, 100);
    if (!b.ok) return b;
    const q = parseQueries(raw['queries'], 'queries');
    if (!q.ok) return q;
    return { ok: true, input: { a: a.input, b: b.input, queries: q.input } };
  },
  oracle({ a, b, queries }) {
    const common: number[] = [];
    for (let d = 1; d <= a; d++) if (a % d === 0 && b % d === 0) common.push(d);
    return queries.map(([lo, hi]): number => {
      const inside = common.filter((d) => d >= lo && d <= hi);
      return inside.length === 0 ? -1 : (inside[inside.length - 1] ?? -1);
    });
  },
  format: (o) => o.join(', '),
  pic(v) {
    if (Array.isArray(v['divs'])) {
      const marks: Record<string, number> = {};
      for (const k of ['lo', 'hi', 'mid', 'pos'] as const) {
        const x = v[k];
        if (typeof x === 'number' && x >= 0 && x < (v['divs'] as unknown[]).length) marks[k] = x;
      }
      return arrayViz(v['divs'] as number[], { marks, highlight: typeof v['mid'] === 'number' ? [v['mid']] : [] });
    }
    const answers = Array.isArray(v['answers']) ? (v['answers'] as number[]) : [];
    const d = typeof v['d'] === 'number' ? v['d'] : null;
    const shown = d === null ? answers : [...answers, d];
    return arrayViz(shown, { marks: d === null ? {} : { d: shown.length - 1 }, highlight: d === null ? [] : [shown.length - 1] });
  },
  brute: {
    name: 'Scan down from the top of each range',
    idea: 'For each range, try candidates from high downwards (no common divisor can exceed a or b, so start at the smallest of high, a and b). The first candidate that divides both a and b is the largest one in the range; if the scan passes low, there is none.',
    watch: ['answers', 'low', 'high', 'found', 'd'],
    listing: `function solve({ a, b, queries }) {
  const answers = [];
  for (const [low, high] of queries) {
    let found = -1;
    for (let d = Math.min(high, a, b); d >= low; d--) {
      if (a % d === 0 && b % d === 0) {
        found = d;
        break;
      }
    }
    answers.push(found);
  }
  return answers;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of answers, one per range.', 'The answers must come back in the same order as the ranges.', 'Each range pushes exactly one number onto the end.', 'Filling a pre-sized array by index works the same.', 'Answering a batch of questions in order.'),
      N(3, 'Takes the ranges one at a time, as low and high.', 'Each range is answered on its own, from scratch.', 'Destructuring pulls the two bounds out of each [low, high] pair.', 'Indexing queries[q][0] and queries[q][1] is the same with more noise.', 'Looping over a list of questions.'),
      N(4, 'Starts this range\'s answer at -1, meaning "none found".', 'If no candidate divides both numbers, -1 is the required answer.', 'found is replaced by the first common divisor the scan meets.', 'A boolean flag plus a number would say the same with two variables.', 'A search that may find nothing.'),
      N(5, 'Tries each candidate d from the top of the range downwards.', 'Scanning from the top means the first hit is the largest, so the scan can stop there.', 'd starts at the smallest of high, a and b (nothing larger divides both) and stops below low.', 'Scanning upwards would have to look at every candidate to know which hit is the largest.', 'Searching for the largest value with a property.'),
      N(6, 'Checks whether d divides both a and b.', 'A common divisor must leave remainder 0 in both divisions.', 'Two remainders, joined with &&.', 'Checking that d divides gcd(a, b) is the same test with one remainder.', 'Testing divisibility.'),
      N(7, 'Records d as this range\'s answer.', 'It is the first, and so the largest, common divisor in the range.', 'found takes the value d.', 'Returning straight away is not possible: other ranges still need answers.', 'Keeping the first hit of a downward scan.'),
      N(8, 'Stops the scan: smaller candidates cannot beat d.', 'Every remaining candidate is smaller than d.', 'break leaves the inner loop only.', 'A flag in the loop condition would also stop it.', 'Ending a search at its first success.'),
      N(11, 'Saves this range\'s answer.', 'The answers list must follow the order of the ranges.', 'push adds found at the end.', 'Writing answers[q] = found needs an index counter.', 'Collecting one result per question.'),
      N(13, 'Returns all the answers.', 'Every range has been answered.', 'answers holds one number per range, in order.', 'Printing them one by one gives the same output.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q·min(a, b))', space: 'O(q)', reason: 'Each of the q ranges may scan up to min(a, b, high) candidates with two remainders each; only the answers are stored.' },
  },
  optimal: {
    name: 'Divisors of the gcd, then binary search',
    idea: 'A number divides both a and b exactly when it divides g = gcd(a, b). Find g with Euclid, list its divisors in pairs (d and g / d) up to √g, and sort them. For each range, binary search the largest divisor not above high, and keep it if it is at least low.',
    watch: ['x', 'y', 'r', 'g', 'divs', 'd', 'answers', 'low', 'high', 'lo', 'hi', 'mid', 'pos'],
    listing: `function solve({ a, b, queries }) {
  let x = a;
  let y = b;
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  const g = x;
  const divs = [];
  for (let d = 1; d * d <= g; d++) {
    if (g % d === 0) {
      divs.push(d);
      if (d * d !== g) {
        divs.push(g / d);
      }
    }
  }
  divs.sort((p, q) => p - q);
  const answers = [];
  for (const [low, high] of queries) {
    let lo = 0;
    let hi = divs.length - 1;
    let pos = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (divs[mid] <= high) {
        pos = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    answers.push(divs[pos] >= low ? divs[pos] : -1);
  }
  return answers;
}`,
    notes: [
      header,
      N(2, 'Copies a into x for Euclid\'s algorithm.', 'The gcd is found by repeatedly replacing the pair with a smaller one; a stays unchanged.', 'x and y hold the current pair.', 'A recursive gcd(x, y) is the same algorithm.', 'The first step of Euclid\'s algorithm.'),
      N(3, 'Copies b into y.', 'Euclid works on the pair (x, y) until y becomes 0.', 'y starts as b, the second number.', 'Starting with the larger number first is not needed: one step swaps them.', 'The first step of Euclid\'s algorithm.'),
      N(4, 'Repeats while the second number is not 0.', 'gcd(x, 0) = x, so the loop ends with the answer in x.', 'Each pass shrinks y, so it reaches 0 within a few dozen passes.', 'Subtracting instead of taking remainders is far slower when one number is much larger.', 'The main loop of Euclid\'s algorithm.'),
      N(5, 'Takes the remainder of x divided by y.', 'gcd(x, y) = gcd(y, x mod y): any common divisor of x and y also divides the remainder.', 'r is smaller than y.', 'x - y repeated until below y gives the same remainder slowly.', 'The key step of Euclid\'s algorithm.'),
      N(6, 'Moves the second number y into x.', 'The new pair is (y, r).', 'x takes the old y.', 'A destructuring swap [x, y] = [y, x % y] does both moves at once.', 'Shifting the pair along in Euclid.'),
      N(7, 'Moves the remainder into y.', 'The new pair is (y, r), which has the same gcd and is smaller.', 'y takes the remainder r.', 'Nothing simpler finishes the shift.', 'Shifting the pair along in Euclid.'),
      N(9, 'Names the gcd g.', 'Every common divisor of a and b is a divisor of g, and every divisor of g is common.', 'x holds the gcd once y is 0.', 'Using x directly works; the name says what it is.', 'Reducing "divides both" to "divides one number".'),
      N(10, 'Starts the list of divisors of g.', 'These are exactly the common divisors of a and b.', 'An empty list filled by the next loop.', 'A set would also work, but the list is sorted afterwards anyway.', 'Collecting divisors.'),
      N(11, 'Tries d from 1 up to √g.', 'Divisors come in pairs d and g / d, and the smaller one of each pair is at most √g.', 'Stops as soon as d × d passes g.', 'Trying every d up to g costs O(g) instead of O(√g).', 'Listing divisors in O(√g).'),
      N(12, 'Checks whether d divides g.', 'Only divisors of g are common divisors.', 'The remainder must be 0.', 'Nothing simpler tests divisibility.', 'Testing divisibility.'),
      N(13, 'Keeps d, the small half of the pair.', 'It is a divisor of g, so a common divisor of a and b.', 'push adds it to the list.', 'Pushing into two lists (small and large halves) avoids the later sort.', 'Collecting divisors in pairs.'),
      N(14, 'Checks that the partner g / d is a different number.', 'When d × d = g the partner is d itself and must not be listed twice.', 'Compares d × d with g.', 'Removing duplicates later costs more work.', 'The square-root case of divisor pairs.'),
      N(15, 'Keeps the partner g / d, the large half of the pair.', 'It also divides g, and it is larger than √g.', 'push adds g / d, a whole number since d divides g.', 'Finding it by its own loop would double the work.', 'Collecting divisors in pairs.'),
      N(19, 'Sorts the divisors from smallest to largest.', 'Binary search needs them in order.', 'sort with p - q compares numbers by value, not as text.', 'Merging the small halves with the reversed large halves is O(D) but longer.', 'Preparing a list for binary search.'),
      N(20, 'Starts an empty list of answers, one per range.', 'The answers must come back in the same order as the ranges.', 'Each range pushes exactly one number.', 'Filling a pre-sized array by index works the same.', 'Answering a batch of questions in order.'),
      N(21, 'Takes the ranges one at a time, as low and high.', 'Each range is answered by one binary search over the same divisor list.', 'Destructuring pulls the two bounds out of each pair.', 'Indexing the pair works the same with more noise.', 'Looping over a list of questions.'),
      N(22, 'Sets the left end of the search to the first divisor.', 'The whole sorted list is searched for the largest divisor not above high.', 'lo is an index into divs.', 'Scanning the list from the end would be O(D) per range.', 'Opening a binary search.'),
      N(23, 'Sets the right end of the search to the last divisor.', 'The whole sorted list is searched.', 'hi is the last index of divs.', 'A half-open range [lo, hi) is the other common style.', 'Opening a binary search.'),
      N(24, 'Starts the found position at -1.', 'It will hold the last index whose divisor is at most high.', 'Divisor 1 is always at most high, so pos always moves.', 'Keeping the value instead of the index also works.', 'Remembering the best position found by a binary search.'),
      N(25, 'Keeps searching while the window is not empty.', 'When lo passes hi, every index has been decided.', 'Each pass halves the window.', 'A fixed number of passes would also work but is less clear.', 'The loop of a binary search.'),
      N(26, 'Takes the middle of the window.', 'Halving the window each time gives O(log D) passes.', '>> 1 halves the sum and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing the probe of a binary search.'),
      N(27, 'Checks whether the middle divisor is still within the top of the range.', 'Divisors up to high are candidates; larger ones are not.', 'Compares divs[mid] with high.', 'Searching for the first divisor above high and stepping back one is the same search.', 'The test of an "upper bound" binary search.'),
      N(28, 'Remembers mid as the best position so far.', 'This divisor fits under high, and nothing to its left is larger.', 'pos takes the index mid.', 'Storing divs[mid] instead also works.', 'Recording a candidate in binary search.'),
      N(29, 'Looks to the right for a larger divisor that still fits.', 'A larger fitting divisor can only be to the right.', 'lo moves past mid.', 'Not moving past mid could loop forever.', 'Narrowing a binary search to the right.'),
      N(31, 'Looks to the left: this divisor is too large.', 'Every divisor from mid onwards is above high.', 'hi moves before mid.', 'Not moving past mid could loop forever.', 'Narrowing a binary search to the left.'),
      N(34, 'Saves the divisor found if it is at least low, else -1.', 'It is the largest common divisor not above high; if it is below low, the range holds none.', 'Reads divs[pos] and compares it with low.', 'Checking low inside the search would need a second binary search.', 'Turning a search result into an answer.'),
      N(36, 'Returns all the answers.', 'Every range has been answered.', 'answers holds one number per range, in order.', 'Printing them one by one gives the same output.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(log min(a, b) + √g + q·log D)', space: 'O(D + q)', reason: 'Euclid takes O(log min(a, b)) steps, listing divisors O(√g), and each of the q ranges one binary search over the D divisors of g (D is small, at most 1344 for g up to 10⁹).' },
  },
  teaching: {
    statement: 'You are given two positive whole numbers a and b and a list of ranges [low, high]. For each range, find the largest number in it (low and high included) that divides both a and b exactly. Answer -1 for a range that holds no such number. Return the answers in the order of the ranges.',
    inputFormat: 'a, b: positive whole numbers. queries: ranges written "low high", one per line, with low ≤ high.',
    outputFormat: 'One number per range, in order: the largest common divisor inside it, or -1.',
    intuition: 'A number divides both a and b exactly when it divides gcd(a, b). So the common divisors are just the divisors of one number g, and there are few of them. List them once, sorted, and each range becomes a lookup.',
    bruteForce: 'For each range, scan candidates from min(high, a, b) down to low and stop at the first that divides both: O(q·min(a, b)), too slow when a, b reach 10⁹.',
    optimal: 'g = gcd(a, b) by Euclid; divisors of g by pairs up to √g, sorted; for each range binary search the largest divisor ≤ high and check it is ≥ low. O(√g + q log D).',
    edgeCases: ['a and b share no factor but 1: the answer is 1 if low = 1, else -1.', 'A range holding exactly one number, low = high.', 'The range lies above a and b entirely: no divisor can be that large, so -1.', 'a = b: the common divisors are the divisors of a itself.'],
    mistakes: ['Returning the largest divisor ≤ high without checking it is ≥ low.', 'Listing divisors only up to √g and forgetting their partners g / d.', 'Listing √g twice when g is a perfect square.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['Which single number do all common divisors of a and b divide?', 'Divisors come in pairs d and g / d. How far do you need to search?', 'With the divisors sorted, how do you find the largest one not above high?'],
    interview: 'Start by reducing "common divisor of a and b" to "divisor of gcd(a, b)". Mention that a number up to 10⁹ has at most 1344 divisors, so sorting them and binary searching per query is cheap.',
  },
  examples: [
    { name: 'Several ranges', raw: { a: '36', b: '48', queries: '1 5\n10 20\n7 10\n5 100' }, why: 'gcd is 12: divisors 1, 2, 3, 4, 6, 12. Answers 4, 12, -1 (nothing from 7 to 10) and 12.' },
    { name: 'Coprime numbers', raw: { a: '9', b: '28', queries: '1 1\n2 30' }, why: 'Only 1 divides both, so the first range finds it and the second finds nothing.' },
    { name: 'A perfect-square gcd', raw: { a: '49', b: '98', queries: '7 7\n8 60' }, why: 'gcd 49 has divisors 1, 7, 49; 7 must be listed once. The range 8–60 holds 49.' },
    { name: 'Equal numbers', raw: { a: '60', b: '60', queries: '11 14' }, why: 'Every divisor of 60 is common; 12 is the largest inside 11–14.' },
  ],
  generate(rand) {
    const g = randInt(rand, 1, 20);
    const a = Math.min(100, g * randInt(rand, 1, 6));
    const b = rand() < 0.2 ? randInt(rand, 1, 100) : Math.min(100, g * randInt(rand, 1, 6));
    const q = randInt(rand, 1, 4);
    const ranges: string[] = [];
    for (let k = 0; k < q; k++) {
      const top = rand() < 0.6 ? 30 : 100;
      const lo = randInt(rand, 1, top);
      const hi = Math.min(100, lo + randInt(rand, 0, rand() < 0.5 ? 10 : 60));
      ranges.push(`${S(lo)} ${S(hi)}`);
    }
    return { a: S(a), b: S(b), queries: ranges.join('\n') };
  },
});
