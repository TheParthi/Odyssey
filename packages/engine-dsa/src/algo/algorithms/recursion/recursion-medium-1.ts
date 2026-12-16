import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { textViz } from '../basics/kit.js';
import { N, credit } from '../maths/kit.js';

/**
 * The A2Z sheet's recursion implementation problems (Odyssey sheet positions 168–170): fast
 * power, generating balanced parentheses, and the power set.
 */

const S = String;
const q = (s: string) => JSON.stringify(s);

/** The live call tree for the `calls` picture. */
interface CallNode {
  id: number;
  parent: number | null;
  label: string;
  note: string;
  state: 'active' | 'returned';
}

class Calls {
  readonly tree: CallNode[] = [];
  readonly frames: string[] = [];
  current: number | null = null;
  constructor(private readonly results: () => string[]) {}
  open(parent: number | null, label: string, note: string, frame: string): number {
    const id = this.tree.length;
    this.tree.push({ id, parent, label, note, state: 'active' });
    this.frames.push(frame);
    this.current = id;
    return id;
  }
  close(id: number, parent: number | null): void {
    this.frames.pop();
    const node = this.tree[id];
    if (node !== undefined) node.state = 'returned';
    this.current = parent;
  }
  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.tree, current: this.current, results: this.results() };
  }
}

// ───────────────────────────── Pow(x, n) ─────────────────────────────

interface PowIn {
  readonly x: number;
  readonly n: number;
}

/** A float printed for the explanations: ten significant digits, no binary noise. */
const num = (v: number) => S(Number(v.toPrecision(10)));

/**
 * The answer printed with exactly 4 digits after the point, halves rounded away from zero. The
 * tiny nudge (10⁻⁸ of the value's units) absorbs the last-bit differences between repeated
 * multiplication, squaring and Math.pow, so all three print the same.
 */
function fixed4(v: number): string {
  const r = Math.round(Math.abs(v) * 1e4 + 1e-4);
  const body = (r / 1e4).toFixed(4);
  return v < 0 && r !== 0 ? `-${body}` : body;
}

const powBrute: Approach<PowIn, number> = {
  key: 'brute',
  name: 'Multiply |n| times',
  idea: 'Turn a negative power into a positive power of 1 / x, then multiply 1 by the base |n| times. Correct, but |n| can be about two billion in the original, so it takes far too long.',
  listing: `function solve({ x, n }) {
  let base = x;
  let k = n;
  if (k < 0) {
    base = 1 / base;
    k = -k;
  }
  let result = 1;
  for (let i = 0; i < k; i++) {
    result *= base;
  }
  return result;
}`,
  syntaxLines: [7, 11, 13],
  notes: [
    N(1, 'Declares solve, which returns x raised to the power n.', 'The playground and the tests call solve with the parsed x and n.', 'The input object is destructured so x and n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small numeric computation with two inputs.'),
    N(2, 'Copies x into base, the number that will be multiplied.', 'For a negative power the base changes to 1 / x, and x itself is left untouched.', 'A let, because it may be replaced on line 5.', 'Changing x directly works but hides what the input was.', 'Keeping inputs unchanged while working on a copy.'),
    N(3, 'Copies n into k, the number of multiplications still to do.', 'k may be negated, and n should stay as given.', 'A let, because it may become −n.', 'Using Math.abs(n) directly works too; the copy keeps both cases in one place.', 'Working copies of loop bounds.'),
    N(4, 'Checks whether the power is negative.', 'x to the power −m is 1 divided by x to the power m, so a negative power needs its own handling.', 'A plain comparison with 0.', 'Computing x to the power |n| and dividing 1 by it at the end works as well.', 'Reducing a negative case to a positive one.'),
    N(5, 'Replaces the base by its reciprocal 1 / x.', 'Multiplying by 1 / x m times is the same as x to the power −m.', 'One division; the input rules keep x away from 0 here.', 'Dividing once at the end gives the same value up to rounding.', 'Handling negative exponents.'),
    N(6, 'Makes the count positive.', 'With the base now 1 / x, the loop needs |n| multiplications.', 'k = −k flips the sign.', 'In languages with 32-bit ints, −(−2³¹) overflows; there k must be widened first.', 'Turning a signed count into a loop length.'),
    N(8, 'Starts the product at 1.', 'Multiplying nothing gives 1, which is also the right answer for n = 0.', 'A let, because it grows in the loop.', 'Starting at base and looping one fewer time fails for n = 0.', 'Seeding a running product.'),
    N(9, 'Repeats the multiplication k times.', 'x to the power k is x times itself k times.', 'A counting loop from 0 to k − 1.', 'Squaring halves the remaining power each step (the optimal approach).', 'Repeating an operation a fixed number of times.'),
    N(10, 'Multiplies the product by the base once more.', 'After i + 1 passes, result is base to the power i + 1.', 'result *= base multiplies in place.', 'There is no cheaper single step; the saving has to come from fewer steps.', 'Running products.'),
    N(12, 'Returns the product.', 'All k multiplications have been done.', 'A plain return of the running product.', 'Nothing else is left to compute after the loop.', 'The end of an accumulation.'),
  ],
  complexity: { time: 'O(|n|)', space: 'O(1)', reason: 'One multiplication per unit of |n|, and only base, k and result are stored.' },
  run({ x, n }, t) {
    const pic = (k: number, i: number): Viz => arrayViz([Math.abs(k), i], { highlight: [1] });
    let base = x;
    t.emit('base', 2, `base = x = ${num(base)}: the number to multiply.`, pic(n, 0), [['base', base]]);
    let k = n;
    t.emit('k', 3, `k = n = ${S(k)}: the power still to apply.`, pic(k, 0), [['k', k]]);
    t.emit('neg?', 4, k < 0 ? `k = ${S(k)} is negative: switch to 1 / x.` : `k = ${S(k)} is not negative: use x as it is.`, pic(k, 0), [['k', k]]);
    if (k < 0) {
      base = 1 / base;
      t.emit('recip', 5, `base = 1 / ${num(x)} = ${num(base)}.`, pic(k, 0), [['base', base]]);
      k = -k;
      t.emit('abs', 6, `k = ${S(k)}: that many multiplications by the new base.`, pic(k, 0), [['k', k]]);
    }
    let result = 1;
    t.emit('one', 8, 'result = 1: the product of no factors.', pic(k, 0), [['result', 1]]);
    for (let i = 0; ; i++) {
      t.emit('loop', 9, i < k ? `i = ${S(i)} < k = ${S(k)}: multiply once more.` : `i = ${S(i)} = k: every multiplication is done.`, pic(k, i), [['i', i]]);
      if (i >= k) break;
      result *= base;
      t.emit('mul', 10, `result × ${num(base)} = ${num(result)}.`, pic(k, i + 1), [['result', result]]);
    }
    t.emit('return', 12, `x to the power n is ${num(result)}, printed as ${fixed4(result)}.`, pic(k, k), [['answer', result]]);
    return result;
  },
};

