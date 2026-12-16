import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gridViz, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns "Positive", "Negative" or "Zero" for the sign of n',
  'n',
  'A plain function with two tests; there is nothing to loop over.',
  'Sign checks before any rule that treats gains, losses and "no change" differently.',
);

const MAX = 1_000_000_000;

export const checkWhetherANumberIsPositiveOrNegative = problem<In, string>({
  id: 'check-whether-a-number-is-positive-or-negative',
  title: 'Check Whether a Number is Positive or Negative',
  source: restCredit(922, 'Check Whether a Number is Positive or Negative', [
    page('TakeUForward practice page: "Check Whether a Number is Positive or Negative"', 'https://takeuforward.org/practice/dsa/check-whether-a-number-is-positive-or-negative'),
  ]),
  family: 'math',
  catalogueIds: ['t0922'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from -1000000000 to 1000000000, for example -58.' }],
  limits: '-10⁹ ≤ n ≤ 10⁹. Same as the original.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', -MAX, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input === 0 ? 0 : v.input } };
  },
  oracle({ n }) {
    return ['Negative', 'Zero', 'Positive'][Math.sign(n) + 1] ?? 'Zero';
  },
  format: (o) => o,
  pic(v, input): Viz {
    if (typeof v['text'] === 'string') {
      const t = v['text'];
      return gridViz([[...t]], { rowLabels: ['text'], tones: [[...t].map((_, j): 'on' | 'plain' => (j === 0 ? 'on' : 'plain'))] });
    }
    return arrayViz([input.n, 0], { marks: { n: 0, zero: 1 }, highlight: [0] });
  },
  brute: {
    name: 'Read the written number',
    idea: 'Write n out as decimal text, the way a person reads it. The text "0" means zero; otherwise a leading minus sign means negative, and anything else is positive. It works, but it builds a string of up to 11 characters just to look at one of them.',
    watch: ['text'],
    listing: `function solve({ n }) {
  const text = String(n);
  if (text === '0') {
    return 'Zero';
  }
  if (text[0] === '-') {
    return 'Negative';
  }
  return 'Positive';
}`,
    notes: [
      header,
      N(2, 'Writes n out as decimal text.', 'The sign of a written number is visible in its first character.', 'String(n) gives "-58" for -58 and "0" for zero (even for -0).', 'Comparing n with 0 directly avoids building the text at all.', 'Reading a value the way it is printed.'),
      N(3, 'Checks whether the text is exactly "0".', 'Zero is neither positive nor negative and has its own answer.', 'A whole-string comparison; "0" is the only text zero is written as.', 'Testing the first character alone would also match nothing else, but the full text is clearer.', 'Handling the special middle case first.'),
      N(4, 'Returns the word Zero.', 'The number is zero, so it gets the third label.', 'The exact capitalised word the output asks for.', 'Returning "Positive" for zero is a common slip the problem rules out.', 'The middle answer of a three-way sign test.'),
      N(6, 'Checks whether the text starts with a minus sign.', 'Only negative numbers are written with a leading "-".', 'text[0] is the first character of the string.', 'text.startsWith("-") reads the same and is equally fast.', 'Reading a sign from printed text.'),
      N(7, 'Returns the word Negative.', 'A leading minus sign means n is below zero.', 'The exact capitalised word the output asks for.', 'A boolean would not match the expected text.', 'Mapping a test to a label.'),
      N(9, 'Returns the word Positive.', 'The text is not "0" and has no minus sign, so n is above zero.', 'Reached only when both checks above failed.', 'An else block would be equivalent.', 'The fall-through case of a three-way choice.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'Writing n as text takes one step per decimal digit, and about log₁₀|n| digits are stored.' },
  },
  optimal: {
    name: 'Compare with zero',
    idea: 'Numbers are ordered, so two comparisons with 0 settle the sign: greater than 0 is positive, less than 0 is negative, and the only number that is neither is zero itself. No text is built.',
    watch: ['n'],
    listing: `function solve({ n }) {
  if (n > 0) {
    return 'Positive';
  }
  if (n < 0) {
    return 'Negative';
  }
  return 'Zero';
}`,
    notes: [
      header,
      N(2, 'Checks whether n is greater than zero.', 'Any number above zero is positive by definition.', 'One comparison of two numbers.', 'Math.sign(n) returns -1, 0 or 1 in one call and could index a list of answers.', 'The first arm of a three-way sign test.'),
      N(3, 'Returns the word Positive.', 'n is above zero.', 'The exact capitalised word the output asks for.', 'Returning 1 would not match the expected text.', 'Mapping a comparison to a label.'),
      N(5, 'Checks whether n is less than zero.', 'Reached only when n is not positive, so this separates negatives from zero.', 'One comparison of two numbers.', 'Checking n === 0 first and falling through to Negative works equally well.', 'The second arm of a three-way sign test.'),
      N(6, 'Returns the word Negative.', 'n is below zero.', 'The exact capitalised word the output asks for.', 'Returning -1 would not match the expected text.', 'Mapping a comparison to a label.'),
      N(8, 'Returns the word Zero.', 'n is neither above nor below zero, so it is zero.', 'Reached only when both comparisons failed.', 'An explicit n === 0 test here would always be true, so it is left out.', 'The fall-through case of a three-way choice.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons, whatever the size of n, and nothing extra is stored.' },
  },
  teaching: {
    statement: 'Given one whole number n, say which side of zero it is on. Answer "Positive" when n is above zero, "Negative" when it is below zero, and "Zero" when it is exactly zero.',
    inputFormat: 'n: one whole number between -1000000000 and 1000000000.',
    outputFormat: 'One word, exactly as written: Positive, Negative or Zero.',
    intuition: 'There are three cases, not two. Zero is neither positive nor negative, so it needs its own answer. Two comparisons with 0 tell the three cases apart.',
    bruteForce: 'Print n as text and look at it: "0" is zero, a leading "-" is negative, the rest are positive. O(log n) time and memory for the text.',
    optimal: 'Compare n with 0 twice: above, below, or neither. O(1) time and memory.',
    edgeCases: ['n = 0 → Zero, not Positive.', 'n = -1000000000 and n = 1000000000, the ends of the range: one comparison still settles them, so even the largest values are instant.', 'n = -1 and n = 1, the values closest to zero.'],
    mistakes: ['Answering Positive for zero by testing n >= 0.', 'Writing the words in the wrong case ("positive") when the output expects "Positive".', 'Forgetting the third case and returning only two answers.'],
    hints: ['How many different answers are there?', 'Which number is neither greater than 0 nor less than 0?'],
    interview: 'Ask what zero should return before coding. Then two comparisons with 0 are the whole answer; mention Math.sign as a one-call alternative.',
  },
  examples: [
    { name: 'Exactly zero', raw: { n: '0' }, why: 'The case people forget: zero gets its own word.' },
    { name: 'A small negative', raw: { n: '-73' }, why: 'A minus sign, so the answer is Negative.' },
    { name: 'A positive power of two', raw: { n: '4096' }, why: 'Above zero, so the answer is Positive.' },
    { name: 'Lowest allowed value', raw: { n: '-1000000000' }, why: 'The bottom of the range is still one comparison away from its answer.' },
    { name: 'Highest allowed value', raw: { n: '1000000000' }, why: 'The top of the range: the answer does not depend on how large n is.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.15) return { n: '0' };
    const big = rand() < 0.5 ? 100 : MAX;
    return { n: S(randInt(rand, -big, big)) };
  },
});
