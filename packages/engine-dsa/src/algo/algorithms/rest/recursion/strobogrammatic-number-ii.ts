import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns, in increasing order, every n-digit number that reads the same after a half-turn',
  'n',
  'A plain function with one recursive helper keeps the construction visible.',
  'Generating symmetric codes, e.g. labels that read the same upside down on a sign or a die.',
);

const TURN: Readonly<Record<string, string>> = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };

export const strobogrammaticNumberII = problem<In, string[]>({
  id: 'strobogrammatic-number-ii',
  title: 'Strobogrammatic Number II',
  source: restCredit(468, 'Strobogrammatic Number II', [
    page('TakeUForward practice page: "Strobogrammatic Number II"', 'https://takeuforward.org/practice/dsa/strobogrammatic-number-ii'),
    doocs(247, 'Strobogrammatic Number II'),
    leetcode('strobogrammatic-number-ii', 247, 'Strobogrammatic Number II'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0468'],
  fields: [{ name: 'n', label: 'Length n', hint: 'A whole number from 1 to 3: how many digits the numbers have.' }],
  limits: 'n from 1 to 3. (The original allows n up to 14; the brute force tries about 5ⁿ digit strings, and n = 4 would already need about 3,500 traced steps.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 3);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const out: string[] = [];
    const lo = n === 1 ? 0 : 10 ** (n - 1);
    for (let x = lo; x < 10 ** n; x++) {
      const s = String(x);
      let turned = '';
      for (const c of s) {
        const t = TURN[c];
        if (t === undefined) {
          turned = '#';
          break;
        }
        turned = t + turned;
      }
      if (turned === s) out.push(s);
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    if (typeof v['cur'] === 'string') {
      const cur = v['cur'];
      return textViz([{ label: `digits so far (of ${S(input.n)})`, text: cur.padEnd(input.n, ' '), hot: cur.length > 0 ? [cur.length - 1] : [], done: Array.from({ length: Math.max(0, cur.length - 1) }, (_, j) => j) }], 'digit positions');
    }
    const a = typeof v['a'] === 'string' ? v['a'] : '';
    const b = typeof v['b'] === 'string' ? v['b'] : '';
    const mid = typeof v['mid'] === 'string' ? v['mid'] : '';
    const k = typeof v['k'] === 'number' ? v['k'] : input.n;
    const text = a === '' ? mid : a + mid + b;
    return textViz([{ label: `length ${S(k)}: outer pair around a middle`, text: text === '' ? ' ' : text, hot: a === '' ? [] : [0, text.length - 1], done: Array.from({ length: mid.length }, (_, j) => j + (a === '' ? 0 : 1)) }], 'digit positions');
  },
  brute: {
    name: 'Build every string of rotatable digits, keep the symmetric ones',
    idea: 'Only 0, 1, 6, 8 and 9 survive a half-turn, so build every n-digit string from them (no leading 0 unless n is 1) and keep each one that equals its own half-turn: reverse it and swap 6 with 9. Easy to trust, but it makes about 5ⁿ strings.',
    watch: ['cur', 'd', 'res'],
    listing: `function solve({ n }) {
  const flip = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };
  const res = [];
  function build(cur) {
    if (cur.length === n) {
      if ([...cur].reverse().map((d) => flip[d]).join('') === cur) res.push(cur);
      return;
    }
    for (const d of cur === '' && n > 1 ? '1689' : '01689') {
      build(cur + d);
    }
  }
  build('');
  return res;
}`,
    notes: [
      header,
      N(2, 'Sets up flip: what each rotatable digit becomes after a half-turn.', 'Turning a number around reverses its digits and turns each one; 6 and 9 swap.', 'An object from digit to its turned digit; 2, 3, 4, 5 and 7 are absent because they do not survive.', 'A switch or chain of ifs would do the same in more lines.', 'A lookup table for a fixed character mapping.'),
      N(3, 'Creates res, the list of answers.', 'Each symmetric string found is one answer.', 'An empty array filled at the leaves.', 'Counting only would not give the numbers the problem asks for.', 'Collecting the outputs of an exhaustive search.'),
      N(4, 'Declares build(cur): extend the digit string cur in every possible way.', 'Each call adds one more digit until the string is n long.', 'cur is the digits chosen so far, as a string.', 'Nested loops cannot be used because n varies.', 'Generating all strings of a given length recursively.'),
      N(5, 'Checks whether cur already has n digits.', 'A full-length string is ready to be tested.', 'Compares cur.length with n.', 'Testing partial strings early is the idea that leads to the optimal version.', 'The leaf test of a recursive generator.'),
      N(6, 'Keeps cur if its half-turn equals cur.', 'That is the definition of a number that reads the same upside down.', 'Reverse the digits, turn each with flip, join, and compare with cur.', 'Comparing the first and last digits pairwise inwards would stop at the first mismatch.', 'Checking a candidate after generating it: generate-and-test.'),
      N(7, 'Returns to try the next string.', 'A full string cannot be extended further.', 'A bare return ends this call.', 'Falling through would add a digit past length n.', 'Ending a leaf call.'),
      N(9, 'Tries each rotatable digit next; the first digit may not be 0 unless n is 1.', 'A number does not start with 0, but "0" alone is a valid one-digit answer.', 'The digit choices are a string, looped character by character; ascending order emits sorted answers.', 'Using all ten digits would also work but tests far more strings that cannot succeed.', 'The branching loop of a recursive generator.'),
      N(10, 'Extends cur with digit d.', 'Every longer string starting with cur + d is explored before the next d.', 'A recursive call with a new string (strings do not need undoing).', 'Using a shared array would need a pop after the call.', 'The "explore" step of a generator.'),
      N(13, 'Starts with no digits chosen.', 'Every candidate string grows from the empty string.', 'build("") explores the whole tree.', 'A loop over all numbers with n digits would test 9 × 10ⁿ⁻¹ candidates.', 'The first call of a recursive search.'),
      N(14, 'Returns the symmetric numbers, in increasing order.', 'Digits were tried in ascending order, and all strings have the same length.', 'res is returned as built.', 'A final sort would be needed with any other digit order.', 'Returning a generate-and-test result.'),
    ],
    complexity: { time: 'O(5ⁿ · n)', space: 'O(n)', reason: 'Up to 5ⁿ strings are built, each tested in O(n) by reversing and comparing. The recursion is n calls deep (output not counted).' },
  },
  optimal: {
    name: 'Grow from the middle by wrapping mirrored pairs',
    idea: 'A symmetric number of length k is a mirrored pair (00, 11, 69, 88, 96) wrapped around a symmetric middle of length k − 2. Start from the empty middle (even k) or 0, 1, 8 (odd k) and wrap outwards; only the outermost wrap may not use 0. Nothing that fails is ever built.',
    watch: ['k', 'inner', 'a', 'b', 'mid', 'out'],
    listing: `function solve({ n }) {
  const pairs = [['0', '0'], ['1', '1'], ['6', '9'], ['8', '8'], ['9', '6']];
  function grow(k) {
    if (k === 0) {
      return [''];
    }
    if (k === 1) {
      return ['0', '1', '8'];
    }
    const inner = grow(k - 2);
    const out = [];
    for (const [a, b] of pairs) {
      if (a === '0' && k === n) {
        continue;
      }
      for (const mid of inner) {
        out.push(a + mid + b);
      }
    }
    return out;
  }
  return grow(n);
}`,
    notes: [
      header,
      N(2, 'Lists the mirrored pairs that can sit at both ends of a symmetric number.', 'Each pair turns into itself after a half-turn: the left digit becomes the right one turned.', 'An array of [left, right] digit pairs, in increasing order of the left digit.', 'Deriving the pairs from a flip table at runtime is the same data with more code.', 'A fixed table of allowed building blocks.'),
      N(3, 'Declares grow(k): every symmetric digit string of length k (inner ones may start with 0).', 'A length-k answer is a pair around a length-(k − 2) answer, so the problem shrinks by 2.', 'It returns an array of strings.', 'An iterative loop from the middle out works the same without recursion.', 'Building answers from smaller answers of the same kind.'),
      N(4, 'Checks for length 0, the middle of an even-length number.', 'The recursion must stop; an even number has nothing between its centre pair.', 'k === 0 compares the requested length.', 'Stopping at k = 2 instead would need the pairs repeated as a base case.', 'The empty base case of a recursion.'),
      N(5, 'Returns one empty middle.', 'Wrapping a pair around "" gives the two-digit answers.', 'An array holding the empty string.', 'Returning [] would wrongly make every even length have no answers.', 'The identity element for wrapping.'),
      N(7, 'Checks for length 1, the middle of an odd-length number.', 'A single centre digit must turn into itself.', 'k === 1 compares the requested length.', 'Handling odd n by a separate function would duplicate the wrapping code.', 'The second base case of a recursion.'),
      N(8, 'Returns the digits that stay the same after a half-turn: 0, 1, 8.', '6 and 9 swap, so neither can be alone in the centre.', 'A fixed array in increasing order.', 'Listing 6 or 9 here is a common mistake: they turn into each other.', 'A base case made of self-symmetric pieces.'),
      N(10, 'Gets every symmetric middle two digits shorter.', 'Each one will be wrapped by each pair.', 'A recursive call grow(k − 2).', 'Calling it once and reusing the list avoids repeating the work per pair.', 'Solving the smaller instance first.'),
      N(11, 'Creates out, the answers of length k.', 'They are collected as pairs are wrapped around middles.', 'An empty array, filled by the wrapping loop below.', 'Building strings in place in a char array needs more bookkeeping.', 'Collecting the results of one level.'),
      N(12, 'Takes each mirrored pair (a, b) in order.', 'Every pair can wrap any middle.', 'The pair is unpacked into the left digit a and the right digit b.', 'Looping middles outside and pairs inside would emit them out of sorted order.', 'Branching over the allowed outer digits.'),
      N(13, 'Checks for a 0 pair on the outermost layer.', 'A number may not start with 0; inner layers may hold 0s.', 'The pair is 0…0 and k is the full length n.', 'Filtering leading zeros at the end would build strings only to discard them.', 'Pruning invalid choices before building them.'),
      N(14, 'Skips the 0 pair for the outer layer.', 'It would make a number with a leading zero.', 'continue goes to the next pair.', 'An if block around the inner loop is the same logic.', 'Pruning in a generator.'),
      N(16, 'Takes each shorter symmetric middle.', 'The pair wraps every one of them.', 'mid runs over the inner list, which is already sorted.', 'Any order works, but sorted inner lists keep the output sorted.', 'Combining choices from two levels.'),
      N(17, 'Wraps the pair around the middle and saves it.', 'a + mid + b is symmetric: its ends match after a half-turn and so does its middle.', 'String concatenation, pushed onto out.', 'Using arrays of digits avoids string copies, at the cost of joins later.', 'Building a larger answer from a smaller one.'),
      N(20, 'Returns every symmetric string of length k.', 'The caller wraps them again, or they are the final answer.', 'out is in increasing order: pairs ascend and each inner list is sorted.', 'Returning a Set would lose the order.', 'Returning one level of a recursive build.'),
      N(22, 'Builds the answers of length n.', 'The outermost call is the only one that forbids the 0 pair.', 'grow(n) returns them already in increasing order.', 'Sorting here would be needed with any other pair order.', 'The first call of a recursive construction.'),
    ],
    complexity: { time: 'O(5^(n/2) · n)', space: 'O(5^(n/2) · n)', reason: 'There are about 5^(n/2) answers (four or five pairs per layer, n/2 layers), each a string of length n built by concatenation. The lists of answers at each level take the same order of memory.' },
  },
  teaching: {
    statement: 'A number is strobogrammatic when it looks the same after turning it upside down (a half-turn): 0, 1 and 8 stay themselves, 6 and 9 turn into each other, and other digits do not survive. Given a length n, list every strobogrammatic number with exactly n digits, in increasing order. Numbers do not start with 0, except the single number 0 when n = 1.',
    inputFormat: 'n: one whole number, the count of digits (here 1 to 3).',
    outputFormat: 'A list of digit strings of length n, in increasing order.',
    intuition: 'Look at the ends: the first and last digits must be a mirrored pair, and what is between them must itself be strobogrammatic. So answers grow from the middle outwards, two digits at a time.',
    bruteForce: 'Build every n-digit string from the digits 0, 1, 6, 8, 9 (no leading 0) and keep those equal to their own half-turn: about 5ⁿ strings, each checked in O(n).',
    optimal: 'Recursively build answers of length k by wrapping each mirrored pair around each answer of length k − 2, skipping the 0 pair on the outermost layer. Only valid numbers are ever built.',
    edgeCases: ['n = 1 → 0, 1 and 8 (here 0 is allowed).', 'n = 2 → 11, 69, 88, 96: 00 is excluded by the leading-zero rule.', 'Odd n → the centre digit can only be 0, 1 or 8, never 6 or 9.', 'Inner layers may use 0: 1001 is valid.'],
    mistakes: ['Allowing 6 or 9 as the centre digit of an odd length.', 'Forbidding 0 on every layer instead of only the outermost (losing 1001, 6009 …).', 'Forgetting that "0" is valid for n = 1.', 'Pairing 6 with 6 instead of with 9.'],
    hints: ['If a number is strobogrammatic, what can you say about the number left after removing its first and last digits?', 'Which digits can sit in the exact centre of an odd-length number?'],
    interview: 'State the digit mapping first and confirm the leading-zero rule. Mention the generate-and-test baseline, then the middle-out recursion; note that the output size, about 5^(n/2), is the lower bound for any method.',
  },
  examples: [
    { name: 'Smallest n', raw: { n: '1' }, why: 'n = 1 is the one case where 0 is a valid answer.' },
    { name: 'Two digits', raw: { n: '2' }, why: 'One layer around the empty middle; 00 is excluded as a leading zero.' },
    { name: 'Three digits', raw: { n: '3' }, why: 'An odd length: the centre must be 0, 1 or 8, never 6 or 9, and a 0 inside is fine (609, 808).' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, 3)) };
  },
});