export const powXN: AlgorithmDef<PowIn, number> = {
  id: 'pow-x-n',
  title: 'Pow(x, n): x to the power n',
  source: credit(15, 'Pow(x,n)', 168, 'pow(x,n)'),
  family: 'recursion',
  catalogueIds: ['t0015'],
  fields: [
    { name: 'x', label: 'x', hint: 'A number from -100 to 100, up to 4 digits after the point, e.g. 2 or -1.5.' },
    { name: 'n', label: 'n', hint: 'A whole number from -100 to 100.' },
  ],
  limits: '−100 ≤ x ≤ 100 with at most 4 decimals; −100 ≤ n ≤ 100; |xⁿ| ≤ 10,000; x ≠ 0 when n ≤ 0. (The original allows any 32-bit n; ±100 keeps the brute force traceable.) The answer is printed with 4 digits after the point.',
  parse(raw): Parsed<PowIn> {
    const text = (raw['x'] ?? '').trim();
    if (!/^-?\d{1,3}(\.\d{1,4})?$/.test(text)) return err('x', 'Enter a number such as 2, -1.5 or 0.25, with at most 4 digits after the point.');
    const x = Number(text);
    if (x < -100 || x > 100) return err('x', `${text} is outside -100 to 100.`);
    const n = intValue(raw['n'], 'n', -100, 100);
    if (!n.ok) return n;
    if (x === 0 && n.input <= 0) return err('n', 'With x = 0, n must be above 0: zero to the power 0 or below is not allowed here.');
    if (Math.abs(Math.pow(x, n.input)) > 1e4) return err('n', `${text} to the power ${S(n.input)} is beyond ±10,000, the range this problem allows.`);
    return { ok: true, input: { x: x === 0 ? 0 : x, n: n.input } };
  },
  optimalName: 'Fast power by repeated squaring',
  approaches: [powBrute],
  listing: `function solve({ x, n }) {
  let base = x;
  let k = n;
  if (k < 0) {
    base = 1 / base;
    k = -k;
  }
  let result = 1;
  while (k > 0) {
    if (k % 2 === 1) {
      result *= base;
    }
    base *= base;
    k = Math.floor(k / 2);
  }
  return result;
}`,
  syntaxLines: [7, 12, 15, 17],
  notes: [
    N(1, 'Declares solve, which returns x raised to the power n.', 'The playground and the tests call solve with the parsed x and n.', 'The input object is destructured so x and n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small numeric computation with two inputs.'),
    N(2, 'Copies x into base, which will be squared again and again.', 'base will hold x, x², x⁴, x⁸ … as the loop runs.', 'A let, because it changes on every pass.', 'Changing x directly works but hides what the input was.', 'Keeping inputs unchanged while working on a copy.'),
    N(3, 'Copies n into k, the power still to apply.', 'k loses one binary digit per pass, and n should stay as given.', 'A let, because it is halved on every pass.', 'Using Math.abs(n) directly works too; the copy keeps both cases in one place.', 'Working copies of loop bounds.'),
    N(4, 'Checks whether the power is negative.', 'x to the power −m is (1 / x) to the power m, so a negative power is turned positive first.', 'A plain comparison with 0.', 'Computing x to the power |n| and dividing 1 by it at the end works as well.', 'Reducing a negative case to a positive one.'),
    N(5, 'Replaces the base by its reciprocal 1 / x.', 'Raising 1 / x to the power m equals x to the power −m.', 'One division; the input rules keep x away from 0 here.', 'Dividing once at the end gives the same value up to rounding.', 'Handling negative exponents.'),
    N(6, 'Makes the power positive.', 'The squaring loop below works on a positive power.', 'k = −k flips the sign.', 'In Java or C++ with 32-bit ints, −(−2³¹) overflows; widen k to 64 bits first.', 'Turning a signed count into a loop length.'),
    N(8, 'Starts the product at 1.', 'It collects the powers of x for the binary digits of k that are 1; with none, the answer is 1.', 'A let, multiplied on some passes.', 'There is no other sensible start: 1 is the empty product.', 'Seeding a running product.'),
    N(9, 'Repeats while some power is still left to apply.', 'Each pass removes the lowest binary digit of k, so the loop runs about log₂ k times.', 'A while loop on k > 0.', 'A recursive version, pow(x, k) = pow(x², k / 2), does the same with O(log n) stack.', 'Binary exponentiation and anything that walks the bits of a number.'),
    N(10, 'Checks whether the lowest binary digit of k is 1.', 'An odd k means the current base is one of the factors of the answer.', 'k % 2 === 1 tests oddness; k & 1 does the same for whole numbers.', 'Peeling bits from the top instead needs the bit length first.', 'Reading a number\'s binary digits from the right.'),
    N(11, 'Multiplies the current base into the product.', 'This base is x raised to the place value of the 1-digit just found.', 'result *= base multiplies in place.', 'Skipping it when the digit is 0 is what saves the work.', 'Combining factors for the set bits of an exponent.'),
    N(13, 'Squares the base.', 'The next binary digit of k is worth twice as much, so its factor is the square.', 'base *= base doubles the exponent base stands for.', 'Recomputing x to the power 2ⁱ from scratch would cost i multiplications each time.', 'Repeated squaring in modular exponentiation and matrix powers.'),
    N(14, 'Drops the lowest binary digit of k.', 'That digit has been handled; the remaining power is the rest of the digits.', 'Math.floor(k / 2) shifts k right by one binary place.', 'k >>= 1 does the same for numbers below 2³¹.', 'Walking the bits of a number.'),
    N(16, 'Returns the product.', 'Every binary digit of the power has been used.', 'A plain return of the running product.', 'Nothing else is left to compute after the loop.', 'The end of fast exponentiation.'),
  ],
  complexity: { time: 'O(log |n|)', space: 'O(1)', reason: 'Each pass halves k, so there are about log₂|n| passes with at most two multiplications each; only three numbers are stored.' },
  run({ x, n }, t) {
    const pic = (k: number): Viz => ({ kind: 'bits', width: 7, rows: [{ label: '|n|', value: Math.abs(n) }, { label: 'k', value: Math.abs(k) }], hot: 1 });
    let base = x;
    t.emit('base', 2, `base = x = ${num(base)}: the number to multiply.`, pic(n), [['base', base]]);
    let k = n;
    t.emit('k', 3, `k = n = ${S(k)}: the power still to apply.`, pic(k), [['k', k]]);
    t.emit('neg?', 4, k < 0 ? `k = ${S(k)} is negative: switch to 1 / x.` : `k = ${S(k)} is not negative: use x as it is.`, pic(k), [['k', k]]);
    if (k < 0) {
      base = 1 / base;
      t.emit('recip', 5, `base = 1 / ${num(x)} = ${num(base)}.`, pic(k), [['base', base]]);
      k = -k;
      t.emit('abs', 6, `k = ${S(k)}, binary ${k.toString(2)}.`, pic(k), [['k', k]]);
    }
    let result = 1;
    t.emit('one', 8, 'result = 1: the product of no factors.', pic(k), [['result', 1]]);
    for (;;) {
      t.emit('loop', 9, k > 0 ? `k = ${S(k)} (binary ${k.toString(2)}) is above 0: handle its lowest digit.` : 'k = 0: every binary digit has been used.', pic(k), [['k', k]]);
      if (k <= 0) break;
      const odd = k % 2 === 1;
      t.emit('bit', 10, odd ? `k = ${S(k)} is odd: its lowest binary digit is 1.` : `k = ${S(k)} is even: its lowest binary digit is 0, skip.`, pic(k), [['k', k]]);
      if (odd) {
        result *= base;
        t.emit('mul', 11, `result × ${num(base)} = ${num(result)}.`, pic(k), [['result', result]]);
      }
      base *= base;
      t.emit('square', 13, `base squared = ${num(base)}.`, pic(k), [['base', base]]);
      k = Math.floor(k / 2);
      t.emit('halve', 14, `k = ${S(k)}${k > 0 ? `, binary ${k.toString(2)}` : ''}: the lowest digit is dropped.`, pic(k), [['k', k]]);
    }
    t.emit('return', 16, `x to the power n is ${num(result)}, printed as ${fixed4(result)}.`, pic(0), [['answer', result]]);
    return result;
  },
  oracle: ({ x, n }) => Math.pow(x, n),
  format: fixed4,
  teaching: {
    statement: 'Given a number x and a whole number n, which may be negative, compute x raised to the power n. The answer is printed with 4 digits after the decimal point.',
    inputFormat: 'x: a number from −100 to 100 with at most 4 decimals. n: a whole number from −100 to 100. The pair must keep |xⁿ| at most 10,000, and x may be 0 only when n is positive.',
    outputFormat: 'xⁿ printed with exactly 4 digits after the point, halves rounded away from zero (for example 1024.0000 or 0.2500).',
    intuition: 'x¹³ = x⁸ · x⁴ · x¹ because 13 is 1101 in binary. Squaring x repeatedly gives x, x², x⁴, x⁸ …, and the binary digits of n say which of them to multiply together.',
    bruteForce: 'Multiply by x (or by 1 / x for a negative n) |n| times: O(|n|), hopeless for n near two billion.',
    optimal: 'Repeated squaring: walk the binary digits of |n|, square the base every step and multiply it in when the digit is 1. O(log |n|) time, O(1) memory.',
    edgeCases: ['n = 0: the answer is 1, and the loop never runs.', 'Negative n: use 1 / x and |n|.', 'Negative x with odd n gives a negative answer; with even n a positive one.'],
    mistakes: ['Negating n = −2³¹ in a 32-bit int, which overflows back to −2³¹; use a 64-bit copy.', 'Starting the product at x instead of 1, which breaks n = 0.', 'Writing the recursion as pow(x, n / 2) * pow(x, n / 2), which calls itself twice and is linear again.'],
    hints: ['How can x⁸ be computed with only three multiplications?', 'Write n in binary. Which powers of x do its 1-digits pick out?', 'What is x to the power −3 in terms of 1 / x?'],
    interview: 'Mention the 32-bit overflow when negating n, show the recursive halving and the iterative bit version, and note that the same idea computes modular powers and matrix powers.',
  },
  examples: [
    { name: 'Power of ten', raw: { x: '1.5', n: '10' }, why: '10 is 1010 in binary: two factors are multiplied in, about 57.665 in all.' },
    { name: 'Negative power', raw: { x: '4', n: '-2' }, why: 'The base becomes 1 / 4 and the power 2: 0.0625.' },
    { name: 'Negative base, odd power', raw: { x: '-1.5', n: '3' }, why: 'An odd power of a negative number is negative: −3.375.' },
    { name: 'Power zero', raw: { x: '0.5', n: '0' }, why: 'Nothing is multiplied: the answer is 1.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 40; tries++) {
      const mode = rand();
      const x = mode < 0.25 ? (100 + randInt(rand, -6, 6)) / 100 : mode < 0.35 ? randInt(rand, -100, 100) : randInt(rand, -300, 300) / 100;
      const n = mode < 0.25 ? randInt(rand, -100, 100) : mode < 0.35 ? randInt(rand, -2, 2) : randInt(rand, -12, 12);
      if (x === 0 && n <= 0) continue;
      if (Math.abs(Math.pow(x, n)) > 1e4) continue;
      return { x: S(x), n: S(n) };
    }
    return { x: '2', n: '10' };
  },
};

