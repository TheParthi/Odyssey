import type { Parsed } from '../../../types.js';
import { N, arrayViz, err, gfg, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly poly1: number[];
  readonly poly2: number[];
}

const header = solveNote(
  'returns the coefficients of poly1 × poly2, lowest power first',
  'poly1 and poly2',
  'A plain function is enough; the polynomials are plain arrays of coefficients.',
  'Combining generating functions, multiplying big numbers digit by digit, or convolving two signals.',
);

/** Real parts of a list of [re, im] pairs, rounded to two decimals for the picture. */
const realParts = (xs: unknown): number[] => (Array.isArray(xs) ? xs.map((p) => (Array.isArray(p) && typeof p[0] === 'number' ? Math.round(p[0] * 100) / 100 : 0)) : []);

/** The [re, im] pairs at even (start 0) or odd (start 1) positions, rounded, as text for a step. */
function pairsText(xs: unknown, start: number): string {
  if (!Array.isArray(xs)) return '[]';
  const picked = xs.filter((_, j) => j % 2 === start).map((p) => (Array.isArray(p) ? `[${p.map((x) => String(typeof x === 'number' ? Math.round(x * 100) / 100 : x)).join(', ')}]` : String(p)));
  return `[${picked.join(', ')}]`;
}

/** The butterfly angle for the step, from the watched sign, k and n. */
function angleText(v: Readonly<Record<string, unknown>>): string {
  const { sign, k, n } = v;
  if (typeof sign !== 'number' || typeof k !== 'number' || typeof n !== 'number') return '?';
  return String(Math.round(((sign * 2 * Math.PI * k) / n) * 1000) / 1000);
}

function coefficients(raw: string | undefined, field: string): Parsed<number[]> {
  const p = intList(raw, field, { min: 1, max: 6, lo: -1000, hi: 1000 });
  if (!p.ok) return p;
  if (p.input.every((c) => c === 0)) return err(field, 'At least one coefficient must be non-zero.');
  return p;
}

function randPoly(rand: () => number): number[] {
  const n = rand() < 0.9 ? randInt(rand, 1, 3) : randInt(rand, 4, 6);
  const hi = rand() < 0.5 ? 9 : 1000;
  const p: number[] = Array.from({ length: n }, () => (rand() < 0.15 ? 0 : randInt(rand, -hi, hi)));
  if (!p.some((c) => c !== 0)) p[randInt(rand, 0, n - 1)] = randInt(rand, 1, hi);
  return p;
}

