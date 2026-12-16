import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, err, gfg, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

const MAX = 30;

const header = solveNote(
  'returns the sum of a/b and c/d as a fully reduced fraction written "x/y"',
  'a, b (the first fraction) and c, d (the second)',
  'A plain function: two products give the sum, and one common divisor reduces it.',
  'Exact arithmetic with rationals: recipe scaling, music time signatures, gear ratios.',
);

function fraction(raw: string | undefined, field: string): Parsed<readonly [number, number]> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, 'Enter a fraction such as 3/7.');
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (m === null) return err(field, `"${text}" is not a fraction written as a/b with whole numbers.`);
  const top = Number(m[1]);
  const bottom = Number(m[2]);
  if (top < 1 || top > MAX) return err(field, `The numerator ${S(top)} is outside 1 to ${S(MAX)}.`);
  if (bottom < 1 || bottom > MAX) return err(field, `The denominator ${S(bottom)} is outside 1 to ${S(MAX)}.`);
  return { ok: true, input: [top, bottom] };
}

export const addTwoFractions = problem<In, string>({
  id: 'add-two-fractions',
  title: 'Add Two Fractions',
  source: restCredit(934, 'Add Two Fractions', [
    tufPage('add-two-fractions', 'Add Two Fractions'),
    gfg('add-two-fractions', 'Add two fractions'),
  ]),
  family: 'math',
  catalogueIds: ['t0934'],
  fields: [
    { name: 'frac1', label: 'First fraction', hint: `Written a/b, both whole numbers from 1 to ${S(MAX)}, for example 5/12.` },
    { name: 'frac2', label: 'Second fraction', hint: `Written c/d, both whole numbers from 1 to ${S(MAX)}, for example 7/18.` },
  ],
  limits: `Numerators and denominators from 1 to ${S(MAX)} here, so the divisor countdown stays short; the original allows 1 to 10⁴.`,
  parse(raw): Parsed<In> {
    const p = fraction(raw['frac1'], 'frac1');
    if (!p.ok) return p;
    const q = fraction(raw['frac2'], 'frac2');
    if (!q.ok) return q;
    return { ok: true, input: { a: p.input[0], b: p.input[1], c: q.input[0], d: q.input[1] } };
  },
  oracle({ a, b, c, d }) {
    const top = a * d + c * b;
    const bottom = b * d;
    let y = 1;
    while ((top * y) % bottom !== 0) y++;
    const x = (top * y) / bottom;
    return [S(x), S(y)].join('/');
  },
  format: (o) => o,
  pic(v, input) {
    const rows = [
      { label: 'a/b', text: `${S(input.a)}/${S(input.b)}`, hot: [] as number[], done: [] as number[] },
      { label: 'c/d', text: `${S(input.c)}/${S(input.d)}`, hot: [] as number[], done: [] as number[] },
    ];
    for (const name of ['num', 'den', 'g', 'x', 'y', 'r']) {
      if (typeof v[name] === 'number') rows.push({ label: name, text: S(v[name]), hot: [], done: [] });
    }
    return textViz(rows, 'the two fractions, the unreduced sum num/den and the divisor search');
  },
  brute: {
    name: 'Cross-multiply, then count a divisor down',
    idea: 'Over the common denominator b·d the sum is (a·d + c·b)/(b·d). To reduce it, try every candidate divisor g from the smaller of the two numbers down to 1; the first g that divides both is the greatest common divisor, so dividing by it leaves the reduced form.',
    watch: ['num', 'den', 'g'],
    listing: `function solve({ a, b, c, d }) {
  const num = a * d + c * b;
  const den = b * d;
  let g = Math.min(num, den);
  while (num % g !== 0 || den % g !== 0) {
    g--;
  }
  return \`\${num / g}/\${den / g}\`;
}`,
    notes: [
      header,
      N(2, 'Computes the numerator of the sum over the denominator b·d.', 'a/b becomes (a·d)/(b·d) and c/d becomes (c·b)/(b·d), so the tops simply add.', 'Two products and one addition: a * d + c * b.', 'Using the least common multiple as the denominator would give smaller numbers but needs a gcd first.', 'Adding any two fractions over a shared denominator.'),
      N(3, 'Computes the shared denominator b·d.', 'The product of the two denominators is always a common multiple of both.', 'One multiplication of b and d.', 'The least common multiple is smaller but needs extra work to find.', 'Building a common denominator in one step.'),
      N(4, 'Starts the divisor candidate g at the smaller of num and den.', 'No common divisor can be larger than the smaller number, so the countdown starts there.', 'Math.min picks the smaller of the two.', 'Counting up from 1 would need to run all the way to the end to be sure of the largest.', 'Searching downwards so the first hit is the largest.'),
      N(5, 'Keeps going while g fails to divide num or fails to divide den.', 'The loop stops at the first g that divides both, which is their greatest common divisor.', 'Two remainder tests joined with ||; g = 1 always divides, so the loop ends.', 'Euclid\'s remainder steps reach the same divisor far faster.', 'Trial division for a greatest common divisor.'),
      N(6, 'Moves g down by one.', 'This g is not a common divisor, so the next smaller one is tried.', 'g decreases by 1.', 'Jumping by more could skip the real common divisor.', 'The step of a countdown search.'),
      N(8, 'Returns the reduced fraction as "x/y".', 'Dividing both parts by their greatest common divisor leaves them sharing no factor.', 'A template string joins num / g and den / g with a slash.', 'Dropping "/1" for whole numbers would differ from the required x/y form.', 'Printing an exact rational result.'),
    ],
    complexity: { time: 'O(b·d)', space: 'O(1)', reason: 'The countdown can run from min(num, den) ≤ b·d all the way to 1 when the sum is already reduced; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Cross-multiply, then Euclid\'s algorithm',
    idea: 'Form the same sum (a·d + c·b)/(b·d), but find the greatest common divisor with Euclid\'s algorithm: replace the pair (x, y) by (y, x mod y) until y is 0; x is then the gcd. Each round at least halves the numbers every two steps, so it takes only a logarithmic number of rounds.',
    watch: ['num', 'den', 'x', 'y', 'r'],
    listing: `function solve({ a, b, c, d }) {
  const num = a * d + c * b;
  const den = b * d;
  let x = num;
  let y = den;
  let r = 0;
  while (y > 0) {
    r = x % y;
    x = y;
    y = r;
  }
  return \`\${num / x}/\${den / x}\`;
}`,
    notes: [
      header,
      N(2, 'Computes the numerator of the sum over the denominator b·d.', 'Over b·d the two tops are a·d and c·b, which simply add.', 'Two products and one addition.', 'The least common multiple of b and d would keep the numbers smaller, at the cost of a gcd first.', 'Adding fractions over a shared denominator.'),
      N(3, 'Computes the shared denominator b·d.', 'The product of the denominators is a common multiple of both.', 'One multiplication.', 'Any common multiple works; reduction at the end fixes the size.', 'Building a common denominator in one step.'),
      N(4, 'Copies num into x, the first number of Euclid\'s pair.', 'Euclid\'s algorithm changes its pair, and num is still needed at the end.', 'A plain copy into a let.', 'Writing a separate gcd function would hide the steps from the trace.', 'Keeping the original values while a loop rewrites copies.'),
      N(5, 'Copies den into y, the second number of the pair.', 'The pair (x, y) has the same common divisors as (num, den).', 'A plain copy into a let.', 'Starting with the pair in either order works; the first round swaps them if needed.', 'Setting up Euclid\'s algorithm.'),
      N(6, 'Declares r, the remainder of each round.', 'Declared before the loop so every step can show it.', 'It starts at 0 and is overwritten in each round.', 'A const inside the loop would hide it between rounds.', 'Holding a temporary value across a swap.'),
      N(7, 'Repeats while y is not yet 0.', 'When y reaches 0, x holds the greatest common divisor.', 'Each round replaces (x, y) by (y, x mod y), which keeps the common divisors.', 'Trial division from the top could take b·d rounds instead of a few.', 'The loop of Euclid\'s algorithm.'),
      N(8, 'Takes the remainder of x divided by y.', 'Any divisor of both x and y also divides x mod y, so nothing is lost.', 'The % operator gives the remainder.', 'Subtracting y repeatedly gives the same remainder much more slowly.', 'The key step of Euclid\'s algorithm.'),
      N(9, 'Moves y into x, the first place of the pair.', 'The new pair is (y, remainder), and y comes first.', 'A plain assignment.', 'A destructuring swap would hide the intermediate remainder.', 'Rotating the pair forward.'),
      N(10, 'Moves the remainder into y.', 'The remainder is smaller than y, so the pair shrinks every round.', 'A plain assignment from r.', 'Nothing simpler moves the pair on.', 'Finishing one round of Euclid\'s algorithm.'),
      N(12, 'Returns the reduced fraction as "x/y".', 'x is now the greatest common divisor, so dividing by it leaves no common factor.', 'A template string joins num / x and den / x with a slash.', 'A whole-number sum is still written with "/1" to keep the x/y form.', 'Printing an exact rational result.'),
    ],
    complexity: { time: 'O(log(b·d))', space: 'O(1)', reason: 'Euclid\'s algorithm takes a number of rounds proportional to the number of digits of the smaller value, at most about log(b·d); only a few numbers are stored.' },
  },
  teaching: {
    statement: 'Two positive fractions are given as text, each written "a/b". Add them and return the exact sum as text "x/y", reduced so that x and y share no common factor other than 1. A whole-number sum is still written with a denominator, for example "2/1".',
    inputFormat: 'frac1 and frac2: strings of the form "a/b", where a and b are positive whole numbers.',
    outputFormat: 'One string "x/y": the sum in lowest terms, with y = 1 when the sum is a whole number.',
    intuition: 'Put both fractions over the common denominator b·d: the sum is (a·d + c·b)/(b·d). That fraction is correct but usually not reduced; dividing top and bottom by their greatest common divisor gives lowest terms.',
    bruteForce: 'Find the greatest common divisor by trying every number from min(num, den) down to 1: up to O(b·d) remainder checks.',
    optimal: 'Find it with Euclid\'s algorithm, (x, y) → (y, x mod y) until y is 0: O(log(b·d)) rounds.',
    edgeCases: ['The sum is a whole number, as in 1/3 + 2/3 → "1/1".', 'The sum is already reduced, so the greatest common divisor is 1.', 'Both fractions have the same denominator; b·d is still a valid common denominator.', 'Unreduced inputs such as 4/6 are allowed; the final reduction handles them.'],
    mistakes: ['Adding tops and bottoms separately (1/2 + 1/3 is not 2/5).', 'Forgetting to reduce the result.', 'Reducing by a common factor but not the greatest one, leaving the result only partly reduced.', 'Dropping the "/1" when the required form is always x/y.'],
    hints: ['What do a/b and c/d look like over the denominator b·d?', 'What single number divides both the top and the bottom and leaves nothing more to cancel?'],
    interview: 'Ask whether the result must be reduced and how a whole number should be written. Then cross-multiply and reduce with gcd; mention that with large values you would reduce by gcd(b, d) first, using the least common multiple, to keep products from overflowing.',
  },
  examples: [
    { name: 'Different denominators', raw: { frac1: '5/12', frac2: '7/18' }, why: 'Over 216 the sum is 174/216; the gcd 6 reduces it to 29/36.' },
    { name: 'Same denominator, big cancel', raw: { frac1: '2/9', frac2: '4/9' }, why: '2·9 + 4·9 = 54 over 81; the gcd is 27, giving 2/3.' },
    { name: 'Whole-number result', raw: { frac1: '1/3', frac2: '2/3' }, why: 'The sum is 9/9, so the divisor search stops at once and the answer is written 1/1.' },
    { name: 'Already reduced', raw: { frac1: '29/30', frac2: '30/29' }, why: '1741/870 shares no factor, so the countdown runs all the way to 1: the worst case for the brute force.' },
  ],
  generate(rand) {
    const top = rand() < 0.3 ? 6 : MAX;
    const f = (): string => `${S(randInt(rand, 1, top))}/${S(randInt(rand, 1, top))}`;
    return { frac1: f(), frac2: f() };
  },
});