// ───────────────────────────── Generate parentheses ─────────────────────────────

interface NIn {
  readonly n: number;
}

const parenBrute: Approach<NIn, string[]> = {
  key: 'brute',
  name: 'Try all 2²ⁿ strings and keep the balanced ones',
  idea: 'Read every number from 0 to 2²ⁿ − 1 as a string of 2n brackets (0 is "(" and 1 is ")"), and keep those whose running balance never drops below zero and ends at zero. There are 4ⁿ strings but only a tiny share of them are balanced.',
  listing: `function solve({ n }) {
  const out = [];
  for (let mask = 0; mask < 1 << (2 * n); mask++) {
    const s = mask.toString(2).padStart(2 * n, '0').replace(/0/g, '(').replace(/1/g, ')');
    let bal = 0;
    const ok = [...s].every((c) => (bal += c === '(' ? 1 : -1) >= 0);
    if (ok && bal === 0) {
      out.push(s);
    }
  }
  return out;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    N(1, 'Declares solve, which lists every balanced string of n pairs of brackets.', 'The playground and the tests call solve with the parsed n.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Generating all valid arrangements of a small size.'),
    N(2, 'Starts the list of balanced strings, empty.', 'Each balanced string found is added here.', 'An array literal; the strings come out in sorted order.', 'Counting them instead would need no list, but the task asks for the strings.', 'Collecting the results of an enumeration.'),
    N(3, 'Runs mask through every number with 2n binary digits.', 'Each such number spells one string of 2n brackets, so every candidate is tried once.', '1 << (2 * n) is 2²ⁿ; the loop stops just below it.', 'Building the strings by recursion visits the same 2²ⁿ candidates.', 'Enumerating every combination of yes/no choices with a bit mask.'),
    N(4, 'Spells mask as a bracket string: 0 becomes "(" and 1 becomes ")".', 'Reading the digits from the left gives the brackets in order, and smaller masks give strings that sort first.', 'toString(2) writes binary, padStart adds leading zeros, and the two replaces swap digits for brackets.', 'Testing each bit with >> and & avoids the text work but is harder to read.', 'Turning a bit mask into the choices it stands for.'),
    N(5, 'Starts the running balance at zero.', 'The balance is opens minus closes so far.', 'A let, changed inside the test on the next line.', 'A stack of open brackets works too, but only its size matters here.', 'Checking bracket balance with a counter.'),
    N(6, 'Walks the brackets and checks that the balance never drops below zero.', 'A close bracket with nothing open before it can never be repaired later.', 'every stops at the first negative balance; bal is left at its value there.', 'A plain loop with a break does the same in more lines.', 'Validating a prefix condition over a sequence.'),
    N(7, 'Keeps the string only if it never went negative and ends at zero.', 'Ending at zero means every open bracket was closed.', 'Both conditions joined with &&.', 'Checking only the final balance would accept strings like ")(".', 'The two rules of a balanced bracket string.'),
    N(8, 'Adds the balanced string to the answer.', 'It passed both tests.', 'out.push(s) appends at the end, keeping the sorted order.', 'Nothing simpler; the string is already built.', 'Collecting matches during an enumeration.'),
    N(11, 'Returns every balanced string.', 'All 2²ⁿ candidates have been tested.', 'A plain return of the list.', 'Nothing else is left to compute after the loop.', 'The end of a generate-and-filter search.'),
  ],
  complexity: { time: 'O(n · 4ⁿ)', space: 'O(n) besides the output', reason: '2²ⁿ = 4ⁿ candidate strings, each built and checked in O(n); one candidate string exists at a time.' },
  run({ n }, t) {
    const out: string[] = [];
    const pic = (mask: number, s: string, hot: number[], off: number[]): Viz =>
      textViz([
        { label: 'mask', text: mask < 0 ? '' : mask.toString(2).padStart(2 * n, '0') },
        { label: 's', text: s, hot, off },
        { label: 'kept', text: S(out.length) },
      ]);
    t.emit('init', 2, 'out = []: no balanced string found yet.', pic(-1, '', [], []), [['out', []]]);
    const total = 1 << (2 * n);
    for (let mask = 0; ; mask++) {
      t.emit('mask', 3, mask < total ? `mask = ${S(mask)} of ${S(total)} candidates.` : `mask = ${S(mask)}: all ${S(total)} candidates are tried.`, pic(mask < total ? mask : -1, '', [], []), [['mask', mask]]);
      if (mask >= total) break;
      const s = mask.toString(2).padStart(2 * n, '0').replace(/0/g, '(').replace(/1/g, ')');
      t.emit('spell', 4, `mask ${mask.toString(2).padStart(2 * n, '0')} spells ${q(s)}.`, pic(mask, s, [], []), [['s', s]]);
      let bal = 0;
      t.emit('bal', 5, 'bal = 0: nothing is open yet.', pic(mask, s, [], []), [['bal', 0]]);
      let failAt = -1;
      for (let k = 0; k < s.length; k++) {
        bal += s[k] === '(' ? 1 : -1;
        if (bal < 0) {
          failAt = k;
          break;
        }
      }
      const ok = failAt < 0;
      t.emit(
        'walk',
        6,
        ok ? `The balance never drops below 0; it ends at ${S(bal)}.` : `At index ${S(failAt)} a ")" closes nothing: the balance falls to −1.`,
        pic(mask, s, ok ? [] : [failAt], ok ? [] : Array.from({ length: s.length - failAt - 1 }, (_, j) => failAt + 1 + j)),
        [['ok', ok], ['bal', bal]],
      );
      const keep = ok && bal === 0;
      t.emit(
        'keep?',
        7,
        keep ? `${q(s)} is balanced: keep it.` : ok ? `${q(s)} leaves ${S(bal)} bracket(s) open: reject it.` : `${q(s)} went negative: reject it.`,
        pic(mask, s, [], []),
        [['ok', ok], ['bal', bal]],
      );
      if (keep) {
        out.push(s);
        t.emit('push', 8, `Add ${q(s)}; ${S(out.length)} found so far.`, pic(mask, s, [], []), [['out', [...out]]]);
      }
    }
    t.emit('return', 11, `${S(out.length)} balanced strings of ${S(n)} pair(s).`, pic(-1, '', [], []), [['answer', [...out]]]);
    return out;
  },
};

export const generateParentheses: AlgorithmDef<NIn, string[]> = {
  id: 'generate-parentheses',
  title: 'Generate parentheses',
  source: credit(153, 'Generate Parentheses', 169, 'generate-parentheses'),
  family: 'recursion',
  catalogueIds: ['t0153'],
  fields: [{ name: 'n', label: 'n (pairs)', hint: 'A whole number from 1 to 4.' }],
  limits: '1 ≤ n ≤ 4. (The original allows 8; at n = 4 the brute force already tries 256 strings.) The strings are listed in sorted order, "(" before ")".',
  parse(raw): Parsed<NIn> {
    const n = intValue(raw['n'], 'n', 1, 4);
    return n.ok ? { ok: true, input: { n: n.input } } : n;
  },
  optimalName: 'Backtracking with open and close counts',
  approaches: [parenBrute],
  listing: `function solve({ n }) {
  const out = [];
  function go(s, open, close) {
    if (s.length === 2 * n) {
      out.push(s);
      return;
    }
    if (open < n) {
      go(s + '(', open + 1, close);
    }
    if (close < open) {
      go(s + ')', open, close + 1);
    }
  }
  go('', 0, 0);
  return out;
}`,
  syntaxLines: [7, 10, 13, 14, 17],
  notes: [
    N(1, 'Declares solve, which lists every balanced string of n pairs of brackets.', 'The playground and the tests call solve with the parsed n.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Generating all valid arrangements of a small size.'),
    N(2, 'Starts the list of balanced strings, empty.', 'Each finished string is added here by the recursion.', 'An array literal shared by every call of go.', 'Returning lists from each call and joining them works but copies more.', 'Collecting the leaves of a recursion.'),
    N(3, 'Defines go: extend the prefix s, which has open "(" and close ")" so far.', 'Every call holds a prefix that can still be completed into a balanced string.', 'A nested function that reads n and out from solve.', 'Passing the counts avoids re-scanning s to find them.', 'Backtracking with the state carried in arguments.'),
    N(4, 'Checks whether the string has all 2n brackets.', 'The rules below only ever build valid prefixes, so a full-length one is balanced.', 'Compares the length with 2 * n.', 'Checking open === n && close === n says the same.', 'The base case of a construction recursion.'),
    N(5, 'Records the finished string.', 'It is one of the answers.', 'Strings are values in JavaScript, so no copy is needed.', 'With a shared character array, a copy would be needed here.', 'Recording a leaf of the search.'),
    N(6, 'Ends this call and goes back to the caller.', 'Nothing can be added to a full-length string.', 'An early return instead of an else around the rest.', 'An else block works equally well.', 'Ending a recursion branch.'),
    N(8, 'Checks whether another "(" is still allowed.', 'Only n open brackets exist in total.', 'A plain comparison of open with n.', 'Trying "(" anyway and rejecting later is the brute force\'s waste.', 'Pruning choices that break a budget.'),
    N(9, 'Tries adding "(" and completes the string from there.', 'Every balanced string with this prefix followed by "(" is found down this branch.', 'A recursive call with a longer prefix and open + 1.', 'Trying "(" before ")" makes the strings come out in sorted order.', 'The "choose and explore" step of backtracking.'),
    N(11, 'Checks whether a ")" is allowed: something must be open.', 'Closing more than was opened makes the prefix impossible to fix.', 'close < open means at least one "(" is still unmatched.', 'Checking the balance after building the whole string is the brute force.', 'Pruning prefixes that can never become valid.'),
    N(12, 'Tries adding ")" and completes the string from there.', 'Every balanced string with this prefix followed by ")" is found down this branch.', 'A recursive call with a longer prefix and close + 1.', 'No undo is needed: s + ")" is a new string, s itself is unchanged.', 'The second choice of a two-way branch.'),
    N(15, 'Starts the recursion with the empty prefix.', 'Nothing has been placed yet: zero open, zero close.', 'One top-level call.', 'An explicit stack of prefixes would avoid recursion at the cost of clarity.', 'Kicking off a backtracking search.'),
    N(16, 'Returns every balanced string.', 'Each leaf of the recursion recorded one.', 'A plain return of the shared list.', 'Nothing else is left to compute after the search.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(4ⁿ / √n)', space: 'O(n) besides the output', reason: 'Only valid prefixes are ever built, so the work is about the n-th Catalan number of strings times their length n; the recursion is 2n calls deep.' },
  run({ n }, t) {
    const out: string[] = [];
    const calls = new Calls(() => [...out]);
    t.emit('init', 2, 'out = []: no balanced string found yet.', calls.pic(), [['out', []]]);
    const go = (s: string, open: number, close: number, parent: number | null): void => {
      const id = calls.open(parent, s === '' ? '""' : s, `open ${S(open)}, close ${S(close)}`, `go(${q(s)})`);
      const vars = [['s', s], ['open', open], ['close', close]] as const;
      t.emit('call', 3, `Call go(${q(s)}): ${S(open)} open and ${S(close)} closed so far.`, calls.pic(), vars);
      const full = s.length === 2 * n;
      t.emit('full?', 4, full ? `${q(s)} has all ${S(2 * n)} brackets.` : `${q(s)} has ${S(s.length)} of ${S(2 * n)} brackets: keep building.`, calls.pic(), vars);
      if (full) {
        out.push(s);
        t.emit('record', 5, `Record ${q(s)}; ${S(out.length)} found so far.`, calls.pic(), vars);
        calls.close(id, parent);
        t.emit('return', 6, `go(${q(s)}) returns: the string is complete.`, calls.pic(), vars);
        return;
      }
      const canOpen = open < n;
      t.emit('open?', 8, canOpen ? `open = ${S(open)} < ${S(n)}: a "(" may be added.` : `open = ${S(open)} = n: no "(" is left.`, calls.pic(), vars);
      if (canOpen) {
        t.emit('go(', 9, `Add "(" and go deeper: try ${q(`${s}(`)}.`, calls.pic(), vars);
        go(`${s}(`, open + 1, close, id);
        calls.current = id;
      }
      const canClose = close < open;
      t.emit('close?', 11, canClose ? `close = ${S(close)} < open = ${S(open)}: a ")" may be added.` : `close = ${S(close)} = open: nothing to close.`, calls.pic(), vars);
      if (canClose) {
        t.emit('go)', 12, `Add ")" and go deeper: try ${q(`${s})`)}.`, calls.pic(), vars);
        go(`${s})`, open, close + 1, id);
        calls.current = id;
      }
      calls.close(id, parent);
    };
    t.emit('start', 15, 'Start with the empty prefix: nothing open, nothing closed.', calls.pic(), []);
    go('', 0, 0, null);
    t.emit('done', 16, `${S(out.length)} balanced strings of ${S(n)} pair(s).`, calls.pic(), [['answer', [...out]]]);
    return out;
  },
  oracle({ n }) {
    // Every balanced string is "(" A ")" B with A and B balanced and shorter.
    const memo: string[][] = [['']];
    for (let k = 1; k <= n; k++) {
      const list: string[] = [];
      for (let a = 0; a < k; a++) {
        for (const inner of memo[a] ?? []) for (const rest of memo[k - 1 - a] ?? []) list.push(`(${inner})${rest}`);
      }
      memo.push(list);
    }
    return [...(memo[n] ?? [])].sort();
  },
  format: (o) => `${S(o.length)} strings: ${[...o].sort().join(' ')}`,
  teaching: {
    statement: 'Given n, list every string of n opening and n closing round brackets that is balanced: read from the left, no ")" ever closes more than has been opened, and everything opened is closed at the end. Odyssey lists them in sorted order, with "(" before ")".',
    inputFormat: 'One whole number n from 1 to 4.',
    outputFormat: 'How many strings there are, then the strings themselves in sorted order.',
    intuition: 'Build the string one bracket at a time. A "(" is fine while fewer than n are used; a ")" is fine while something is open. Following only those two rules never produces a dead end.',
    bruteForce: 'Try all 2²ⁿ strings of brackets and keep the balanced ones: O(n · 4ⁿ).',
    optimal: 'Backtracking that only adds "(" while open < n and ")" while close < open. Every branch ends in a valid string, so the work is proportional to the output.',
    edgeCases: ['n = 1: the only answer is "()".', 'n = 4: 14 strings, the fourth Catalan number.'],
    mistakes: ['Allowing ")" whenever close < n, which builds strings like "())(".', 'Checking only the final balance, which accepts ")(".', 'Using a shared character array and forgetting to undo the last bracket after a call.'],
    hints: ['When is adding "(" allowed? When is adding ")" allowed?', 'If a prefix follows both rules, can it always be finished?', 'How many balanced strings are there for n = 3?'],
    interview: 'Start from generate-and-filter, then prune with the two counters. Mention that the count is the Catalan number and that the same counters validate a bracket string in one pass.',
  },
  examples: [
    { name: 'Three pairs', raw: { n: '3' }, why: 'Five strings; the call tree shows which branches are cut off.' },
    { name: 'One pair', raw: { n: '1' }, why: 'The smallest input: only "()".' },
    { name: 'Two pairs', raw: { n: '2' }, why: 'Small enough to follow every call: "(())" and "()()".' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 4)) }),
};

// ───────────────────────────── Power set ─────────────────────────────

interface NumsIn {
  readonly nums: number[];
}

const show = (s: ReadonlyArray<number>) => `[${s.join(', ')}]`;

/** Subsets compared as sets: each sorted, then by size, then by values. */
function canonical(o: ReadonlyArray<ReadonlyArray<number>>): number[][] {
  return o
    .map((s) => [...s].sort((a, b) => a - b))
    .sort((x, y) => x.length - y.length || x.reduce((d, v, k) => (d !== 0 ? d : v - (y[k] ?? 0)), 0));
}

const setBrute: Approach<NumsIn, number[][]> = {
  key: 'brute',
  name: 'Count through every bit mask',
  idea: 'Every number from 0 to 2ⁿ − 1 is a row of n yes/no bits; bit k says whether nums[k] is in. Reading each mask gives each subset once, in the order 0, 1, 2 …. It is as fast as the recursion, but tied to n fitting in the bits of a number.',
  listing: `function solve({ nums }) {
  const out = [];
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    const sub = [];
    for (let k = 0; k < nums.length; k++) {
      if (mask & (1 << k)) {
        sub.push(nums[k]);
      }
    }
    out.push(sub);
  }
  return out;
}`,
  syntaxLines: [8, 9, 11, 13],
  notes: [
    N(1, 'Declares solve, which lists every subset of the numbers.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Generating all combinations of a small set.'),
    N(2, 'Starts the list of subsets, empty.', 'Each mask adds one subset here.', 'An array literal.', 'Counting subsets would need no list, but the task asks for them.', 'Collecting the results of an enumeration.'),
    N(3, 'Runs mask through every number from 0 to 2ⁿ − 1.', 'Each such number is one pattern of in/out choices, so each subset comes up exactly once.', '1 << nums.length is 2ⁿ; the loop stops just below it.', 'The recursive pick/skip search visits the same 2ⁿ patterns as a tree.', 'Enumerating subsets with a bit mask.'),
    N(4, 'Starts this mask\'s subset, empty.', 'The bits of mask decide what goes in.', 'A fresh array per mask, so earlier subsets are never changed.', 'Building it with filter in one line is shorter but hides the bit test.', 'Building one result per pattern.'),
    N(5, 'Visits every position k of the list.', 'Bit k of mask belongs to nums[k].', 'A counting loop over k.', 'Peeling bits off with mask >> 1 works too.', 'Reading the bits of a number one by one.'),
    N(6, 'Tests whether bit k of mask is on.', 'An on bit means nums[k] is in this subset.', 'mask & (1 << k) is non-zero exactly when bit k is set.', 'Math.floor(mask / 2^k) % 2 says the same with more arithmetic.', 'Bit tests in flags and permissions.'),
    N(7, 'Puts nums[k] into the subset.', 'Its bit is on, so it belongs in this subset.', 'sub.push appends, so the subset keeps the input\'s order.', 'Nothing simpler; the value is read straight from the list.', 'Collecting the items a mask selects.'),
    N(10, 'Adds the finished subset to the answer.', 'Every bit of this mask has been read.', 'out.push appends the subset array.', 'No copy is needed: sub is new for every mask.', 'Recording one result per pattern.'),
    N(12, 'Returns all 2ⁿ subsets.', 'Every mask has been read.', 'A plain return of the list.', 'Nothing else is left to compute after the loop.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n) besides the output', reason: '2ⁿ masks, each read bit by bit in n steps; one subset is under construction at a time.' },
  run({ nums }, t) {
    const out: number[][] = [];
    const pic = (picked: number[], k: number | null): Viz => arrayViz(nums, { highlight: picked, marks: k === null ? {} : { k } });
    t.emit('init', 2, 'out = []: no subsets collected yet.', pic([], null), [['out', []]]);
    const total = 1 << nums.length;
    for (let mask = 0; ; mask++) {
      t.emit('mask', 3, mask < total ? `mask = ${S(mask)}, binary ${mask.toString(2).padStart(nums.length, '0')}.` : `mask = ${S(mask)}: all ${S(total)} masks are read.`, pic([], null), [['mask', mask]]);
      if (mask >= total) break;
      const sub: number[] = [];
      const picked: number[] = [];
      t.emit('sub', 4, `sub = []: start the subset for mask ${S(mask)}.`, pic([], null), [['sub', []]]);
      for (let k = 0; ; k++) {
        t.emit('k', 5, k < nums.length ? `k = ${S(k)}: look at bit ${S(k)} for ${S(nums[k])}.` : `k = ${S(k)}: every bit of the mask is read.`, pic(picked, k < nums.length ? k : null), [['k', k]]);
        if (k >= nums.length) break;
        const on = (mask & (1 << k)) !== 0;
        t.emit('bit', 6, on ? `Bit ${S(k)} is on: ${S(nums[k])} is in.` : `Bit ${S(k)} is off: ${S(nums[k])} is left out.`, pic(picked, k), [['bit', on ? 1 : 0]]);
        if (on) {
          sub.push(nums[k] ?? 0);
          picked.push(k);
          t.emit('push', 7, `Put ${S(nums[k])} in: sub = ${show(sub)}.`, pic(picked, k), [['sub', [...sub]]]);
        }
      }
      out.push(sub);
      t.emit('record', 10, `Record ${show(sub)}; ${S(out.length)} subset(s) so far.`, pic(picked, null), [['out', out.length]]);
    }
    t.emit('return', 12, `All ${S(out.length)} subsets are listed.`, pic([], null), [['answer', out.length]]);
    return out;
  },
};

export const powerSet: AlgorithmDef<NumsIn, number[][]> = {
  id: 'power-set',
  title: 'Power set',
  source: credit(166, 'Power Set', 170, 'power-set'),
  family: 'recursion',
  catalogueIds: ['t0166'],
  fields: [{ name: 'nums', label: 'Distinct numbers', hint: '1 to 4 different whole numbers from -10 to 10, commas between.' }],
  limits: '1–4 distinct numbers, each from -10 to 10. (The original allows 10; four already make 16 subsets and 31 calls.) Any order of subsets is accepted; Odyssey prints them sorted by size, then by values.',
  parse(raw): Parsed<NumsIn> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 4, lo: -10, hi: 10 });
    if (!nums.ok) return nums;
    if (new Set(nums.input).size !== nums.input.length) return err('nums', 'The numbers must all be different.');
    return { ok: true, input: { nums: nums.input } };
  },
  optimalName: 'Recursion: skip or pick each number',
  approaches: [setBrute],
  listing: `function solve({ nums }) {
  const out = [];
  const picked = [];
  function go(i) {
    if (i === nums.length) {
      out.push([...picked]);
      return;
    }
    go(i + 1);
    picked.push(nums[i]);
    go(i + 1);
    picked.pop();
  }
  go(0);
  return out;
}`,
  syntaxLines: [8, 13, 16],
  notes: [
    N(1, 'Declares solve, which lists every subset of the numbers.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Generating all combinations of a small set.'),
    N(2, 'Starts the list of subsets, empty.', 'Each leaf of the recursion adds one subset here.', 'An array literal shared by every call.', 'Returning lists from each call and joining them copies more.', 'Collecting the leaves of a recursion.'),
    N(3, 'Starts the subset being built, empty.', 'It holds the numbers picked along the current path of decisions.', 'One shared array, changed with push and pop.', 'Passing a new array to every call avoids the undo but copies at every level.', 'Shared state in backtracking.'),
    N(4, 'Defines go(i): decide about nums[i] and everything after it.', 'A subset is one skip-or-pick decision per number, made in order.', 'A nested function that reads nums, out and picked from solve.', 'A loop over masks makes the same decisions without recursion (the brute approach).', 'Recursion over a sequence of choices.'),
    N(5, 'Checks whether every number has been decided.', 'Then picked is one complete subset.', 'i equals the length once all decisions are made.', 'Stopping at nums.length − 1 would leave the last number undecided.', 'The base case of a decision recursion.'),
    N(6, 'Records a copy of the current subset.', 'picked keeps changing as the search backtracks, so its current contents must be frozen.', '[...picked] copies it.', 'Pushing picked itself would leave every entry pointing at one array that ends up empty.', 'Recording a result from shared backtracking state.'),
    N(7, 'Ends this call and goes back to the caller.', 'Nothing is left to decide on this path.', 'An early return instead of an else around the rest.', 'An else block works equally well.', 'Ending a recursion branch.'),
    N(9, 'First choice: skip nums[i], and decide the rest.', 'Every subset without nums[i] is found down this branch.', 'A recursive call with picked unchanged.', 'Picking first and skipping second also works; only the listing order changes.', 'The "leave it" branch of include/exclude recursion.'),
    N(10, 'Second choice: pick nums[i].', 'Every subset with nums[i] is found down the next call.', 'Pushed onto the shared picked list.', 'Passing picked.concat(nums[i]) avoids the undo but copies.', 'The "choose" step of backtracking.'),
    N(11, 'Decides the rest with nums[i] picked.', 'Together the two calls cover both choices for nums[i].', 'A recursive call with the longer picked list.', 'Two calls per level give 2ⁿ leaves: one per subset, nothing wasted.', 'The "explore" step of backtracking.'),
    N(12, 'Undoes the pick.', 'The caller must see picked as it was before this call.', 'pop removes exactly what line 10 added.', 'Without it, numbers would leak into the caller\'s other branches.', 'The "unchoose" step of backtracking.'),
    N(14, 'Starts the recursion at the first number.', 'Nothing has been decided yet.', 'One top-level call.', 'An explicit stack would avoid recursion at the cost of clarity.', 'Kicking off a recursive search.'),
    N(15, 'Returns every subset.', 'Each leaf of the decision tree recorded one.', '2ⁿ arrays, the empty one included.', 'Any order is accepted, so no sorting is needed.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n) besides the output', reason: '2ⁿ leaves, each copying up to n numbers; the recursion is n + 1 calls deep and picked holds at most n numbers.' },
  run({ nums }, t) {
    const out: number[][] = [];
    const picked: number[] = [];
    const calls = new Calls(() => out.map(show));
    t.emit('init', 2, 'out = []: no subsets collected yet.', calls.pic(), [['out', []]]);
    t.emit('picked', 3, 'picked = []: nothing chosen yet.', calls.pic(), [['picked', []]]);
    const go = (i: number, parent: number | null): void => {
      const id = calls.open(parent, S(i), show(picked), `go(${S(i)})`);
      const vars = () => [['i', i], ['picked', [...picked]]] as const;
      t.emit('call', 4, `Call go(${S(i)}) with ${show(picked)} picked; it decides ${i < nums.length ? `about ${S(nums[i])}` : 'nothing: all are decided'}.`, calls.pic(), vars());
      const base = i === nums.length;
      t.emit('base?', 5, base ? `i = ${S(i)} = nums.length: every number is decided.` : `i = ${S(i)} < ${S(nums.length)}: ${S(nums[i])} is still undecided.`, calls.pic(), vars());
      if (base) {
        out.push([...picked]);
        t.emit('record', 6, `Record ${show(picked)}; ${S(out.length)} subset(s) so far.`, calls.pic(), vars());
        calls.close(id, parent);
        t.emit('return', 7, `go(${S(i)}) returns to its caller.`, calls.pic(), vars());
        return;
      }
      t.emit('skip', 9, `Skip ${S(nums[i])}: decide the rest without it.`, calls.pic(), vars());
      go(i + 1, id);
      calls.current = id;
      picked.push(nums[i] ?? 0);
      t.emit('pick', 10, `Back in go(${S(i)}). Pick ${S(nums[i])}: picked = ${show(picked)}.`, calls.pic(), vars());
      t.emit('explore', 11, `Decide the rest with ${S(nums[i])} picked.`, calls.pic(), vars());
      go(i + 1, id);
      calls.current = id;
      picked.pop();
      calls.close(id, parent);
      t.emit('undo', 12, `Undo: remove ${S(nums[i])}; picked = ${show(picked)}. go(${S(i)}) is done.`, calls.pic(), vars());
    };
    t.emit('start', 14, 'Start deciding at the first number.', calls.pic(), []);
    go(0, null);
    t.emit('done', 15, `${S(out.length)} subsets: two choices for each of ${S(nums.length)} number(s).`, calls.pic(), [['answer', out.length]]);
    return out;
  },
  oracle({ nums }) {
    // Start from the empty set; each number doubles the list by adding itself to every subset.
    let res: number[][] = [[]];
    for (const x of nums) res = res.concat(res.map((r) => [...r, x]));
    return res;
  },
  format: (o) => {
    const c = canonical(o);
    return `${S(c.length)} subsets: ${c.map(show).join(' ')}`;
  },
  teaching: {
    statement: 'Given a list of different whole numbers, list every subset of it, from the empty set to the whole list. Any order of the subsets is accepted; Odyssey prints them by size, then by values.',
    inputFormat: 'A list of 1 to 4 distinct whole numbers from −10 to 10, commas between.',
    outputFormat: 'How many subsets there are (2ⁿ), then each subset in brackets.',
    intuition: 'Take the numbers one at a time and decide: leave it out or put it in. Two choices per number make a binary tree of decisions, and each of its 2ⁿ leaves is one subset.',
    bruteForce: 'Count from 0 to 2ⁿ − 1 and read each number\'s bits as in/out decisions: O(n · 2ⁿ), limited to n that fits in a machine word.',
    optimal: 'Recursion that skips, then picks, each number, with one shared list and an undo after each pick: O(n · 2ⁿ), the size of the output itself.',
    edgeCases: ['One number: two subsets, [] and [x].', 'Negative numbers and zero are ordinary values.', 'The empty subset is always part of the answer.'],
    mistakes: ['Pushing picked instead of a copy, so every recorded subset ends up empty.', 'Forgetting to pop after the pick branch, so numbers leak into later subsets.', 'Stopping the recursion at the last index, so the last number is never decided.'],
    hints: ['For one number, how many choices are there?', 'Once the first i numbers are decided, what is left to do?', 'Which bit of a number could stand for "nums[k] is in"?'],
    interview: 'Draw the decision tree for three numbers, write skip–pick–undo, and mention the bit-mask loop and how duplicates change the problem (Subsets II).',
  },
  examples: [
    { name: 'Three numbers', raw: { nums: '1, 2, 3' }, why: 'Eight subsets from fifteen calls; the tree shows every decision.' },
    { name: 'One number', raw: { nums: '0' }, why: 'The smallest input: [] and [0].' },
    { name: 'Negative values', raw: { nums: '-4, 7' }, why: 'Small enough to follow every push and pop; negatives behave like any value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const nums: number[] = [];
    while (nums.length < n) {
      const v = randInt(rand, -10, 10);
      if (!nums.includes(v)) nums.push(v);
    }
    return { nums: nums.join(', ') };
  },
};

/** Odyssey sheet positions 168–170, in sheet order. */
export const RECURSION_MEDIUM_1 = [powXN, generateParentheses, powerSet] as const;
