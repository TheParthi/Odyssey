import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly base: number;
  readonly exponent: number;
}

const header = solveNote(
  'returns base multiplied by itself exponent times, worked out by a recursive helper',
  'base and exponent',
  'The recursion lives in a helper power(e) that only needs the exponent; base is read from the closure.',
  'Any repeated-multiplication task: growth over n periods, counting choices made n times, modular powers.',
);

/** One row: the base, the exponent this call works on, and the partial results it holds. */
function picture(v: Vars, input: In): Viz {
  const e = typeof v['e'] === 'number' ? S(v['e']) : '';
  const cell = (k: string): string => (typeof v[k] === 'number' ? S(v[k]) : '');
  return gridViz([[S(input.base), S(input.exponent), e, cell('rest'), cell('half'), cell('square')]], {
    rowLabels: ['now'],
    colLabels: ['base', 'exponent', 'e (this call)', 'rest', 'half', 'square'],
    tones: [['plain', 'muted', e === '' ? 'plain' : 'on', 'done', 'done', 'done']],
    depsLabel: 'the call being worked on and the values it got back',
  });
}

export const powerOfANumber = problem<In, number>({
  id: 'power-of-a-number',
  title: 'Power of a Number',
  source: restCredit(1418, 'Power of a Number', [tufPage('power-of-a-number', 'Power of a Number')]),
  family: 'recursion',
  catalogueIds: ['t1418'],
  fields: [
    { name: 'base', label: 'base', hint: 'A whole number from 1 to 10.' },
    { name: 'exponent', label: 'exponent', hint: 'A whole number from 0 to 9.' },
  ],
  limits: 'base from 1 to 10 and exponent from 0 to 9, the original limits, so the answer is at most 10⁹. Any number to the power 0 is 1.',
  parse(raw): Parsed<In> {
    const base = intValue(raw['base'], 'base', 1, 10);
    if (!base.ok) return base;
    const exponent = intValue(raw['exponent'], 'exponent', 0, 9);
    if (!exponent.ok) return exponent;
    return { ok: true, input: { base: base.input, exponent: exponent.input } };
  },
  oracle({ base, exponent }) {
    return Number(BigInt(base) ** BigInt(exponent));
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Peel off one factor per call',
    idea: 'base^e is base times base^(e - 1), and base^0 is 1. A helper power(e) asks for power(e - 1) and multiplies one more base in, so it makes e + 1 calls and does e multiplications.',
    watch: ['e', 'rest'],
    listing: `function solve({ base, exponent }) {
  function power(e) {
    if (e === 0) {
      return 1;
    }
    const rest = power(e - 1);
    return base * rest;
  }
  return power(exponent);
}`,
    notes: [
      header,
      N(2, 'Enters power(e), which returns base to the power e.', 'Each call solves the same task for an exponent one smaller than its caller.', 'e is this call\'s own copy; base comes from solve through the closure.', 'Passing base as a second argument works too but repeats a value that never changes.', 'Recursion that shrinks one argument by a fixed step.'),
      N(3, 'Checks for the base case e === 0.', 'Without a stopping point the calls would go on forever.', 'The exponent drops by one per call, so it always reaches 0 exactly.', 'Stopping at e === 1 and returning base fails for an exponent of 0.', 'The base case of a counting-down recursion.'),
      N(4, 'Returns 1 for the zero exponent.', 'Multiplying by nothing leaves the empty product, which is 1.', 'This value is also the seed the waiting calls multiply into.', 'Returning base here would make every answer one factor too big.', 'The empty product as a base case.'),
      N(6, 'Asks power(e - 1) for the power one smaller and keeps it as rest.', 'base^e is built from base^(e - 1); the same function finds that.', 'This frame waits here until every deeper call has returned.', 'Calling power(e - 2) would skip factors; the step must be exactly one.', 'The recursive step on a smaller input.'),
      N(7, 'Returns base times the smaller power.', 'One more factor of base turns base^(e - 1) into base^e.', 'A single multiplication per call, done on the way back up.', 'Multiplying before the call needs an extra accumulator parameter.', 'Combining a sub-answer with one more piece.'),
      N(9, 'Starts the recursion at the full exponent and returns its answer.', 'power(exponent) is exactly the value asked for.', 'The first call; the deepest one reached is power(0).', 'A for loop multiplying base in exponent times gives the same value without recursion.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(e)', space: 'O(e)', reason: 'One call and one multiplication per unit of the exponent; the call stack is e + 1 frames deep at its peak.' },
  },
  optimal: {
    name: 'Halve the exponent each call',
    idea: 'base^e equals (base^(e/2))² when e is even, and that square times one more base when e is odd. Each call halves the exponent, so only about log₂ e + 2 calls are made.',
    watch: ['e', 'half', 'square'],
    listing: `function solve({ base, exponent }) {
  function power(e) {
    if (e === 0) {
      return 1;
    }
    const half = power(Math.floor(e / 2));
    const square = half * half;
    if (e % 2 === 1) {
      return square * base;
    }
    return square;
  }
  return power(exponent);
}`,
    notes: [
      header,
      N(2, 'Enters power(e), which returns base to the power e.', 'Each call hands half of its exponent to one deeper call.', 'e is this frame\'s own exponent; base is shared through the closure.', 'A loop over the binary digits of e does the same without a stack.', 'Divide-and-conquer recursion on a number.'),
      N(3, 'Checks for the base case e === 0.', 'Halving always ends at 0, where the answer is known.', 'Math.floor(1 / 2) is 0, so every chain of calls reaches this line.', 'Also stopping at e === 1 saves one call but adds a second base case.', 'The base case of a halving recursion.'),
      N(4, 'Returns 1 for the zero exponent.', 'base^0 is the empty product, 1.', 'The deeper calls square and multiply this seed back up.', 'Returning 0 here would make every answer 0.', 'The empty product as a base case.'),
      N(6, 'Finds base to half of e (rounded down) and keeps it as half.', 'One recursive call on half the exponent replaces e / 2 multiplications.', 'Math.floor drops the odd 1, which line 8 adds back.', 'Calling power twice for the two halves would undo the saving.', 'Reusing one sub-answer twice instead of recomputing it.'),
      N(7, 'Squares half to get base to an even exponent.', 'base^(2k) is base^k times base^k.', 'One multiplication covers the whole lower half of the factors.', 'Math.pow(half, 2) is the same value but hides the single multiplication.', 'Squaring step of fast exponentiation.'),
      N(8, 'Checks whether e is odd.', 'Rounding e down lost one factor of base when e is odd.', 'e % 2 is 1 for odd e and 0 for even e.', 'Testing (e & 1) === 1 is the bitwise way to ask the same.', 'Handling the leftover bit of a halving step.'),
      N(9, 'Returns the square times one more base for odd e.', 'base^(2k + 1) is base^(2k) times base.', 'A second multiplication only on odd exponents.', 'Folding the extra base into the call by passing e - 1 doubles the call count.', 'Restoring the dropped factor.'),
      N(11, 'Returns the square as it is for even e.', 'For even e the square already holds every factor.', 'No extra multiplication is needed.', 'An else branch would say the same; the early return keeps it flat.', 'The even case of fast exponentiation.'),
      N(13, 'Starts the recursion at the full exponent and returns its answer.', 'power(exponent) is exactly the value asked for.', 'The first call; each deeper call has about half the exponent.', 'Starting a loop over the bits of exponent avoids the call stack.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(log e)', space: 'O(log e)', reason: 'Each call halves the exponent, so about log₂ e + 2 calls are made, each with at most two multiplications; the stack holds that many frames.' },
  },
  teaching: {
    statement: 'You are given two whole numbers, base and exponent. Work out base raised to the power exponent, that is base multiplied by itself exponent times, using recursion. An exponent of 0 gives 1.',
    inputFormat: 'base: a whole number from 1 to 10. exponent: a whole number from 0 to 9.',
    outputFormat: 'One number: base to the power exponent.',
    intuition: 'A power is a product of identical factors, so it can be built from a smaller power of the same base. Taking away one factor at a time is the simplest split; cutting the exponent in half reuses one sub-answer twice.',
    bruteForce: 'power(e) = base × power(e - 1), with power(0) = 1: e + 1 calls, O(e) time and stack.',
    optimal: 'power(e) = power(⌊e/2⌋)², times one more base when e is odd: O(log e) calls, time and stack.',
    edgeCases: ['exponent = 0: the answer is 1 for every base, and no multiplication happens.', 'base = 1: every power is 1, whatever the exponent.', 'base = 10, exponent = 9: the largest answer, 1000000000, still fits in a 32-bit int.'],
    mistakes: ['Returning base (not 1) in the base case, which makes every answer one factor too large.', 'Calling power(e / 2) twice in the fast version, which brings the work back to O(e).', 'Forgetting the extra factor for odd exponents, so 2^5 comes out as 16.'],
    hints: ['How does base^e relate to base^(e - 1)? What is the smallest exponent you can answer directly?', 'If you already know base^3, how many multiplications give base^6, and how many give base^7?'],
    interview: 'Start with the one-factor-per-call recursion and its base case, then show halving: O(log e) calls instead of O(e). Mention that the same idea with a modulus is fast modular exponentiation, and that real limits would need a 64-bit or big-number type.',
  },
  examples: [
    { name: 'Odd exponent', raw: { base: '2', exponent: '5' }, why: '2^5 = 32: the fast version takes the odd branch at e = 5 and e = 1, the even one at e = 2.' },
    { name: 'Even exponent', raw: { base: '3', exponent: '4' }, why: '3^4 = 81: the top call has an even exponent and returns the square unchanged.' },
    { name: 'Zero exponent', raw: { base: '7', exponent: '0' }, why: 'Anything to the power 0 is 1: both versions stop at the base case at once.' },
    { name: 'Largest answer', raw: { base: '10', exponent: '9' }, why: '10^9 = 1000000000, the biggest value the limits allow.' },
  ],
  generate(rand) {
    const base = rand() < 0.15 ? 1 : randInt(rand, 1, 10);
    const exponent = rand() < 0.15 ? 0 : randInt(rand, 0, 9);
    return { base: S(base), exponent: S(exponent) };
  },
});
