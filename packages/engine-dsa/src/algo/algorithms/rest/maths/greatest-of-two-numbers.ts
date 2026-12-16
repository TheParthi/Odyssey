import { textViz } from '../../basics/kit.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'returns the larger of the two numbers a and b',
  'a and b',
  'A plain function: two numbers in, one out, nothing needs a class.',
  'Clamping values, keeping a running best, picking the later of two times or the higher of two prices.',
);

const LIM = 1_000_000;
const DEC = /^-?\d+(\.\d{1,6})?$/;

function decimal(raw: string | undefined, field: string): Parsed<number> {
  const text = (raw ?? '').trim();
  if (!DEC.test(text)) return err(field, `Enter one number with at most 6 decimal places${text === '' ? '' : `; "${text}" is not one`}.`);
  const x = Number(text);
  if (Math.abs(x) > LIM) return err(field, `${text} is outside -1000000 to 1000000.`);
  return { ok: true, input: x };
}

/** Rounded to 6 decimal places, the precision the problem works in. */
const six = (x: number): string => S(Number(x.toFixed(6)));

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = [
    { label: 'a', text: S(input.a) },
    { label: 'b', text: S(input.b) },
  ];
  for (const name of ['gap', 'big']) if (typeof v[name] === 'number') rows.push({ label: name, text: six(v[name]) });
  return textViz(rows, 'the two numbers and the values computed from them');
}

