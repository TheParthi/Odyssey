import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly expression: string;
}

const header = solveNote(
  'adds and subtracts the fractions in the expression and returns the result as a fully reduced "p/q" string',
  'expression',
  'A plain function is enough; the running total is just two integers.',
  'Exact arithmetic with fractions, where decimals would lose precision.',
);

const FRACTION = /^-?\d+\/\d+([+-]\d+\/\d+)*$/;

function divisor(x: number, y: number): number {
  let a = x;
  let b = y;
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export const evaluateFractionExpression = problem<In, string>({
  id: 'evaluate-fraction-expression',
  title: 'Evaluate Fraction Expression',
  source: restCredit(1335, 'Evaluate Fraction Expression', [
    page('TakeUForward practice page: "Evaluate Fraction Expression"', 'https://takeuforward.org/practice/dsa/evaluate-fraction-expression'),
  ]),
  family: 'math',
  catalogueIds: ['t1335'],
  fields: [
    { name: 'expression', label: 'Expression', hint: 'Fractions like 3/4 joined by + or -, e.g. -1/2+5/6-2/3. 1 to 10 fractions; each part 1 to 10, already reduced.' },
  ],
  limits: '1 to 10 fractions, at most 100 characters; every numerator and denominator from 1 to 10 and each fraction already in lowest terms; only the first fraction may carry a minus sign in front. (Same as the original.)',
  parse(raw): Parsed<In> {
    const s = (raw['expression'] ?? '').replace(/\s+/g, '');
    if (s === '') return err('expression', 'Enter an expression such as 1/2+1/3.');
    if (s.length > 100) return err('expression', `${S(s.length)} characters is over the limit of 100.`);
    if (!FRACTION.test(s)) return err('expression', 'Write fractions as numerator/denominator joined by + or -, with an optional minus only at the very start.');
    const parts = s.match(/\d+\/\d+/g) ?? [];
    if (parts.length > 10) return err('expression', `${S(parts.length)} fractions is over the limit of 10.`);
    for (const p of parts) {
      const [a, b] = p.split('/').map(Number) as [number, number];
      if (a < 1 || a > 10 || b < 1 || b > 10) return err('expression', `In ${p}, both numbers must be from 1 to 10.`);
      if (divisor(a, b) !== 1) return err('expression', `${p} is not in lowest terms; every fraction must already be reduced.`);
    }
    return { ok: true, input: { expression: s } };
  },
  oracle({ expression }) {
    let total = 0;
    let sign = 1;
    let k = 0;
    while (k < expression.length) {
      const c = expression[k] ?? '';
      if (c === '-' || c === '+') {
        sign = c === '-' ? -1 : 1;
        k++;
        continue;
      }
      let slash = k;
      while (expression[slash] !== '/') slash++;
      let end = slash + 1;
      while (end < expression.length && /\d/.test(expression[end] ?? '')) end++;
      const a = Number(expression.slice(k, slash));
      const b = Number(expression.slice(slash + 1, end));
      total += (sign * a * 2520) / b;
      k = end;
    }
    let p = total;
    let q = 2520;
    for (const prime of [2, 3, 5, 7]) {
      while (q % prime === 0 && p % prime === 0) {
        p /= prime;
        q /= prime;
      }
    }
    return `${S(p === 0 ? 0 : p)}/${S(p === 0 ? 1 : q)}`;
  },
  format: (o) => o,
  pic(v): Viz {
    const top = typeof v['top'] === 'number' ? v['top'] : 0;
    const bottom = typeof v['bottom'] === 'number' ? v['bottom'] : 1;
    const values: number[] = [top, bottom];
    const marks: Record<string, number> = { top: 0, bottom: 1 };
    if (typeof v['a'] === 'number' && typeof v['b'] === 'number') {
      values.push(v['a'], v['b']);
      marks['a'] = 2;
      marks['b'] = 3;
    }
    return arrayViz(values, { marks, highlight: values.length > 2 ? [2, 3] : [0, 1] });
  },
  brute: {
    name: 'Multiply all denominators, reduce once at the end',
    idea: 'Add each fraction to a running total over the product of all denominators seen so far (a/b + c/d = (ad + cb)/bd), without simplifying. At the end divide top and bottom by their greatest common divisor, found with Euclid\'s loop. Simple, but the numbers grow with every fraction.',
    watch: ['parts', 'part', 'a', 'b', 'top', 'bottom', 'x', 'y', 'r'],
    listing: `function solve({ expression }) {
  const parts = expression.match(/[+-]?\\d+\\/\\d+/g);
  let top = 0;
  let bottom = 1;
  for (const part of parts) {
    const [a, b] = part.split('/').map(Number);
    top = top * b + a * bottom;
    bottom = bottom * b;
  }
  let x = Math.abs(top);
  let y = bottom;
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return top / x + '/' + bottom / x;
}`,
    notes: [
      header,
      N(2, 'Splits the text into signed fractions such as "-3/4" and "+1/2".', 'Keeping the sign with its fraction turns every - into adding a negative number.', 'The pattern takes an optional sign, digits, a slash and digits, as many times as it matches.', 'Walking the text character by character works but needs more bookkeeping.', 'Tokenising simple arithmetic text.'),
      N(3, 'Starts the running numerator at 0.', 'An empty sum is 0, written 0/1.', 'top holds the numerator of the running total.', 'Starting from the first fraction instead needs a special case.', 'Accumulating a sum of fractions.'),
      N(4, 'Starts the running denominator at 1.', 'Together with top = 0 it represents 0/1.', 'bottom holds the denominator of the running total.', 'Any non-zero start works, but 1 keeps the numbers smallest.', 'Accumulating a sum of fractions.'),
      N(5, 'Takes the fractions one at a time.', 'Each one is added to the running total.', 'for...of walks the list of matched pieces in order.', 'Adding in any order gives the same total; left to right is natural.', 'Folding a list into one value.'),
      N(6, 'Reads the numerator a (with its sign) and the denominator b.', 'The arithmetic needs the two numbers, not the text.', 'split("/") gives two strings and Number turns "+3" into 3 and "-3" into -3.', 'parseInt also works, but Number keeps it to one call per part.', 'Parsing a token into numbers.'),
      N(7, 'Cross-multiplies to add a/b to top/bottom.', 'top/bottom + a/b = (top·b + a·bottom) / (bottom·b).', 'The old denominator is still in bottom on this line, so the order of lines 7 and 8 matters.', 'Using the least common multiple keeps numbers smaller; that is the better approach.', 'Adding fractions over a common denominator.'),
      N(8, 'Multiplies the denominator by b.', 'The new common denominator is the product of the two.', 'bottom grows with every fraction, up to 10^10 for ten fractions.', 'Reducing here each time keeps the numbers small, at the cost of a gcd per step.', 'Adding fractions over a common denominator.'),
      N(10, 'Prepares x = |top| for the gcd.', 'The divisor of a negative number is the same as for its absolute value.', 'Math.abs drops the sign; the sign stays in top.', 'Taking the gcd of a negative number with % gives negative remainders.', 'Euclid\'s algorithm on signed inputs.'),
      N(11, 'Prepares y = bottom for the gcd.', 'The reduced fraction divides top and bottom by gcd(|top|, bottom).', 'bottom is always positive here.', 'Dividing by every possible factor would be far slower.', 'Setting up Euclid\'s loop.'),
      N(12, 'Repeats until the remainder is zero.', 'Euclid\'s rule: gcd(x, y) = gcd(y, x mod y), and gcd(x, 0) = x.', 'Each pass shrinks y, so the loop ends after a few passes.', 'A recursive gcd does the same; the optimal listing shows that form.', 'Greatest common divisor by Euclid.'),
      N(13, 'Computes the remainder of x divided by y.', 'It replaces the larger number in the next pass.', 'x % y is always smaller than y.', 'Subtracting y repeatedly gives the same value more slowly.', 'One step of Euclid\'s algorithm.'),
      N(14, 'Moves the old y into x.', 'The pair (x, y) becomes (y, x mod y).', 'A plain assignment; r already saved the remainder.', 'A destructuring swap [x, y] = [y, r] does both moves at once.', 'Shifting a pair of values.'),
      N(15, 'Moves the remainder into y.', 'When it reaches zero, x holds the gcd.', 'A plain assignment.', 'Nothing simpler.', 'Shifting a pair of values.'),
      N(17, 'Returns top/x over bottom/x as text.', 'Dividing both by their gcd leaves the fraction in lowest terms; a zero total becomes 0/1.', 'For top = 0 the gcd is bottom itself, so the result is 0/1.', 'Returning a decimal would lose exactness and break the required format.', 'Formatting a reduced fraction.'),
    ],
    complexity: { time: 'O(k + log P)', space: 'O(k)', reason: 'One pass over the k fractions, then Euclid on numbers as large as the product P of the denominators; the list of k parts is kept.' },
  },
  optimal: {
    name: 'Keep the total reduced, using the least common multiple',
    idea: 'Bring each new fraction and the running total to their least common denominator (lcm = bottom / gcd(bottom, b) · b), add the numerators, then divide out the gcd straight away. The numbers never grow beyond what the final answer needs.',
    watch: ['parts', 'part', 'a', 'b', 'g', 'common', 'top', 'bottom', 'h', 'x', 'y'],
    listing: `function solve({ expression }) {
  const parts = expression.match(/[+-]?\\d+\\/\\d+/g);
  let top = 0;
  let bottom = 1;
  for (const part of parts) {
    const [a, b] = part.split('/').map(Number);
    const g = gcd(bottom, b);
    const common = bottom / g * b;
    top = top * (common / bottom) + a * (common / b);
    bottom = common;
    const h = gcd(Math.abs(top), bottom);
    top = top / h;
    bottom = bottom / h;
  }
  return top + '/' + bottom;
}
function gcd(x, y) {
  if (y === 0) return x;
  return gcd(y, x % y);
}`,
    notes: [
      header,
      N(2, 'Splits the text into signed fractions such as "-3/4" and "+1/2".', 'Each sign belongs to the fraction after it, so subtraction becomes adding a negative.', 'The pattern matches an optional sign, digits, a slash and digits.', 'A hand-written scanner would do the same with more lines.', 'Tokenising simple arithmetic text.'),
      N(3, 'Starts the running numerator at 0.', 'The empty sum is 0/1.', 'top is the numerator of the reduced running total.', 'Starting from the first fraction needs a special case.', 'Accumulating a sum of fractions.'),
      N(4, 'Starts the running denominator at 1.', 'With top = 0 it stands for 0/1, already reduced.', 'bottom stays positive throughout.', 'Any positive start works, but 1 is already the smallest.', 'Accumulating a sum of fractions.'),
      N(5, 'Takes the fractions one at a time.', 'Each is folded into the reduced total.', 'for...of walks the matched pieces left to right.', 'Order does not change a sum, so any order would do.', 'Folding a list into one value.'),
      N(6, 'Reads the signed numerator a and the denominator b.', 'The arithmetic works on numbers, not text.', 'split("/") then Number, which reads "+3" as 3 and "-3" as -3.', 'parseInt is the other common choice.', 'Parsing a token into numbers.'),
      N(7, 'Finds what the two denominators share.', 'The least common multiple is bottom · b divided by their gcd.', 'gcd is the helper at the bottom of the listing.', 'Multiplying the denominators skips this but lets numbers grow.', 'Getting an lcm from a gcd.'),
      N(8, 'Computes the least common denominator.', 'Both fractions can be rewritten over it with whole numerators.', 'Dividing before multiplying keeps the intermediate value small.', 'bottom * b / g gives the same value through a larger intermediate.', 'Getting an lcm from a gcd.'),
      N(9, 'Adds the two numerators over the common denominator.', 'Each numerator is scaled by how much its denominator was stretched.', 'common / bottom and common / b are whole numbers by construction.', 'Cross-multiplying is simpler but larger.', 'Adding fractions over a common denominator.'),
      N(10, 'Takes the common denominator as the new bottom.', 'The total is now top / common.', 'A plain assignment.', 'Keeping both old and new bottoms is not needed after line 9.', 'Updating an accumulator.'),
      N(11, 'Finds the gcd of the new numerator and denominator.', 'Dividing it out keeps the total in lowest terms after every step.', 'Math.abs because a negative top must not make the gcd negative.', 'Reducing only at the end also works but lets the numbers grow.', 'Normalising a fraction.'),
      N(12, 'Divides the numerator by the gcd.', 'Part of reducing the running total.', 'h divides top exactly, so the result is whole; 0 stays 0.', 'Integer division tricks are not needed; the division is exact.', 'Normalising a fraction.'),
      N(13, 'Divides the denominator by the gcd.', 'Completes the reduction; for a zero total this makes bottom 1.', 'h equals bottom when top is 0, so bottom becomes 1.', 'A separate "if top is 0, bottom = 1" check is then unnecessary.', 'Normalising a fraction.'),
      N(15, 'Returns the reduced total as "top/bottom".', 'The total was reduced after every fraction, so it is already in lowest terms.', 'Plain string concatenation; a whole number prints with denominator 1.', 'Returning a decimal loses exactness and breaks the format.', 'Formatting a fraction result.'),
      N(17, 'Declares gcd, which returns the greatest common divisor of x and y.', 'Both the lcm step and the reduction step need it.', 'It follows Euclid: gcd(x, y) = gcd(y, x mod y).', 'A loop version, as in the brute force, works equally well.', 'A tiny recursive helper.'),
      N(18, 'Returns x once y is zero.', 'gcd(x, 0) = x is the stopping case of Euclid\'s rule.', 'A single-line if with an early return.', 'Testing x === 0 instead would need the arguments swapped.', 'Base case of a recursion.'),
      N(19, 'Recurses on (y, x mod y).', 'The pair shrinks quickly, so only a few calls happen.', 'x % y is smaller than y, guaranteeing progress.', 'An explicit loop avoids the call stack, which never gets deep here.', 'Recursive step of Euclid\'s algorithm.'),
    ],
    complexity: { time: 'O(k log M)', space: 'O(k)', reason: 'Each of the k fractions costs two gcd calls on numbers no bigger than M, the size the reduced total reaches; the parts list holds k pieces.' },
  },
  teaching: {
    statement: 'You get a line of fractions joined by plus and minus signs, such as -1/2+5/6-2/3. Work out the value exactly and return it as text "p/q" in lowest terms, with q positive. A whole-number result is written over 1 (for example 2/1 or 0/1).',
    inputFormat: 'expression: fractions numerator/denominator (each part 1 to 10, already reduced) joined by + or -. Only the first fraction may start with a minus sign; a positive first fraction has no plus sign. 1 to 10 fractions.',
    outputFormat: 'One string "p/q": p may be negative or zero, q is positive, and gcd(|p|, q) = 1.',
    intuition: 'Treat every sign as part of the fraction after it, then add fractions one by one, exactly as on paper: bring two fractions to a common denominator, add the tops, and cancel the common factor.',
    bruteForce: 'Multiply all denominators into one big common denominator while adding, then reduce once with Euclid at the end: O(k) additions plus one gcd on numbers up to 10^10.',
    optimal: 'Use the least common multiple for each addition and reduce after every step, so the numbers stay as small as the answer needs: O(k log M).',
    edgeCases: ['A single fraction, such as 3/7 → returned unchanged.', 'A total of zero → must be written 0/1, not 0/7.', 'A whole-number total → denominator 1, such as 1/1.', 'A negative total → the minus sign belongs to the numerator.'],
    mistakes: ['Reducing with a gcd of a negative numerator and getting a negative denominator.', 'Returning "0/6" instead of "0/1" for a zero total.', 'Using floating-point division and then trying to turn the decimal back into a fraction.'],
    hints: ['How do you add two fractions on paper?', 'Can every minus sign be moved into the fraction that follows it?', 'Which number divides both top and bottom when you simplify?'],
    interview: 'Clarify the output format (always "p/q", denominator 1 for whole numbers, sign on top). Mention overflow: multiplying all denominators can grow quickly, so reducing as you go with gcd/lcm is the robust choice.',
  },
  examples: [
    { name: 'Single fraction', raw: { expression: '3/7' }, why: 'The smallest input: one fraction, already reduced, comes back unchanged.' },
    { name: 'Cancels to zero', raw: { expression: '-3/4+3/4' }, why: 'A zero total must be printed as 0/1.' },
    { name: 'Adds up to a whole number', raw: { expression: '1/3+1/6+1/2' }, why: 'The result 1 is written with denominator 1.' },
    { name: 'Mixed signs, negative answer', raw: { expression: '-7/8-5/9+1/6' }, why: 'Different denominators and a negative total exercise the sign handling.' },
    { name: 'Ten fractions', raw: { expression: '1/2+1/3+1/4+1/5+1/6+1/7+1/8+1/9+1/10-3/1' }, why: 'The largest count of fractions; the brute force\'s product denominator gets large, the lcm stays at 2520.' },
  ],
  generate(rand) {
    const count = rand() < 0.3 ? 1 : randInt(rand, 1, 10);
    const pieces: string[] = [];
    for (let k = 0; k < count; k++) {
      let a = randInt(rand, 1, 10);
      let b = randInt(rand, 1, 10);
      while (divisor(a, b) !== 1) {
        a = randInt(rand, 1, 10);
        b = randInt(rand, 1, 10);
      }
      const sign = k === 0 ? (rand() < 0.4 ? '-' : '') : rand() < 0.5 ? '-' : '+';
      pieces.push(`${sign}${S(a)}/${S(b)}`);
    }
    return { expression: pieces.join('') };
  },
});