export const multiplyTwoPolynomials = problem<In, number[]>({
  id: 'multiply-two-polynomials',
  title: 'Multiply Two Polynomials',
  source: restCredit(1081, 'Multiply Two Polynomials', [
    tufPage('multiply-two-polynomials', 'Multiply Two Polynomials'),
    gfg('multiply-two-polynomals0721', 'Multiply two polynomials'),
  ]),
  family: 'math',
  catalogueIds: ['t1081'],
  fields: [
    { name: 'poly1', label: 'Polynomial 1', hint: 'Coefficients from x⁰ upwards, whole numbers −1000 to 1000, 1 to 6 of them, not all zero.' },
    { name: 'poly2', label: 'Polynomial 2', hint: 'Coefficients from x⁰ upwards, whole numbers −1000 to 1000, 1 to 6 of them, not all zero.' },
  ],
  limits: 'Each polynomial has 1–6 coefficients from −1000 to 1000, not all zero. (The original allows up to 50,000 coefficients each; six keep every butterfly of the FFT readable.)',
  parse(raw): Parsed<In> {
    const a = coefficients(raw['poly1'], 'poly1');
    if (!a.ok) return a;
    const b = coefficients(raw['poly2'], 'poly2');
    if (!b.ok) return b;
    return { ok: true, input: { poly1: a.input, poly2: b.input } };
  },
  oracle({ poly1, poly2 }) {
    return Array.from({ length: poly1.length + poly2.length - 1 }, (_, d) => {
      let total = 0;
      for (let p = Math.max(0, d - poly2.length + 1); p <= Math.min(d, poly1.length - 1); p++) total += (poly1[p] ?? 0) * (poly2[d - p] ?? 0);
      return total;
    });
  },
  format: (o) => o.map((c) => String(c === 0 ? 0 : c)).join(', '),
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const k = v['k'];
      const n = v['n'];
      const marks: Record<string, number> = {};
      if (typeof k === 'number' && typeof n === 'number' && k < n / 2) {
        marks['k'] = k;
        marks['k+n/2'] = k + n / 2;
      }
      return arrayViz(realParts(v['a']), { marks, highlight: Object.values(marks) });
    }
    if (Array.isArray(v['out']) && v['out'].length > 0) return arrayViz(v['out'] as number[]);
    if (Array.isArray(v['fc']) && v['fc'].length > 0) return arrayViz(realParts(v['fc']));
    if (Array.isArray(v['fa'])) return arrayViz(realParts(v['fa']));
    return arrayViz(input.poly1);
  },
  brute: {
    name: 'Schoolbook: every term times every term',
    idea: 'Multiply each coefficient of the first polynomial by each coefficient of the second. The term x^i times x^j lands on power i + j, so add the product into slot i + j of the answer. Simple and exact, but n × m multiplications.',
    watch: ['out', 'i', 'j'],
    pic(v) {
      const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
      const i = v['i'];
      const j = v['j'];
      if (typeof i === 'number' && typeof j === 'number' && i + j < out.length) return arrayViz(out, { marks: { 'i+j': i + j }, highlight: [i + j] });
      return arrayViz(out);
    },
    listing: `function solve({ poly1, poly2 }) {
  const out = Array(poly1.length + poly2.length - 1).fill(0);
  for (let i = 0; i < poly1.length; i++) {
    for (let j = 0; j < poly2.length; j++) {
      out[i + j] += poly1[i] * poly2[j];
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the answer out, one zero per power of the product.', 'Degrees add, so the product has n + m - 1 coefficients.', 'Array(len).fill(0) makes a zeroed array of that length.', 'Growing the array on demand would need extra checks for missing slots.', 'Preparing an accumulator array of known size.'),
      N(3, 'Picks the term i of the first polynomial.', 'Every term of poly1 must meet every term of poly2.', 'i runs over all indices of poly1.', 'Iterating over output powers instead gives the same sums in another order.', 'The outer loop of a convolution.'),
      N(4, 'Picks the term j of the second polynomial.', 'Each pair (i, j) contributes exactly one product.', 'j runs over all indices of poly2.', 'Skipping zero coefficients would save time on sparse inputs.', 'The inner loop of a convolution.'),
      N(5, 'Adds poly1[i] × poly2[j] into the coefficient of power i + j.', 'x^i times x^j equals x^(i+j), so the product belongs in that slot.', 'The += accumulates contributions from every pair with the same sum of powers.', 'Writing with = would overwrite other pairs landing on the same power.', 'Accumulating a convolution sum.'),
      N(8, 'Returns the product\'s coefficients, lowest power first.', 'Every pair of terms has been added in.', 'out has exactly n + m - 1 entries; zeros are kept.', 'Trimming trailing zeros would change the expected length.', 'The end of an all-pairs accumulation.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n + m)', reason: 'Two nested loops make n × m multiplications; the answer holds n + m - 1 coefficients.' },
  },
  optimal: {
    name: 'Fast Fourier Transform',
    idea: 'Evaluate both polynomials at the complex roots of unity with an FFT, multiply the values point by point (a product of values is the value of the product), then turn the values back into coefficients with the inverse FFT. Each transform splits into even and odd halves recursively, so it costs O(N log N).',
    watch: ['len', 'size', 'fa', 'fb', 'fc', 'out', 'a', 'sign', 'n', 'k', 't'],
    say: {
      7: (v) => `Takes the entries at even positions of a into ev: ${pairsText(v['a'], 0)}.`,
      8: (v) => `Takes the entries at odd positions of a into od: ${pairsText(v['a'], 1)}.`,
      12: (v) => `Computes the angle of w^k: sign × 2π × k / n = ${angleText(v)} radians.`,
    },
    listing: `function solve({ poly1, poly2 }) {
  function fft(a, sign) {
    const n = a.length;
    if (n === 1) {
      return;
    }
    const ev = a.filter((z, j) => j % 2 === 0);
    const od = a.filter((z, j) => j % 2 === 1);
    fft(ev, sign);
    fft(od, sign);
    for (let k = 0; k < n / 2; k++) {
      const ang = sign * 2 * Math.PI * k / n;
      const t = [Math.cos(ang) * od[k][0] - Math.sin(ang) * od[k][1], Math.cos(ang) * od[k][1] + Math.sin(ang) * od[k][0]];
      a[k] = [ev[k][0] + t[0], ev[k][1] + t[1]];
      a[k + n / 2] = [ev[k][0] - t[0], ev[k][1] - t[1]];
    }
  }
  const len = poly1.length + poly2.length - 1;
  let size = 1;
  while (size < len) {
    size *= 2;
  }
  const fa = poly1.concat(Array(size - poly1.length).fill(0)).map((x) => [x, 0]);
  const fb = poly2.concat(Array(size - poly2.length).fill(0)).map((x) => [x, 0]);
  const fc = [];
  const out = [];
  fft(fa, -1);
  fft(fb, -1);
  fc.push(...fa.map((p, i) => [p[0] * fb[i][0] - p[1] * fb[i][1], p[0] * fb[i][1] + p[1] * fb[i][0]]));
  fft(fc, 1);
  while (out.length < len) {
    out.push(Math.round(fc[out.length][0] / size));
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Defines and, when called, enters the recursive FFT on a with direction sign.', 'It replaces the complex values in a with their discrete Fourier transform, in place.', 'Each entry of a is a pair [real, imaginary]; sign -1 is the forward direction and +1 the inverse.', 'An iterative bit-reversal FFT avoids recursion and the copies of each half.', 'Divide-and-conquer on polynomial evaluation.'),
      N(3, 'Reads the current length n.', 'The roots of unity and the halves depend on it.', 'a.length is always a power of two here.', 'Passing n as an argument would duplicate information already in the array.', 'Getting the size of the subproblem.'),
      N(4, 'Checks for the base case of a single value.', 'A polynomial with one coefficient evaluates to itself at every point.', 'n === 1 means nothing remains to split.', 'Stopping at n === 2 with a hand-written butterfly saves calls.', 'The base case of a recursion.'),
      N(5, 'Returns without changing anything.', 'The transform of one value is that value.', 'A bare return; the array stays as it is.', 'Returning the array would also work if the function were not in place.', 'Ending a recursive branch.'),
      N(7, 'Takes the entries at even positions into ev.', 'p(x) = even(x²) + x · odd(x²) splits the problem into two halves.', 'filter keeps the pairs whose index is even.', 'A loop writing into a preallocated half avoids callback overhead.', 'The even half of a radix-2 split.'),
      N(8, 'Takes the entries at odd positions into od.', 'The odd coefficients form the second half-size polynomial.', 'filter keeps the pairs whose index is odd.', 'A strided view without copying is what in-place FFTs use.', 'The odd half of a radix-2 split.'),
      N(9, 'Transforms the even half recursively.', 'Its values at the (n/2)-th roots of unity are needed below.', 'A recursive call rewrites ev in place.', 'Computing all levels bottom-up is the iterative version.', 'Solving the first half of a divide-and-conquer.'),
      N(10, 'Transforms the odd half recursively.', 'Its values are combined with the even half\'s values below.', 'A recursive call rewrites od in place.', 'Both halves are independent and could run in parallel.', 'Solving the second half of a divide-and-conquer.'),
      N(11, 'Visits each index k of the first half.', 'Each k produces two outputs, at k and k + n/2.', 'k runs from 0 to n/2 - 1.', 'Looping over all n outputs would compute each twiddle twice.', 'The butterfly loop of an FFT.'),
      N(12, 'Computes the angle of the root of unity w^k.', 'Output k evaluates at w^k with w = e^(sign·2πi/n).', 'sign × 2π × k / n, in radians.', 'Precomputing all angles once per size avoids repeated trigonometry.', 'Choosing evaluation points on the unit circle.'),
      N(13, 'Computes t, the twiddle w^k times the odd value od[k].', 'This is the x · odd(x²) part of the evaluation at w^k.', 'w^k = cos + i·sin; the pair is the complex product (ac - bd, ad + bc).', 'A small complex-number helper would hide the formula behind a call.', 'Complex multiplication by a root of unity.'),
      N(14, 'Sets output k to the even value plus t.', 'p(w^k) = even(w^2k) + w^k · odd(w^2k).', 'Adds the real parts and the imaginary parts separately.', 'Writing into a new array instead of a is the out-of-place style.', 'The top half of a butterfly.'),
      N(15, 'Sets output k + n/2 to the even value minus t.', 'w^(k + n/2) = -w^k, so the same pieces give the second output with a minus sign.', 'Subtracts the real parts and the imaginary parts separately.', 'Recomputing that point from scratch would double the work.', 'The bottom half of a butterfly.'),
      N(18, 'Works out len, the number of coefficients in the product.', 'The degrees add, so n + m - 1 coefficients come out.', 'Plain arithmetic on the two lengths.', 'Computing the degree instead would need a final +1 anyway.', 'Sizing the result of a convolution.'),
      N(19, 'Starts the transform size at 1.', 'This FFT splits arrays in half, so its length must be a power of two.', 'let, because the loop below doubles it.', 'Math.ceil(Math.log2(len)) gives the exponent directly but invites rounding doubts.', 'Finding the next power of two.'),
      N(20, 'Keeps doubling while size is too small to hold every coefficient.', 'With fewer than len points the product would wrap around and mix powers.', 'Compares size with len before each doubling.', 'A bit trick on len - 1 finds the same power faster but is harder to read.', 'Rounding a length up to a power of two.'),
      N(21, 'Doubles the transform size.', 'Powers of two let the transform halve cleanly at every level.', 'size *= 2 multiplies in place.', 'size <<= 1 is the bitwise way to double.', 'Growing a capacity geometrically.'),
      N(23, 'Builds fa: poly1 padded with zeros to size, as complex pairs.', 'The FFT needs exactly size complex inputs; extra high powers are zero.', 'concat appends the zeros to a copy, and map turns each x into [x, 0].', 'Two separate real and imaginary arrays are the other common layout.', 'Zero-padding before a transform.'),
      N(24, 'Builds fb: poly2 padded the same way.', 'Both inputs must be transformed at the same size so values can be paired.', 'concat appends the zeros to a copy, and map makes [x, 0] pairs.', 'Padding to different sizes would evaluate at different points and break the pairing.', 'Zero-padding before a transform.'),
      N(25, 'Creates fc, the list that will hold the product\'s values.', 'Declaring it before the transforms keeps it in view during every step.', 'An empty array; it is filled once both transforms are done.', 'Building it with map in one go is the same work, just declared later.', 'Preparing an output array.'),
      N(26, 'Creates out for the final integer coefficients.', 'Only the first len values of the result are real coefficients; the rest is padding.', 'An empty array filled by push at the end.', 'Slicing fc and mapping it would do the same in one line.', 'Preparing the answer list.'),
      N(27, 'Transforms poly1 into its values at the size-th roots of unity.', 'Point values multiply simply, unlike coefficients.', 'fft rewrites fa in place; sign -1 means the forward direction.', 'Evaluating at size points directly would cost O(size²).', 'The forward transform of a convolution.'),
      N(28, 'Transforms poly2 the same way.', 'Both polynomials must be evaluated at the same points.', 'fft rewrites fb in place.', 'One complex FFT can transform two real inputs at once, a later optimisation.', 'The forward transform of a convolution.'),
      N(29, 'Multiplies the two value lists point by point into fc.', 'The value of the product polynomial at a point is the product of the two values there.', 'Each new pair is the complex product (ac - bd, ad + bc) of fa[i] and fb[i].', 'Gauss\'s trick uses three real multiplications per point instead of four.', 'Pointwise multiplication in the transformed domain.'),
      N(30, 'Runs the inverse transform on the product values.', 'It turns point values back into coefficients.', 'Same fft with sign +1; the division by size happens afterwards.', 'Swapping real and imaginary parts around a forward FFT is an equivalent trick.', 'The inverse transform of a convolution.'),
      N(31, 'Keeps going until out holds len coefficients.', 'Exactly len coefficients belong to the answer; the rest of fc is padding.', 'out.length is both the count so far and the index of the next coefficient.', 'A for loop with its own index i does the same with one more variable.', 'Reading out a result.'),
      N(32, 'Divides the real part of fc[out.length] by size and rounds it to a whole number.', 'The inverse transform leaves values scaled by size, and floating point adds tiny errors.', 'Math.round removes errors far below 0.5, since true coefficients are integers.', 'For huge coefficients a number-theoretic transform avoids floating point altogether.', 'Cleaning up a floating-point FFT result.'),
      N(34, 'Returns the product\'s coefficients, lowest power first.', 'All len coefficients have been recovered.', 'out holds whole numbers, zeros included.', 'Trimming trailing zeros would change the expected length.', 'The end of an FFT multiplication.'),
    ],
    complexity: { time: 'O(N log N)', space: 'O(N)', reason: 'N is n + m rounded up to a power of two; each of the three transforms does O(N) work on each of log N levels, and the arrays hold O(N) values (recursion copies total O(N log N) in this simple version).' },
  },
  teaching: {
    statement: 'Two polynomials are given as lists of whole-number coefficients, lowest power first: [c0, c1, c2] means c0 + c1·x + c2·x². Return the coefficients of their product in the same order. The answer always has (length of the first + length of the second − 1) entries, zeros included.',
    inputFormat: 'poly1, poly2: lists of whole numbers, coefficient of x⁰ first. Each has at least one non-zero entry.',
    outputFormat: 'A list of whole numbers: the product\'s coefficients from x⁰ upwards.',
    intuition: 'x^i times x^j is x^(i+j), so every pair of terms adds into one slot: that is a convolution. Coefficients are hard to multiply quickly, but values are easy: if you know both polynomials\' values at enough points, the product\'s values are just products. The FFT moves between coefficients and values in O(N log N).',
    bruteForce: 'The schoolbook method: multiply every term by every term and add into slot i + j. O(n·m) time, O(n + m) memory — and in practice the right choice for small inputs.',
    optimal: 'FFT both inputs (padded to a power of two at least n + m − 1), multiply pointwise, inverse FFT, divide by the size and round. O(N log N) time, O(N) memory.',
    edgeCases: ['Both polynomials are a single constant → the answer is their product, one number.', 'Negative coefficients → products can cancel, giving zeros in the middle of the answer.', 'Trailing zero coefficients → they stay; the answer length is fixed at n + m − 1.', 'Large inputs → FFT rounding needs care; values up to about 10¹⁰ are still safe in doubles at these sizes.'],
    mistakes: ['Writing out[i + j] = … instead of += …, losing other pairs with the same power.', 'Padding the FFT to only max(n, m): the product wraps around and mixes high and low powers.', 'Forgetting to divide by the size after the inverse transform, or not rounding the floating-point result.'],
    hints: ['Which power does the product of term i and term j land on?', 'If you knew both polynomials\' values at the same points, how would you get the product\'s values at those points?'],
    interview: 'Start with the O(n·m) double loop; it is often all that is expected. If asked to go faster, mention Karatsuba (O(n^1.58)) and FFT (O(N log N)), and the rounding and padding pitfalls of a floating-point FFT.',
  },
  examples: [
    { name: 'Linear times quadratic', raw: { poly1: '2, 1', poly2: '3, -1, 4' }, why: '(2 + x)(3 − x + 4x²) = 6 + x + 7x² + 4x³.' },
    { name: 'Two constants', raw: { poly1: '5', poly2: '-7' }, why: 'The smallest case: each list has one coefficient and the product is -35.' },
    { name: 'Cancellation and a kept zero', raw: { poly1: '1, 1', poly2: '1, -1, 0' }, why: '(1 + x)(1 − x) = 1 − x²: the x term cancels to 0 and the x³ slot stays 0.' },
    { name: 'Negative coefficients', raw: { poly1: '-3, 0, 2', poly2: '4, -5' }, why: 'Signs mix: (−3 + 2x²)(4 − 5x) = −12 + 15x + 8x² − 10x³.' },
  ],
  generate(rand) {
    return { poly1: randPoly(rand).join(', '), poly2: randPoly(rand).join(', ') };
  },
});
