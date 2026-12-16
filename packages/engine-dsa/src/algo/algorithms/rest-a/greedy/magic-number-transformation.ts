import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the smallest positive number reachable by replacing any chosen digits d with 9 - d',
  'n',
  'A plain function is enough; the work is one walk over the digits.',
  'Digit-by-digit minimisation where each position can be decided on its own.',
);

export const magicNumberTransformation = problem<In, number>({
  id: 'magic-number-transformation',
  title: 'Magic Number Transformation',
  source: restCredit(1105, 'Magic Number Transformation', [
    page('TakeUForward practice page: "Magic Number Transformation"', 'https://takeuforward.org/practice/dsa/magic-number-transformation'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1105'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 99999.' }],
  limits: 'n from 1 to 99,999. (The original allows n up to 10^18; five digits keep the try-every-choice search short. The greedy itself handles 19 digits if they are kept as text.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 99999);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const text = String(n);
    const low = 10 ** (text.length - 1);
    for (let m = low; m < low * 10; m++) {
      const cand = String(m);
      let fits = true;
      for (let k = 0; k < text.length; k++) {
        const d = Number(text[k]);
        const c = Number(cand[k]);
        if (c !== d && c !== 9 - d) {
          fits = false;
          break;
        }
      }
      if (fits) return m;
    }
    return n;
  },
  format: (o) => S(o),
  pic(v, input) {
    const digits = Array.isArray(v['digits']) ? (v['digits'] as number[]) : String(input.n).split('').map(Number);
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < digits.length) marks['i'] = v['i'];
    const settled = typeof v['i'] === 'number' ? Array.from({ length: Math.min(v['i'], digits.length) }, (_, k) => k) : [];
    return arrayViz(digits, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every set of digits to flip',
    idea: 'Each bit of a mask says whether that digit is flipped to 9 - d. Build the number for every mask, refuse the ones whose first digit becomes 0, and keep the smallest. With d digits that is 2^d candidates.',
    watch: ['digits', 'best', 'mask', 'value', 'i', 'flip', 'd', 'lead'],
    listing: `function solve({ n }) {
  const digits = String(n).split('').map(Number);
  let best = n;
  for (let mask = 0; mask < 1 << digits.length; mask++) {
    let value = 0;
    for (let i = 0; i < digits.length; i++) {
      const flip = (mask >> i) & 1;
      const d = flip === 1 ? 9 - digits[i] : digits[i];
      value = value * 10 + d;
    }
    const lead = (mask & 1) === 1 ? 9 - digits[0] : digits[0];
    if (lead !== 0 && value < best) {
      best = value;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Splits n into its decimal digits, most significant first.', 'Each digit is flipped or kept on its own, so the digits are needed one by one.', 'String turns n into text, split makes single characters, map(Number) turns them back into numbers.', 'Peeling digits with % 10 works too but gives them in reverse order.', 'Any per-digit choice on a number.'),
      N(3, 'Starts best at n itself.', 'Flipping nothing is always allowed, so n is a valid answer to improve on.', 'The mask 0 also produces n, so this is a safe start.', 'Infinity would work too, but n is a real candidate.', 'Seeding a running minimum with a known valid answer.'),
      N(4, 'Walks over every mask of flipped digits.', 'Each digit is either flipped or kept, so there are 2^d choices in all.', 'Bit i of mask set means digit i is flipped; 1 << digits.length is 2^d.', 'Recursion deciding digit by digit enumerates the same choices.', 'Exhaustive search over subsets.'),
      N(5, 'Starts building this candidate number from zero.', 'Digits are appended one at a time from the left.', 'value becomes value * 10 + digit for each digit.', 'Joining characters and parsing at the end would also work.', 'Building a number from its digits.'),
      N(6, 'Visits each digit position, left to right.', 'Every digit of the candidate depends on this mask\'s bit for its position.', 'i runs from 0 to the last index.', 'Going right to left would need powers of ten to place digits.', 'Per-position work inside a subset loop.'),
      N(7, 'Reads whether this mask flips digit i.', 'The bit decides between the digit and its complement.', 'Shift mask right by i and keep the lowest bit.', 'mask & (1 << i) gives a power of two rather than 0/1.', 'Testing one bit of a mask.'),
      N(8, 'Chooses the digit this candidate has at position i.', 'A flipped digit becomes 9 - d; a kept one stays d.', 'A conditional expression on flip.', 'An if/else with two assignments says the same in more lines.', 'Applying a per-position choice.'),
      N(9, 'Appends the chosen digit to the candidate.', 'Multiplying by ten shifts earlier digits left to make room.', 'Computes value * 10 + d and stores it back.', 'String concatenation then Number() at the end works too.', 'Horner-style number building.'),
      N(11, 'Works out the first digit of this candidate.', 'A number may not start with 0, so the first digit must be checked.', 'Bit 0 of the mask belongs to the leading digit.', 'Comparing the length of String(value) with the original length gives the same test.', 'Validating a candidate before accepting it.'),
      N(12, 'Checks the candidate is valid and smaller than the best.', 'Only numbers without a leading zero count, and only a smaller one improves the answer.', 'Two conditions joined by &&.', 'Splitting into two ifs reads the same but takes more lines.', 'Filtering and comparing in one test.'),
      N(13, 'Records the candidate as the new best.', 'It is valid and the smallest seen so far.', 'A plain assignment.', 'Math.min inside the validity check would do the same.', 'Updating a running minimum.'),
      N(16, 'Returns the smallest valid number found.', 'Every flip pattern was tried, so nothing smaller exists.', 'best holds the minimum.', 'Returning the mask would tell which digits flipped, not the number.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^d · d)', space: 'O(d)', reason: 'There are 2^d flip patterns for d digits, and each one rebuilds the number in d steps; the digit list takes O(d) memory.' },
  },
  optimal: {
    name: 'Choose the smaller of d and 9 - d at every digit',
    idea: 'A number with a fixed count of digits is smallest when each digit, from the left, is as small as possible, and the digits do not affect each other. So take min(d, 9 - d) everywhere, except that a leading 9 must stay 9 because flipping it would give a leading 0.',
    watch: ['digits', 'result', 'i', 'd'],
    listing: `function solve({ n }) {
  const digits = String(n).split('').map(Number);
  let result = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = digits[i];
    if (9 - d < d && !(i === 0 && d === 9)) {
      d = 9 - d;
    }
    result = result * 10 + d;
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Splits n into its decimal digits, most significant first.', 'Each digit is decided on its own, from the left.', 'String, split and map(Number) give an array of single digits.', 'For n up to 10^18 the digits should come from the text, since such numbers lose precision as JavaScript numbers.', 'Per-digit greedy decisions.'),
      N(3, 'Starts the answer at zero.', 'Digits are appended to it one by one.', 'result becomes result * 10 + digit each time.', 'Collecting characters and joining at the end also works.', 'Building the output number left to right.'),
      N(4, 'Visits each digit from the most significant one.', 'Every position is decided independently, and order only matters for building the number.', 'i runs from 0 to the last index.', 'Right to left would need powers of ten to place each digit.', 'One pass of a digit-wise greedy.'),
      N(5, 'Takes the original digit at position i.', 'It is kept unless flipping gives something smaller.', 'Reads digits[i] into a variable that may change.', 'Writing back into digits would lose the original.', 'Starting from the default choice.'),
      N(6, 'Checks whether flipping makes this digit smaller and is allowed.', 'Flipping helps only when 9 - d < d, and a leading 9 cannot become 0.', 'The second part refuses the one forbidden flip: the first digit being 9.', 'Checking digits greater than 4 is the same test as 9 - d < d.', 'A greedy choice with one boundary exception.'),
      N(7, 'Flips the digit to 9 - d.', 'The smaller digit at this position gives a smaller number overall.', 'Replaces d with its complement.', 'Math.min(d, 9 - d) would forget the leading-9 rule.', 'Applying the locally best choice.'),
      N(9, 'Appends the chosen digit to the answer.', 'Earlier digits shift left to make room.', 'result * 10 + d.', 'String building avoids precision limits for very long inputs.', 'Horner-style number building.'),
      N(11, 'Returns the smallest number reachable.', 'Each digit is as small as the rules allow, so the number is too.', 'result holds the built number.', 'Returning the digit list would need a join by the caller.', 'Reporting the greedy result.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'One pass over the d digits with constant work each; the digit list takes O(d) memory. d is at most 19 for n up to 10^18.' },
  },
  teaching: {
    statement: 'You are given a positive whole number n. You may pick any of its digits (any number of them, or none) and replace each picked digit d with 9 - d. The result must still be a positive number with no leading zero. Return the smallest number you can make.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'One number: the smallest result.',
    intuition: 'Flipping never changes how many digits there are, and each digit\'s choice does not limit any other digit. Among numbers of equal length the smaller digit at the leftmost difference wins, so every digit should simply be the smaller of d and 9 - d. The only catch is the first digit: 9 would flip to 0, which is not allowed.',
    bruteForce: 'Try every subset of digits to flip (2^d of them), skip results starting with 0, keep the smallest: O(2^d · d).',
    optimal: 'Walk the digits once, flip each digit above 4 except a leading 9: O(d).',
    edgeCases: ['n = 1 → 1; flipping would give 8.', 'n = 9 → 9; flipping would give 0, which is not a positive number.', 'A leading 9 stays, but a 9 later in the number becomes 0 (90909 → 90000).', 'Digits 0–4 never flip: 1234 stays 1234.'],
    mistakes: ['Flipping a leading 9 into 0.', 'Flipping every digit, including small ones: a 4 would become 5, which is larger.', 'Reading n up to 10^18 as a double, which silently drops the last digits; keep it as text or a 64-bit integer.'],
    hints: ['Does flipping one digit change what is best for any other digit?', 'Which single digit value would turn into 0, and where is a 0 not allowed?'],
    interview: 'Point out that the digit count is fixed, so each position is independent and greedy is exact. Mention the leading-9 exception early, and say how you would hold a 19-digit value (string or 64-bit type).',
  },
  examples: [
    { name: 'Mixed digits', raw: { n: '4729' }, why: 'The 7 becomes 2 and the trailing 9 becomes 0, while the 4 stays: 4220.' },
    { name: 'Leading nine', raw: { n: '96' }, why: 'The first 9 must stay; the 6 becomes 3, giving 93.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'The smallest input: 1 is already as small as it gets.' },
    { name: 'Lone nine', raw: { n: '9' }, why: 'Flipping would give 0, which is not allowed, so the answer is 9.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 5);
    const lo = len === 1 ? 1 : 10 ** (len - 1);
    return { n: S(randInt(rand, lo, 10 ** len - 1)) };
  },
});
