import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly queries: number[][];
}

const MAX_N = 10;
const MAX_Q = 6;
const MAX_V = 1000000000;

const header = solveNote(
  'returns, for each query [a, b], the XOR of nums[a..b] (positions counted from 1, both ends included)',
  'nums and queries (each [a, b])',
  'A plain function is enough: one array of answers, and in the fast version one prefix array.',
  'Parity and checksum queries over ranges of a log or a data stream.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** nums with the query range shaded and the element being folded in marked. */
function numsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const a = num(v['a']);
  const b = num(v['b']);
  const i = num(v['i']);
  const marks: Record<string, number> = {};
  if (i !== null && i >= 0 && i < input.nums.length) marks['i'] = i;
  return arrayViz(input.nums, {
    marks,
    highlight: Object.values(marks),
    range: a !== null && b !== null ? [a - 1, b - 1] : null,
  });
}

/** The prefix-XOR array: built left to right, then read at positions a - 1 and b. */
function prefixPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const px = Array.isArray(v['px']) ? (v['px'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const a = num(v['a']);
  const b = num(v['b']);
  const i = num(v['i']);
  if (a !== null && b !== null) return arrayViz(px, { marks: { 'a-1': a - 1, b }, highlight: [a - 1, b] });
  if (i !== null && i < input.nums.length) return arrayViz(px, { marks: { i }, highlight: [i], settled: px.map((_, k) => k) });
  return arrayViz(px.length > 0 ? px : input.nums, { settled: px.map((_, k) => k) });
}

export const rangeXorQueries = problem<In, number[]>({
  id: 'range-xor-queries',
  title: 'Range Xor Queries',
  source: restCredit(1100, 'Range Xor Queries', [
    tufPage('range-xor-queries', 'Range Xor Queries'),
    page('CSES Problem Set 1650: "Range Xor Queries" (a closely related free problem)', 'https://cses.fi/problemset/task/1650', 'related'),
  ]),
  family: 'bits',
  catalogueIds: ['t1100'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${String(MAX_V)}, separated by commas. 1 to ${String(MAX_N)} of them.` },
    { name: 'queries', label: 'Queries', hint: `One per line: "a b" with 1 ≤ a ≤ b ≤ the count of numbers. 1 to ${String(MAX_Q)} queries.` },
  ],
  limits: `1–${String(MAX_N)} numbers from 1 to 10^9 and 1–${String(MAX_Q)} queries. (The original allows 200,000 numbers and 200,000 queries; small sizes keep every XOR visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    const lines = (raw['queries'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('queries', 'Enter at least one query as "a b".');
    if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
    const queries: number[][] = [];
    for (const [k, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => /^-?\d+$/.test(p))) return err('queries', `Line ${S(k + 1)} ("${line}") should be two whole numbers "a b".`);
      const [x, y] = parts.map(Number) as [number, number];
      if (x < 1 || y > a.input.length || x > y) return err('queries', `Line ${S(k + 1)}: need 1 ≤ a ≤ b ≤ ${S(a.input.length)}.`);
      queries.push([x, y]);
    }
    return { ok: true, input: { nums: a.input, queries } };
  },
  oracle({ nums, queries }) {
    return queries.map(([a, b]) => {
      let out = 0;
      for (let bit = 0; bit < 31; bit++) {
        const ones = nums.filter((x, k) => k >= (a ?? 1) - 1 && k <= (b ?? 1) - 1 && Math.floor(x / 2 ** bit) % 2 === 1).length;
        if (ones % 2 === 1) out += 2 ** bit;
      }
      return out;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: numsPic,
  brute: {
    name: 'XOR each range directly',
    idea: 'For every query walk from position a to position b and fold the numbers together with XOR. Simple, but a query can cost up to n steps, so q queries cost up to n · q.',
    watch: ['answer', 'a', 'b', 'acc', 'i'],
    listing: `function solve({ nums, queries }) {
  const answer = [];
  for (const [a, b] of queries) {
    let acc = 0;
    for (let i = a - 1; i <= b - 1; i++) {
      acc ^= nums[i];
    }
    answer.push(acc);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates answer, one result per query in order.', 'The output lists the queries\' results in the order asked.', 'An empty array that grows by one per query.', 'Preallocating with the query count works too.', 'Collecting per-query answers.'),
      N(3, 'Takes each query [a, b].', 'Each query is answered on its own.', 'Array destructuring of the pair.', 'Indexing q[0] and q[1] reads the same.', 'Answering a batch of queries one by one.'),
      N(4, 'Starts acc at 0.', '0 is the neutral value for XOR: x ^ 0 = x.', 'A fresh accumulator per query.', 'Starting with nums[a - 1] and looping from a works but is easier to get wrong.', 'Initialising a fold.'),
      N(5, 'Walks i over the range, converting to 0-based positions.', 'Queries count from 1, arrays from 0.', 'i runs from a - 1 to b - 1 inclusive.', 'Forgetting the shift reads one cell too far right.', 'Iterating over an inclusive 1-based range.'),
      N(6, 'Folds nums[i] into acc with XOR.', 'The range XOR is every element XORed together, in any order.', '^= flips the bits of acc where nums[i] has a 1.', 'Order does not matter because XOR is associative and commutative.', 'Folding a range with an associative operator.'),
      N(8, 'Records this query\'s result.', 'The whole range has been folded.', 'push appends acc.', 'Returning early per query would lose the rest.', 'Saving a per-query answer.'),
      N(10, 'Returns all the results.', 'Every query has been answered.', 'answer is in query order.', 'Printing as you go suits a stream; the problem wants a list.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n · q)', space: 'O(1) extra', reason: 'Each query can span the whole array, so q queries take up to n · q XORs; only the answers are stored.' },
  },
  optimal: {
    name: 'Prefix XOR',
    idea: 'Let px[i] be the XOR of the first i numbers (px[0] = 0). XOR cancels itself (x ^ x = 0), so the XOR of positions a to b is px[b] ^ px[a - 1]: the shared prefix before a cancels out. Build px once, then answer each query in one step.',
    watch: ['px', 'i', 'answer', 'a', 'b'],
    pic: prefixPic,
    listing: `function solve({ nums, queries }) {
  const px = [0];
  for (let i = 0; i < nums.length; i++) {
    px.push(px[i] ^ nums[i]);
  }
  const answer = [];
  for (const [a, b] of queries) {
    answer.push(px[b] ^ px[a - 1]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts px with 0, the XOR of no numbers.', 'px[a - 1] must exist even when a = 1.', 'A one-element array; px[i] will be the XOR of the first i numbers.', 'Skipping the leading 0 needs a special case for ranges starting at 1.', 'Prefix arrays with a sentinel at index 0.'),
      N(3, 'Walks over every number once.', 'Each prefix extends the previous one by one number.', 'i runs from 0 to n - 1.', 'reduce could build it, but a loop shows each step.', 'Building a prefix array.'),
      N(4, 'Appends the XOR of the first i + 1 numbers.', 'It is the previous prefix with nums[i] folded in.', 'px[i] ^ nums[i] pushed as px[i + 1].', 'Writing px[i + 1] = ... into a preallocated array is the same.', 'Extending a running prefix.'),
      N(6, 'Creates answer, one result per query.', 'Results are returned in query order.', 'An empty array, filled in query order.', 'Mapping the queries would build it in one line.', 'Collecting per-query answers.'),
      N(7, 'Takes each query [a, b].', 'Each is answered from the prefixes alone.', 'Array destructuring of the pair.', 'Indexing q[0] and q[1] reads the same.', 'Answering a batch of range queries.'),
      N(8, 'Appends px[b] ^ px[a - 1].', 'The first a - 1 numbers appear in both prefixes and cancel, leaving positions a to b.', 'One XOR of two stored values.', 'With sums you would subtract; XOR is its own inverse, so XOR again.', 'Range query from prefix values with an invertible operator.'),
      N(10, 'Returns all the results.', 'Every query has been answered.', 'answer is in query order.', 'Nothing else is needed after the loop.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n + q)', space: 'O(n)', reason: 'Building the prefix array is one pass over n numbers, and each query is a single XOR of two stored values; px holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'You get a list of positive numbers and a list of queries. Each query [a, b] names positions a to b, counted from 1 and both included. For each query return the bitwise XOR of the numbers in that range, giving one result per query in order.',
    inputFormat: 'nums: positive whole numbers. queries: one per line, "a b" with 1 ≤ a ≤ b ≤ the number count.',
    outputFormat: 'A list with one number per query: the XOR of that range.',
    intuition: 'XOR behaves like addition that is its own subtraction: x ^ x = 0. So the range a..b is "prefix up to b" with "prefix up to a - 1" XORed away, exactly like range sums with prefix sums.',
    bruteForce: 'Fold each range with XOR directly: up to n steps per query, O(n · q).',
    optimal: 'Build prefix XORs once in O(n), then answer each query as px[b] ^ px[a - 1] in O(1): O(n + q) total.',
    edgeCases: ['a = b → the answer is that single number.', 'a = 1 → px[0] = 0, so the answer is px[b].', 'Equal numbers in a range cancel each other: [7, 7] gives 0.', 'Values up to 10^9 fit in 30 bits, so JavaScript\'s 32-bit XOR is safe.'],
    mistakes: ['Using px[a] instead of px[a - 1], which drops the number at position a.', 'Treating the 1-based query positions as 0-based array indices.', 'Subtracting prefixes as with sums; XOR needs XOR to undo it.'],
    hints: ['What is x ^ x? What does that say about XORing the same prefix twice?', 'How do prefix sums answer range sums? Which operation plays the role of subtraction here?'],
    interview: 'Point out that this works for any operation with an inverse (sum, XOR) but not for min or max, which need a sparse table or segment tree. Mention 64-bit results if values could exceed 32 bits in other languages.',
  },
  examples: [
    { name: 'Overlapping ranges', raw: { nums: '6, 3, 10, 5, 12, 9', queries: '1 3\n2 5\n4 6\n1 6' }, why: 'Ranges overlap and one covers everything, so every prefix value gets used.' },
    { name: 'Single-element range', raw: { nums: '42', queries: '1 1' }, why: 'The smallest input: the XOR of one number is that number.' },
    { name: 'Equal numbers cancel', raw: { nums: '7, 7, 4', queries: '1 2\n1 3\n3 3' }, why: '7 ^ 7 = 0, so the first range gives 0 and the second gives 4.' },
    { name: 'Large values', raw: { nums: '1000000000, 999999999, 536870912', queries: '1 2\n1 3\n2 3' }, why: 'Values near 10^9 still fit in 30 bits, so the XORs stay exact.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 15 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const q = randInt(rand, 1, MAX_Q);
    const lines: string[] = [];
    for (let t = 0; t < q; t++) {
      const a = randInt(rand, 1, n);
      lines.push(`${S(a)} ${S(randInt(rand, a, n))}`);
    }
    return { nums: nums.join(', '), queries: lines.join('\n') };
  },
});