export const greatestOfTwoNumbers = problem<In, number>({
  id: 'greatest-of-two-numbers',
  title: 'Greatest of Two Numbers',
  source: restCredit(825, 'Greatest of Two Numbers', [
    page('TakeUForward practice page: "Greatest of Two Numbers"', 'https://takeuforward.org/practice/dsa/greatest-of-two-numbers'),
  ]),
  family: 'math',
  catalogueIds: ['t0825'],
  fields: [
    { name: 'a', label: 'a', hint: 'A number from -1000000 to 1000000 with up to 6 decimal places, for example 7.25.' },
    { name: 'b', label: 'b', hint: 'A number from -1000000 to 1000000 with up to 6 decimal places, for example -3.5.' },
  ],
  limits: '−10⁶ ≤ a, b ≤ 10⁶, at most 6 decimal places. (The original allows ±10⁹; ±10⁶ keeps the arithmetic method exact to 6 decimals in double precision.)',
  parse(raw): Parsed<In> {
    const a = decimal(raw['a'], 'a');
    if (!a.ok) return a;
    const b = decimal(raw['b'], 'b');
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    return Math.max(a, b);
  },
  format: (o) => six(o),
  pic,
  brute: {
    name: 'Half of the sum plus the gap',
    idea: 'The larger number is the midpoint of the two plus half the distance between them: (a + b + |a − b|) / 2. It finds the maximum with arithmetic only, no comparison of a with b in the code.',
    watch: ['gap', 'big'],
    listing: `function solve({ a, b }) {
  const gap = Math.abs(a - b);
  const big = (a + b + gap) / 2;
  return big;
}`,
    notes: [
      header,
      N(2, 'Measures the distance between a and b.', 'The larger number sits half this distance above the midpoint.', 'Math.abs turns a − b into a non-negative distance.', 'Squaring and taking a root would also give a distance, with more rounding.', 'Branch-free formulas, such as in shaders or bit tricks.'),
      N(3, 'Computes (a + b + gap) / 2, the larger number.', 'a + b is twice the midpoint; adding the full gap lands on twice the larger value.', 'Dividing by 2 halves it back; decimals can pick up tiny rounding errors here.', 'Using (a + b − gap) / 2 gives the smaller number instead.', 'Expressing max and min with arithmetic only.'),
      N(4, 'Returns the larger number.', 'The formula already produced it.', 'The answer is shown rounded to 6 decimal places, hiding float noise.', 'A direct comparison avoids the rounding issue entirely.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A subtraction, an absolute value, two additions and a division, whatever the numbers are.' },
  },
  optimal: {
    name: 'Compare the two directly',
    idea: 'Ask whether a is at least b. If so a is the answer, otherwise b is. One comparison, no arithmetic, so no rounding can creep in. Also O(1), like the formula: the gain is exactness and clarity, not speed.',
    watch: [],
    listing: `function solve({ a, b }) {
  if (a >= b) {
    return a;
  }
  return b;
}`,
    notes: [
      header,
      N(2, 'Checks whether a is at least as large as b.', 'Whichever side wins this test is the larger number.', 'Uses >= so equal inputs return a, which equals b anyway.', 'Math.max(a, b) does the same comparison inside a library call.', 'Any two-way choice between values.'),
      N(3, 'Returns a as the answer.', 'a is not smaller than b.', 'The number is returned exactly as given, with no rounding.', 'Returning b when they are equal would be equally correct.', 'The first branch of a two-way choice.'),
      N(5, 'Returns b as the answer.', 'The check failed, so b is strictly larger.', 'Reached only when a < b.', 'An else block around it would be equivalent.', 'The fall-through branch of a two-way choice.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One comparison and one return; nothing is stored beyond the inputs.' },
  },
  teaching: {
    statement: 'Given two numbers a and b, which may have a fractional part, return the larger one. If they are equal, return that value.',
    inputFormat: 'a and b: numbers from −10⁶ to 10⁶ with at most 6 decimal places.',
    outputFormat: 'One number, the larger of a and b, shown to at most 6 decimal places with trailing zeros dropped.',
    intuition: 'The larger of two numbers is the one that wins a single comparison. Arithmetic can find it too, as the midpoint plus half the gap.',
    bruteForce: 'Compute (a + b + |a − b|) / 2 — a roundabout arithmetic route. O(1), but decimals may pick up tiny rounding errors.',
    optimal: 'Compare a >= b and return the winner. O(1) as well; better because it is exact and obvious, not because it is faster.',
    edgeCases: ['a equals b: either one is correct.', 'Both negative: −4.000001 is larger than −12.', 'Values that differ only in the 6th decimal place.'],
    mistakes: ['Comparing absolute values, which picks −12 over −4.', 'Comparing decimal numbers as text, where "9.5" sorts after "10.25".', 'Printing a raw floating-point result like 0.30000000000000004 instead of rounding.'],
    hints: ['One comparison is enough; which way should ties go?', 'For the arithmetic route: where is the midpoint of a and b, and how far is the larger one from it?'],
    interview: 'Write the comparison. If asked for a branch-free version, give (a + b + |a − b|) / 2 and point out its overflow and rounding risks. Both are constant time.',
  },
  examples: [
    { name: 'a is larger', raw: { a: '7.25', b: '-3.5' }, why: 'A positive against a negative: a = 7.25 wins the comparison.' },
    { name: 'Both negative', raw: { a: '-12', b: '-4.000001' }, why: '−4.000001 is closer to zero, so b is larger; the 6th decimal place is kept.' },
    { name: 'Equal', raw: { a: '2.5', b: '2.5' }, why: 'Ties return the shared value 2.5; the >= check returns a.' },
    { name: 'Float noise', raw: { a: '0.03', b: '0.036' }, why: 'The formula route computes 0.036000000000000004 in floating point; rounding to 6 places shows 0.036, the comparison returns b exactly.' },
  ],
  generate(rand) {
    const pick = (): string => {
      const r = rand();
      if (r < 0.3) return S(randInt(rand, -20, 20));
      const whole = randInt(rand, -LIM + 1, LIM - 1);
      const frac = S(randInt(rand, 0, 999_999)).padStart(6, '0');
      return `${whole < 0 ? '-' : ''}${S(Math.abs(whole))}.${frac}`;
    };
    const a = pick();
    return { a, b: rand() < 0.15 ? a : pick() };
  },
});
